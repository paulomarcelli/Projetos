/**
 * Chat contextual da investigação (spec v3 §5 "Mensagem do chat", Figma 11:1335): painel lateral de 360 px,
 * recolhível; em telas menores que 1280 abre por cima (com véu), e no celular é uma folha de baixo (75% da altura).
 *
 * Usa o motor real da conversa (conversa/motor.ts → services/conversa.ts): a primeira pergunta abre uma conversa ligada
 * a esta investigação, com o contexto em que foi feita (parada, cenário ou elemento escolhido). Sem o motor no servidor,
 * a resposta diz isso. Na prévia, a demonstração monta a resposta com os campos da própria análise, marcada como tal.
 * A Iris responde curto; "Aprofundar" abre o resto do que a análise tem sobre o assunto.
 */
import { AlertTriangle, ArrowUp, Loader2, RotateCcw, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import type { ResultadoDeInvestigacao } from "../../../types/investigacao";
import type { CenarioId } from "../../../types/cenario";
import type { ContextoDoTurno, Turno } from "../../../types/conversa";
import { useMidia } from "../../../hooks/useMidia";
import { usePrenderFoco } from "../../../hooks/usePrenderFoco";
import { chat, useInterface } from "../../../store/interface";
import { useConversas } from "../conversa/historico";
import { continuarConversa, iniciarChatDaInvestigacao, tentarDeNovo, useEtapas } from "../conversa/motor";
import { useResultado } from "../investigacao/contexto";
import { COR_CENARIO } from "../../v3/primitivos";
import { ROTULO_FOCO, useChatDaAnalise, type FocoDoChat } from "./chatContexto";
import { respostaCompacta, sugestoesDoContexto } from "./respostaDoChat";
import { numerosDasFontes } from "./prospectiva";

function ChipContexto({ c, prefixo = "" }: { c: ContextoDoTurno | FocoDoChat; prefixo?: string }) {
  const cor = c.cenario ? `${COR_CENARIO[c.cenario as CenarioId].borda} ${COR_CENARIO[c.cenario as CenarioId].texto}` : "border-v3-linha-forte text-v3-texto-2";
  return (
    <span className={`inline-flex max-w-full items-center truncate rounded-full border px-2 py-px v3-legenda ${cor}`}>
      {prefixo}
      {c.tipo === "parada" || c.tipo === "cenario" ? c.rotulo : `${ROTULO_FOCO[c.tipo]}: ${c.rotulo}`}
    </span>
  );
}

function RespostaDaIris({ r, conversaId, turno }: { r: ResultadoDeInvestigacao; conversaId: string; turno: Turno }) {
  const { ix } = useResultado();
  const { processando, etapas } = useEtapas(turno.id);
  const [fundo, setFundo] = useState(false);
  const [refsAbertas, setRefsAbertas] = useState(false);
  const res = turno.resposta;
  const cabeca = (
    <p className="m-0 flex flex-wrap items-center gap-2">
      <span className="v3-rotulo text-v3-texto-2">Iris</span>
      {turno.contexto && <ChipContexto c={turno.contexto} prefixo="Contexto: " />}
    </p>
  );
  if (res.tipo === "processando" || processando)
    return (
      <div className="flex flex-col gap-2" aria-busy="true">
        {cabeca}
        <p className="m-0 flex items-center gap-2 v3-legenda text-v3-texto-3">
          <Loader2 size={14} className="v3-gira" aria-hidden="true" />
          {etapas.length ? `Consultando ${etapas.at(-1) === "evidencias" ? "as evidências" : "a análise"}…` : "Processando…"}
        </p>
      </div>
    );
  if (res.tipo === "erro")
    return (
      <div role="alert" className="flex flex-col gap-2">
        {cabeca}
        <p className="m-0 flex items-start gap-2 v3-corpo text-v3-texto">
          <AlertTriangle size={16} className="mt-1 shrink-0 text-v3-erro" aria-hidden="true" />
          {res.mensagem} A pergunta ficou guardada.
        </p>
        <button type="button" className="inline-flex w-fit items-center gap-1.5 v3-link v3-legenda" onClick={() => tentarDeNovo(conversaId, turno.id)}>
          <RotateCcw size={14} aria-hidden="true" />
          Tentar de novo
        </button>
      </div>
    );
  if (res.tipo === "indisponivel")
    return (
      <div className="flex flex-col gap-2">
        {cabeca}
        <p className="m-0 v3-corpo text-v3-texto">
          A conversa com a Iris ainda não está ligada no servidor: esta pergunta não foi processada. Ela ficou guardada neste navegador, no histórico desta investigação.
        </p>
      </div>
    );
  if (res.tipo === "analise")
    return (
      <div className="flex flex-col gap-2">
        {cabeca}
        <p className="m-0 v3-corpo text-v3-texto">A análise desta investigação está aberta ao lado.</p>
      </div>
    );
  const cenario = turno.contexto?.cenario;
  const corpo = respostaCompacta(r, res.intencao, { cenario, foco: turno.contexto });
  const linhas = fundo ? corpo.linhas : corpo.linhas.slice(0, 3);
  const refs = numerosDasFontes(ix, corpo.evidencias);
  return (
    <div className="flex flex-col gap-2.5">
      {cabeca}
      <div className="flex flex-col gap-1.5 v3-corpo text-v3-texto">
        <p className="m-0">{corpo.abertura}</p>
        {linhas.length > 0 && (
          <ul className="m-0 flex list-disc flex-col gap-1 pl-5 marker:text-v3-texto-3">
            {linhas.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        )}
        {corpo.nota && <p className="m-0 v3-legenda text-v3-texto-3">{corpo.nota}</p>}
        {res.demonstracao && <p className="m-0 v3-legenda text-v3-texto-3">Demonstração: resposta montada com os campos desta análise, sem modelo de linguagem.</p>}
      </div>
      {refs.length > 0 && (
        <div className="flex flex-col gap-1 border-t border-v3-linha pt-2">
          <p className="m-0 v3-rotulo text-v3-texto-3">Referências usadas</p>
          {(refsAbertas ? refs : refs.slice(0, 2)).map(({ n, fonte }) => (
            <p key={fonte.id} className="m-0 v3-legenda text-v3-acao">
              [{n}] {fonte.titulo}
            </p>
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-4 v3-legenda">
        {corpo.linhas.length > 3 && (
          <button type="button" className="v3-link" aria-expanded={fundo} onClick={() => setFundo((v) => !v)}>
            {fundo ? "Resumir" : "Aprofundar"}
          </button>
        )}
        {refs.length > 2 && (
          <button type="button" className="v3-link" aria-expanded={refsAbertas} onClick={() => setRefsAbertas((v) => !v)}>
            {refsAbertas ? "Menos evidências" : "Ver evidências"}
          </button>
        )}
      </div>
    </div>
  );
}

function Conteudo({ aoFechar, sobreposto }: { aoFechar: () => void; sobreposto: boolean }) {
  const { r } = useResultado();
  const { base, foco, limpar } = useChatDaAnalise();
  const conversas = useConversas();
  const conversa = useMemo(() => conversas.find((c) => c.canal === "analise" && c.investigacaoId === r.id), [conversas, r.id]);
  const [texto, setTexto] = useState("");
  const lista = useRef<HTMLDivElement>(null);
  const contexto: FocoDoChat | null = foco ?? base;
  const ultimo = conversa?.turnos.at(-1);
  const { processando } = useEtapas(ultimo?.id ?? "");
  const ref = usePrenderFoco<HTMLElement>(true, aoFechar, { prender: sobreposto });

  useEffect(() => {
    lista.current?.scrollTo?.({ top: lista.current.scrollHeight });
  }, [conversa?.turnos.length, ultimo?.resposta.tipo]);

  const enviar = (pergunta: string) => {
    const p = pergunta.trim();
    if (!p || processando) return;
    const ctx: ContextoDoTurno | undefined = contexto ? { tipo: contexto.tipo, rotulo: contexto.rotulo, cenario: contexto.cenario ?? base?.cenario } : undefined;
    if (conversa) continuarConversa(conversa.id, p, ctx);
    else iniciarChatDaInvestigacao(r.id, p, ctx);
    setTexto("");
  };
  const aoEnviar = (e: FormEvent) => {
    e.preventDefault();
    enviar(texto);
  };
  const sugestoes = sugestoesDoContexto(contexto);

  return (
    <aside
      ref={ref}
      id="chat-contextual"
      aria-label="Chat da investigação"
      tabIndex={-1}
      className="flex h-full min-h-0 flex-col bg-v3-superficie outline-none"
    >
      <div className="flex items-start gap-3 border-b border-v3-linha px-5 py-4">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 className="m-0 v3-corpo font-semibold text-v3-texto">Chat da investigação</h2>
          <p className="m-0 truncate v3-legenda text-v3-texto-3" title={r.pergunta}>
            {r.pergunta}
          </p>
        </div>
        <button type="button" onClick={aoFechar} aria-label="Fechar o chat" className="grid size-9 shrink-0 place-items-center rounded-[10px] text-v3-texto-2 hover:bg-v3-recuo max-md:size-11">
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      {contexto && (
        <div className="flex flex-wrap items-center gap-2 px-5 pt-3">
          <span className="v3-legenda text-v3-texto-3">Responde com base em:</span>
          <ChipContexto c={contexto} />
          {foco && (
            <button type="button" onClick={limpar} aria-label="Limpar o elemento escolhido" className="grid size-6 place-items-center rounded-full text-v3-texto-3 hover:bg-v3-recuo">
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
      )}
      <div ref={lista} aria-live="polite" className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5">
        {!conversa?.turnos.length && (
          <p className="m-0 v3-legenda text-v3-texto-3">
            Pergunte sobre esta investigação. A Iris responde com base na parte que você está lendo; clique num ator, sinal ou fator, ou selecione um trecho, para perguntar sobre ele.
          </p>
        )}
        {conversa?.turnos.map((t) => (
          <div key={t.id} className="flex flex-col gap-4">
            <div className="ml-auto max-w-[85%] rounded-[14px] bg-v3-recuo px-3.5 py-2.5 v3-corpo text-v3-texto">{t.pergunta}</div>
            <RespostaDaIris r={r} conversaId={conversa.id} turno={t} />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-2 px-5 pb-3">
        <p className="m-0 v3-rotulo text-v3-texto-3">Sugestões</p>
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {sugestoes.map((s) => (
            <li key={s}>
              <button type="button" disabled={processando} onClick={() => enviar(s)} className="v3-pilula text-left">
                {s}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <form onSubmit={aoEnviar} className="border-t border-v3-linha p-4" style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}>
        <div className="flex flex-col gap-2.5 rounded-[14px] border border-v3-linha-campo bg-v3-elevada p-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-v3-foco">
          <label htmlFor="pergunta-chat" className="sr-only">
            Pergunta para a Iris
          </label>
          <textarea
            id="pergunta-chat"
            data-foco-inicial
            rows={2}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                enviar(texto);
              }
            }}
            placeholder={contexto?.tipo === "cenario" || contexto?.cenario ? "Pergunte sobre este cenário…" : "Pergunte sobre esta investigação…"}
            className="w-full resize-none bg-transparent v3-corpo text-v3-texto outline-none placeholder:text-v3-texto-3"
          />
          <div className="flex items-center gap-2">
            <span className="flex-1 v3-legenda text-v3-texto-3">Respostas curtas · peça mais profundidade</span>
            <button
              type="submit"
              aria-label="Enviar pergunta"
              disabled={!texto.trim() || processando}
              className="grid size-9 place-items-center rounded-[10px] bg-v3-primario text-v3-sobre-primario disabled:opacity-45"
            >
              {processando ? <Loader2 size={18} className="v3-gira" aria-hidden="true" /> : <ArrowUp size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </form>
    </aside>
  );
}

/** O painel em si; a página monta e a barra superior abre e fecha (store/interface). */
export function ChatContextual() {
  const { chatAberto } = useInterface();
  const largo = useMidia("(min-width: 1280px)");
  const celular = !useMidia("(min-width: 768px)");
  if (!chatAberto) return null;
  if (largo)
    return (
      <div className="v3-entra-direita fixed right-0 bottom-0 z-20 w-[360px] border-l border-v3-linha print:hidden" style={{ top: "var(--altura-topo, 64px)" }}>
        <Conteudo aoFechar={chat.fechar} sobreposto={false} />
      </div>
    );
  return (
    <div className="fixed inset-0 z-40 print:hidden" role="dialog" aria-modal="true" aria-label="Chat da investigação">
      <button type="button" tabIndex={-1} aria-label="Fechar o chat" className="v3-veu absolute inset-0 cursor-default" onClick={chat.fechar} />
      <div
        className={
          celular
            ? "v3-entra-baixo absolute inset-x-0 bottom-0 h-[75dvh] overflow-hidden rounded-t-[8px] border-t border-v3-linha shadow-v3-elevada"
            : "v3-entra-direita absolute top-0 right-0 bottom-0 w-[min(360px,100vw)] border-l border-v3-linha shadow-v3-elevada"
        }
      >
        <Conteudo aoFechar={chat.fechar} sobreposto />
      </div>
    </div>
  );
}

