"""Provedores de IA compatíveis com a API da OpenAI (DeepSeek primeiro, OpenAI mantida) e o
`ClienteLLM`, que passa cada chamada pelo IRIS Optimizer:

    TokenGuard (estimativa antes de chamar) → cache versionado → provedor → Monitor

Catalysts (`LLM_PROVIDER=catalysts`): revenda compatível com a OpenAI; um modelo só
(`CATALYSTS_MODEL`) em todas as tarefas. Como o `usage` dela vem zerado, os tokens são estimados.

Configuração por ambiente (shared/config.py): LLM_PROVIDER, DEEPSEEK_BASE_URL, DEEPSEEK_API_KEY,
LLM_MODEL_<TAREFA>. Modelos conferidos em 04/12/2026 em GET https://api.deepseek.com/models e em
https://api-docs.deepseek.com/quick_start/pricing:
- `deepseek-flash` (DeepSeek-V4.1-Flash): extração, resposta e resumo, com raciocínio desligado;
- `deepseek-v4-pro` (DeepSeek-V4-Pro): raciocínio (cenários), com raciocínio ligado.
Os dois têm janela de 1.048.576 tokens e saída de até 393.216; o raciocínio é ligado por padrão na
API, por isso esta camada sempre diz `thinking` explicitamente.

NVIDIA (opcional, `NVIDIA_MODEL_<TAREFA>`): a tarefa vai primeiro para o modelo da NVIDIA e, se a
NVIDIA falhar por limite (429), indisponibilidade (5xx) ou tempo, a mesma chamada cai na DeepSeek.
Pedido recusado (400, 404) não cai: é erro de configuração. O raciocínio da NVIDIA também conta no
`max_tokens` (vem em `reasoning_content`, separado do `content`):
- Nemotron: `chat_template_kwargs.enable_thinking` (liga só em `pensar`);
- demais (Kimi, Mistral): `reasoning_effort` "low" ou, ao pensar, "high" (o Mistral recusa "none").
"""

from __future__ import annotations

import logging
import time
from collections.abc import Callable
from dataclasses import dataclass, field
from typing import Any

from openai import OpenAI
from pydantic import SecretStr

from optimizer.cache import CacheEmMemoria, ChaveDeCache, RegistroDeCache, hash_do_conteudo
from optimizer.monitor import EventoDeChamada, Monitor, monitor_padrao
from optimizer.precos import custo_para_orcamento, tem_preco
from optimizer.token_guard import LimitesDeTokens, OrcamentoExcedido, TokenGuard
from shared.config import Settings
from shared.llm.erros import (
    LLMError,
    LLMNotConfiguredError,
    LLMRateLimitError,
    LLMUnavailableError,
    recusado_na_porta,
    traduzir_erro,
)
from shared.llm.tokens import estimar_mensagens, estimar_tokens

logger = logging.getLogger(__name__)

TAREFAS = ("extracao", "resposta", "resumo", "raciocinio")
_PADRAO_DEEPSEEK = {
    "extracao": "deepseek-flash",
    "resposta": "deepseek-flash",
    "resumo": "deepseek-flash",
    "raciocinio": "deepseek-v4-pro",
}
PENSA_POR_PADRAO = {"raciocinio"}  # as outras tarefas pedem resposta direta (mais barata e rápida)
SAIDA_PADRAO = 2000
# Enquanto pensa, a DeepSeek só manda uma linha em branco por minuto (medido em 30/12/2026: 273 s,
# 4 linhas). Com o limite comum (120 s), perder uma delas parecia queda, e o SDK repetia sozinho uma
# chamada cara que podia já ter sido cobrada: três cobranças possíveis, uma na conta.
SILENCIO_AO_PENSAR = 300.0
ESPERA_ENTRE_TENTATIVAS = 1.0
_SEM_PRECO_AVISADO: set[str] = set()


@dataclass(frozen=True)
class PerfilDoProvedor:
    nome: str  # "deepseek" | "openai"
    rotulo: str  # como aparece nas mensagens de erro
    variavel_da_chave: str
    variavel_do_modelo: str
    parametro_de_saida: str  # "max_tokens" (DeepSeek) | "max_completion_tokens" (OpenAI)
    controla_raciocinio: bool  # aceita {"thinking": {"type": ...}}
    raciocinio_nvidia: bool = False  # enable_thinking (Nemotron) ou reasoning_effort


