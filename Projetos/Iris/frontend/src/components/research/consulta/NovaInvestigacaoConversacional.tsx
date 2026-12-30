/**
 * Entrada estilo chat (Paulo, 01–02/12/2026; spec v3 §13; Figma 28:2). A investigação começa como uma conversa: uma
 * pergunta sobre o futuro, e a Iris delimita o resto dentro da conversa, uma coisa por vez, até um cartão-resumo com
 * "Gerar análise prospectiva".
 *
 * - D1/M1 · entrada: saudação (h1), caixa em pílula (no celular, fixa embaixo), 3 exemplos e a linha do método com
 *   "Como funciona?" (painel do método).
 * - D2/M2 · delimitação: a pergunta vira balão; a Iris pergunta, na ordem, região (recorte espacial) → atores principais →
 *   horizonte (ano-alvo ou intervalo) → objetivo. Todos opcionais ("Pular"). O que a pergunta já traz (região, atores,
 *   horizonte) vira SUGESTÃO no primeiro chip ("Usar a sugestão"): nada é aceito sem o clique do aluno (Paulo, 04/12/2026).
 *   Chips só na última mensagem.
 * - D4 · validação: pergunta sobre o presente vira mensagem da Iris com 2 reformulações (nunca bloqueia).
 * - D3/M3 · cartão-resumo com "Editar" por linha (Enter salva, Esc cancela) e "Gerar análise prospectiva", a única ação
 *   primária; no celular ela fica presa acima do campo enquanto o botão do cartão está fora da vista.
 * Lógica real: rascunho a cada resposta (useRascunhos), `?pergunta=` (entra na caixa sem enviar), `?rascunho=` (retoma),
 * `iniciarConversa` com a delimitação. As deduções são regras simples (delimitacao.ts).
 */
import { ArcoDoHorizonte } from "../../common/Horizonte";
import { CirclePlus } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router";
import { PREVIA } from "../../../config/env";
import { ROTAS } from "../../../config/rotas";
import { useRascunhos, type Rascunho } from "../../../hooks/useArmazenamentoLocal";
import { useServico } from "../../../hooks/useServico";
import { definirRascunhoAtivo, useBarraLimpa, useTrilha } from "../../../store/interface";
import { iniciarConversa } from "../../analysis/conversa/motor";
import { EstrelaIris, MarcaDaPlataforma } from "../../common/Marca";
import { ParticleTitle } from "../../ui/particle-title";
import { CaixaDePergunta, type DocumentoAnexado } from "../../v3/CaixaDePergunta";
import { deduzirAtores } from "./atores";
import { ANOS_RAPIDOS, ANO_ATUAL, deduzirHorizonte, deduzirRegiao, falaDoFuturo, lerHorizonte, prazoDoAno, reformular, textoDoHorizonte, type HorizonteEscolhido } from "./delimitacao";

type Campo = "recorte" | "atores" | "horizonte" | "objetivo";
const ORDEM: Campo[] = ["recorte", "atores", "horizonte", "objetivo"];
const NOME: Record<Campo, string> = { recorte: "Região", atores: "Atores", horizonte: "Horizonte", objetivo: "Objetivo" };
const OPCIONAL: Partial<Record<Campo, true>> = { recorte: true, atores: true, horizonte: true, objetivo: true };
type Sugerido = "atores" | "ano" | "recorte";
const SUGERIDO_DO: Partial<Record<Campo, Sugerido>> = { recorte: "recorte", atores: "atores", horizonte: "ano" };

/** Exemplos da entrada: perguntas prospectivas curtas (só formulações; nenhuma afirma um fato). */
export const EXEMPLOS_DA_ENTRADA = ["E se a China e os EUA romperem o comércio?", "O Mercosul depois das eleições de 2026", "A transição energética até 2035"];

