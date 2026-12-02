/**
 * A conversa da investigação (spec v3 §14): o único chat. Mostra a pergunta, a delimitação recolhida numa linha, o
 * trabalho da Iris pelo método (P1), o motor indisponível sem resultado inventado (P2), o resultado com os 3 futuros (P3)
 * e as perguntas seguintes, cujas referências [n] levam o painel até o item citado (P4). Um trecho selecionado no
 * painel vira citação acima do campo (P5). Usa o motor real (conversa/motor.ts).
 *
 * Modos: "pagina" (painel fechado: coluna de 720 centrada), "coluna" (ao lado do painel), "folha" (celular/tablet,
 * aberta) e "recolhida" (celular: só a última linha e o campo).
 */
import { CircleAlert, CirclePlus, Loader2, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { useNavigate } from "react-router";
import { PREVIA } from "../../../config/env";
import { METODO } from "../../../config/metodo";
import { ROTAS } from "../../../config/rotas";
import { useRascunhos } from "../../../hooks/useArmazenamentoLocal";
import type { CenarioId } from "../../../types/cenario";
import type { ContextoDoTurno, Conversa, Etapa, Turno } from "../../../types/conversa";
import type { ResultadoDeInvestigacao } from "../../../types/investigacao";
import { MarcaDaPlataforma } from "../../common/Marca";
import { BotaoTema } from "../../common/SeletorTema";
import { CaixaDePergunta } from "../../v3/CaixaDePergunta";
import { COR_CENARIO, LetraCenario } from "../../v3/primitivos";
import { ANO_ATUAL } from "../../research/consulta/delimitacao";
import { continuarConversa, iniciarChatDaInvestigacao, interromper, tentarDeNovo, useEtapas } from "../conversa/motor";
import { ROTULO_FOCO, useChatDaAnalise } from "./chatContexto";
import { cenarioDeReferencia, cenariosAlternativos, PARADAS, poloCurto } from "./prospectiva";
import { alvosDaResposta, respostaCompacta, sugestoesDaParada } from "./respostaDoChat";
import { CLASSE_CITADO, SeloCitado, useVisao, type Alvo } from "./visao";

export type ModoDaConversa = "pagina" | "coluna" | "folha" | "recolhida";
const HORA = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" });

// ------------------------------------------------------------------ peças

function AutorIris() {
  return (
    <p className="m-0 flex items-center gap-2 v3-corpo font-medium text-v3-texto">
      <MarcaDaPlataforma simbolo altura={20} />
      <span>Iris</span>
    </p>
  );
}
function MensagemIris({ children, ocupada }: { children: ReactNode; ocupada?: boolean }) {
  return (
    <li className="v3-entra flex flex-col gap-3" aria-busy={ocupada || undefined}>
      <AutorIris />
      <div className="flex flex-col gap-3 v3-corpo text-v3-texto">{children}</div>
    </li>
  );
}
function MensagemPessoa({ children, citacao }: { children: ReactNode; citacao?: ContextoDoTurno }) {
  return (
    <li className="v3-entra ml-auto flex max-w-[min(480px,85%)] flex-col gap-2 rounded-[20px] rounded-tr-[6px] border border-v3-linha-forte bg-v3-elevada px-4 py-3 v3-corpo text-v3-texto [overflow-wrap:anywhere]">
      {citacao && (
        <span className="border-l-2 border-v3-areia pl-2.5 v3-legenda text-v3-texto-2">
          <span className="block v3-rotulo text-v3-texto-3">{ROTULO_FOCO[citacao.tipo]}</span>“{citacao.rotulo}”
        </span>
      )}
      {children}
    </li>
  );
}

// ------------------------------------------------------------------ progresso pelo método (35:45)

type EstadoEtapa = "feita" | "andamento" | "aguardando" | "proxima" | "planejada" | "falhou";
const PALAVRA: Record<EstadoEtapa, string> = { feita: "feita", andamento: "em andamento", aguardando: "aguardando", proxima: "próxima fase", planejada: "planejada", falhou: "falhou" };

function Glifo({ e }: { e: EstadoEtapa }) {
  if (e === "feita") return <span aria-hidden="true" className="mt-1.5 inline-block size-2.5 shrink-0 rounded-full bg-v3-texto" />;
  if (e === "andamento") return <Loader2 size={16} aria-hidden="true" className="v3-gira mt-1 shrink-0 text-v3-acao" />;
  if (e === "falhou") return <X size={16} aria-hidden="true" className="mt-1 shrink-0 text-v3-texto-2" />;
  if (e === "aguardando") return <span aria-hidden="true" className="mt-1.5 inline-block size-2.5 shrink-0 rounded-full border border-v3-texto-3" />;
  return <span aria-hidden="true" className="mt-1.5 inline-block size-2.5 shrink-0 rounded-full border border-dashed border-v3-texto-3" />;
}

function ListaDeEtapas({ itens }: { itens: { titulo: string; achado: string; estado: EstadoEtapa }[] }) {
  return (
    <ul role="list" aria-label="Etapas do método prospectivo" aria-live="polite" className="m-0 flex list-none flex-col p-0">
      {itens.map((x) => (
        <li key={x.titulo} aria-current={x.estado === "andamento" ? "step" : undefined} className="flex gap-3 border-t border-v3-linha py-3">
          <Glifo e={x.estado} />
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="v3-corpo font-semibold text-v3-texto">{x.titulo}</span>
            <span className="v3-legenda text-v3-texto-2">{x.achado}</span>
          </span>
          <span className={`shrink-0 v3-dados ${x.estado === "andamento" ? "text-v3-acao" : "text-v3-texto-3"}`}>{PALAVRA[x.estado]}</span>
        </li>
      ))}
    </ul>
  );
}

/** As 5 etapas depois da pergunta, com o estado vindo do motor (etapas emitidas). Nunca porcentagem. */
export function etapasDoProgresso(etapas: Etapa[], r: ResultadoDeInvestigacao | null, falhou: boolean) {
  const ultima = etapas.at(-1);
  // onde o motor está: pergunta/evidências → 0, atores → 1, cenários → 3 (fatores e cenários saem juntos)
  const atual = ultima === "atores" ? 1 : ultima === "cenarios" ? 3 : 0;
  const nomes = [
    { titulo: "Evidências", andamento: "Buscando trechos na base, cada um ligado ao documento e à página.", feita: r ? `${r.evidencias.length} evidências de ${r.fontes.length} fontes, cada uma ligada à fonte.` : "Trechos reunidos, cada um ligado ao documento e à página." },
    { titulo: "Sistema e atores", andamento: "Extraindo atores e relações das fontes.", feita: r ? `${r.atores.length} atores e ${r.relacoes.length} relações, cada ligação com a evidência.` : "Atores e relações extraídos, cada ligação com a evidência." },
    { titulo: "Fatores de mudança", andamento: "Tendências pesadas e incertezas críticas.", feita: r ? `${r.variaveis.length} variáveis-chave e ${r.incertezas.length} incertezas críticas.` : "Tendências pesadas e incertezas críticas." },
    { titulo: "Cenários", andamento: "Saem da combinação de hipóteses sobre as incertezas críticas.", feita: "Um de referência e os alternativos." },
    { titulo: "Indicadores", andamento: "Sinais que reforçam ou enfraquecem cada futuro.", feita: "Sinais que reforçam ou enfraquecem cada futuro." },
  ];
  return nomes.map((n, i): { titulo: string; achado: string; estado: EstadoEtapa } => {
    const em = i === atual || (atual === 3 && i === 2 && !r);
    const estado: EstadoEtapa = i < atual && !(atual === 3 && i === 2 && !r) ? "feita" : em ? (falhou ? "falhou" : "andamento") : "aguardando";
    return { titulo: n.titulo, achado: estado === "feita" ? n.feita : estado === "falhou" ? "Parou aqui. O que já foi feito não se perdeu." : n.andamento, estado };
  });
}

function Progresso({ turno, r }: { turno: Turno; r: ResultadoDeInvestigacao | null }) {
  const { etapas } = useEtapas(turno.id);
  return (
    <MensagemIris ocupada>
      <p className="m-0">Começando pela análise. Mostro cada etapa do método prospectivo enquanto trabalho; você pode continuar conversando.</p>
      {PREVIA && <p className="m-0 v3-legenda text-v3-texto-3">Demonstração: na prévia, o progresso é encenado com o exemplo, sem motor.</p>}
      <ListaDeEtapas itens={etapasDoProgresso(etapas, r, false)} />
      <p className="m-0 flex flex-wrap items-center gap-x-4 gap-y-1">
        <button type="button" className="v3-botao v3-botao-fantasma v3-botao-pequeno" onClick={() => interromper(turno.id)}>
          Parar análise
        </button>
        <span className="v3-dados text-v3-texto-3">começou às {HORA.format(new Date(turno.criadoEm))} · a delimitação fica salva</span>
      </p>
    </MensagemIris>
  );
}

// ------------------------------------------------------------------ P2: o motor ainda não existe

function MotorIndisponivel({ conversa, aoVerExemplo }: { conversa: Conversa; aoVerExemplo: () => void }) {
  const { salvar } = useRascunhos();
  const [salvo, setSalvo] = useState<"" | "ok" | "falhou">("");
  const d = conversa.delimitacao;
  const itens = [
    { titulo: "Pergunta prospectiva", achado: "Feita agora, com horizonte, recorte e atores.", estado: "feita" as EstadoEtapa },
    ...METODO.slice(1).map((m) => ({ titulo: m.titulo, achado: m.texto, estado: (m.estado === "disponivel" ? "feita" : m.estado === "proxima" ? "proxima" : "planejada") as EstadoEtapa })),
  ];
  const guardar = () => {
    const { gravado } = salvar({
      pergunta: conversa.titulo,
      horizonte: conversa.horizonte ?? 5,
      horizonteDefinido: !!conversa.horizonte,
      ano: d?.ano,
      regioes: [],
      dimensoes: [],
      profundidade: "padrao",
      recorte: d?.recorte,
      atores: d?.atores,
      objetivo: d?.objetivo,
      respondidas: ["recorte", "atores", "horizonte", "objetivo"],
      etapa: 5,
    });
    setSalvo(gravado ? "ok" : "falhou");
  };
  return (
    <MensagemIris>
      <p className="m-0">O motor que faz a análise ainda não está ligado nesta versão, e eu não vou inventar um resultado.</p>
      <p className="m-0 text-v3-texto-2">Hoje a Iris faz a pergunta prospectiva e a delimitação. As outras etapas do método estão assim:</p>
      <ListaDeEtapas itens={itens} />
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="v3-botao v3-botao-primario" onClick={guardar} aria-disabled={salvo === "ok"}>
          <CirclePlus size={18} aria-hidden="true" />
          {salvo === "ok" ? "Rascunho salvo" : "Salvar como rascunho"}
        </button>
        <button type="button" className="v3-botao v3-botao-fantasma" onClick={aoVerExemplo}>
          Ver a análise de exemplo
        </button>
      </div>
      <p className="m-0 v3-legenda text-v3-texto-2" role="status">
        {salvo === "ok"
          ? "Rascunho salvo: ele está nos Recentes. Quando o motor estiver ligado, é só gerar de novo."
          : salvo === "falhou"
            ? "Não foi possível salvar o rascunho neste navegador."
            : "O rascunho guarda a pergunta e a delimitação. Quando o motor estiver ligado, é só gerar de novo."}
      </p>
    </MensagemIris>
  );
}

// ------------------------------------------------------------------ P3: resultado e cartões de futuro (35:130)

const FIO_ESQUERDO: Record<CenarioId, string> = { A: "border-l-v3-cenario-a", B: "border-l-v3-cenario-b", C: "border-l-v3-cenario-c" };

function CartaoDeFuturo({ r, id }: { r: ResultadoDeInvestigacao; id: CenarioId }) {
  const visao = useVisao();
  const c = r.cenarios.find((x) => x.id === id)!;
  const ref = cenarioDeReferencia(r)?.id === id;
  const n = visao?.destaque?.tipo === "cenario" && visao.destaque.id === id ? visao.destaque.n : null;
  return (
    <button
      type="button"
      role="link"
      onClick={() => visao?.abrirCenario(id)}
      aria-label={`Cenário ${id}, ${c.nome}: abrir na análise`}
      data-citado={n ?? undefined}
      className={`flex h-full flex-col gap-1.5 rounded-[8px] border border-v3-linha-forte border-l-[3px] bg-v3-superficie p-4 text-left hover:bg-v3-recuo ${FIO_ESQUERDO[id]} ${n ? CLASSE_CITADO : ""}`}
    >
      <span className="flex items-start justify-between gap-2">
        <span className="flex items-start gap-2">
          <LetraCenario id={id} tamanho={22} />
          <span className={`v3-rotulo ${COR_CENARIO[id].texto}`}>
            {c.arquetipo} · {ref ? "referência" : "alternativo"}
          </span>
        </span>
        {n && <SeloCitado n={n} />}
      </span>
      <span className="v3-corpo font-semibold text-v3-texto">{c.nome}</span>
      <span className="v3-legenda text-v3-texto-2">{ref ? c.ideia : `Rompe: ${c.ideia.charAt(0).toLowerCase()}${c.ideia.slice(1)}`}</span>
      {c.plausibilidade && <span className="v3-legenda font-medium text-v3-texto">Plausibilidade: {c.plausibilidade.nivel}</span>}
    </button>
  );
}

function Resultado({ r, prontos, demonstracao, lado, resumo }: { r: ResultadoDeInvestigacao; prontos: boolean; demonstracao: boolean; lado: boolean; resumo?: boolean }) {
  const visao = useVisao();
  const ordem = [cenarioDeReferencia(r), ...cenariosAlternativos(r)].filter(Boolean).map((c) => c!.id);
  return (
    <MensagemIris ocupada={!prontos}>
      <p className="m-0 v3-rotulo text-v3-texto-3">
        {resumo ? "Resumo da análise" : "Análise pronta"} · pelo método prospectivo{demonstracao ? " · demonstração" : ""}
      </p>
      <p className="m-0 v3-leitura">{r.conclusaoPrincipal?.texto ?? r.sintese}</p>
      {r.incertezas.length > 0 && (
        <ul aria-label="Incertezas críticas" className="m-0 flex list-none flex-col gap-1 p-0">
          {r.incertezas.map((i) => (
            <li key={i.id} className="flex flex-wrap items-baseline gap-x-2 v3-legenda text-v3-texto">
              <span aria-hidden="true" className="text-v3-atencao">≈</span>
              <span className="font-medium">{i.nome}</span>
              <span className="v3-dados text-v3-texto-3">
                {poloCurto(i.polos[0]).toLowerCase()} ↔ {poloCurto(i.polos[1]).toLowerCase()}
              </span>
            </li>
          ))}
        </ul>
      )}
      {prontos ? (
        <div className={`grid gap-2.5 ${lado ? "md:grid-cols-3" : ""}`}>
          {ordem.map((id) => (
            <CartaoDeFuturo key={id} r={r} id={id} />
          ))}
        </div>
      ) : (
        <p role="status" className="m-0 flex items-center gap-2 v3-legenda text-v3-texto-3">
          <Loader2 size={14} className="v3-gira" aria-hidden="true" />
          Gerando os cenários a partir das incertezas…
        </p>
      )}
      {prontos && (
        <p className="m-0 flex flex-wrap items-center gap-x-4 gap-y-2">
          {visao?.painelAberto ? (
            <button type="button" className="v3-botao v3-botao-secundario" aria-disabled="true">
              Aberta ao lado
            </button>
          ) : (
            <button type="button" className="v3-botao v3-botao-primario max-md:w-full" onClick={() => visao?.abrirPainel()}>
              <CirclePlus size={18} aria-hidden="true" />
              Abrir análise
            </button>
          )}
          <span className="v3-legenda text-v3-texto-3">Os cartões levam o painel até o cenário.</span>
        </p>
      )}
    </MensagemIris>
  );
}

// ------------------------------------------------------------------ perguntas seguintes (P4)

function Resposta({ turno, conversaId, r }: { turno: Turno; conversaId: string; r: ResultadoDeInvestigacao | null }) {
  const visao = useVisao();
  const { processando } = useEtapas(turno.id);
  const [todasRefs, setTodasRefs] = useState(false);
  const res = turno.resposta;
  const contexto = turno.contexto && (turno.contexto.tipo === "parada" || turno.contexto.tipo === "cenario") ? turno.contexto : null;
  const chip = contexto && <span className="w-fit rounded-full border border-v3-linha-forte px-2.5 py-0.5 v3-legenda text-v3-texto-2">Contexto: {contexto.rotulo}</span>;
  if (res.tipo === "processando" || processando)
    return (
      <MensagemIris ocupada>
        {chip}
        <p role="status" className="m-0 flex items-center gap-2 v3-legenda text-v3-texto-3">
          <Loader2 size={14} className="v3-gira" aria-hidden="true" />
          Consultando a análise…
        </p>
      </MensagemIris>
    );
  if (res.tipo === "erro")
    return (
      <MensagemIris>
        <p role="alert" className="m-0 flex items-start gap-2">
          <CircleAlert size={16} className="mt-1 shrink-0 text-v3-erro" aria-hidden="true" />
          {res.mensagem} A pergunta ficou guardada.
        </p>
        <button type="button" className="w-fit v3-link v3-legenda" onClick={() => tentarDeNovo(conversaId, turno.id)}>
          Tentar de novo
        </button>
      </MensagemIris>
    );
  if (res.tipo !== "complemento" || !r)
    return (
      <MensagemIris>
        {chip}
        <p className="m-0">
          {res.tipo === "indisponivel"
            ? "A conversa com a Iris ainda não está ligada no servidor: esta pergunta não foi processada. Ela ficou guardada neste navegador."
            : "A análise desta investigação está ao lado."}
        </p>
      </MensagemIris>
    );
  const opcoes = { cenario: turno.contexto?.cenario as CenarioId | undefined, foco: turno.contexto };
  const corpo = respostaCompacta(r, res.intencao, opcoes);
  const alvos = alvosDaResposta(r, res.intencao, opcoes);
  const numeros = new Map<string, number>();
  const lista: (Alvo & { n: number })[] = [];
  for (const a of alvos) {
    if (!a) continue;
    const k = `${a.tipo}:${a.id}`;
    if (!numeros.has(k)) {
      numeros.set(k, lista.length + 1);
      lista.push({ ...a, n: lista.length + 1 });
    }
  }
  const link = (a: Alvo & { n: number }) => (
    <button key={a.n} type="button" onClick={() => visao?.destacar(a, a.n)} className="v3-link" aria-label={`Referência ${a.n}: ${a.rotulo}. Mostrar na análise`}>
      [{a.n}]
    </button>
  );
  return (
    <MensagemIris>
      {chip}
      <p className="m-0">{corpo.abertura}</p>
      {corpo.linhas.length > 0 && (
        <ul className="m-0 flex list-disc flex-col gap-1 pl-5 marker:text-v3-texto-3">
          {corpo.linhas.map((l, i) => {
            const a = alvos[i];
            const ref = a ? lista.find((x) => x.tipo === a.tipo && x.id === a.id) : undefined;
            return (
              <li key={l}>
                {l} {ref && link(ref)}
              </li>
            );
          })}
        </ul>
      )}
      {corpo.nota && <p className="m-0 v3-legenda text-v3-texto-3">{corpo.nota}</p>}
      {res.demonstracao && <p className="m-0 v3-legenda text-v3-texto-3">Demonstração: resposta montada com os campos desta análise, sem modelo de linguagem.</p>}
      {lista.length > 0 && (
        <div className="flex flex-col gap-1">
          <p className="m-0 v3-rotulo text-v3-texto-3">Referências</p>
          {(todasRefs ? lista : lista.slice(0, 4)).map((a) => (
            <button key={a.n} type="button" onClick={() => visao?.destacar(a, a.n)} className="w-fit text-left v3-legenda text-v3-acao hover:underline">
              [{a.n}] {a.rotulo}
            </button>
          ))}
          {lista.length > 4 && (
            <button type="button" aria-expanded={todasRefs} onClick={() => setTodasRefs((v) => !v)} className="w-fit v3-legenda text-v3-texto-3 hover:underline">
              {todasRefs ? "Menos referências" : `Mais ${lista.length - 4} referências`}
            </button>
          )}
          <p className="m-0 v3-legenda text-v3-texto-3">{visao?.painelAberto ? "Destacado na análise." : "Clicar numa referência abre a análise já no item citado."}</p>
        </div>
      )}
    </MensagemIris>
  );
}

// ------------------------------------------------------------------ a conversa

export function ConversaDaInvestigacao({
  conversa,
  r,
  modo,
  aoVerExemplo,
  exemplo,
  campoRef,
  aoAbrirFolha,
  aoRecolher,
}: {
  conversa?: Conversa;
  r: ResultadoDeInvestigacao | null;
  modo: ModoDaConversa;
  aoVerExemplo: () => void;
  exemplo: boolean;
  campoRef?: RefObject<HTMLTextAreaElement | null>;
  aoAbrirFolha?: () => void;
  aoRecolher?: () => void;
}) {
  const visao = useVisao();
  const navegar = useNavigate();
  const { foco, limpar } = useChatDaAnalise();
  const { salvar, rascunhos } = useRascunhos();
  const [texto, setTexto] = useState("");
  // estado não desenhado (anotar para a Sofia): a delimitação mudou num rascunho da mesma pergunta depois desta análise
  const d0 = conversa?.delimitacao;
  const rascunhoMaisNovo =
    conversa && conversa.canal !== "analise"
      ? rascunhos.find(
          (x) =>
            x.pergunta === conversa.titulo &&
            x.atualizadoEm > conversa.criadaEm &&
            ((x.recorte ?? "") !== (d0?.recorte ?? "") || (x.ano ?? null) !== (d0?.ano ?? null) || (x.atores ?? []).join("|") !== (d0?.atores ?? []).join("|") || (x.objetivo ?? "") !== (d0?.objetivo ?? "")),
        )
      : undefined;
  const [verDelimitacao, setVerDelimitacao] = useState(false);
  const proprio = useRef<HTMLTextAreaElement>(null);
  const campo = campoRef ?? proprio;
  const lista = useRef<HTMLOListElement>(null);
  const daAnalise = conversa?.canal === "analise";
  const primeiro = conversa && !daAnalise ? conversa.turnos[0] : undefined;
  const seguintes = conversa ? (daAnalise ? conversa.turnos : conversa.turnos.slice(1)) : [];
  const { processando, etapas } = useEtapas(primeiro?.id ?? "");
  const ultimo = conversa?.turnos.at(-1);
  const ocupada = useEtapas(ultimo?.id ?? "").processando;
  // as etapas de quando a análise parou (para mostrar onde falhou)
  const etapasDaFalha = useRef<Etapa[]>([]);
  if (processando && etapas.length) etapasDaFalha.current = etapas;

  // pergunta nova: a conversa desce até o fim
  useEffect(() => {
    const el = lista.current;
    if (!el) return;
    const alvo = modo === "pagina" ? null : el.closest("[data-rolagem]");
    if (alvo) alvo.scrollTop = alvo.scrollHeight;
    else el.lastElementChild?.scrollIntoView?.({ block: "end" });
  }, [conversa?.turnos.length, ultimo?.resposta.tipo, modo]);

  // resposta nova com referências: o painel vai até a primeira (spec §14.4, 3)
  const vistos = useRef(new Set(conversa?.turnos.map((t) => `${t.id}:${t.resposta.tipo}`) ?? []));
  useEffect(() => {
    if (!ultimo || !r || !visao || ultimo.resposta.tipo !== "complemento") return;
    const chave = `${ultimo.id}:complemento`;
    if (vistos.current.has(chave)) return;
    vistos.current.add(chave);
    const a = alvosDaResposta(r, ultimo.resposta.intencao, { cenario: ultimo.contexto?.cenario as CenarioId | undefined }).find(Boolean);
    if (a && visao.painelAberto) visao.destacar(a, 1);
  }, [ultimo, r, visao]);

  const nomeDaParada = visao?.cenario && r ? `Cenário ${visao.cenario}` : PARADAS.find((p) => p.id === visao?.parada)?.nome ?? "Entender";
  const enviar = () => {
    const p = texto.trim();
    if (!p || ocupada) return;
    const base: ContextoDoTurno = visao?.cenario
      ? { tipo: "cenario", rotulo: nomeDaParada, cenario: visao.cenario }
      : { tipo: "parada", rotulo: nomeDaParada };
    const ctx: ContextoDoTurno = foco && foco.tipo !== "parada" && foco.tipo !== "cenario" ? { tipo: foco.tipo, rotulo: foco.rotulo, cenario: (foco.cenario ?? base.cenario) as ContextoDoTurno["cenario"] } : base;
    if (conversa) continuarConversa(conversa.id, p, ctx);
    else if (r) iniciarChatDaInvestigacao(r.id, p, ctx);
    setTexto("");
    limpar();
  };

  const ajustarDeNovo = () => {
    if (!conversa) return;
    const d = conversa.delimitacao;
    const { rascunho } = salvar({
      pergunta: conversa.titulo,
      horizonte: conversa.horizonte ?? 5,
      horizonteDefinido: !!conversa.horizonte,
      ano: d?.ano,
      regioes: [],
      dimensoes: [],
      profundidade: "padrao",
      recorte: d?.recorte,
      atores: d?.atores,
      objetivo: d?.objetivo,
      respondidas: ["recorte", "atores", "horizonte", "objetivo"],
      etapa: 5,
    });
    navegar(ROTAS.rascunho(rascunho.id));
  };

  const placeholder = processando
    ? "Pergunte enquanto a análise roda…"
    : !r
      ? "Escreva uma mensagem…"
      : visao?.cenario
        ? `Pergunte sobre o cenário ${visao.cenario}…`
        : visao?.parada === "futuros"
          ? "Pergunte sobre os futuros…"
          : "Pergunte sobre a análise…";
  const sugestoes = r && !processando ? sugestoesDaParada(r, visao?.parada ?? "entender", visao?.cenario ?? null) : [];
  const citacao = foco && foco.tipo !== "parada" && foco.tipo !== "cenario" ? foco : null;

  const caixa = (
    <div className="flex flex-col gap-2">
      {citacao && (
        <div className="flex items-start gap-2 rounded-[4px] border-l-[3px] border-v3-texto-3 bg-v3-recuo py-2 pr-1 pl-3">
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="v3-rotulo text-v3-texto-3">
              {ROTULO_FOCO[citacao.tipo]} · {nomeDaParada}
            </span>
            <span className="line-clamp-2 v3-legenda text-v3-texto">“{citacao.rotulo}”</span>
          </span>
          <button type="button" onClick={limpar} aria-label="Tirar a citação" className="grid size-11 shrink-0 place-items-center rounded-[4px] text-v3-texto-2 hover:bg-v3-elevada">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}
      <CaixaDePergunta
        campoRef={campo}
        valor={texto}
        aoMudar={setTexto}
        aoEnviar={() => {
          enviar();
          if (modo === "recolhida") aoAbrirFolha?.();
        }}
        rotulo="Pergunta para a Iris"
        placeholder={placeholder}
      />
    </div>
  );

  // celular, folha recolhida: puxador, a última linha e o campo
  if (modo === "recolhida") {
    const ultimaLinha = ultimo ? (ultimo.resposta.tipo === "processando" ? "A Iris está respondendo…" : ultimo.pergunta) : "Pergunte sobre a análise.";
    return (
      <div className="flex flex-col gap-2">
        <button type="button" onClick={aoAbrirFolha} aria-expanded={false} aria-label="Abrir a conversa" className="flex min-h-11 w-full flex-col items-center gap-1">
          <span aria-hidden="true" className="h-1 w-10 rounded-full bg-v3-linha-campo" />
          <span className="flex w-full items-baseline gap-2 text-left">
            <span className="shrink-0 v3-rotulo text-v3-texto-3">Conversa</span>
            <span className="truncate v3-legenda text-v3-texto-2">{ultimaLinha}</span>
          </span>
        </button>
        {caixa}
      </div>
    );
  }

  const conteudo = (
    <ol ref={lista} role="log" aria-label="Conversa com a Iris" aria-live="polite" className="m-0 flex list-none flex-col gap-7 p-0">
      {primeiro && <MensagemPessoa>{primeiro.pergunta}</MensagemPessoa>}
      {conversa && !daAnalise && (conversa.delimitacao || conversa.horizonte) && (
        <li className="flex flex-col gap-2 rounded-[4px] border border-v3-linha bg-v3-superficie px-3 py-2">
          <p className="m-0 flex items-center gap-3">
            <span className="shrink-0 v3-rotulo text-v3-texto-3">Delimitação</span>
            <span className="min-w-0 flex-1 truncate v3-legenda text-v3-texto">
              {[conversa.delimitacao?.recorte, conversa.delimitacao?.ano ? `${ANO_ATUAL + 1}–${conversa.delimitacao.ano}` : conversa.horizonte ? `${ANO_ATUAL + 1}–${ANO_ATUAL + conversa.horizonte}` : null, conversa.delimitacao?.atores?.join(", ")]
                .filter(Boolean)
                .join(" · ")}
            </span>
            <button type="button" onClick={() => setVerDelimitacao((v) => !v)} aria-expanded={verDelimitacao} className="shrink-0 v3-link v3-legenda">
              {verDelimitacao ? "Fechar" : "Ver"}
            </button>
          </p>
          {verDelimitacao && (
            <div className="flex flex-col gap-1 v3-legenda text-v3-texto-2">
              <span>Recorte: {conversa.delimitacao?.recorte ?? "—"}</span>
              <span>Atores: {conversa.delimitacao?.atores?.join(", ") || "—"}</span>
              <span>Horizonte: {conversa.delimitacao?.ano ?? (conversa.horizonte ? ANO_ATUAL + conversa.horizonte : "—")}</span>
              <span>Objetivo: {conversa.delimitacao?.objetivo || "—"}</span>
              <button type="button" onClick={ajustarDeNovo} className="w-fit v3-link">
                Ajustar e gerar de novo
              </button>
              <span className="text-v3-texto-3">A análise desta conversa continua como foi feita; o ajuste vira um rascunho novo.</span>
            </div>
          )}
        </li>
      )}

      {rascunhoMaisNovo && (
        <li role="note" className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[4px] border-l-[3px] border-v3-atencao bg-v3-atencao-suave px-3 py-2 v3-legenda text-v3-texto">
          <span>Análise desatualizada: a delimitação desta pergunta mudou depois dela.</span>
          <button type="button" onClick={() => navegar(ROTAS.rascunho(rascunhoMaisNovo.id))} className="v3-link">
            Ver a delimitação nova e gerar de novo
          </button>
        </li>
      )}
      {primeiro &&
        (processando || primeiro.resposta.tipo === "processando" ? (
          <Progresso turno={primeiro} r={primeiro.resposta.tipo === "analise" ? r : null} />
        ) : primeiro.resposta.tipo === "indisponivel" ? (
          <MotorIndisponivel conversa={conversa!} aoVerExemplo={aoVerExemplo} />
        ) : primeiro.resposta.tipo === "erro" ? (
          <MensagemIris>
            <p role="alert" className="m-0">
              A análise parou antes de terminar: {primeiro.resposta.mensagem}
            </p>
            {etapasDaFalha.current.length > 0 && <ListaDeEtapas itens={etapasDoProgresso(etapasDaFalha.current, null, true)} />}
            <button type="button" className="v3-botao v3-botao-secundario v3-botao-pequeno w-fit" onClick={() => tentarDeNovo(conversa!.id, primeiro.id)}>
              Tentar de novo
            </button>
          </MensagemIris>
        ) : primeiro.resposta.tipo === "analise" && r ? (
          <Resultado r={r} prontos={primeiro.resposta.cenarios === "prontos"} demonstracao={primeiro.resposta.demonstracao} lado={modo === "pagina"} />
        ) : null)}

      {(daAnalise || !conversa) && r && <Resultado r={r} prontos demonstracao={PREVIA} lado={modo === "pagina"} resumo />}
      {exemplo && r && (
        <MensagemIris>
          <p className="m-0">Abri ao lado a análise de exemplo da prévia, para você ver como fica. Ela não responde à sua pergunta.</p>
        </MensagemIris>
      )}

      {seguintes.map((t) => (
        <li key={t.id} className="flex flex-col gap-7">
          <ol className="m-0 flex list-none flex-col gap-7 p-0">
            <MensagemPessoa citacao={t.contexto && t.contexto.tipo !== "parada" && t.contexto.tipo !== "cenario" ? t.contexto : undefined}>{t.pergunta}</MensagemPessoa>
            <Resposta turno={t} conversaId={conversa!.id} r={r} />
          </ol>
        </li>
      ))}
    </ol>
  );

  const rodape = (
    <div className="flex flex-col gap-3">
      {sugestoes.length > 0 && (
        <div className={`flex flex-col gap-2 ${modo === "pagina" ? "max-md:hidden" : ""}`}>
          <p className="m-0 v3-rotulo text-v3-texto-3">
            Sugestões para {visao?.cenario ? `o cenário ${visao.cenario}` : (PARADAS.find((p) => p.id === visao?.parada)?.nome ?? "Entender").toLowerCase()}
          </p>
          <div role="group" aria-label="Sugestões de perguntas" className="flex flex-wrap gap-2">
            {sugestoes.map((s) => (
              <button key={s} type="button" className="v3-pilula min-h-11" disabled={ocupada} onClick={() => setTexto(s)}>
                {s}
              </button>
            ))}
          </div>
        </div>
      )}
      {caixa}
    </div>
  );

  if (modo === "pagina")
    return (
      <div className="mx-auto flex min-h-[calc(100dvh-var(--altura-topo,64px)-5rem)] w-full max-w-[720px] flex-col">
        <h1 className="sr-only">{r?.pergunta ?? conversa?.titulo ?? "Conversa"}</h1>
        <div className="pt-4 pb-8">{conteudo}</div>
        <div className="sticky bottom-0 z-10 mt-auto bg-v3-fundo pt-2" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
          {rodape}
        </div>
      </div>
    );

  return (
    <div className="flex h-full min-h-0 flex-col bg-v3-fundo">
      {modo === "coluna" ? (
        <div className="flex h-14 shrink-0 items-center justify-between gap-2 px-5">
          <h2 className="m-0 v3-corpo text-v3-texto-2">Conversa</h2>
          <BotaoTema />
        </div>
      ) : (
        <div className="relative flex min-h-11 shrink-0 items-center justify-between gap-2 px-4 pt-2">
          <span aria-hidden="true" className="mx-auto h-1 w-10 rounded-full bg-v3-linha-campo" />
          <h2 className="absolute left-4 m-0 v3-corpo text-v3-texto-2">Conversa</h2>
          <button type="button" onClick={aoRecolher} className="absolute right-3 min-h-11 v3-link v3-legenda">
            Recolher
          </button>
        </div>
      )}
      <div data-rolagem className="min-h-0 flex-1 overflow-y-auto px-5 pt-4 pb-6">
        {conteudo}
      </div>
      <div className="shrink-0 px-4 pt-2" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
        {rodape}
      </div>
    </div>
  );
}
