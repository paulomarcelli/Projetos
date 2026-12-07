/**
 * A conversa da investigação (spec v3 §14): o único chat. Mostra a pergunta, a delimitação recolhida numa linha, o
 * trabalho da Iris pelo método (P1), o motor indisponível sem resultado inventado (P2), o resultado com os 3 futuros (P3)
 * e as perguntas seguintes, cujas referências [n] levam o painel até o item citado (P4). Um trecho selecionado no
 * painel vira citação acima do campo (P5). Usa o motor real (conversa/motor.ts).
 *
 * Modos (direção v4, §18): "pagina" (sem análise na tela: coluna de 720 centrada), "coluna" (à DIREITA da análise, no
 * desktop) e "aba" (celular e tablet: a aba Conversa da área de trabalho, em tela cheia, com o campo preso embaixo).
 * Os chips de sugestão ENVIAM a pergunta direto (sem editor): a mensagem enviada e o "Consultando a análise…" aparecem na
 * conversa, e o campo continua livre.
 */
import { CircleAlert, CirclePlus, Loader2, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { useNavigate } from "react-router";
import { PREVIA } from "../../../config/env";
import { METODO } from "../../../config/metodo";
import { ROTAS } from "../../../config/rotas";
import { useRascunhos } from "../../../hooks/useArmazenamentoLocal";
import type { CenarioId } from "../../../types/cenario";
import type { AfirmacaoDaResposta, ContextoDoTurno, Conversa, Etapa, Turno } from "../../../types/conversa";
import type { ResultadoDeInvestigacao } from "../../../types/investigacao";
import { MarcaDaPlataforma } from "../../common/Marca";
import { BotaoTema } from "../../common/SeletorTema";
import { CaixaDePergunta } from "../../v3/CaixaDePergunta";
import { ChipEpistemico, COR_CENARIO, LetraCenario } from "../../v3/primitivos";
import { VerEvidencia } from "./pecas";
import { EstadoDaAnalise } from "./EstadoDaAnalise";
import type { EstadoDaInvestigacao } from "../investigacao/hooks/useInvestigacao";
import { ANO_ATUAL, textoDoHorizonte } from "../../research/consulta/delimitacao";
import { continuarConversa, iniciarChatDaInvestigacao, interromper, tentarDeNovo, useEtapas } from "../conversa/motor";
import { ROTULO_FOCO, useChatDaAnalise } from "./chatContexto";
import { cenarioDeReferencia, cenariosAlternativos, PARADAS, poloCurto } from "./prospectiva";
import { CriandoAnalise } from "./CriandoAnalise";
import { etapasDoProgresso, ListaDeEtapas, PilulaPensando, type EstadoEtapa } from "./progresso";
import { alvosDaResposta, respostaCompacta } from "./respostaDoChat";
import { CLASSE_CITADO, SeloCitado, useVisao, type Alvo } from "./visao";
import { TEXTO_AVISO_DE_IA } from "./avisoDeIA";

export type ModoDaConversa = "pagina" | "coluna" | "aba";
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
    <li className="v3-entra ml-auto flex max-w-[min(480px,85%)] flex-col gap-2 rounded-[20px] rounded-br-[6px] bg-v3-recuo px-4 py-3 v3-corpo text-v3-texto [overflow-wrap:anywhere]">
      {citacao && (
        <span className="border-l-2 border-v3-areia pl-2.5 v3-legenda text-v3-texto-2">
          <span className="block v3-rotulo text-v3-texto-3">{ROTULO_FOCO[citacao.tipo]}</span>“{citacao.rotulo}”
        </span>
      )}
      {children}
    </li>
  );
}

// ------------------------------------------------------------------ progresso pelo método (progresso.tsx)

export { etapasDoProgresso };