interface Estado {
  questao: string;
  recorte: string;
  atores: string[];
  ano: number | null;
  /** Início do intervalo, quando o horizonte é um intervalo. */
  inicio: number | null;
  objetivo: string;
  /** Sugestões da pergunta que o aluno confirmou (clicou em "Usar a sugestão"). */
  deduzidos: Sugerido[];
  /** Campos já respondidos ou pulados, na ordem da conversa. */
  respondidas: Campo[];
  /** A pergunta é sobre o presente: a Iris sugere reformulações antes de seguir. */
  validar: boolean;
  documentos: DocumentoAnexado[];
}
const VAZIO: Estado = { questao: "", recorte: "", atores: [], ano: null, inicio: null, objetivo: "", deduzidos: [], respondidas: [], validar: false, documentos: [] };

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
    inicio: x.inicio ?? null,
    objetivo: x.objetivo ?? "",
    deduzidos: x.deduzidos ?? [],
    respondidas,
    documentos: (x.documentos ?? []).map((id) => ({ id, titulo: "Documento da base" })),
  };
}

/** O que falta perguntar, na ordem (sugestão da pergunta não conta como resposta). */
function pendente(e: Estado): Campo | null {
  return ORDEM.find((c) => !e.respondidas.includes(c)) ?? null;
}

const valorDe = (e: Estado, c: Campo) =>
  c === "atores" ? e.atores.join(" · ") : c === "horizonte" ? textoDoHorizonte({ inicio: e.inicio ?? undefined, ano: e.ano ?? undefined }) : e[c];

/** O que a pergunta sugere para cada campo (só sugestão: o aluno confirma). */
function sugestoesDa(questao: string) {
  return { recorte: deduzirRegiao(questao), atores: deduzirAtores(questao), horizonte: deduzirHorizonte(questao) };
}
const textoDaSugestao = (h: HorizonteEscolhido) => textoDoHorizonte({ inicio: h.inicio, ano: h.fim });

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

