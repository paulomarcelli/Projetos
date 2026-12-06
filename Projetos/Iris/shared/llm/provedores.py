"""Provedores de IA compatíveis com a API da OpenAI (DeepSeek primeiro, OpenAI mantida) e o
`ClienteLLM`, que passa cada chamada pelo IRIS Optimizer:

    TokenGuard (estimativa antes de chamar) → cache versionado → provedor → Monitor

Configuração por ambiente (shared/config.py): LLM_PROVIDER, DEEPSEEK_BASE_URL, DEEPSEEK_API_KEY,
LLM_MODEL_<TAREFA>. Modelos conferidos em 04/12/2026 em GET https://api.deepseek.com/models e em
https://api-docs.deepseek.com/quick_start/pricing:
- `deepseek-flash` (DeepSeek-V4.1-Flash): extração, resposta e resumo, com raciocínio desligado;
- `deepseek-v4-pro` (DeepSeek-V4-Pro): raciocínio (cenários), com raciocínio ligado.
Os dois têm janela de 1.048.576 tokens e saída de até 393.216; o raciocínio é ligado por padrão na
API, por isso esta camada sempre diz `thinking` explicitamente.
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
from shared.llm.erros import LLMError, LLMNotConfiguredError, traduzir_erro
from shared.llm.tokens import estimar_mensagens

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
_SEM_PRECO_AVISADO: set[str] = set()


@dataclass(frozen=True)
class PerfilDoProvedor:
    nome: str  # "deepseek" | "openai"
    rotulo: str  # como aparece nas mensagens de erro
    variavel_da_chave: str
    variavel_do_modelo: str
    parametro_de_saida: str  # "max_tokens" (DeepSeek) | "max_completion_tokens" (OpenAI)
    controla_raciocinio: bool  # aceita {"thinking": {"type": ...}}


DEEPSEEK = PerfilDoProvedor(
    "deepseek", "DeepSeek", "DEEPSEEK_API_KEY", "LLM_MODEL_*", "max_tokens", True
)
OPENAI = PerfilDoProvedor(
    "openai", "OpenAI", "OPENAI_API_KEY", "OPENAI_MODEL", "max_completion_tokens", False
)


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


def modelo_da_tarefa(settings: Settings, tarefa: str) -> str:
    if tarefa not in TAREFAS:
        raise ValueError(f"tarefa desconhecida: {tarefa} (use uma de {', '.join(TAREFAS)})")
    configurado = getattr(settings, f"llm_model_{tarefa}")
    if configurado:
        return configurado
    if settings.llm_provider == "openai":
        return settings.openai_model
    return _PADRAO_DEEPSEEK[tarefa]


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
        if sdk is not None:
            self._sdk = sdk
            return
        if chave is None:
            raise LLMNotConfiguredError(f"{perfil.variavel_da_chave} não está configurada.")
        self._sdk = OpenAI(
            api_key=chave.get_secret_value(),
            base_url=base_url,
            timeout=timeout,
            max_retries=max_retries,
        )

    @property
    def nome(self) -> str:
        return self.perfil.nome

    def completar(self, pedido: PedidoLLM, *, modelo: str, pensar: bool = False) -> RespostaLLM:
        corpo: dict[str, Any] = {"model": modelo, "messages": pedido.mensagens}
        if pedido.max_tokens is not None:
            corpo[self.perfil.parametro_de_saida] = pedido.max_tokens
        if pedido.json:
            corpo["response_format"] = {"type": "json_object"}
        if pedido.temperatura is not None:
            corpo["temperature"] = pedido.temperatura
        if self.perfil.controla_raciocinio:
            corpo["extra_body"] = {"thinking": {"type": "enabled" if pensar else "disabled"}}
        try:
            resposta = self._sdk.chat.completions.create(**corpo)
        except Exception as erro:
            traduzido = traduzir_erro(erro, self.perfil.rotulo, self.perfil.variavel_do_modelo)
            logger.warning("Chamada à %s falhou (%s)", self.perfil.rotulo, type(traduzido).__name__)
            raise traduzido from None  # sem encadear: a causa pode conter a chave

        escolha = resposta.choices[0] if resposta.choices else None
        texto = (escolha.message.content or "") if escolha is not None else ""
        uso = getattr(resposta, "usage", None)
        detalhes = getattr(uso, "completion_tokens_details", None)
        return RespostaLLM(
            texto=texto,
            modelo=getattr(resposta, "model", None) or modelo,
            tokens_entrada=getattr(uso, "prompt_tokens", None),
            tokens_saida=getattr(uso, "completion_tokens", None),
            tokens_cache_acerto=getattr(uso, "prompt_cache_hit_tokens", None) or 0,
            tokens_cache_falha=getattr(uso, "prompt_cache_miss_tokens", None)
            or (getattr(uso, "prompt_tokens", None) or 0),
            tokens_raciocinio=getattr(detalhes, "reasoning_tokens", None) or 0,
        )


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
    ) -> None:
        self.provedor = provedor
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
        versao_pipeline: str = "sem-versao",
        usar_cache: bool = True,
        validar: Callable[[str], object] | None = None,
    ) -> RespostaLLM:
        """`validar` recebe o texto da resposta e levanta exceção se ela não serve (JSON quebrado,
        por exemplo): a exceção sobe e a resposta NÃO vai para o cache, para não envenená-lo."""
        modelo = modelo_da_tarefa(self.settings, tarefa)
        pensar = tarefa in PENSA_POR_PADRAO if pensar is None else pensar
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

        chave = None
        if usar_cache and self.cache is not None:
            chave = ChaveDeCache(
                tarefa=tarefa,
                modelo=modelo,
                versao_pipeline=versao_pipeline,
                conteudo_sha256=hash_do_conteudo(mensagens, saida, json, pensar),
            )
            guardado = self.cache.obter(chave)
            if guardado is not None and validar is not None:
                try:
                    validar(guardado.get("texto", ""))
                except Exception:
                    guardado = None  # entrada antiga que não passa mais: chama de novo
            if guardado is not None:
                self.monitor.registrar(EventoDeChamada(**base_evento, de_cache=True))
                return RespostaLLM(**guardado | {"de_cache": True})

        inicio = time.perf_counter()
        try:
            r = self.provedor.completar(pedido, modelo=modelo, pensar=pensar)
        except LLMError as erro:
            self.monitor.registrar(
                EventoDeChamada(
                    **base_evento,
                    duracao_ms=(time.perf_counter() - inicio) * 1000,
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
                    self.provedor.nome,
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
) -> ClienteLLM:
    return ClienteLLM(
        criar_provedor(settings, sdk=sdk),
        settings=settings,
        cache=cache if cache is not None else CacheEmMemoria(),
        guarda=guarda_padrao(settings),
        monitor=monitor,
    )