DEEPSEEK = PerfilDoProvedor(
    "deepseek", "DeepSeek", "DEEPSEEK_API_KEY", "LLM_MODEL_*", "max_tokens", True
)
OPENAI = PerfilDoProvedor(
    "openai", "OpenAI", "OPENAI_API_KEY", "OPENAI_MODEL", "max_completion_tokens", False
)
NVIDIA = PerfilDoProvedor(
    "nvidia", "NVIDIA", "NVIDIA_API_KEY", "NVIDIA_MODEL_*", "max_tokens", False, True
)
CATALYSTS = PerfilDoProvedor(
    "catalysts", "Catalysts", "CATALYSTS_API_KEY", "CATALYSTS_MODEL", "max_tokens", False
)
ERROS_QUE_CAEM_NA_RESERVA = (LLMRateLimitError, LLMUnavailableError)


def raciocinio_nvidia(modelo: str, pensar: bool) -> dict[str, Any]:
    if modelo.startswith("nvidia/nemotron"):
        return {"extra_body": {"chat_template_kwargs": {"enable_thinking": pensar}}}
    return {"reasoning_effort": "high" if pensar else "low"}


@dataclass
class PedidoLLM:
    mensagens: list[dict[str, str]]
    max_tokens: int | None = None
    json: bool = False
    temperatura: float | None = None


@dataclass
class RespostaLLM:
    texto: str
    modelo: str
    tokens_entrada: int | None = None
    tokens_saida: int | None = None
    tokens_cache_acerto: int = 0
    tokens_cache_falha: int = 0
    tokens_raciocinio: int = 0
    de_cache: bool = False
    extras: dict[str, Any] = field(default_factory=dict)
    provedor: str = ""


def modelo_da_tarefa(settings: Settings, tarefa: str) -> str:
    if tarefa not in TAREFAS:
        raise ValueError(f"tarefa desconhecida: {tarefa} (use uma de {', '.join(TAREFAS)})")
    configurado = getattr(settings, f"llm_model_{tarefa}")
    if configurado:
        return configurado
    if settings.llm_provider == "openai":
        return settings.openai_model
    if settings.llm_provider == "catalysts":
        return settings.catalysts_model
    return _PADRAO_DEEPSEEK[tarefa]


def modelo_efetivo(settings: Settings, tarefa: str) -> str:
    """O modelo que a tarefa tenta primeiro: o da NVIDIA, se roteada, ou o do provedor principal.
    (Na falha da NVIDIA, a chamada cai no principal; a resposta diz quem respondeu.)"""
    nvidia = getattr(settings, f"nvidia_model_{tarefa}", None) if tarefa in TAREFAS else None
    if nvidia and settings.nvidia_api_key is not None:
        return nvidia
    return modelo_da_tarefa(settings, tarefa)


