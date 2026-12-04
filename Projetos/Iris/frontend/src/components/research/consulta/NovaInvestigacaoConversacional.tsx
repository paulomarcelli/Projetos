/**
 * Entrada estilo chat (Paulo, 01–02/12/2026; spec v3 §13; Figma 28:2). A investigação começa como uma conversa: uma
 * pergunta sobre o futuro, e a Iris delimita o resto dentro da conversa, uma coisa por vez, até um cartão-resumo com
 * "Gerar análise prospectiva".
 *
 * - D1/M1 · entrada: saudação (h1), caixa em pílula (no celular, fixa embaixo), 3 exemplos e a linha do método com
 *   "Como funciona?" (painel do método).
 * - D2/M2 · delimitação: a pergunta vira balão; a Iris confirma o que deduziu (ano e atores, com "Corrigir") e pergunta
 *   o que falta, na ordem recorte → atores → horizonte → objetivo. Chips só na última mensagem; "Pular" nos opcionais.
 * - D4 · validação: pergunta sobre o presente vira mensagem da Iris com 2 reformulações (nunca bloqueia).
 * - D3/M3 · cartão-resumo com "Editar" por linha (Enter salva, Esc cancela) e "Gerar análise prospectiva", a única ação
 *   primária; no celular ela fica presa acima do campo enquanto o botão do cartão está fora da vista.
 * Lógica real: rascunho a cada resposta (useRascunhos), `?pergunta=` (entra na caixa sem enviar), `?rascunho=` (retoma),
 * `iniciarConversa` com a delimitação. As deduções são regras simples (delimitacao.ts).
 */
import { ArcoDoHorizonte } from "../../common/Horizonte";
import { Check, CirclePlus } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router";
import { PREVIA } from "../../../config/env";
import { ROTAS } from "../../../config/rotas";
import { useRascunhos, type Rascunho } from "../../../hooks/useArmazenamentoLocal";
import { definirRascunhoAtivo, useBarraLimpa, useTrilha } from "../../../store/interface";
import { iniciarConversa } from "../../analysis/conversa/motor";
import { PainelMetodo } from "../../analysis/v3/pecas";
import { EstrelaIris, MarcaDaPlataforma } from "../../common/Marca";
import { CaixaDePergunta, type DocumentoAnexado } from "../../v3/CaixaDePergunta";
import { ANOS_RAPIDOS, ANO_ATUAL, deduzirAno, deduzirAtores, falaDoFuturo, prazoDoAno, reformular } from "./delimitacao";

type Campo = "recorte" | "atores" | "horizonte" | "objetivo";
const ORDEM: Campo[] = ["recorte", "atores", "horizonte", "objetivo"];
const NOME: Record<Campo, string> = { recorte: "Recorte", atores: "Atores", horizonte: "Horizonte", objetivo: "Objetivo" };
const OPCIONAL: Partial<Record<Campo, true>> = { atores: true, objetivo: true };

/** Exemplos da entrada: perguntas prospectivas curtas (só formulações; nenhuma afirma um fato). */
export const EXEMPLOS_DA_ENTRADA = ["E se a China e os EUA romperem o comércio?", "O Mercosul depois das eleições de 2026", "A transição energética até 2035"];

interface Estado {
  questao: string;
  recorte: string;
  atores: string[];
  ano: number | null;
  objetivo: string;
  /** O que veio da pergunta e só foi confirmado. */
  deduzidos: ("atores" | "ano")[];
  /** Campos já respondidos ou pulados, na ordem da conversa. */
  respondidas: Campo[];
  /** A pergunta é sobre o presente: a Iris sugere reformulações antes de seguir. */
  validar: boolean;
  documentos: DocumentoAnexado[];
}
const VAZIO: Estado = { questao: "", recorte: "", atores: [], ano: null, objetivo: "", deduzidos: [], respondidas: [], validar: false, documentos: [] };

function deRascunho(x: Rascunho | undefined): Estado {
  if (!x) return VAZIO;
  const ano = x.ano ?? (x.horizonteDefinido === false ? null : ANO_ATUAL + x.horizonte);
  const respondidas = (x.respondidas ?? ORDEM.slice(0, Math.max(0, (x.etapa ?? 1) - 1))).filter((c): c is Campo => ORDEM.includes(c as Campo));
  return {
    ...VAZIO,
    questao: x.pergunta,
    recorte: x.recorte ?? "",
    atores: x.atores ?? [],
    ano,
    objetivo: x.objetivo ?? "",
    deduzidos: x.deduzidos ?? [],
    respondidas,
    documentos: (x.documentos ?? []).map((id) => ({ id, titulo: "Documento da base" })),
  };
}

