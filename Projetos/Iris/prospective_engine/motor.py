"""Motor de cenários prospectivos: do dossiê à `AnaliseProspectiva`, em duas etapas pelo ClienteLLM.

    etapa "estrutura": tarefa `extracao` → deepseek-flash, sem raciocínio, JSON
    etapa "cenarios":  tarefa `raciocinio` → deepseek-v4-pro, com raciocínio, JSON

Cada etapa passa por TokenGuard → cache versionado → provedor → Monitor (shared/llm). A resposta é
conferida (`validacao`) dentro do `validar` do cliente: o que não passa não entra no cache e é
pedido de novo uma vez. Antes de cada etapa, o custo máximo dela (preço de pico, sem cache, saída
máxima) mais o já gasto precisa caber no teto por análise (`teto_usd`).

Com `rival=True` (opcional, desligado por padrão), mais duas etapas: "rival" (raciocínio), que lê o
mesmo dossiê sem ver a análise, e "comparacao" (sem raciocínio). Elas nunca derrubam a análise: se
falham ou não cabem no teto, a análise sai sem elas e a limitação diz por quê.

Sem nenhum trecho relevante nem relação do grafo, nada é chamado: a análise sai com estado
`evidencia_insuficiente`. Depois de montada, a análise inteira passa pela varredura
`textos_com_probabilidade`: nada sai com probabilidade em número.
"""

from __future__ import annotations

import logging
import time
import uuid
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import UTC, datetime

from optimizer.precos import custo_para_orcamento
from optimizer.token_guard import OrcamentoExcedido
from prospective_engine import prompts
from prospective_engine.dossie import Dossie
from prospective_engine.esquema import (
    VERSAO_DO_MOTOR,
    AnaliseProspectiva,
    NoticiaRecente,
    textos_com_probabilidade,
)
from prospective_engine.validacao import (
    ErroDeAnalise,
    interpretar_cenarios,
    interpretar_comparacao,
    interpretar_estrutura,
    interpretar_rival,
)
from shared.llm.erros import LLMError
from shared.llm.provedores import ClienteLLM, modelo_efetivo
from shared.llm.tokens import estimar_mensagens

logger = logging.getLogger(__name__)

# Saída máxima de cada etapa, da maior para a menor aceitável: vale a primeira que cabe no teto da
# análise e no limite da tarefa. São valores fixos, e não "o que sobrou do teto", porque a saída
# máxima entra na chave do cache: a mesma análise de novo precisa pedir a mesma coisa.
SAIDA_ESTRUTURA = (8000,)
# Inclui o raciocínio: com 16000 o JSON vinha cortado, e a primeira análise de verdade usou 29460.
SAIDA_CENARIOS = (48000, 32000)
# Inclui o raciocínio. O JSON é bem menor que o dos cenários, mas só o raciocínio deles usou 20701.
SAIDA_RIVAL = (32000, 16000)
SAIDA_COMPARACAO = (1500,)
# Medidos na primeira análise de verdade, em 30/12/2026 (4499 e 29460, com 20701 de raciocínio).
PROVAVEL_ESTRUTURA = 4500
PROVAVEL_CENARIOS = 29500
PROVAVEL_RIVAL = 7000  # suposição: ainda não medido com o modelo real
PROVAVEL_COMPARACAO = 600
TENTATIVAS = 2
TETO_PADRAO_USD = 0.25
MOMENTO_DE_PICO = datetime(2026, 12, 7, 2, tzinfo=UTC)  # segunda-feira, 02:00 UTC
ETAPAS = {"estrutura": "extracao", "cenarios": "raciocinio"}
ETAPAS_DO_RIVAL = {"rival": "raciocinio", "comparacao": "extracao"}
PENSAM = ("cenarios", "rival")


@dataclass(frozen=True)
class Chamada:
    etapa: str
    modelo: str
    tokens_entrada: int
    tokens_saida: int
    tokens_raciocinio: int
    custo_usd: float
    de_cache: bool
    duracao_ms: float
    valida: bool = True


@dataclass(frozen=True)
class Estimativa:
    entrada_estrutura: int
    entrada_cenarios: int
    custo_provavel_usd: float
    custo_maximo_usd: float


@dataclass
class Geracao:
    analise: AnaliseProspectiva
    chamadas: list[Chamada] = field(default_factory=list)

    @property
    def custo_usd(self) -> float:
        return sum(c.custo_usd for c in self.chamadas)