class ProvedorCompativelOpenAI:
    """Chat Completions de qualquer serviço compatível com a OpenAI. `sdk` permite injetar um
    objeto falso nos testes."""

    def __init__(
        self,
        perfil: PerfilDoProvedor,
        chave: SecretStr | None,
        *,
        base_url: str | None,
        timeout: float,
        max_retries: int,
        sdk: Any | None = None,
    ) -> None:
        self.perfil = perfil
        self.max_retries = max_retries
        if sdk is not None:
            self._sdk = self._sdk_que_pensa = sdk
            return
        if chave is None:
            raise LLMNotConfiguredError(f"{perfil.variavel_da_chave} não está configurada.")
        self._sdk = OpenAI(
            api_key=chave.get_secret_value(),
            base_url=base_url,
            timeout=timeout,
            max_retries=max_retries,
        )
        # A NVIDIA tem reserva: se demora, a chamada vai logo para o provedor principal.
        silencio = timeout if perfil.raciocinio_nvidia else max(timeout, SILENCIO_AO_PENSAR)
        self._sdk_que_pensa = self._sdk.with_options(timeout=silencio, max_retries=0)

    @property
    def nome(self) -> str:
        return self.perfil.nome

    def _enviar(self, corpo: dict[str, Any], pensar: bool) -> Any:
        """A chamada que pensa é longa e cara: só se repete se foi recusada na porta, nunca depois
        de um silêncio ou de uma queda. A curta fica com as repetições do SDK."""
        if not pensar:
            return self._sdk.chat.completions.create(**corpo)
        for n in range(self.max_retries):
            try:
                return self._sdk_que_pensa.chat.completions.create(**corpo)
            except Exception as erro:
                if not recusado_na_porta(erro):
                    raise
                time.sleep(ESPERA_ENTRE_TENTATIVAS * 2**n)
        return self._sdk_que_pensa.chat.completions.create(**corpo)

    def completar(
        self, pedido: PedidoLLM, *, modelo: str, pensar: bool = False, esforco: str | None = None
    ) -> RespostaLLM:
        corpo: dict[str, Any] = {"model": modelo, "messages": pedido.mensagens}
        if pedido.max_tokens is not None:
            corpo[self.perfil.parametro_de_saida] = pedido.max_tokens
        if pedido.json:
            corpo["response_format"] = {"type": "json_object"}
        if pedido.temperatura is not None:
            corpo["temperature"] = pedido.temperatura
        if self.perfil.controla_raciocinio:
            corpo["extra_body"] = {"thinking": {"type": "enabled" if pensar else "disabled"}}
            if pensar and esforco:
                corpo["reasoning_effort"] = esforco
        if self.perfil.raciocinio_nvidia:
            corpo |= raciocinio_nvidia(modelo, pensar)
        try:
            resposta = self._enviar(corpo, pensar)
        except Exception as erro:
            traduzido = traduzir_erro(erro, self.perfil.rotulo, self.perfil.variavel_do_modelo)
            logger.warning("Chamada à %s falhou (%s)", self.perfil.rotulo, type(traduzido).__name__)
            raise traduzido from None  # sem encadear: a causa pode conter a chave

        escolha = resposta.choices[0] if resposta.choices else None
        texto = (escolha.message.content or "") if escolha is not None else ""
        uso = getattr(resposta, "usage", None)
        detalhes = getattr(uso, "completion_tokens_details", None)
        entrada = getattr(uso, "prompt_tokens", None)
        saida = getattr(uso, "completion_tokens", None)
        extras: dict[str, Any] = {}
        if getattr(escolha, "finish_reason", None) == "length":
            extras["cortada"] = True  # bateu no máximo de saída: o JSON não fecha
        if not entrada and not saida:
            # Sem contagem do provedor (a Catalysts devolve `usage` zerado): estima aqui, para o
            # orçamento e o custo não ficarem em zero. O raciocínio oculto não entra na estimativa.
            entrada = estimar_mensagens(pedido.mensagens)
            saida = estimar_tokens(texto)
            extras["tokens_estimados"] = True
        acerto = getattr(uso, "prompt_cache_hit_tokens", None) or 0
        # Sem o número do provedor (ou zero), o que não veio do cache é o resto da entrada.
        falha = getattr(uso, "prompt_cache_miss_tokens", None) or max((entrada or 0) - acerto, 0)
        return RespostaLLM(
            texto=texto,
            modelo=getattr(resposta, "model", None) or modelo,
            tokens_entrada=entrada,
            tokens_saida=saida,
            tokens_cache_acerto=acerto,
            tokens_cache_falha=falha,
            tokens_raciocinio=getattr(detalhes, "reasoning_tokens", None) or 0,
            extras=extras,
            provedor=self.perfil.nome,
        )


def criar_provedor_nvidia(
    settings: Settings, *, sdk: Any | None = None
) -> ProvedorCompativelOpenAI:
    return ProvedorCompativelOpenAI(
        NVIDIA,
        settings.nvidia_api_key,
        base_url=settings.nvidia_base_url,
        timeout=settings.nvidia_timeout_seconds,
        max_retries=settings.nvidia_max_retries,
        sdk=sdk,
    )


def rotas_nvidia(settings: Settings, *, sdk: Any | None = None) -> dict[str, tuple[Any, str]]:
    """Tarefa → (provedor NVIDIA, modelo), só para as tarefas com NVIDIA_MODEL_<TAREFA>."""
    if settings.nvidia_api_key is None:
        return {}
    modelos = {t: getattr(settings, f"nvidia_model_{t}") for t in TAREFAS}
    modelos = {t: m for t, m in modelos.items() if m}
    if not modelos:
        return {}
    provedor = criar_provedor_nvidia(settings, sdk=sdk)
    return {t: (provedor, m) for t, m in modelos.items()}


def criar_provedor(settings: Settings, *, sdk: Any | None = None) -> ProvedorCompativelOpenAI:
    if settings.llm_provider == "openai":
        return ProvedorCompativelOpenAI(
            OPENAI,
            settings.openai_api_key,
            base_url=settings.openai_base_url,
            timeout=settings.openai_timeout_seconds,
            max_retries=settings.openai_max_retries,
            sdk=sdk,
        )
    if settings.llm_provider == "catalysts":
        return ProvedorCompativelOpenAI(
            CATALYSTS,
            settings.catalysts_api_key,
            base_url=settings.catalysts_base_url,
            timeout=settings.llm_timeout_seconds,
            max_retries=settings.llm_max_retries,
            sdk=sdk,
        )
    return ProvedorCompativelOpenAI(
        DEEPSEEK,
        settings.deepseek_api_key,
        base_url=settings.deepseek_base_url,
        timeout=settings.llm_timeout_seconds,
        max_retries=settings.llm_max_retries,
        sdk=sdk,
    )