/** O que falta perguntar, na ordem, pulando o que foi deduzido ou respondido. */
function pendente(e: Estado): Campo | null {
  return (
    ORDEM.find((c) => {
      if (e.respondidas.includes(c)) return false;
      if (c === "atores" && e.deduzidos.includes("atores")) return false;
      if (c === "horizonte" && e.deduzidos.includes("ano")) return false;
      return true;
    }) ?? null
  );
}

const valorDe = (e: Estado, c: Campo) => (c === "atores" ? e.atores.join(" · ") : c === "horizonte" ? (e.ano ? String(e.ano) : "") : e[c]);

// ------------------------------------------------------------------ peças da conversa

function AutorIris() {
  return (
    <p className="m-0 flex items-center gap-2 v3-corpo font-medium text-v3-texto">
      <MarcaDaPlataforma simbolo altura={20} />
      <span>Iris</span>
    </p>
  );
}

function MensagemIris({ children }: { children: ReactNode }) {
  return (
    <li className="v3-entra flex flex-col gap-3">
      <AutorIris />
      <div className="flex flex-col gap-3 v3-corpo text-v3-texto">{children}</div>
    </li>
  );
}

function MensagemPessoa({ children }: { children: ReactNode }) {
  return (
    <li className="v3-entra ml-auto max-w-[min(480px,85%)] rounded-[20px] rounded-tr-[6px] border border-v3-linha-forte bg-v3-elevada px-4 py-3 v3-corpo text-v3-texto [overflow-wrap:anywhere] max-md:max-w-[260px]">
      {children}
    </li>
  );
}

function Chips({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={rotulo} className="flex flex-wrap gap-2">
      {children}
    </div>
  );
}

function Chip({ children, aoClicar, ...resto }: { children: ReactNode; aoClicar: () => void; "aria-label"?: string }) {
  return (
    <button type="button" onClick={aoClicar} className="v3-pilula min-h-11 font-medium" {...resto}>
      {children}
    </button>
  );
}

/** Chat · Item deduzido (29:50): o que a Iris tirou da pergunta e só confirma. */
function ItemDeduzido({ rotulo, valor, nota, aoCorrigir }: { rotulo: string; valor: string; nota: string; aoCorrigir: () => void }) {
  return (
    <div className="flex w-full max-w-[560px] items-center gap-3 rounded-[10px] border border-v3-linha bg-v3-superficie py-1 pr-1 pl-3">
      <Check size={16} aria-hidden="true" className="shrink-0 text-v3-texto-2" />
      <span className="w-24 shrink-0 v3-rotulo text-v3-texto-2 max-md:w-auto">{rotulo}</span>
      <span className="min-w-0 flex-1 v3-corpo font-semibold text-v3-texto">
        {valor} <span className="font-normal whitespace-nowrap v3-legenda text-v3-texto-3 max-md:hidden">{nota}</span>
      </span>
      <button type="button" onClick={aoCorrigir} className="min-h-11 shrink-0 rounded-[10px] px-3 v3-legenda font-medium text-v3-acao hover:bg-v3-recuo" aria-label={`Corrigir ${rotulo.toLowerCase()}`}>
        Corrigir
      </button>
    </div>
  );
}

// ------------------------------------------------------------------ cartão-resumo (29:137)