def _custo(provedor: str, modelo: str, entrada: int, saida: int) -> float:
    return custo_para_orcamento(provedor, modelo, 0, entrada, saida, momento=MOMENTO_DE_PICO)


def _fontes_citadas(valor, achadas: set[str]) -> set[str]:
    if isinstance(valor, dict):
        if valor.get("fonte_id"):
            achadas.add(str(valor["fonte_id"]))
        for item in valor.values():
            _fontes_citadas(item, achadas)
    elif isinstance(valor, list):
        for item in valor:
            _fontes_citadas(item, achadas)
    return achadas


def _conta(n: int, um: str, varios: str) -> str:
    return f"{n} {um if n == 1 else varios}"


def _anexo_fora(titulo: str, motivo: str) -> str:
    qual = f"O documento anexado “{titulo}”" if titulo else "Um documento anexado"
    if motivo == "sem_trecho":
        return f"{qual} não entrou: a busca não achou nele nada sobre a pergunta."
    if motivo == "fora_da_base":
        return f"{qual} não está na base e não entrou."
    return (
        f"{qual} ainda não tinha sido lido e não entrou. Crie a análise de novo daqui a pouco para "
        "incluí-lo."
    )


SEM_NOTICIAS = {
    "nada": "A busca não achou notícias da última semana sobre o tema: a análise não considera "
    "fatos recentes que não estejam na base.",
    "sem_resposta": "Nenhuma notícia da última semana entrou, e nem todas as fontes de notícias "
    "responderam: pode haver fatos recentes que a análise não considera.",
}


def _limitacoes_da_base(dossie: Dossie) -> list[str]:
    saida = [_anexo_fora(*anexo) for anexo in dossie.anexos_fora]
    if not dossie.evidencia_suficiente:
        saida.append(
            "Análise exploratória: a busca não achou evidência suficiente (trechos relevantes de "
            "pelo menos duas fontes) para a pergunta; as conclusões se apoiam em poucas fontes."
        )
    if dossie.atores_sem_evidencia:
        saida.append(
            f"A base não menciona: {', '.join(dossie.atores_sem_evidencia)}. O que a análise diz "
            "sobre esses atores não tem apoio em fonte."
        )
    datas = sorted(i.data.date() for i in dossie.trechos + dossie.relacoes if i.data)
    fontes = len(dossie.fontes())
    periodo = ""
    if datas:
        publicadas = "publicada" if fontes == 1 else "publicadas"
        inicio, fim = f"{datas[0]:%d/%m/%Y}", f"{datas[-1]:%d/%m/%Y}"
        periodo = f", {publicadas} " + (f"em {fim}" if inicio == fim else f"entre {inicio} e {fim}")
    repetidas = sum(len(t.copias) for t in dossie.trechos)
    copias = ""
    if repetidas:
        copias = (
            f" {_conta(repetidas, 'matéria copiada', 'matérias copiadas')} por outros veículos "
            f"{'ficou' if repetidas == 1 else 'ficaram'} de fora da contagem."
        )
    saida.append(
        f"Base usada: {_conta(len(dossie.trechos), 'trecho', 'trechos')} e "
        f"{_conta(len(dossie.relacoes), 'relação', 'relações')} do grafo, de "
        f"{_conta(fontes, 'fonte', 'fontes')}{periodo}.{copias} O que não está na "
        "base não entrou."
    )
    if dossie.sem_noticias:
        saida.append(SEM_NOTICIAS[dossie.sem_noticias])
    return saida


# Vale para toda análise: entra por último, depois do que limita ESTA análise. A tela mostra os dois
# primeiros limites à vista e o resto na lista completa.
SEM_NUMERO = (
    "Plausibilidade, confiança e qualidade da evidência estão em palavras: a Iris não atribui "
    "probabilidade numérica a cenários."
)


# Reteste da Sabrina (R3): cada cenário precisa de argumento contra conferido (A3), distinto
# do que o sustenta; com menos de 2 itens citáveis isso é impossível, e nem se chama o modelo.
# Não dá para saber ANTES, sem ler o sentido dos trechos (o trabalho do modelo), se 2 ou mais
# itens têm material contrário: aí a análise ainda pode cair em `resposta_invalida`.
MINIMO_DE_ITENS_CITAVEIS = 2