/** Dito ANTES da pergunta (e de novo no resumo): sem a chave do provedor de IA no servidor, nenhuma análise sai. */
function AvisoSemIA() {
  return (
    <p role="status" className="m-0 mb-3 rounded-[10px] bg-v3-atencao-suave px-4 py-3 text-left v3-legenda text-v3-texto">
      <span className="font-semibold">A IA está desligada neste servidor.</span> Você pode escrever a pergunta e guardar o rascunho, mas a análise ainda não pode ser gerada.
    </p>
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

// ------------------------------------------------------------------ cartão-resumo (29:137)

function LinhaDoResumo({ campo, e, aoSalvar }: { campo: Campo; e: Estado; aoSalvar: (c: Campo, v: string) => void }) {
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState("");
  const sug = SUGERIDO_DO[campo];
  const nota = sug && e.deduzidos.includes(sug) ? "sugerido pela pergunta" : OPCIONAL[campo] ? "opcional" : "";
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
            placeholder={campo === "horizonte" ? "Um ano (2030) ou um intervalo (2026–2035)" : campo === "atores" ? "Estatais e não estatais, separados por vírgula" : ""}
          />
        ) : campo === "atores" && e.atores.length ? (
          <ul aria-label="Atores principais" className="m-0 flex list-none flex-wrap gap-1.5 p-0">
            {e.atores.map((a) => (
              <li key={a} className="rounded-full border border-v3-linha-forte bg-v3-recuo px-2.5 py-0.5 v3-legenda text-v3-texto">
                {a}
              </li>
            ))}
          </ul>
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
  const [outroAno, setOutroAno] = useState(false);
  const [aviso, setAviso] = useState("");
  const { estado: servico, conferir } = useServico();
  const semIA = servico === "sem-ia";
  const [botaoVisivel, setBotaoVisivel] = useState(true);
  const campo = useRef<HTMLTextAreaElement>(null);
  const fim = useRef<HTMLDivElement>(null);
  const botaoGerar = useRef<HTMLButtonElement>(null);
  const atual = e.questao && !e.validar ? pendente(e) : null;
  const pronta = !!e.questao && !e.validar && !atual;
  const sugestoes = useMemo(() => sugestoesDa(e.questao), [e.questao]);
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
      inicio: n.inicio ?? undefined,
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
    // o que a pergunta traz vira sugestão na hora de cada campo; aqui nada é preenchido
    mudar({ ...VAZIO, documentos: e.documentos, questao, validar: presente });
  };

  /** Resposta de um campo. `sugerido`: o aluno confirmou a sugestão tirada da pergunta. */
  const responder = (c: Campo, valor: string | string[] | HorizonteEscolhido | null, sugerido = false) => {
    const n: Estado = { ...e, respondidas: e.respondidas.includes(c) ? e.respondidas : [...e.respondidas, c] };
    if (c === "atores") n.atores = (valor as string[]) ?? [];
    else if (c === "horizonte") {
      const h = valor as HorizonteEscolhido | null;
      n.ano = h?.fim ?? null;
      n.inicio = h?.inicio ?? null;
    } else n[c] = (valor as string) ?? "";
    const sug = SUGERIDO_DO[c];
    if (sug) n.deduzidos = sugerido ? [...e.deduzidos.filter((x) => x !== sug), sug] : e.deduzidos.filter((x) => x !== sug);
    mudar(n);
  };

  const AVISO_HORIZONTE = `Escreva um ano depois de ${ANO_ATUAL}, como ${ANO_ATUAL + 4}, ou um intervalo, como ${ANO_ATUAL}–${ANO_ATUAL + 9}.`;

  /** "Editar" no cartão: salva na hora, sem voltar à conversa. */
  const salvarDoCartao = (c: Campo, v: string) => {
    if (c === "horizonte") {
      if (!v.trim()) return mudar({ ...e, ano: null, inicio: null, deduzidos: e.deduzidos.filter((x) => x !== "ano") });
      const h = lerHorizonte(v);
      if (!h) return setAviso(AVISO_HORIZONTE);
      return mudar({ ...e, ano: h.fim, inicio: h.inicio ?? null, deduzidos: e.deduzidos.filter((x) => x !== "ano") });
    }
    if (c === "atores")
      return mudar({ ...e, atores: v.split(",").map((x) => x.trim()).filter(Boolean), deduzidos: e.deduzidos.filter((x) => x !== "atores") });
    mudar({ ...e, [c]: v.trim(), deduzidos: c === "recorte" ? e.deduzidos.filter((x) => x !== "recorte") : e.deduzidos });
  };

  const enviar = () => {
    const t = texto.trim();
    if (!t) return;
    if (!e.questao) return perguntar(t);
    if (e.validar) return perguntar(t, true);
    if (!atual) {
      if (/\bgera/i.test(t)) return void gerar();
      setTexto("");
      return setAviso("Para mudar um campo, use Editar no resumo. Quando estiver tudo certo, Gerar análise prospectiva.");
    }
    if (atual === "atores") return responder("atores", t.split(/,|\se\s/).map((x) => x.trim()).filter(Boolean));
    if (atual === "horizonte") {
      const h = lerHorizonte(t);
      if (!h) return setAviso(`${AVISO_HORIZONTE} Ou escolha uma opção.`);
      return responder("horizonte", h);
    }
    return responder(atual, t.slice(0, 200));
  };

  const gerar = async () => {
    if (!pronta) return;
    // a IA pode ter sido ligada depois que a tela abriu: confere antes de recusar (e não apaga o rascunho)
    if (semIA && (await conferir()) === "sem-ia") return setAviso("A IA continua desligada neste servidor. O rascunho está em Minhas investigações: gere a análise quando ela for ligada.");
    const id = iniciarConversa(e.questao, e.ano ? prazoDoAno(e.ano) : undefined, {
      recorte: e.recorte || undefined,
      atores: e.atores.length ? e.atores : undefined,
      objetivo: e.objetivo || undefined,
      ano: e.ano ?? undefined,
      inicio: e.ano && e.inicio ? e.inicio : undefined,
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
      <div className="relative isolate flex min-h-[calc(var(--tela)-var(--altura-topo,64px)-var(--respiro,6rem))] flex-col items-center justify-center pb-28 md:pb-10">
        <ArcoDoHorizonte className="hz-arco-inicio" />
        {/* Opção B da Visão geral: uma linha de "sinal novo" acima da saudação só quando houver sinal REAL do
            monitoramento. Ponto de integração: quando a API de monitoramento existir, ler aqui o último sinal novo das
            investigações (services/api) e mostrar uma linha com link para /app/monitoramento. Hoje não há API: nada aparece. */}
        <div className="relative isolate flex w-full max-w-[720px] flex-col items-center gap-5 text-center">
          {/* v4: o título de partículas é o único destaque animado desta tela; a estrela fica parada. Enquanto a pessoa
              escreve, o título termina no texto e para. */}
          <EstrelaIris tamanho={44} />
          <ParticleTitle text="O que vamos explorar com prospectiva?" destaque="prospectiva" pausado={texto.trim().length > 0} className="-mt-4 md:-mt-5" />
          <div className="w-full max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-20 max-md:bg-v3-fundo max-md:px-4 max-md:pt-2" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
            {semIA && <AvisoSemIA />}
            {caixa("Pergunte sobre um futuro: o que pode mudar, para quem e até quando?", "Escreva sua pergunta…")}
            {aviso && (
              <p role="alert" className="m-0 mt-2 text-left v3-legenda text-v3-texto-2">
                {aviso}
              </p>
            )}
          </div>
          <Chips rotulo="Exemplos de perguntas sobre o futuro">
            <div className="flex flex-wrap justify-center gap-2 max-md:flex-col max-md:items-center xl:w-max xl:flex-nowrap">
              {EXEMPLOS_DA_ENTRADA.map((x) => (
                <Chip key={x} aoClicar={() => perguntar(x)}>
                  {x}
                </Chip>
              ))}
            </div>
          </Chips>
        </div>
      </div>
    );

  // ================================================================== D2–D4 / M2–M3 · conversa
  const perguntadas: Campo[] = [...e.respondidas, ...(atual ? [atual] : [])];
  const temSugestao = !!(sugestoes.recorte || sugestoes.atores.length || sugestoes.horizonte);
  const textoDa = (c: Campo, primeira: boolean): string => {
    const prefixo = primeira ? "" : "Anotado. ";
    if (c === "recorte") return `${primeira ? "Falta o recorte espacial. " : prefixo}Qual região a análise deve olhar primeiro? É opcional.`;
    if (c === "atores") return `${prefixo}Quem são os atores principais? Estatais e não estatais: países, organizações, empresas, movimentos. É opcional.`;
    if (c === "horizonte") return `${prefixo}Até quando você quer olhar? Um ano-alvo ou um intervalo. É opcional.`;
    return `${prefixo}Quer dizer para que serve a análise? É opcional.`;
  };
  /** Primeiro chip: a sugestão tirada da pergunta, que só vale com o clique. */
  const chipDaSugestao = (rotulo: string, visivel: string, aoUsar: () => void) => (
    <Chip key="sugestao" aria-label={`Usar a sugestão: ${rotulo}`} aoClicar={aoUsar}>
      {visivel} <span className="font-normal text-v3-texto-3">· da pergunta</span>
    </Chip>
  );
  const pular = (c: Campo) => (
    <Chip key="pular" aoClicar={() => responder(c, c === "atores" ? [] : c === "horizonte" ? null : "")}>
      Pular
    </Chip>
  );
  const chipsDa = (c: Campo) => {
    if (c === "recorte") {
      const sug = sugestoes.recorte;
      return (
        <Chips rotulo="Respostas rápidas: recorte">
          {sug && chipDaSugestao(sug, sug, () => responder("recorte", sug, true))}
          {["Global", "Brasil", "América do Sul", "Região dos atores"]
            .filter((x) => x !== sug)
            .map((x) => (
              <Chip key={x} aoClicar={() => responder("recorte", x)}>
                {x}
              </Chip>
            ))}
          {pular("recorte")}
        </Chips>
      );
    }
    if (c === "atores")
      return (
        <Chips rotulo="Respostas rápidas: atores">
          {sugestoes.atores.length > 0 && chipDaSugestao(sugestoes.atores.join(", "), sugestoes.atores.join(" · "), () => responder("atores", sugestoes.atores, true))}
          {pular("atores")}
        </Chips>
      );
    if (c === "horizonte") {
      const sug = sugestoes.horizonte;
      return (
        <Chips rotulo="Respostas rápidas: horizonte">
          {sug && chipDaSugestao(textoDaSugestao(sug), textoDaSugestao(sug), () => responder("horizonte", sug, true))}
          {ANOS_RAPIDOS.filter((a) => !(sug && !sug.inicio && sug.fim === a)).map((a) => (
            <Chip key={a} aoClicar={() => responder("horizonte", { fim: a })}>
              {a}
            </Chip>
          ))}
          <Chip
            aoClicar={() => {
              setOutroAno(true);
              campo.current?.focus();
            }}
          >
            Outro ano ou intervalo
          </Chip>
          {pular("horizonte")}
        </Chips>
      );
    }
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
  const reformulacoes = e.validar ? reformular(e.questao) : null;
  const placeholder = e.validar
    ? "Reescreva a pergunta…"
    : atual === "recorte"
      ? "Responda ou escreva outro recorte…"
      : atual === "atores"
        ? "Escreva os atores, separados por vírgula…"
        : atual === "horizonte"
          ? outroAno
            ? `Um ano, como ${ANO_ATUAL + 14}, ou um intervalo, como ${ANO_ATUAL}–${ANO_ATUAL + 9}…`
            : "Responda ou escreva um ano ou intervalo…"
          : atual === "objetivo"
            ? "Responda ou escreva outro objetivo…"
            : "Ajuste algo ou peça para gerar…";

  return (
    <div className="mx-auto flex min-h-[calc(var(--tela)-var(--altura-topo,64px)-var(--respiro,6rem))] w-full max-w-[720px] flex-col">
      <h1 className="sr-only">Nova investigação prospectiva</h1>
      <div role="log" aria-label="Conversa com a Iris" aria-live="polite">
        <ol className="m-0 flex list-none flex-col gap-7 p-0 pt-4 pb-8">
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
                        <p className="m-0">
                          {temSugestao
                            ? "Boa pergunta sobre o futuro. Separei sugestões tiradas da pergunta: confirme ou troque cada uma."
                            : "Boa pergunta sobre o futuro."}
                        </p>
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
                {semIA && (
                  <div className="mt-4">
                    <AvisoSemIA />
                  </div>
                )}
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button ref={botaoGerar} type="button" className="v3-botao v3-botao-primario" aria-disabled={!pronta || semIA} onClick={() => void gerar()}>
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
      </div>
      <div ref={fim} />

      <div className="sticky bottom-0 z-10 mt-auto bg-v3-fundo pt-2" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
        {pronta && !botaoVisivel && (
          <button type="button" className="v3-botao v3-botao-primario mb-2 w-full md:hidden" aria-disabled={semIA} onClick={() => void gerar()}>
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
          e.validar ? "Reescreva a pergunta…" : atual === "horizonte" ? "Um ano ou intervalo…" : atual ? "Responda…" : "Ajuste algo…",
          salvo === "falhou" ? "Não foi possível salvar o rascunho neste navegador: a conversa segue, mas some ao recarregar." : "Rascunho salvo neste navegador a cada resposta.",
        )}
      </div>
    </div>
  );
}