class ClienteLLM:
    """Ponto único de chamada de LLM da Iris. Também cumpre o protocolo antigo `LLMClient`."""

    def __init__(
        self,
        provedor: ProvedorCompativelOpenAI,
        *,
        settings: Settings,
        cache: RegistroDeCache | None = None,
        guarda: TokenGuard | None = None,
        monitor: Monitor | None = None,
        rotas: dict[str, tuple[ProvedorCompativelOpenAI, str]] | None = None,
    ) -> None:
        self.provedor = provedor
        self.rotas = rotas or {}
        self.settings = settings
        self.cache = cache
        self.guarda = guarda
        self.monitor = monitor or monitor_padrao()

    def completar(
        self,
        prompt: str,
        *,
        tarefa: str = "resposta",
        system: str | None = None,
        max_tokens: int | None = None,
        json: bool = False,
        pensar: bool | None = None,
        esforco: str | None = None,
        versao_pipeline: str = "sem-versao",
        usar_cache: bool = True,
        validar: Callable[[str], object] | None = None,
    ) -> RespostaLLM:
        """`esforco` ("low", "high" ou "max", só na DeepSeek) diz o quanto pensar; vazio, vale o
        padrão da API. `validar` recebe o texto da resposta e levanta exceção se ela não serve
        (JSON quebrado, por exemplo): a exceção sobe e a resposta NÃO vai para o cache, para não
        envenená-lo."""
        modelo = modelo_da_tarefa(self.settings, tarefa)
        pensar = tarefa in PENSA_POR_PADRAO if pensar is None else pensar
        esforco = esforco if pensar else None
        mensagens = ([{"role": "system", "content": system}] if system else []) + [
            {"role": "user", "content": prompt}
        ]
        saida = max_tokens or SAIDA_PADRAO
        pedido = PedidoLLM(mensagens=mensagens, max_tokens=saida, json=json)
        base_evento = {"provedor": self.provedor.nome, "modelo": modelo, "tarefa": tarefa}
        try:
            if self.guarda is not None:
                self.guarda.verificar(
                    tarefa, entrada_estimada=estimar_mensagens(mensagens), saida_maxima=saida
                )
        except OrcamentoExcedido:
            self.monitor.registrar(
                EventoDeChamada(**base_evento, sucesso=False, erro="OrcamentoExcedido")
            )
            raise

        # NVIDIA primeiro (se a tarefa foi roteada), o provedor principal como reserva.
        tentativas = [
            *([self.rotas[tarefa]] if tarefa in self.rotas else []),
            (self.provedor, modelo),
        ]
        for n, (provedor, modelo_da_vez) in enumerate(tentativas):
            try:
                return self._chamar(
                    provedor,
                    modelo_da_vez,
                    pedido,
                    tarefa=tarefa,
                    pensar=pensar,
                    esforco=esforco,
                    versao_pipeline=versao_pipeline,
                    usar_cache=usar_cache,
                    validar=validar,
                )
            except ERROS_QUE_CAEM_NA_RESERVA as erro:
                if n == len(tentativas) - 1:
                    raise
                logger.warning(
                    "%s falhou (%s): a chamada vai para a reserva (%s)",
                    provedor.perfil.rotulo,
                    type(erro).__name__,
                    tentativas[n + 1][0].perfil.rotulo,
                )
        raise AssertionError("inalcançável")

    def _chamar(
        self,
        provedor: ProvedorCompativelOpenAI,
        modelo: str,
        pedido: PedidoLLM,
        *,
        tarefa: str,
        pensar: bool,
        esforco: str | None,
        versao_pipeline: str,
        usar_cache: bool,
        validar: Callable[[str], object] | None,
    ) -> RespostaLLM:
        mensagens, saida, json = pedido.mensagens, pedido.max_tokens, pedido.json
        base_evento = {"provedor": provedor.nome, "modelo": modelo, "tarefa": tarefa}
        chave = None
        if usar_cache and self.cache is not None:
            chave = ChaveDeCache(
                tarefa=tarefa,
                modelo=modelo,
                versao_pipeline=versao_pipeline,
                conteudo_sha256=hash_do_conteudo(
                    mensagens, saida, json, pensar, *([esforco] if esforco else [])
                ),
            )
            guardado = self.cache.obter(chave)
            if guardado is not None and validar is not None:
                try:
                    validar(guardado.get("texto", ""))
                except Exception:
                    guardado = None  # entrada antiga que não passa mais: chama de novo
            if guardado is not None:
                self.monitor.registrar(EventoDeChamada(**base_evento, de_cache=True))
                return RespostaLLM(**{"provedor": provedor.nome} | guardado | {"de_cache": True})

        inicio = time.perf_counter()
        try:
            r = provedor.completar(pedido, modelo=modelo, pensar=pensar, esforco=esforco)
        except LLMError as erro:
            # Resposta que se perdeu pode ter sido cobrada: o orçamento do dia conta o máximo.
            entrada = estimar_mensagens(mensagens) if erro.pode_ter_cobrado else 0
            maxima = (saida or 0) if erro.pode_ter_cobrado else 0
            self.monitor.registrar(
                EventoDeChamada(
                    **base_evento,
                    tokens_entrada=entrada,
                    tokens_saida=maxima,
                    duracao_ms=(time.perf_counter() - inicio) * 1000,
                    custo_usd=(
                        custo_para_orcamento(provedor.nome, modelo, 0, entrada, maxima)
                        if erro.pode_ter_cobrado
                        else None
                    ),
                    sucesso=False,
                    erro=type(erro).__name__,
                )
            )
            raise
        duracao = (time.perf_counter() - inicio) * 1000
        entrada, saida_real = r.tokens_entrada or 0, r.tokens_saida or 0
        if not tem_preco(self.provedor.nome, r.modelo) and r.modelo not in _SEM_PRECO_AVISADO:
            _SEM_PRECO_AVISADO.add(r.modelo)
            logger.warning(
                "Modelo sem preço na tabela (%s): o orçamento conta o preço mais alto da tabela.",
                r.modelo,
            )
        if self.guarda is not None:
            self.guarda.registrar(tarefa, entrada=entrada, saida=saida_real)
        self.monitor.registrar(
            EventoDeChamada(
                **base_evento | {"modelo": r.modelo},
                tokens_entrada=entrada,
                tokens_saida=saida_real,
                tokens_cache_acerto=r.tokens_cache_acerto,
                tokens_cache_falha=r.tokens_cache_falha,
                tokens_raciocinio=r.tokens_raciocinio,
                duracao_ms=duracao,
                custo_usd=custo_para_orcamento(
                    provedor.nome,
                    r.modelo,
                    r.tokens_cache_acerto,
                    r.tokens_cache_falha,
                    saida_real,
                ),
            )
        )
        if validar is not None:
            try:
                validar(r.texto)
            except Exception as erro:
                # A chamada foi paga: quem chama conta o custo real e pode guardar a resposta.
                erro.resposta = r  # type: ignore[attr-defined]
                raise
        if chave is not None:
            self.cache.guardar(chave, {k: v for k, v in vars(r).items() if k != "de_cache"})
        return r

    # Protocolo antigo (LLMClient), usado pelo teste manual e por quem já dependia dele.
    def complete(
        self, prompt: str, *, system: str | None = None, max_output_tokens: int | None = None
    ):
        from shared.llm.client import LLMResult

        r = self.completar(prompt, system=system, max_tokens=max_output_tokens, usar_cache=False)
        return LLMResult(
            text=r.texto,
            model=r.modelo,
            input_tokens=r.tokens_entrada,
            output_tokens=r.tokens_saida,
        )


def guarda_padrao(settings: Settings) -> LimitesDeTokens:
    return LimitesDeTokens(
        max_entrada_por_chamada=settings.llm_max_input_tokens,
        max_saida_por_chamada=settings.llm_max_output_tokens,
        orcamento=settings.llm_token_budget,
        max_saida_por_tarefa={"raciocinio": settings.llm_max_output_tokens_raciocinio},
    )


def criar_cliente(
    settings: Settings,
    *,
    cache: RegistroDeCache | None = None,
    sdk: Any | None = None,
    monitor: Monitor | None = None,
    sdk_nvidia: Any | None = None,
) -> ClienteLLM:
    return ClienteLLM(
        criar_provedor(settings, sdk=sdk),
        settings=settings,
        cache=cache if cache is not None else CacheEmMemoria(),
        guarda=guarda_padrao(settings),
        monitor=monitor,
        rotas=rotas_nvidia(settings, sdk=sdk_nvidia),
    )