class MotorProspectivo:
    def __init__(
        self, cliente: ClienteLLM, *, teto_usd: float = TETO_PADRAO_USD, rival: bool = False
    ) -> None:
        self.cliente = cliente
        self.teto_usd = teto_usd
        self.rival = rival
        self.etapas = ETAPAS | (ETAPAS_DO_RIVAL if rival else {})
        self.modelos = {e: modelo_efetivo(cliente.settings, t) for e, t in self.etapas.items()}

    # ------------------------------------------------------------------ estimativa

    def estimar(self, dossie: Dossie) -> Estimativa:
        sistema, usuario = prompts.mensagens_estrutura(dossie)
        e1 = estimar_mensagens(
            [{"role": "system", "content": sistema}, {"role": "user", "content": usuario}]
        )
        e2 = (
            estimar_mensagens(
                [
                    {"role": "system", "content": prompts.SISTEMA_CENARIOS},
                    {"role": "user", "content": usuario},
                ]
            )
            + PROVAVEL_ESTRUTURA
        )
        p = self.cliente.provedor.nome
        m1, m2 = self.modelos["estrutura"], self.modelos["cenarios"]
        provavel = _custo(p, m1, e1, PROVAVEL_ESTRUTURA) + _custo(p, m2, e2, PROVAVEL_CENARIOS)
        maximo = _custo(p, m1, e1, SAIDA_ESTRUTURA[0]) + _custo(p, m2, e2, SAIDA_CENARIOS[0])
        if self.rival:
            m3, m4 = self.modelos["rival"], self.modelos["comparacao"]
            # A comparação lê as duas leituras, não o dossiê.
            e4 = PROVAVEL_ESTRUTURA + PROVAVEL_RIVAL
            provavel += _custo(p, m3, e1, PROVAVEL_RIVAL) + _custo(p, m4, e4, PROVAVEL_COMPARACAO)
            maximo += _custo(p, m3, e1, SAIDA_RIVAL[0]) + _custo(p, m4, e4, SAIDA_COMPARACAO[0])
        return Estimativa(e1, e2, provavel, min(maximo, self.teto_usd))

    # ------------------------------------------------------------------ geração

    def _saida_que_cabe(self, etapa, entrada, saidas, chamadas) -> tuple[int, float]:
        """A maior saída que cabe no teto e no limite da tarefa, com o custo máximo da chamada."""
        limite = self.cliente.settings.llm_max_output_tokens_raciocinio
        if etapa in PENSAM:
            # Nenhuma cabe no limite da tarefa: segue com a menor, e o TokenGuard recusa.
            saidas = [s for s in saidas if s <= limite] or saidas[-1:]
        gasto = sum(c.custo_usd for c in chamadas)
        for saida in saidas:
            maximo = _custo(self.cliente.provedor.nome, self.modelos[etapa], entrada, saida)
            if gasto + maximo <= self.teto_usd:
                return saida, maximo
        raise OrcamentoExcedido(
            f"{etapa}: o custo máximo (US$ {gasto + maximo:.4f}) passaria do teto da análise "
            f"(US$ {self.teto_usd:.4f})."
        )

    def _etapa(self, etapa, sistema, usuario, saidas, interpretar, chamadas):
        modelo = self.modelos[etapa]
        entrada = estimar_mensagens(
            [{"role": "system", "content": sistema}, {"role": "user", "content": usuario}]
        )
        saida_maxima, maximo = self._saida_que_cabe(etapa, entrada, saidas, chamadas)
        ultimo_erro: ErroDeAnalise | None = None
        invalidas: list[str] = []
        for _ in range(TENTATIVAS):
            inicio = time.perf_counter()
            # Na nova tentativa, o modelo sabe por que a anterior foi recusada (a mensagem do erro
            # não traz texto de fonte nem da resposta).
            pedido = usuario
            if ultimo_erro is not None:
                # A nova tentativa também é paga: só acontece se o máximo dela ainda couber no teto.
                try:
                    saida_maxima, maximo = self._saida_que_cabe(etapa, entrada, saidas, chamadas)
                except OrcamentoExcedido:
                    logger.warning("%s: sem nova tentativa, passaria do teto da análise", etapa)
                    break
                pedido += f"\n\nA resposta anterior foi recusada: {ultimo_erro}. Corrija isso."
            try:
                resposta = self.cliente.completar(
                    pedido,
                    tarefa=self.etapas[etapa],
                    system=sistema,
                    max_tokens=saida_maxima,
                    json=True,
                    pensar=etapa in PENSAM,
                    versao_pipeline=f"{VERSAO_DO_MOTOR}/{etapa}",
                    validar=interpretar,
                )
                valido = True
            except ErroDeAnalise as erro:
                ultimo_erro, valido = erro, False
                resposta = getattr(erro, "resposta", None)
                if resposta is not None:
                    invalidas.append(resposta.texto)
                    if resposta.extras.get("cortada"):
                        ultimo_erro = ErroDeAnalise(
                            "ela passou do tamanho máximo e veio cortada; mantenha o formato e "
                            "escreva textos mais curtos"
                        )
            except LLMError as erro:
                if erro.pode_ter_cobrado:
                    duracao = (time.perf_counter() - inicio) * 1000
                    chamadas.append(
                        Chamada(
                            etapa, modelo, entrada, saida_maxima, 0, maximo, False, duracao, False
                        )
                    )
                raise
            duracao = (time.perf_counter() - inicio) * 1000
            if resposta is None:
                # Sem a resposta não há tokens reais: conta o máximo (preço de pico).
                chamadas.append(
                    Chamada(etapa, modelo, entrada, saida_maxima, 0, maximo, False, duracao, False)
                )
                continue
            custo = 0.0
            if not resposta.de_cache:
                custo = (
                    custo_para_orcamento(
                        getattr(resposta, "provedor", None) or self.cliente.provedor.nome,
                        resposta.modelo,
                        resposta.tokens_cache_acerto,
                        resposta.tokens_cache_falha,
                        resposta.tokens_saida or 0,
                    )
                    or 0.0
                )
            chamadas.append(
                Chamada(
                    etapa,
                    resposta.modelo,
                    resposta.tokens_entrada or 0,
                    resposta.tokens_saida or 0,
                    resposta.tokens_raciocinio,
                    custo,
                    resposta.de_cache,
                    duracao,
                    valido,
                )
            )
            if valido:
                return interpretar(resposta.texto)
        erro_final = ultimo_erro or ErroDeAnalise(f"{etapa}: sem resposta válida")
        erro_final.respostas_invalidas = invalidas  # type: ignore[attr-defined]
        raise erro_final

    def _segunda_leitura(self, dossie: Dossie, analise: AnaliseProspectiva, hoje, chamadas) -> None:
        """Preenche `leitura_rival`. Nunca levanta: a análise já está pronta e paga."""
        try:
            sistema, usuario = prompts.mensagens_rival(dossie, hoje=hoje)
            rival, descartes = self._etapa(
                "rival",
                sistema,
                usuario,
                SAIDA_RIVAL,
                lambda texto: interpretar_rival(texto, dossie),
                chamadas,
            )
        except Exception as erro:
            logger.warning("A segunda leitura não saiu (%s)", type(erro).__name__)
            motivo = (
                "o custo máximo passaria do teto da análise"
                if isinstance(erro, OrcamentoExcedido)
                else "a resposta não passou na conferência ou o provedor falhou"
            )
            analise.limitacoes.append(f"A segunda leitura, independente, não saiu: {motivo}.")
            return
        analise.leitura_rival = rival
        for k, n in descartes.items():
            analise.descartes[k] = analise.descartes.get(k, 0) + n
        try:
            sistema, usuario = prompts.mensagens_comparacao(analise, rival)
            analise.leitura_rival = self._etapa(
                "comparacao",
                sistema,
                usuario,
                SAIDA_COMPARACAO,
                lambda texto: interpretar_comparacao(texto, rival, analise.incertezas),
                chamadas,
            )
        except Exception as erro:
            logger.warning("A comparação das leituras não saiu (%s)", type(erro).__name__)
            analise.limitacoes.append(
                "A segunda leitura saiu, mas a comparação automática com a primeira, não."
            )

    def gerar(
        self,
        dossie: Dossie,
        *,
        id: uuid.UUID | None = None,
        hoje: datetime | None = None,
        ao_iniciar_etapa: Callable[[str], None] | None = None,
        noticias: Callable[[], tuple[list[NoticiaRecente], str]] | None = None,
    ) -> Geracao:
        """`ao_iniciar_etapa("estrutura" | "cenarios")` avisa o progresso (a conversa mostra as
        etapas); uma falha nele não derruba a geração. `noticias`, se vier, espera a busca que
        corre em paralelo e devolve o que ela achou (`noticias_recentes.buscar_para`)."""
        hoje = hoje or datetime.now(UTC)

        def avisar(etapa: str) -> None:
            if ao_iniciar_etapa is not None:
                try:
                    ao_iniciar_etapa(etapa)
                except Exception:
                    logger.warning("Aviso de etapa falhou (%s)", etapa)

        ident = id or uuid.uuid4()
        if dossie.vazio or dossie.relevantes < MINIMO_DE_ITENS_CITAVEIS:
            if dossie.vazio:
                sintese = (
                    "A base não tem evidência sobre esta pergunta: a busca não achou nenhum trecho "
                    "relevante nem relação do grafo. A Iris não monta cenários sem evidência."
                )
                motivo = (
                    "Nenhum trecho relevante e nenhuma relação do grafo para a pergunta e os "
                    "atores indicados."
                )
            else:
                sintese = (
                    "A base tem evidência de menos sobre esta pergunta: um único item citável não "
                    "sustenta cenários com argumento a favor e contra. A Iris não monta cenários "
                    "assim."
                )
                motivo = (
                    f"Só {dossie.relevantes} item citável (trecho ou relação); cada cenário "
                    "precisa de um argumento contra conferido, distinto do que o sustenta."
                )
            analise = AnaliseProspectiva(
                id=ident,
                delimitacao=dossie.delimitacao,
                estado="evidencia_insuficiente",
                evidencia_suficiente=False,
                sintese=sintese,
                limitacoes=[
                    motivo,
                    "Para analisar, acrescente à base documentos ou notícias sobre o tema e gere "
                    "a análise de novo.",
                ],
                gerada_em=hoje,
            )
            return Geracao(analise=analise)

        if noticias is not None:
            dossie.noticias, dossie.sem_noticias = noticias()
        chamadas: list[Chamada] = []
        try:
            avisar("estrutura")
            sistema, usuario = prompts.mensagens_estrutura(dossie, hoje=hoje)
            estrutura = self._etapa(
                "estrutura",
                sistema,
                usuario,
                SAIDA_ESTRUTURA,
                lambda texto: interpretar_estrutura(texto, dossie, hoje=hoje),
                chamadas,
            )
            avisar("cenarios")
            sistema, usuario = prompts.mensagens_cenarios(dossie, estrutura, hoje=hoje)
            cenarios = self._etapa(
                "cenarios",
                sistema,
                usuario,
                SAIDA_CENARIOS,
                lambda texto: interpretar_cenarios(texto, dossie, estrutura),
                chamadas,
            )
        except Exception as erro:
            # Quem chama registra o que já foi pago mesmo quando a análise não sai.
            erro.chamadas = list(chamadas)  # type: ignore[attr-defined]
            raise

        analise = AnaliseProspectiva(
            id=ident,
            delimitacao=dossie.delimitacao,
            estado="pronta",
            evidencia_suficiente=dossie.evidencia_suficiente,
            sintese=estrutura.sintese,
            problema=estrutura.problema,
            relevancia=estrutura.relevancia,
            conjuntura=estrutura.conjuntura,
            acontecimentos=estrutura.acontecimentos,
            atores=estrutura.atores,
            forcas=estrutura.forcas,
            influencias=estrutura.influencias,
            incertezas=estrutura.incertezas,
            posicoes=estrutura.posicoes,
            premissas_comuns=cenarios.premissas_comuns,
            sinais=cenarios.sinais,
            cenarios=cenarios.cenarios,
            limitacoes=[*_limitacoes_da_base(dossie), *cenarios.limitacoes, SEM_NUMERO],
            relacoes=cenarios.relacoes,
            leituras_teoricas=cenarios.leituras_teoricas,
            precedentes=cenarios.precedentes,
            opcoes=cenarios.opcoes,
            curinga=cenarios.curinga,
            descartes=dict(estrutura.descartes + cenarios.descartes),
            modelos=dict(self.modelos),
            gerada_em=hoje,
        )
        if self.rival:
            self._segunda_leitura(dossie, analise, hoje, chamadas)
        citadas = _fontes_citadas(analise.model_dump(mode="json"), set())
        analise.fontes = [f for f in dossie.fontes() if str(f.id) in citadas]
        analise.noticias_recentes = list(dossie.noticias)
        if textos_com_probabilidade(analise.model_dump(mode="json")):
            raise ErroDeAnalise("a análise montada ainda tem probabilidade em número")
        return Geracao(analise=analise, chamadas=chamadas)