function Progresso({ turno, r }: { turno: Turno; r: ResultadoDeInvestigacao | null }) {
  const { etapas } = useEtapas(turno.id);
  return (
    <MensagemIris ocupada>
      <p className="m-0">Começando pela análise. Mostro cada etapa do método prospectivo enquanto trabalho; quando ficar pronta, ela abre sozinha. Você pode continuar conversando.</p>
      {PREVIA && <p className="m-0 v3-legenda text-v3-texto-3">Demonstração: na prévia, o progresso é encenado com o exemplo, sem motor.</p>}
      <PilulaPensando itens={etapasDoProgresso(etapas, r, false)} />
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


function CartaoDeFuturo({ r, id, compacto = false }: { r: ResultadoDeInvestigacao; id: CenarioId; compacto?: boolean }) {
  const visao = useVisao();
  const c = r.cenarios.find((x) => x.id === id)!;
  const refDoDado = cenarioDeReferencia(r);
  const ref = refDoDado?.id === id;
  const n = visao?.destaque?.tipo === "cenario" && visao.destaque.id === id ? visao.destaque.n : null;
  // Com a análise aberta ao lado, o cartão vira uma linha (letra, nome, arquétipo): o painel já mostra o resto.
  if (compacto)
    return (
      <button
        type="button"
        role="link"
        onClick={() => visao?.abrirCenario(id)}
        aria-label={`Cenário ${id}, ${c.nome}: abrir na análise`}
        data-citado={n ?? undefined}
        className={`flex min-h-11 w-full items-center gap-2.5 rounded-[10px] px-2 py-1.5 text-left hover:bg-v3-recuo ${n ? CLASSE_CITADO : ""}`}
      >
        <LetraCenario id={id} tamanho={22} />
        <span className="min-w-0 flex-1 truncate v3-corpo font-medium text-v3-texto">{c.nome}</span>
        <span className="shrink-0 v3-legenda text-v3-texto-3">{c.arquetipo}</span>
        {n && <SeloCitado n={n} />}
      </button>
    );
  return (
    <button
      type="button"
      role="link"
      onClick={() => visao?.abrirCenario(id)}
      aria-label={`Cenário ${id}, ${c.nome}: abrir na análise`}
      data-citado={n ?? undefined}
      className={`hz-cartao-futuro flex h-full flex-col gap-1.5 p-4 text-left ${n ? CLASSE_CITADO : ""}`}
    >
      <span className="flex items-start justify-between gap-2">
        <span className="flex items-start gap-2">
          <LetraCenario id={id} tamanho={22} />
          <span className={`v3-rotulo ${COR_CENARIO[id].texto}`}>
            {c.arquetipo} · {ref ? "referência" : refDoDado ? "alternativo" : "cenário"}
          </span>
        </span>
        {n && <SeloCitado n={n} />}
      </span>
      <span className="v3-corpo font-semibold text-v3-texto">{c.nome}</span>
      <span className="v3-legenda text-v3-texto-2">{ref || !refDoDado ? c.ideia : `Rompe: ${c.ideia.charAt(0).toLowerCase()}${c.ideia.slice(1)}`}</span>
      {c.plausibilidade && <span className="v3-legenda font-medium text-v3-texto">Plausibilidade: {c.plausibilidade.nivel}</span>}
    </button>
  );
}

function Resultado({ r, prontos, demonstracao, lado, resumo }: { r: ResultadoDeInvestigacao; prontos: boolean; demonstracao: boolean; lado: boolean; resumo?: boolean }) {
  const visao = useVisao();
  const ordem = [cenarioDeReferencia(r), ...cenariosAlternativos(r)].filter(Boolean).map((c) => c!.id);
  // FutuRI Lab (04/12/2026): com a análise à vista ao lado, a mensagem não repete o painel — fica a conclusão e uma
  // linha por cenário. Sem o painel (celular na aba Conversa, painel fechado), a mensagem continua completa.
  const aoLado = !!visao?.painelAberto;
  return (
    <MensagemIris ocupada={!prontos}>
      <p className="m-0 v3-rotulo text-v3-texto-3">
        {resumo ? "Resumo da análise" : "Análise pronta"} · pelo método prospectivo{demonstracao ? " · demonstração" : ""}
      </p>
      <p className="m-0 v3-leitura">{r.conclusaoPrincipal?.texto ?? r.sintese}</p>
      {r.incertezas.length > 0 && !aoLado && (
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
        aoLado ? (
          <div className="-mx-2 flex flex-col">
            {ordem.map((id) => (
              <CartaoDeFuturo key={id} r={r} id={id} compacto />
            ))}
          </div>
        ) : (
          <div className={`grid gap-2.5 ${lado ? "md:grid-cols-3" : ""}`}>
            {ordem.map((id) => (
              <CartaoDeFuturo key={id} r={r} id={id} />
            ))}
          </div>
        )
      ) : (
        <p role="status" className="m-0 flex items-center gap-2 v3-legenda text-v3-texto-3">
          <Loader2 size={14} className="v3-gira" aria-hidden="true" />
          Gerando os cenários a partir das incertezas…
        </p>
      )}
      {prontos && (
        <p className="m-0 flex flex-wrap items-center gap-x-4 gap-y-2">
          {visao?.painelAberto ? (
            // v4: o estado "já está aberta" é um rótulo quieto com a seta para o painel, não um botão desligado
            <button type="button" className="inline-flex min-h-9 cursor-default items-center gap-1.5 rounded-full bg-v3-acao-suave px-3 v3-legenda font-medium text-v3-acao" aria-disabled="true">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-v3-acao" />
              Aberta ao lado
            </button>
          ) : (
            <button type="button" className="v3-botao v3-botao-primario max-md:w-full" onClick={() => visao?.abrirPainel()}>
              <CirclePlus size={18} aria-hidden="true" />
              Abrir análise
            </button>
          )}
          {!aoLado && <span className="v3-legenda text-v3-texto-3">Os cartões levam o painel até o cenário.</span>}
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
  // resposta do servidor (Fase 5): afirmação por afirmação, cada uma com o tipo e a fonte
  if (res.afirmacoes)
    return (
      <MensagemIris>
        {chip}
        <RespostaComAfirmacoes afirmacoes={res.afirmacoes} />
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

// ------------------------------------------------------------------ afirmações (POST /conversation/ask, Figma página 08)

/**
 * A resposta do servidor, afirmação por afirmação: o chip diz o tipo, "Ver fonte e trecho" abre a evidência sem sair
 * do lugar. Quando a base não sustenta nada (só limitações, ou nenhuma afirmação), a Iris diz isso numa frase neutra:
 * não é erro, é até onde as fontes vão.
 */
export function RespostaComAfirmacoes({ afirmacoes }: { afirmacoes: AfirmacaoDaResposta[] }) {
  const soLimitacao = afirmacoes.every((a) => a.tipo === "limitacao");
  const itens = afirmacoes.map((a, i) => <ItemDeAfirmacao key={`${i}-${a.texto}`} a={a} />);
  if (!soLimitacao)
    return (
      <ul aria-label="Afirmações da resposta" className="m-0 flex list-none flex-col gap-4 p-0">
        {itens}
      </ul>
    );
  return (
    <>
      <p className="m-0">A base desta análise não sustenta uma resposta a esta pergunta.</p>
      {itens.length > 0 && (
        <ul aria-label="Limites da base" className="m-0 flex list-none flex-col gap-4 rounded-[10px] bg-v3-recuo p-4">
          {itens}
        </ul>
      )}
      <p className="m-0 v3-legenda text-v3-texto-3">A pergunta vai além das fontes reunidas nesta análise, e a Iris não preenche a lacuna com suposições.</p>
    </>
  );
}

function ItemDeAfirmacao({ a }: { a: AfirmacaoDaResposta }) {
  return (
    <li className="flex flex-col items-start gap-1.5" data-afirmacao={a.tipo}>
      <ChipEpistemico tipo={a.tipo} />
      <p className={`m-0 ${a.tipo === "limitacao" ? "text-v3-texto-2" : ""}`}>{a.texto}</p>
      {a.evidencias.length > 0 ? (
        <div className="flex w-full flex-wrap items-center">
          <VerEvidencia evidencias={a.evidencias} rotulo="Ver fonte e trecho" />
        </div>
      ) : (
        <p className="m-0 v3-legenda text-v3-texto-3">{a.tipo === "limitacao" ? "A base não tem fonte para este ponto." : "Sem fonte ligada"}</p>
      )}
    </li>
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
  textoGuardado,
  carga,
}: {
  conversa?: Conversa;
  /** A análise do servidor ainda não abriu (carregando, gerando, não encontrada, falha, erro). */
  carga?: Exclude<EstadoDaInvestigacao, { tipo: "pronto" }>;
  r: ResultadoDeInvestigacao | null;
  modo: ModoDaConversa;
  aoVerExemplo: () => void;
  exemplo: boolean;
  campoRef?: RefObject<HTMLTextAreaElement | null>;
  /** O texto do campo guardado fora daqui: a visão é remontada quando a análise fica pronta, e o que a pessoa digitou não pode sumir. */
  textoGuardado?: [string, (v: string) => void];
}) {
  const visao = useVisao();
  const navegar = useNavigate();
  const { foco, limpar } = useChatDaAnalise();
  const { salvar, rascunhos } = useRascunhos();
  const local = useState("");
  const [texto, setTexto] = textoGuardado ?? local;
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
  const enviar = (dado?: string) => {
    const p = (dado ?? texto).trim();
    if (!p || ocupada) return;
    const base: ContextoDoTurno = visao?.cenario
      ? { tipo: "cenario", rotulo: nomeDaParada, cenario: visao.cenario }
      : { tipo: "parada", rotulo: nomeDaParada };
    const ctx: ContextoDoTurno = foco && foco.tipo !== "parada" && foco.tipo !== "cenario" ? { tipo: foco.tipo, rotulo: foco.rotulo, cenario: (foco.cenario ?? base.cenario) as ContextoDoTurno["cenario"] } : base;
    if (conversa) continuarConversa(conversa.id, p, ctx);
    else if (r) iniciarChatDaInvestigacao(r.id, p, ctx);
    if (dado === undefined) setTexto("");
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
  const citacao = foco && foco.tipo !== "parada" && foco.tipo !== "cenario" ? foco : null;

  const caixa = (
    <div className="flex flex-col gap-2">
      {citacao && (
        <div className="flex items-start gap-2 rounded-[10px] border-l-[3px] border-v3-texto-3 bg-v3-recuo py-2 pr-1 pl-3">
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="v3-rotulo text-v3-texto-3">
              {ROTULO_FOCO[citacao.tipo]} · {nomeDaParada}
            </span>
            <span className="line-clamp-2 v3-legenda text-v3-texto">“{citacao.rotulo}”</span>
          </span>
          <button type="button" onClick={limpar} aria-label="Tirar a citação" className="grid size-11 shrink-0 place-items-center rounded-[10px] text-v3-texto-2 hover:bg-v3-elevada">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}
      <CaixaDePergunta
        campoRef={campo}
        valor={texto}
        aoMudar={setTexto}
        aoEnviar={() => enviar()}
        rotulo="Pergunta para a Iris"
        placeholder={placeholder}
        ocupado={ocupada || processando}
      />
    </div>
  );

  const conteudo = (
    <ol ref={lista} role="log" aria-label="Conversa com a Iris" aria-live="polite" className="m-0 flex list-none flex-col gap-7 p-0">
      {primeiro && <MensagemPessoa>{primeiro.pergunta}</MensagemPessoa>}
      {conversa && !daAnalise && (conversa.delimitacao || conversa.horizonte) && (
        <li className="flex flex-col gap-2 rounded-[10px] border border-v3-linha bg-v3-superficie px-3 py-2">
          <p className="m-0 flex items-center gap-3">
            <span className="shrink-0 v3-rotulo text-v3-texto-3">Delimitação</span>
            <span className="min-w-0 flex-1 truncate v3-legenda text-v3-texto">
              {[conversa.delimitacao?.recorte, conversa.delimitacao?.ano ? textoDoHorizonte(conversa.delimitacao) : conversa.horizonte ? `${ANO_ATUAL + 1}–${ANO_ATUAL + conversa.horizonte}` : null, conversa.delimitacao?.atores?.join(", ")]
                .filter(Boolean)
                .join(" · ")}
            </span>
            <button type="button" onClick={() => setVerDelimitacao((v) => !v)} aria-expanded={verDelimitacao} className="shrink-0 v3-link v3-legenda">
              {verDelimitacao ? "Fechar" : "Ver"}
            </button>
          </p>
          {verDelimitacao && (
            <div className="flex flex-col gap-1 v3-legenda text-v3-texto-2">
              <span>Região: {conversa.delimitacao?.recorte ?? "—"}</span>
              <span>Atores: {conversa.delimitacao?.atores?.join(", ") || "—"}</span>
              <span>Horizonte: {(conversa.delimitacao?.ano ? textoDoHorizonte(conversa.delimitacao) : null) ?? (conversa.horizonte ? ANO_ATUAL + conversa.horizonte : "—")}</span>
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
        <li role="note" className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[10px] border-l-[3px] border-v3-atencao bg-v3-atencao-suave px-3 py-2 v3-legenda text-v3-texto">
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
        ) : primeiro.resposta.tipo === "analise" && carga ? (
          <MensagemIris ocupada={carga.tipo === "carregando" || carga.tipo === "gerando"}>
            <EstadoDaAnalise estado={carga} compacto />
          </MensagemIris>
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
    <div className="flex flex-col gap-2">
      {caixa}
      <p className="m-0 text-center v3-legenda text-v3-texto-3">{TEXTO_AVISO_DE_IA}</p>
    </div>
  );

  // criando a análise (antes de qualquer outra pergunta): a tela "pensando" (CriandoAnalise)
  const criando = !!primeiro && !daAnalise && seguintes.length === 0 && (processando || primeiro.resposta.tipo === "processando");
  const telaCriando = primeiro && criando && <CriandoAnalise pergunta={primeiro.pergunta} etapas={etapas} aoInterromper={() => interromper(primeiro.id)} texto={texto} aoMudarTexto={setTexto} />;

  if (modo === "pagina" && telaCriando)
    return (
      <div className="mx-auto flex h-[calc(100dvh-var(--altura-topo,64px)-5rem)] w-full max-w-[720px] flex-col pt-4" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
        <h1 className="sr-only">{primeiro.pergunta}</h1>
        {telaCriando}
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
    <div className={`flex h-full min-h-0 flex-col ${modo === "coluna" ? "bg-v3-superficie" : "bg-v3-fundo"}`}>
      {modo === "coluna" && (
        <div className="flex min-h-14 shrink-0 items-center justify-between gap-2 border-b border-v3-linha px-4">
          <h2 className="m-0 flex items-center gap-2 v3-legenda font-semibold text-v3-texto">
            <MarcaDaPlataforma simbolo altura={18} />
            Conversa com a Iris
          </h2>
          <BotaoTema />
        </div>
      )}
      {telaCriando ? (
        <div className="flex min-h-0 flex-1 flex-col px-3 pt-5 sm:px-4" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
          {modo === "aba" && <h2 className="sr-only">Conversa com a Iris</h2>}
          {telaCriando}
        </div>
      ) : (
        <>
          <div data-rolagem className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-5 pb-6 sm:px-5">
            {modo === "aba" && <h2 className="sr-only">Conversa com a Iris</h2>}
            {conteudo}
          </div>
          <div className={`shrink-0 px-3 pt-2 sm:px-4 ${modo === "coluna" ? "bg-v3-superficie" : "bg-v3-fundo"}`} style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
            {rodape}
          </div>
        </>
      )}
    </div>
  );
}