function LinhaDoResumo({ campo, e, aoSalvar }: { campo: Campo; e: Estado; aoSalvar: (c: Campo, v: string) => void }) {
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState("");
  const nota = campo === "horizonte" && e.deduzidos.includes("ano") ? "deduzido da pergunta" : campo === "atores" && e.deduzidos.includes("atores") ? "deduzidos da pergunta" : OPCIONAL[campo] ? "opcional" : "";
  const abrir = () => {
    setTexto(campo === "atores" ? e.atores.join(", ") : valorDe(e, campo));
    setEditando(true);
  };
  const teclado = (k: KeyboardEvent<HTMLInputElement>) => {
    if (k.key === "Enter") {
      k.preventDefault();
      aoSalvar(campo, texto);
      setEditando(false);
    } else if (k.key === "Escape") {
      k.stopPropagation();
      setEditando(false);
    }
  };
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-t border-v3-linha py-3 md:grid-cols-[7.5rem_minmax(0,1fr)_auto_auto]">
      <dt className="col-span-2 v3-rotulo text-v3-texto-3 md:col-span-1">{NOME[campo]}</dt>
      <dd className="m-0 min-w-0 v3-corpo text-v3-texto">
        {editando ? (
          <input
            autoFocus
            aria-label={`${NOME[campo]}: novo valor`}
            value={texto}
            onChange={(x) => setTexto(x.target.value)}
            onKeyDown={teclado}
            onBlur={() => setEditando(false)}
            className="v3-campo min-h-10 py-1.5"
            placeholder={campo === "horizonte" ? "Um ano, como 2030" : campo === "atores" ? "Separados por vírgula" : ""}
          />
        ) : (
          valorDe(e, campo) || <span className="text-v3-texto-3">—</span>
        )}
      </dd>
      <dd className="m-0 hidden v3-dados text-v3-texto-3 md:block">{nota}</dd>
      <dd className="m-0">
        <button type="button" onClick={abrir} aria-label={`Editar ${NOME[campo].toLowerCase()}`} className="min-h-11 rounded-[10px] px-2 v3-legenda font-medium text-v3-acao hover:bg-v3-recuo">
          Editar
        </button>
      </dd>
    </div>
  );
}

// ------------------------------------------------------------------ tela

