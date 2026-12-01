/**
 * Nova investigação conversacional (Figma 8:233): a Iris faz até cinco perguntas curtas, uma por vez (questão,
 * recorte, atores, horizonte, objetivo). Atores e objetivo podem ser pulados. À direita, o resumo se monta e cada
 * campo pode ser editado. Cada resposta grava um rascunho neste navegador. "Gerar análise" só com questão, recorte e
 * horizonte: abre a conversa com a Iris pelo motor real (conversa/motor.ts), levando o que foi delimitado.
 */
import { CirclePlus, Plus, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { ROTAS } from "../../../config/rotas";
import { useRascunhos, type Horizonte, type Rascunho } from "../../../hooks/useArmazenamentoLocal";
import { iniciarConversa } from "../../analysis/conversa/motor";
import { HORIZONTES, nomeDoHorizonte } from "../../analysis/conversa/CampoDePergunta";

type Campo = "questao" | "recorte" | "atores" | "horizonte" | "objetivo";
interface Respostas {
  questao: string;
  recorte: string;
  atores: string[];
  horizonte: Horizonte | null;
  objetivo: string;
}

const ETAPAS: { id: Campo; nome: string; pergunta: (r: Respostas) => string; opcional?: boolean; ajuda: string }[] = [
  {
    id: "questao",
    nome: "Questão central",
    pergunta: () => "Que futuro internacional você quer investigar?",
    ajuda: "Uma pergunta sobre o futuro: quem age, o que pode mudar e sobre o que tem efeito. Ex.: “Como X pode evoluir até 2030?”",
  },
  { id: "recorte", nome: "Recorte geográfico", pergunta: () => "Qual é o recorte geográfico? Um país, uma região, o mundo?", ajuda: "Escreva o recorte ou escolha uma opção." },
  {
    id: "atores",
    nome: "Atores",
    pergunta: () => "Quem deve entrar como ator principal? Países, organizações ou grupos.",
    opcional: true,
    ajuda: "Escreva um ator e tecle Enter; repita para outros.",
  },
  { id: "horizonte", nome: "Horizonte temporal", pergunta: () => "Até quando olhar para o futuro?", ajuda: "O horizonte define até onde os cenários vão: curto demais repete o presente, longo demais vira especulação." },
  { id: "objetivo", nome: "Objetivo", pergunta: () => "Para que serve esta investigação?", opcional: true, ajuda: "Ajuda a Iris a escolher o que destacar." },
];
const RECORTES = ["Global", "Brasil", "América do Sul", "Brasil e América do Sul"];
const OBJETIVOS = ["Entender o problema", "Comparar futuros possíveis", "Apoiar uma decisão", "Trabalho acadêmico"];
const ANO = new Date().getFullYear();

function valorDe(c: Campo, r: Respostas): string {
  if (c === "atores") return r.atores.join(", ");
  if (c === "horizonte") return r.horizonte ? `${nomeDoHorizonte(r.horizonte)} (até ${ANO + r.horizonte})` : "";
  return r[c];
}

function deRascunho(x: Rascunho | undefined): { r: Respostas; etapa: number } {
  if (!x) return { r: { questao: "", recorte: "", atores: [], horizonte: null, objetivo: "" }, etapa: 0 };
  return {
    r: { questao: x.pergunta, recorte: x.recorte ?? "", atores: x.atores ?? [], horizonte: x.horizonteDefinido === false ? null : x.horizonte, objetivo: x.objetivo ?? "" },
    etapa: Math.min(x.etapa ?? 1, 4),
  };
}

export function NovaInvestigacaoConversacional({ rascunhoId, perguntaInicial = "" }: { rascunhoId?: string | null; perguntaInicial?: string }) {
  const navegar = useNavigate();
  const { rascunhos, salvar, remover } = useRascunhos();
  const inicial = useMemo(() => deRascunho(rascunhos.find((x) => x.id === rascunhoId)), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [resp, setResp] = useState<Respostas>(inicial.r);
  const [etapa, setEtapa] = useState(inicial.etapa);
  const [historico, setHistorico] = useState<Campo[]>(() => ETAPAS.slice(0, inicial.etapa).map((e) => e.id));
  const [texto, setTexto] = useState(inicial.etapa === 0 ? perguntaInicial : "");
  const [erro, setErro] = useState("");
  const [idRascunho, setIdRascunho] = useState<string | undefined>(rascunhoId ?? undefined);
  const [salvo, setSalvo] = useState<"" | "ok" | "falhou">("");
  const campo = useRef<HTMLTextAreaElement>(null);
  const atual = ETAPAS[etapa];
  const pronta = !!resp.questao && !!resp.recorte && !!resp.horizonte;
  // Lembrete (não bloqueia): a pergunta prospectiva fala do futuro.
  const semFuturo = !!resp.questao && !/(pode|poderia|poderá|será|seria|evolu|futur|até 20|cenári|próxim|tend|caso|se )/i.test(resp.questao);
  const perguntaProspectiva = resp.questao
    ? [resp.questao.replace(/\?\s*$/, ""), resp.recorte && `(recorte: ${resp.recorte.toLowerCase()})`, resp.horizonte && `até ${ANO + resp.horizonte}`].filter(Boolean).join(" ") + "?"
    : "";
  const concluida = etapa >= ETAPAS.length;

  useEffect(() => {
    campo.current?.focus({ preventScroll: true });
  }, [etapa]);

  const gravar = (r: Respostas, proxima: number) => {
    if (!r.questao) return;
    const { rascunho, gravado } = salvar({
      id: idRascunho,
      pergunta: r.questao,
      horizonte: r.horizonte ?? 5,
      horizonteDefinido: !!r.horizonte,
      regioes: [],
      dimensoes: [],
      profundidade: "padrao",
      recorte: r.recorte || undefined,
      atores: r.atores.length ? r.atores : undefined,
      objetivo: r.objetivo || undefined,
      etapa: proxima,
    });
    setIdRascunho(rascunho.id);
    setSalvo(gravado ? "ok" : "falhou");
  };

  const avancar = (r: Respostas) => {
    // a próxima é a primeira etapa ainda não respondida (depois de editar um campo, volta para o que falta)
    const falta = ETAPAS.findIndex((e, i) => i > etapa && e.id !== atual.id && !historico.includes(e.id));
    const proxima = falta >= 0 ? falta : ETAPAS.length;
    setResp(r);
    setHistorico((h) => (h.includes(atual.id) ? h : [...h, atual.id]));
    gravar(r, proxima);
    setEtapa(proxima);
    setTexto("");
    setErro("");
  };

  const responder = (e?: FormEvent) => {
    e?.preventDefault();
    if (!atual) return;
    const t = texto.trim();
    if (atual.id === "questao") {
      if (t.length < 12) return setErro("Escreva a pergunta com pelo menos 12 caracteres: quem age, o que muda e sobre o quê.");
      return avancar({ ...resp, questao: t.slice(0, 600) });
    }
    if (atual.id === "recorte") {
      if (!t) return setErro("Escreva o recorte ou escolha uma opção.");
      return avancar({ ...resp, recorte: t.slice(0, 160) });
    }
    if (atual.id === "atores") {
      if (t) return adicionarAtor();
      return avancar(resp);
    }
    if (atual.id === "horizonte") return resp.horizonte ? avancar(resp) : setErro("Escolha um horizonte.");
    if (atual.id === "objetivo") return avancar({ ...resp, objetivo: (t || resp.objetivo).slice(0, 200) });
  };

  const adicionarAtor = () => {
    const novos = texto
      .split(",")
      .map((x) => x.trim())
      .filter((x) => x && !resp.atores.includes(x));
    if (novos.length) setResp((r) => ({ ...r, atores: [...r.atores, ...novos].slice(0, 12) }));
    setTexto("");
  };

  const pular = () => avancar(atual.id === "atores" ? resp : { ...resp, objetivo: "" });

  const editar = (c: Campo) => {
    const i = ETAPAS.findIndex((e) => e.id === c);
    setEtapa(i);
    setTexto(c === "questao" || c === "recorte" || c === "objetivo" ? resp[c] : "");
    setErro("");
  };

  const gerar = () => {
    if (!pronta || !resp.horizonte) return;
    const id = iniciarConversa(resp.questao, resp.horizonte, { recorte: resp.recorte, atores: resp.atores.length ? resp.atores : undefined, objetivo: resp.objetivo || undefined });
    if (idRascunho) remover(idRascunho);
    navegar(ROTAS.conversa(id));
  };

  const progresso = Math.min(etapa, ETAPAS.length);
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="flex min-w-0 flex-col gap-6">
        <header className="flex flex-col gap-3">
          <p className="m-0 v3-rotulo text-v3-texto-3" aria-live="polite">
            {concluida ? "Tudo pronto" : `Etapa ${etapa + 1} de ${ETAPAS.length} · ${atual.nome}`}
          </p>
          <h1 className="m-0 v3-titulo text-v3-texto">Vamos delimitar a investigação</h1>
          <div className="grid grid-cols-5 gap-1.5" aria-hidden="true">
            {ETAPAS.map((e, i) => (
              <span key={e.id} className={`h-[3px] rounded-[1px] ${i < progresso ? "bg-v3-texto" : i === progresso ? "bg-v3-acao" : "bg-v3-areia"}`} />
            ))}
          </div>
        </header>

        <ol aria-label="Conversa com a Iris" className="m-0 flex list-none flex-col gap-5 p-0">
          {ETAPAS.map((e, i) =>
            historico.includes(e.id) && i !== etapa ? (
              <li key={e.id} className="flex flex-col gap-3">
                <p className="m-0 v3-corpo text-v3-texto">
                  <span className="mr-2 v3-rotulo text-v3-texto-2">Iris</span>
                  <span className="mr-2 v3-legenda text-v3-texto-3">{e.nome}</span>
                  <br />
                  {e.pergunta(resp)}
                </p>
                <p className="m-0 ml-auto max-w-[85%] rounded-[8px] bg-v3-recuo px-3.5 py-2.5 v3-corpo text-v3-texto">{valorDe(e.id, resp) || <span className="text-v3-texto-3">Pulado</span>}</p>
              </li>
            ) : null,
          )}
        </ol>

        {!concluida ? (
          <form onSubmit={responder} className="flex flex-col gap-3" aria-labelledby="pergunta-da-iris">
            <p id="pergunta-da-iris" className="m-0 v3-corpo text-v3-texto">
              <span className="mr-2 v3-rotulo text-v3-texto-2">Iris</span>
              <span className="v3-legenda text-v3-texto-3">{atual.nome}</span>
              <br />
              {atual.pergunta(resp)}
            </p>
            {atual.id === "recorte" && (
              <div className="flex flex-wrap gap-2">
                {RECORTES.map((x) => (
                  <button key={x} type="button" className="v3-pilula" onClick={() => avancar({ ...resp, recorte: x })}>
                    {x}
                  </button>
                ))}
              </div>
            )}
            {atual.id === "atores" && resp.atores.length > 0 && (
              <ul className="m-0 flex list-none flex-wrap gap-2 p-0" aria-label="Atores escolhidos">
                {resp.atores.map((a) => (
                  <li key={a} className="inline-flex items-center gap-1 rounded-full border border-v3-acao bg-v3-acao-suave py-1 pr-1.5 pl-3 v3-legenda text-v3-texto">
                    {a}
                    <button type="button" aria-label={`Tirar ${a}`} onClick={() => setResp((r) => ({ ...r, atores: r.atores.filter((x) => x !== a) }))} className="grid size-6 place-items-center rounded-full hover:bg-v3-recuo">
                      <X size={14} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {atual.id === "horizonte" ? (
              <div role="radiogroup" aria-label="Horizonte" className="flex flex-wrap gap-2">
                {HORIZONTES.map((h) => (
                  <button key={h} type="button" role="radio" aria-checked={resp.horizonte === h} className="v3-pilula" onClick={() => setResp((r) => ({ ...r, horizonte: h }))}>
                    {nomeDoHorizonte(h)} · até {ANO + h}
                  </button>
                ))}
              </div>
            ) : atual.id === "objetivo" ? (
              <div className="flex flex-wrap gap-2">
                {OBJETIVOS.map((x) => (
                  <button key={x} type="button" className="v3-pilula" onClick={() => avancar({ ...resp, objetivo: x })}>
                    {x}
                  </button>
                ))}
              </div>
            ) : null}
            <div className="flex flex-col gap-3 rounded-[8px] border border-v3-acao bg-v3-elevada p-3.5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-v3-foco">
              {atual.id !== "horizonte" && (
                <>
                  <label htmlFor="resposta-nova" className="sr-only">
                    {atual.nome}
                  </label>
                  <textarea
                    id="resposta-nova"
                    ref={campo}
                    rows={atual.id === "questao" ? 3 : 1}
                    value={texto}
                    aria-invalid={!!erro}
                    aria-describedby="ajuda-nova"
                    onChange={(e) => {
                      setTexto(e.target.value);
                      setErro("");
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) responder(e);
                    }}
                    placeholder={atual.id === "atores" ? "Ex.: China, Estados Unidos, Brasil" : atual.id === "objetivo" ? "Ou escreva o objetivo…" : ""}
                    className="w-full resize-none bg-transparent v3-corpo text-v3-texto outline-none placeholder:text-v3-texto-3"
                  />
                </>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <span id="ajuda-nova" className="flex-1 v3-legenda text-v3-texto-3">
                  {atual.ajuda} {atual.id !== "horizonte" && "Shift+Enter para nova linha."}
                </span>
                {atual.opcional && (
                  <button type="button" className="v3-botao v3-botao-fantasma v3-botao-pequeno" onClick={pular}>
                    Pular esta etapa
                  </button>
                )}
                {atual.id === "atores" && (
                  <button type="button" className="v3-botao v3-botao-secundario v3-botao-pequeno" onClick={adicionarAtor} disabled={!texto.trim()}>
                    <Plus size={16} aria-hidden="true" />
                    Acrescentar ator
                  </button>
                )}
                <button type="submit" className="v3-botao v3-botao-primario v3-botao-pequeno">
                  <CirclePlus size={16} aria-hidden="true" />
                  Responder
                </button>
              </div>
            </div>
            {erro && (
              <p role="alert" className="m-0 v3-legenda text-v3-erro">
                {erro}
              </p>
            )}
          </form>
        ) : (
          <p className="m-0 v3-corpo text-v3-texto-2">Pronto. Confira o resumo ao lado e gere a análise, ou edite qualquer campo.</p>
        )}
      </div>

      <aside aria-labelledby="resumo-nova" className="flex h-fit flex-col gap-4 rounded-[8px] border border-v3-linha bg-v3-superficie p-5 lg:sticky lg:top-[calc(var(--altura-topo,64px)+1.5rem)]">
        <div className="flex flex-col gap-1">
          <h2 id="resumo-nova" className="m-0 v3-subtitulo text-v3-texto">
            A investigação até agora
          </h2>
          <p className="m-0 v3-legenda text-v3-texto-3">Cada resposta vira um campo. Clique para editar.</p>
        </div>
        {perguntaProspectiva && (
          <div className="flex flex-col gap-1 rounded-[4px] bg-v3-recuo p-3">
            <span className="v3-rotulo text-v3-texto-3">Pergunta prospectiva</span>
            <span className="font-serifa text-[1.0625rem] leading-snug text-v3-texto">{perguntaProspectiva}</span>
            {semFuturo && <span className="v3-legenda text-v3-atencao">Dica: formule sobre o futuro (o que pode mudar, até quando).</span>}
          </div>
        )}
        <ul className="m-0 flex list-none flex-col p-0">
          {ETAPAS.map((e, i) => {
            const v = valorDe(e.id, resp);
            const corrente = i === etapa;
            return (
              <li key={e.id} className="border-t border-v3-linha">
                <button type="button" onClick={() => editar(e.id)} className="flex w-full gap-3 py-3 text-left hover:bg-v3-recuo/60" aria-label={`Editar ${e.nome}${v ? `: ${v}` : ""}`}>
                  <span aria-hidden="true" className={`mt-1.5 inline-block size-2 shrink-0 rounded-full ${v ? "bg-v3-texto" : corrente ? "bg-v3-acao" : "border border-v3-texto-3"}`} />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="v3-rotulo text-v3-texto-3">
                      {e.nome}
                      {e.opcional ? " · opcional" : ""}
                    </span>
                    <span className="v3-legenda text-v3-texto [overflow-wrap:anywhere]">{v || "—"}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <button type="button" className="v3-botao v3-botao-primario" aria-disabled={!pronta} onClick={gerar}>
          <CirclePlus size={18} aria-hidden="true" />
          Gerar análise
        </button>
        <p className="m-0 v3-legenda text-v3-texto-3">
          {pronta ? "A Iris abre a investigação com o que você definiu." : "Fica disponível quando questão, recorte e horizonte estiverem definidos."}
          {salvo === "ok" && " Rascunho salvo neste navegador."}
          {salvo === "falhou" && " Não foi possível salvar o rascunho neste navegador."}
        </p>
      </aside>
    </div>
  );
}