export function NovaInvestigacaoConversacional({ rascunhoId, perguntaInicial = "" }: { rascunhoId?: string | null; perguntaInicial?: string }) {
  const navegar = useNavigate();
  const { rascunhos, salvar, remover } = useRascunhos();
  const inicial = useMemo(() => deRascunho(rascunhos.find((x) => x.id === rascunhoId)), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [e, setE] = useState<Estado>(inicial);
  const [texto, setTexto] = useState(inicial.questao ? "" : perguntaInicial);
  const [idRascunho, setIdRascunho] = useState<string | undefined>(rascunhoId && inicial.questao ? rascunhoId : undefined);
  const [salvo, setSalvo] = useState<"" | "ok" | "falhou">(inicial.questao ? "ok" : "");
  const [metodo, setMetodo] = useState(false);
  const [outroAno, setOutroAno] = useState(false);
  const [aviso, setAviso] = useState("");
  const [botaoVisivel, setBotaoVisivel] = useState(true);
  const campo = useRef<HTMLTextAreaElement>(null);
  const fim = useRef<HTMLDivElement>(null);
  const botaoGerar = useRef<HTMLButtonElement>(null);
  const atual = e.questao && !e.validar ? pendente(e) : null;
  const pronta = !!e.questao && !e.validar && !!e.recorte && !!e.ano && !atual;
  useBarraLimpa();
  useTrilha(e.questao ? [{ rotulo: `${e.questao.length > 64 ? `${e.questao.slice(0, 64).trim()}…` : e.questao} · rascunho` }] : []);

  useEffect(() => {
    definirRascunhoAtivo(idRascunho ?? null);
  }, [idRascunho]);

  // a cada mensagem nova, o foco volta ao campo e a conversa desce até o fim
  useEffect(() => {
    if (!e.questao) return;
    campo.current?.focus({ preventScroll: true });
    fim.current?.scrollIntoView?.({ block: "end" });
  }, [e.questao, e.respondidas.length, e.validar, pronta]);

  // no celular, o botão do cartão fora da vista vira uma faixa presa acima do campo (mesma ação)
  useEffect(() => {
    const el = botaoGerar.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(([x]) => setBotaoVisivel(x.isIntersecting), { rootMargin: "0px 0px -190px 0px" });
    obs.observe(el);
    return () => obs.disconnect();
  }, [pronta]);

  /** Grava o rascunho a cada resposta (o primeiro envio cria o rascunho e o endereço passa a apontar para ele). */
  const gravar = (n: Estado) => {
    if (!n.questao) return;
    const { rascunho, gravado } = salvar({
      id: idRascunho,
      pergunta: n.questao,
      horizonte: n.ano ? prazoDoAno(n.ano) : 5,
      horizonteDefinido: !!n.ano,
      ano: n.ano ?? undefined,
      regioes: [],
      dimensoes: [],
      profundidade: "padrao",
      recorte: n.recorte || undefined,
      atores: n.atores.length ? n.atores : undefined,
      objetivo: n.objetivo || undefined,
      deduzidos: n.deduzidos,
      respondidas: n.respondidas,
      documentos: n.documentos.map((d) => d.id),
      etapa: n.respondidas.length + 1,
    });
    if (!idRascunho && !PREVIA) {
      // o endereço passa a ser o do rascunho (recarregar retoma a conversa), sem remontar a tela
      try {
        window.history.replaceState(window.history.state, "", ROTAS.rascunho(rascunho.id));
      } catch {
        // sem histórico (ambiente de teste), segue só com o estado
      }
    }
    setIdRascunho(rascunho.id);
    setSalvo(gravado ? "ok" : "falhou");
  };

  const mudar = (n: Estado) => {
    setE(n);
    gravar(n);
    setTexto("");
    setAviso("");
    setOutroAno(false);
  };

  /** Primeira pergunta (ou a reescrita depois da validação). */
  const perguntar = (q: string, aceitarPresente = false) => {
    const questao = q.trim().slice(0, 600);
    if (questao.length < 12) return setAviso("Escreva a pergunta com um pouco mais: quem age, o que pode mudar e até quando.");
    const presente = !falaDoFuturo(questao) && !aceitarPresente;
    const atores = deduzirAtores(questao);
    const ano = deduzirAno(questao);
    mudar({
      ...VAZIO,
      documentos: e.documentos,
      questao,
      validar: presente,
      atores: presente ? [] : atores,
      ano: presente ? null : ano,
      deduzidos: presente ? [] : [...(atores.length ? (["atores"] as const) : []), ...(ano ? (["ano"] as const) : [])],
    });
  };

  const responder = (c: Campo, valor: string | string[] | number | null) => {
    const n: Estado = { ...e, respondidas: e.respondidas.includes(c) ? e.respondidas : [...e.respondidas, c] };
    if (c === "atores") n.atores = (valor as string[]) ?? [];
    else if (c === "horizonte") n.ano = valor as number;
    else n[c] = (valor as string) ?? "";
    mudar(n);
  };

  /** "Corrigir" um item deduzido: ele volta a ser perguntado na conversa. */
  const corrigir = (d: "atores" | "ano") => {
    const c: Campo = d === "ano" ? "horizonte" : "atores";
    mudar({ ...e, deduzidos: e.deduzidos.filter((x) => x !== d), respondidas: e.respondidas.filter((x) => x !== c) });
  };

  /** "Editar" no cartão: salva na hora, sem voltar à conversa. */
  const salvarDoCartao = (c: Campo, v: string) => {
    if (c === "horizonte") {
      const ano = /\b(20\d\d)\b/.exec(v);
      if (!ano || +ano[1] <= ANO_ATUAL) return setAviso(`Escreva um ano depois de ${ANO_ATUAL}, como ${ANO_ATUAL + 4}.`);
      return mudar({ ...e, ano: +ano[1], deduzidos: e.deduzidos.filter((x) => x !== "ano") });
    }
    if (c === "atores")
      return mudar({ ...e, atores: v.split(",").map((x) => x.trim()).filter(Boolean), deduzidos: e.deduzidos.filter((x) => x !== "atores") });
    if (c === "recorte" && !v.trim()) return setAviso("O recorte não pode ficar vazio.");
    mudar({ ...e, [c]: v.trim() });
  };

  const enviar = () => {
    const t = texto.trim();
    if (!t) return;
    if (!e.questao) return perguntar(t);
    if (e.validar) return perguntar(t, true);
    if (!atual) {
      if (/\bgera/i.test(t)) return gerar();
      setTexto("");
      return setAviso("Para mudar um campo, use Editar no resumo. Quando estiver tudo certo, Gerar análise prospectiva.");
    }
    if (atual === "atores") return responder("atores", t.split(/,|\se\s/).map((x) => x.trim()).filter(Boolean));
    if (atual === "horizonte") {
      const ano = /\b(20\d\d)\b/.exec(t);
      if (!ano || +ano[1] <= ANO_ATUAL) return setAviso(`Escreva um ano depois de ${ANO_ATUAL}, como ${ANO_ATUAL + 4}, ou escolha uma opção.`);
      return responder("horizonte", +ano[1]);
    }
    return responder(atual, t.slice(0, 200));
  };

  const gerar = () => {
    if (!pronta || !e.ano) return;
    const id = iniciarConversa(e.questao, prazoDoAno(e.ano), {
      recorte: e.recorte,
      atores: e.atores.length ? e.atores : undefined,
      objetivo: e.objetivo || undefined,
      ano: e.ano,
      documentos: e.documentos.length ? e.documentos.map((d) => d.id) : undefined,
    });
    if (idRascunho) remover(idRascunho);
    navegar(ROTAS.conversa(id));
  };

  const anexar = (d: DocumentoAnexado) => setE((x) => ({ ...x, documentos: [...x.documentos, d] }));
  const tirar = (id: string) => setE((x) => ({ ...x, documentos: x.documentos.filter((d) => d.id !== id) }));

  const caixa = (placeholder: string, placeholderCelular?: string, descricao?: string) => (
    <CaixaDePergunta
      campoRef={campo}
      valor={texto}
      aoMudar={(v) => {
        setTexto(v);
        setAviso("");
      }}
      aoEnviar={enviar}
      rotulo={!e.questao ? "Sua pergunta sobre o futuro" : e.validar ? "Reescreva a pergunta" : atual ? `Resposta: ${NOME[atual].toLowerCase()}` : "Mensagem para a Iris"}
      placeholder={placeholder}
      placeholderCelular={placeholderCelular}
      anexados={e.documentos}
      aoAnexar={anexar}
      aoTirar={tirar}
      descricao={descricao}
    />
  );

  // ================================================================== D1 / M1 · entrada
  if (!e.questao)
    return (
      <div className="relative isolate flex min-h-[calc(100dvh-var(--altura-topo,64px)-6rem)] max-md:overflow-x-clip flex-col items-center justify-center pb-28 md:pb-10">
        <ArcoDoHorizonte className="hz-arco-inicio" />
        {/* Opção B da Visão geral: uma linha de "sinal novo" acima da saudação só quando houver sinal REAL do
            monitoramento. Ponto de integração: quando a API de monitoramento existir, ler aqui o último sinal novo das
            investigações (services/api) e mostrar uma linha com link para /app/monitoramento. Hoje não há API: nada aparece. */}
        <div className="relative isolate flex w-full max-w-[720px] flex-col items-center gap-7 text-center">
          <span aria-hidden="true" className="hz-orbe" />
          <EstrelaIris tamanho={44} className="hz-estrela-viva" />
          <h1 className="m-0 v3-manchete text-v3-texto">
            Que <span className="hz-texto-ia">futuro</span> vamos investigar?
          </h1>
          <div className="w-full max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-20 max-md:bg-v3-fundo max-md:px-4 max-md:pt-2" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
            {caixa("Pergunte sobre um futuro: o que pode mudar, para quem e até quando?", "Pergunte sobre um futuro…")}
            {aviso && (
              <p role="alert" className="m-0 mt-2 text-left v3-legenda text-v3-texto-2">
                {aviso}
              </p>
            )}
          </div>
          <Chips rotulo="Exemplos de perguntas sobre o futuro">
            <div className="flex flex-wrap justify-center gap-2 max-md:flex-col max-md:items-center">
              {EXEMPLOS_DA_ENTRADA.map((x) => (
                <Chip key={x} aoClicar={() => perguntar(x)}>
                  {x}
                </Chip>
              ))}
            </div>
          </Chips>
          <p className="m-0 v3-legenda text-v3-texto-2">
            Método prospectivo: da sua pergunta a 3 futuros possíveis e aos sinais que os antecipam.{" "}
            <button type="button" className="v3-link max-md:mt-2 max-md:block max-md:w-full" aria-haspopup="dialog" onClick={() => setMetodo(true)}>
              Como funciona?
            </button>
          </p>
        </div>
        {metodo && <PainelMetodo aoFechar={() => setMetodo(false)} />}
      </div>
    );

  // ================================================================== D2–D4 / M2–M3 · conversa
  const perguntadas: Campo[] = [...e.respondidas.filter((c) => !(c === "atores" && e.deduzidos.includes("atores")) && !(c === "horizonte" && e.deduzidos.includes("ano"))), ...(atual ? [atual] : [])];
  const textoDa = (c: Campo, primeira: boolean): string => {
    const prefixo = primeira ? "" : "Anotado. ";
    if (c === "recorte") return `${primeira ? "Falta o recorte. " : prefixo}Por onde a análise deve olhar primeiro?`;
    if (c === "atores") return `${prefixo}Quem deve entrar como ator principal? Países, organizações ou grupos. É opcional.`;
    if (c === "horizonte") return `${prefixo}Até quando você quer olhar?`;
    return `${prefixo}Quer dizer para que serve a análise? É opcional.`;
  };
  const chipsDa = (c: Campo) => {
    if (c === "recorte")
      return (
        <Chips rotulo="Respostas rápidas: recorte">
          {["Global", "Brasil", "América do Sul", "Região dos atores"].map((x) => (
            <Chip key={x} aoClicar={() => responder("recorte", x)}>
              {x}
            </Chip>
          ))}
        </Chips>
      );
    if (c === "atores")
      return (
        <Chips rotulo="Respostas rápidas: atores">
          <Chip aoClicar={() => responder("atores", [])}>Pular</Chip>
        </Chips>
      );
    if (c === "horizonte")
      return (
        <Chips rotulo="Respostas rápidas: horizonte">
          {ANOS_RAPIDOS.map((a) => (
            <Chip key={a} aoClicar={() => responder("horizonte", a)}>
              {a}
            </Chip>
          ))}
          <Chip
            aoClicar={() => {
              setOutroAno(true);
              campo.current?.focus();
            }}
          >
            Outro ano
          </Chip>
        </Chips>
      );
    return (
      <Chips rotulo="Respostas rápidas: objetivo">
        {["Antecipar riscos", "Apoiar uma decisão", "Preparar o monitoramento"].map((x) => (
          <Chip key={x} aoClicar={() => responder("objetivo", x)}>
            {x}
          </Chip>
        ))}
        <Chip aoClicar={() => responder("objetivo", "")}>Pular</Chip>
      </Chips>
    );
  };
  const deduzidos = (
    <>
      {e.deduzidos.includes("ano") && e.ano && <ItemDeduzido rotulo="Horizonte" valor={String(e.ano)} nota="estava na pergunta" aoCorrigir={() => corrigir("ano")} />}
      {e.deduzidos.includes("atores") && e.atores.length > 0 && (
        <ItemDeduzido rotulo="Atores" valor={e.atores.join(" · ")} nota="estavam na pergunta" aoCorrigir={() => corrigir("atores")} />
      )}
    </>
  );
  const reformulacoes = e.validar ? reformular(e.questao) : null;
  const placeholder = e.validar
    ? "Reescreva a pergunta…"
    : atual === "recorte"
      ? "Responda ou escreva outro recorte…"
      : atual === "atores"
        ? "Escreva os atores, separados por vírgula…"
        : atual === "horizonte"
          ? outroAno
            ? `Escreva um ano, como ${ANO_ATUAL + 14}…`
            : "Responda ou escreva um ano…"
          : atual === "objetivo"
            ? "Responda ou escreva outro objetivo…"
            : "Ajuste algo ou peça para gerar…";

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-var(--altura-topo,64px)-5rem)] w-full max-w-[720px] flex-col">
      <h1 className="sr-only">Nova investigação prospectiva</h1>
      <ol role="log" aria-label="Conversa com a Iris" aria-live="polite" className="m-0 flex list-none flex-col gap-7 p-0 pt-4 pb-8">
        <MensagemPessoa>{e.questao}</MensagemPessoa>

        {reformulacoes ? (
          <MensagemIris>
            <p className="m-0">Essa pergunta é sobre o presente. A Iris investiga futuros: o que pode acontecer, para quem e até quando.</p>
            <p className="m-0">Posso reformular assim?</p>
            <Chips rotulo="Reformulações sugeridas">
              <div className="flex flex-col items-start gap-2">
                {reformulacoes.map((x) => (
                  <Chip key={x} aoClicar={() => perguntar(x)}>
                    {x}
                  </Chip>
                ))}
              </div>
            </Chips>
            <p className="m-0 v3-legenda text-v3-texto-2">
              Ou escreva do seu jeito. Para saber o que já aconteceu, a{" "}
              <Link to={ROTAS.base} className="v3-link">
                Base de conhecimento
              </Link>{" "}
              responde melhor.{" "}
              <button type="button" className="v3-link" onClick={() => perguntar(e.questao, true)}>
                Seguir com a minha pergunta
              </button>
            </p>
          </MensagemIris>
        ) : (
          perguntadas.map((c, i) => {
            const ultima = c === atual;
            return (
              <li key={c} className="flex flex-col gap-7">
                <ol className="m-0 flex list-none flex-col gap-7 p-0">
                  <MensagemIris>
                    {i === 0 && (
                      <>
                        <p className="m-0">
                          {e.deduzidos.length
                            ? `É uma pergunta sobre o futuro, e ${e.deduzidos.length === 2 ? "duas coisas já estão claras" : "uma coisa já está clara"} nela:`
                            : "Boa pergunta sobre o futuro."}
                        </p>
                        {deduzidos}
                      </>
                    )}
                    <p className="m-0">{textoDa(c, i === 0)}</p>
                    {ultima && chipsDa(c)}
                  </MensagemIris>
                  {!ultima && <MensagemPessoa>{valorDe(e, c) || <span className="text-v3-texto-3">Pulado</span>}</MensagemPessoa>}
                </ol>
              </li>
            );
          })
        )}

        {!e.validar && !atual && (
          <MensagemIris>
            {perguntadas.length === 0 && deduzidos}
            <p className="m-0">Pronto. Esta é a delimitação; confira antes de gerar.</p>
            <section role="region" aria-label="Resumo da delimitação" className="flex flex-col rounded-[14px] border border-v3-linha-forte bg-v3-superficie p-5 sm:p-6">
              <p className="m-0 flex items-center justify-between gap-3">
                <span className="flex items-center gap-3 v3-rotulo text-v3-texto-2">
                  Delimitação pronta
                </span>
                <span className="v3-legenda text-v3-texto-3">Revise e gere</span>
              </p>
              <h2 className="m-0 mt-4 mb-4 v3-secao text-v3-texto">{e.questao}</h2>
              <dl className="m-0">
                {ORDEM.map((c) => (
                  <LinhaDoResumo key={c} campo={c} e={e} aoSalvar={salvarDoCartao} />
                ))}
              </dl>
              <p className="m-0 mt-2 rounded-[10px] bg-v3-recuo px-3 py-2.5 v3-legenda text-v3-texto-2">
                A Iris segue o método prospectivo: reúne evidências, mapeia atores e fatores de mudança e monta 3 futuros (um de referência e dois
                alternativos), com os sinais para acompanhar.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button ref={botaoGerar} type="button" className="v3-botao v3-botao-primario" aria-disabled={!pronta} onClick={gerar}>
                  <CirclePlus size={18} aria-hidden="true" />
                  Gerar análise prospectiva
                </button>
                <button type="button" className="v3-botao v3-botao-fantasma" onClick={() => campo.current?.focus()}>
                  Continuar ajustando
                </button>
              </div>
            </section>
          </MensagemIris>
        )}
      </ol>
      <div ref={fim} />

      <div className="sticky bottom-0 z-10 mt-auto bg-v3-fundo pt-2" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
        {pronta && !botaoVisivel && (
          <button type="button" className="v3-botao v3-botao-primario mb-2 w-full md:hidden" onClick={gerar}>
            <CirclePlus size={18} aria-hidden="true" />
            Gerar análise prospectiva
          </button>
        )}
        {aviso && (
          <p role="alert" className="m-0 mb-2 v3-legenda text-v3-texto-2">
            {aviso}
          </p>
        )}
        {caixa(
          placeholder,
          e.validar ? "Reescreva a pergunta…" : atual === "horizonte" ? "Responda ou escreva um ano…" : atual ? "Responda…" : "Ajuste algo…",
          salvo === "falhou" ? "Não foi possível salvar o rascunho neste navegador: a conversa segue, mas some ao recarregar." : "Rascunho salvo neste navegador a cada resposta.",
        )}
      </div>
    </div>
  );
}
