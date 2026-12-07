/**
 * Mapa de relações entre países, dentro do painel da análise (Conjuntura e atores). design-system-v3 §23.
 *
 * A ideia: quem lê a análise vê, no mesmo lugar onde ela fala dos atores, quem se relaciona com quem hoje e em cada
 * futuro, e chega à fonte com um toque. Hoje vem da base (GET /graph/countries, por período); A, B e C vêm dos
 * cenários da própria análise. Tipo de relação = traço; intensidade = espessura; cor = a vista (neutra hoje, a cor do
 * cenário em A, B e C). Intensidade e confiança aparecem sempre em palavras.
 *
 * Reaproveita a base do mapa da seção Relações (geo/mundo: contornos Natural Earth já projetados e a projeção), mas
 * desenha em pixels, sem zoom nem arraste: o quadro se ajusta à caixa e, no celular, países distantes viram marcas na
 * borda. Alternativa em texto: a lista "Ver em lista".
 */
import "./mapa-relacoes.css";
import { X } from "lucide-react";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { prepararMapa } from "../geo/mundo";
import { useResultado } from "../../analysis/investigacao/contexto";
import type { TipoRelacao } from "../../../types/relacao";
import type {
  CenarioDaRelacao,
  Periodo,
  RelacaoEntrePaises,
} from "../../../types/grafo";
import {
  anosDasFontes,
  chaveDe,
  dataCurta,
  infoDoPais,
  NOME_DO_TIPO,
  parDe,
  parEmTexto,
  relacoesDosCenarios,
  TEXTO_DA_MUDANCA,
  type InfoPais,
} from "./dados";
import { arco, montarQuadro, textoDoRotulo } from "./layout";
import { useRelacoesEntrePaises } from "./useRelacoesEntrePaises";

// ------------------------------------------------------------------ gramática (traço por tipo, espessura por intensidade)

export const TRACO: Record<TipoRelacao, string> = {
  cooperacao: "",
  competicao: "7 5",
  conflito: "12 3 2 3",
  dependencia: "",
  influencia: "6 4",
  fluxo: "0.1 6",
};
export const ESPESSURA = { baixa: 1.4, moderada: 2.4, alta: 3.8 } as const;
const COR: Record<CenarioDaRelacao, string> = {
  presente: "var(--color-v3-texto-2)",
  A: "var(--color-v3-cenario-a)",
  B: "var(--color-v3-cenario-b)",
  C: "var(--color-v3-cenario-c)",
};
const ORDEM_DOS_TIPOS: TipoRelacao[] = [
  "cooperacao",
  "competicao",
  "conflito",
  "dependencia",
  "influencia",
  "fluxo",
];

/** Amostra do traço (filtro, lista, legenda). */
export function AmostraDoTraco({
  tipo,
  cor = "currentColor",
  espessura = 2,
  seta = false,
  largura = 28,
}: {
  tipo: TipoRelacao;
  cor?: string;
  espessura?: number;
  seta?: boolean;
  largura?: number;
}) {
  return (
    <svg
      width={largura}
      height="12"
      viewBox={`0 0 ${largura} 12`}
      aria-hidden="true"
      className="shrink-0"
    >
      <line
        x1="2"
        y1="6"
        x2={seta ? largura - 6 : largura - 2}
        y2="6"
        stroke={cor}
        strokeWidth={espessura}
        strokeDasharray={TRACO[tipo] || undefined}
        strokeLinecap="round"
      />
      {seta && (
        <path
          d={`M${largura - 8} 2 L${largura - 2} 6 L${largura - 8} 10`}
          fill="none"
          stroke={cor}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

type Selecao =
  | { tipo: "pais"; iso: string }
  | { tipo: "ligacao"; chave: string }
  | null;
type Vista = CenarioDaRelacao;

/** `nivel`: o nível do título "Relações entre países" (h4 dentro da análise; h2 na página Mapa de relações). */
export function MapaDeRelacoes({ nivel = 4 }: { nivel?: 2 | 4 } = {}) {
  const { r } = useResultado();
  const Titulo = nivel === 2 ? "h2" : "h4";
  const idTitulo = useId();
  const [vista, setVista] = useState<Vista>("presente");
  const [periodo, setPeriodo] = useState<Periodo>(null);
  const [ocultos, setOcultos] = useState<Set<TipoRelacao>>(new Set());
  const [selecao, setSelecao] = useState<Selecao>(null);
  const [tentativa, setTentativa] = useState(0);
  const estado = useRelacoesEntrePaises(r, periodo, tentativa);

  const presente = estado.tipo === "pronto" ? estado.presente : [];
  const todos = estado.tipo === "pronto" ? estado.todos : [];
  const cenarios = useMemo(() => relacoesDosCenarios(r, todos), [r, todos]);
  const daVista = useMemo(
    () =>
      vista === "presente"
        ? presente
        : cenarios.filter((x) => x.cenario === vista),
    [vista, presente, cenarios],
  );
  const tiposNaVista = ORDEM_DOS_TIPOS.filter((t) =>
    daVista.some((x) => x.tipo === t),
  );
  const visiveis = daVista.filter((x) => !ocultos.has(x.tipo));

  // Países: todos os que aparecem em alguma vista (o mapa não pula de lugar ao trocar de cenário).
  const paises = useMemo(() => {
    const isos = new Set<string>();
    for (const x of [...todos, ...cenarios]) {
      isos.add(x.origem);
      isos.add(x.destino);
    }
    return [...isos].map(infoDoPais).filter((p): p is InfoPais => !!p);
  }, [todos, cenarios]);
  const nome = (iso: string) => infoDoPais(iso)?.nome ?? iso;
  const foco = useMemo(() => {
    const n = new Map<string, number>();
    for (const x of [...todos, ...cenarios])
      for (const i of [x.origem, x.destino]) n.set(i, (n.get(i) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  }, [todos, cenarios]);

  // Anos com fonte (na prévia) ou, sem datas, o ano de partida da análise e o anterior.
  const anos = useMemo(() => {
    const a = anosDasFontes(todos);
    return a.length ? a : [r.horizonte.inicio - 1, r.horizonte.inicio - 2];
  }, [todos, r.horizonte.inicio]);

  // ---------------------------------------------------------------- caixa
  const caixa = useRef<HTMLDivElement>(null);
  const [tela, setTela] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const medir = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 0)
        setTela({
          w,
          h: w < 560 ? 320 : Math.round(Math.min(440, Math.max(300, w * 0.5))),
        });
    };
    medir();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [estado.tipo]);

  const paisSel = selecao?.tipo === "pais" ? selecao.iso : null;
  const quadro = useMemo(
    () => montarQuadro(paises, tela.w, tela.h, foco, paisSel),
    [paises, tela, foco, paisSel],
  );
  const posicao = useMemo(
    () => new Map(quadro.nos.map((n) => [n.iso3, n])),
    [quadro],
  );
  const envolvidos = useMemo(
    () => new Set(paises.map((p) => p.isoNum)),
    [paises],
  );
  const isoNumSel = paisSel ? (infoDoPais(paisSel)?.isoNum ?? null) : null;

  const ligSel = selecao?.tipo === "ligacao" ? selecao.chave : null;
  const relacaoSel = ligSel
    ? (visiveis.find((x) => chaveDe(x) === ligSel) ?? null)
    : null;
  const doPais = paisSel
    ? visiveis.filter((x) => x.origem === paisSel || x.destino === paisSel)
    : [];
  // Uma seleção que sumiu com o filtro (outra vista, tipo desligado) é desfeita.
  useEffect(() => {
    if (ligSel && !relacaoSel) setSelecao(null);
  }, [ligSel, relacaoSel]);

  const cenario =
    vista === "presente"
      ? null
      : (r.cenarios.find((c) => c.id === vista) ?? null);
  const alternarTipo = (t: TipoRelacao) =>
    setOcultos((o) => {
      const n = new Set(o);
      if (n.has(t)) n.delete(t);
      else n.add(t);
      return n;
    });
  const ativar = (fn: () => void) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fn();
    }
  };
  const mapa = prepararMapa();
  const detalhe = useRef<HTMLDivElement>(null);
  const escolher = (s: Selecao) =>
    setSelecao((atual) =>
      JSON.stringify(atual) === JSON.stringify(s) ? null : s,
    );

  // ---------------------------------------------------------------- render
  return (
    <section aria-labelledby={idTitulo} className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-col gap-1">
        <Titulo id={idTitulo} className="m-0 v3-subtitulo text-v3-texto">
          Relações entre países
        </Titulo>
        <p className="m-0 v3-legenda text-v3-texto-2">
          Quem se relaciona com quem, hoje e em cada cenário. Toque num país ou
          numa ligação para ver as fontes.
        </p>
        {estado.tipo === "pronto" && estado.exemplo && (
          <p className="m-0 v3-legenda text-v3-texto-3">
            Dados de exemplo: a prévia não tem servidor. As relações e as fontes
            são as da análise; a intensidade é ilustrativa.
          </p>
        )}
      </div>

      {/* ------------------------------------------------ filtros */}
      <div className="flex flex-col gap-3">
        <div
          role="group"
          aria-label="Vista: hoje ou um cenário"
          className="grid grid-cols-4 gap-1.5 sm:flex sm:flex-wrap"
        >
          {(["presente", "A", "B", "C"] as Vista[]).map((v) => {
            const c =
              v === "presente" ? null : r.cenarios.find((x) => x.id === v);
            return (
              <button
                key={v}
                type="button"
                className="mapa-rel-opcao justify-center"
                data-vista={c ? v : undefined}
                aria-pressed={vista === v}
                aria-label={
                  c
                    ? `Cenário ${v}, ${c.arquetipo.toLowerCase()}: ${c.nome}`
                    : "Hoje"
                }
                onClick={() => setVista(v)}
              >
                {c ? (
                  <>
                    <span className="v3-dados font-semibold">{v}</span>
                    <span className="hidden sm:inline">{c.arquetipo}</span>
                  </>
                ) : (
                  "Hoje"
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-1.5">
          {vista === "presente" ? (
            <div
              role="group"
              aria-label="Período das fontes"
              className="flex flex-wrap items-center gap-1.5"
            >
              <span className="mr-1 v3-legenda text-v3-texto-3">Período</span>
              <button
                type="button"
                className="mapa-rel-opcao"
                aria-pressed={!periodo}
                onClick={() => setPeriodo(null)}
              >
                Todo o período
              </button>
              {anos.map((a) => (
                <button
                  key={a}
                  type="button"
                  className="mapa-rel-opcao v3-dados"
                  aria-pressed={periodo?.desde === a}
                  onClick={() => setPeriodo({ desde: a, ate: a })}
                >
                  {a}
                </button>
              ))}
            </div>
          ) : (
            <p className="m-0 v3-legenda text-v3-texto-2">
              <span className="text-v3-texto">{cenario?.nome}</span> · projeção
              da análise para {r.horizonte.inicio} a {r.horizonte.fim}, não
              previsão.
            </p>
          )}
        </div>

        {tiposNaVista.length > 0 && (
          <div
            role="group"
            aria-label="Tipos de relação (marque para mostrar)"
            className="flex flex-wrap items-center gap-1.5"
          >
            <span className="mr-1 v3-legenda text-v3-texto-3">Tipo</span>
            {tiposNaVista.map((t) => (
              <button
                key={t}
                type="button"
                className="mapa-rel-opcao"
                data-tipo={t}
                aria-pressed={!ocultos.has(t)}
                onClick={() => alternarTipo(t)}
              >
                <AmostraDoTraco
                  tipo={t}
                  cor={COR[vista]}
                  espessura={2}
                  seta={t === "dependencia" || t === "influencia"}
                  largura={24}
                />
                {NOME_DO_TIPO[t]}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ------------------------------------------------ mapa */}
      <div
        ref={caixa}
        className="mapa-rel-caixa relative w-full overflow-hidden"
        style={{ height: tela.h || 320 }}
      >
        {estado.tipo === "carregando" && (
          <p className="m-0 grid h-full place-items-center v3-legenda text-v3-texto-3">
            Carregando as relações…
          </p>
        )}
        {estado.tipo === "erro" && (
          <div className="grid h-full place-items-center p-6">
            <div className="flex max-w-sm flex-col items-center gap-3 text-center">
              <p className="m-0 v3-legenda text-v3-texto-2">
                {estado.mensagem}
              </p>
              <button
                type="button"
                className="mapa-rel-opcao"
                onClick={() => setTentativa((t) => t + 1)}
              >
                Tentar de novo
              </button>
            </div>
          </div>
        )}
        {estado.tipo === "pronto" && tela.w > 0 && (
          <svg
            width={tela.w}
            height={tela.h}
            viewBox={`0 0 ${tela.w} ${tela.h}`}
            role="group"
            aria-label={`Mapa de relações entre países, ${vista === "presente" ? "hoje" : `cenário ${vista}`}. ${visiveis.length} relações. A mesma informação está na lista abaixo.`}
            className="block select-none"
            onClick={(e) => {
              if (
                (e.target as Element).classList.contains("mapa-rel-terra") ||
                e.target === e.currentTarget
              )
                setSelecao(null);
            }}
          >
            <g
              transform={`translate(${quadro.tx} ${quadro.ty}) scale(${quadro.k})`}
              aria-hidden="true"
            >
              {mapa.paises.map((p) => (
                <path
                  key={p.id || p.d.slice(0, 20)}
                  d={p.d}
                  className="mapa-rel-terra"
                  data-envolvido={envolvidos.has(p.id) || undefined}
                  data-selecionado={p.id === isoNumSel || undefined}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </g>

            {/* ligações */}
            <g className="mapa-rel-linhas" data-vista={vista} key={vista}>
              {visiveis.map((x) => {
                const a = posicao.get(x.origem);
                const b = posicao.get(x.destino);
                if (!a || !b) return null;
                const mesmoPar = visiveis.filter(
                  (y) =>
                    parDe(y.origem, y.destino) === parDe(x.origem, x.destino),
                );
                const comSeta = x.direcao !== "bidirecional";
                const [de, para] =
                  x.direcao === "destino_para_origem" ? [b, a] : [a, b];
                const { d, seta } = arco(
                  de,
                  para,
                  mesmoPar.indexOf(x),
                  comSeta,
                );
                const chave = chaveDe(x);
                const sel = ligSel === chave;
                const apagada =
                  (paisSel && x.origem !== paisSel && x.destino !== paisSel) ||
                  (ligSel && !sel);
                const w = ESPESSURA[x.intensidade] + (sel ? 1 : 0);
                const rotulo = `${parEmTexto(x, nome)}: ${NOME_DO_TIPO[x.tipo].toLowerCase()}, intensidade ${x.intensidade}, confiança ${x.confianca}.`;
                return (
                  <g
                    key={chave}
                    role="button"
                    tabIndex={0}
                    aria-pressed={sel}
                    aria-label={rotulo}
                    className="mapa-rel-alvo mapa-rel-ligacao"
                    opacity={apagada ? 0.18 : 1}
                    onClick={() => escolher({ tipo: "ligacao", chave })}
                    onKeyDown={ativar(() =>
                      escolher({ tipo: "ligacao", chave }),
                    )}
                  >
                    <path
                      d={d}
                      className="mapa-rel-anel"
                      style={{ strokeWidth: w + 7, strokeOpacity: 0.9 }}
                      strokeLinecap="round"
                    />
                    {sel && (
                      <path
                        d={d}
                        fill="none"
                        stroke="var(--color-v3-acao)"
                        strokeOpacity={0.2}
                        strokeWidth={w + 8}
                        strokeLinecap="round"
                      />
                    )}
                    <path
                      d={d}
                      fill="none"
                      stroke={COR[x.cenario]}
                      strokeWidth={w}
                      strokeDasharray={TRACO[x.tipo] || undefined}
                      strokeLinecap="round"
                    />
                    {seta && (
                      <path
                        d={seta}
                        fill="none"
                        stroke={COR[x.cenario]}
                        strokeWidth={1.8}
                        strokeLinejoin="round"
                        strokeLinecap="round"
                      />
                    )}
                    <path
                      d={d}
                      fill="none"
                      stroke="transparent"
                      strokeWidth={18}
                      pointerEvents="stroke"
                    />
                  </g>
                );
              })}
            </g>

            {/* países */}
            {quadro.nos.map((n) => {
              const sel = paisSel === n.iso3;
              const temRelacao = visiveis.some(
                (x) => x.origem === n.iso3 || x.destino === n.iso3,
              );
              const apagado =
                (paisSel &&
                  !sel &&
                  !visiveis.some(
                    (x) =>
                      (x.origem === paisSel && x.destino === n.iso3) ||
                      (x.destino === paisSel && x.origem === n.iso3),
                  )) ||
                !temRelacao;
              const qtd = visiveis.filter(
                (x) => x.origem === n.iso3 || x.destino === n.iso3,
              ).length;
              return (
                <g
                  key={n.iso3}
                  role="button"
                  tabIndex={0}
                  aria-pressed={sel}
                  aria-label={`${n.info.nome}: ${qtd === 1 ? "1 relação" : `${qtd} relações`} nesta vista${n.fora ? ", fora do quadro" : ""}.`}
                  className="mapa-rel-alvo mapa-rel-no"
                  data-selecionado={sel || undefined}
                  data-apagado={apagado || undefined}
                  onClick={() => escolher({ tipo: "pais", iso: n.iso3 })}
                  onKeyDown={ativar(() =>
                    escolher({ tipo: "pais", iso: n.iso3 }),
                  )}
                >
                  <circle cx={n.x} cy={n.y} r={22} fill="transparent" />
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r={11}
                    className="mapa-rel-anel"
                    style={{ strokeWidth: 2.5 }}
                  />
                  <g opacity={apagado ? 0.4 : 1}>
                    {n.fora ? (
                      <circle
                        cx={n.x}
                        cy={n.y}
                        r={4.5}
                        fill="var(--color-v3-superficie)"
                        stroke="var(--color-v3-texto-2)"
                        strokeWidth={1.6}
                        strokeDasharray="2 2"
                      />
                    ) : (
                      <>
                        {sel && (
                          <circle
                            cx={n.x}
                            cy={n.y}
                            r={9}
                            fill="none"
                            stroke="var(--color-v3-acao)"
                            strokeWidth={2}
                          />
                        )}
                        <circle
                          cx={n.x}
                          cy={n.y}
                          r={n.iso3 === foco ? 5.5 : 4.5}
                          fill="var(--color-v3-texto)"
                          stroke="var(--color-v3-superficie)"
                          strokeWidth={2}
                        />
                      </>
                    )}
                  </g>
                  {n.rotulo && (
                    <text
                      x={n.rotulo.x}
                      y={n.rotulo.y}
                      textAnchor={n.rotulo.ancora}
                      className="mapa-rel-rotulo"
                    >
                      {textoDoRotulo(n)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        )}
        {estado.tipo === "pronto" && visiveis.length === 0 && (
          <p className="pointer-events-none absolute inset-x-4 bottom-4 m-0 rounded-[10px] border border-v3-linha bg-v3-superficie px-3 py-2 text-center v3-legenda text-v3-texto-2">
            {daVista.length === 0
              ? vista === "presente"
                ? "A base não registra relações entre países neste período."
                : `O cenário ${vista} não traz relações entre países.`
              : "Nenhum tipo de relação marcado. Marque um tipo acima."}
          </p>
        )}
      </div>

      {/* legenda: o que a espessura e a seta querem dizer */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 v3-legenda text-v3-texto-3">
        <span className="inline-flex items-center gap-2">
          Intensidade:
          {(["baixa", "moderada", "alta"] as const).map((i) => (
            <span key={i} className="inline-flex items-center gap-1.5">
              <AmostraDoTraco
                tipo="cooperacao"
                cor={COR[vista]}
                espessura={ESPESSURA[i]}
                largura={22}
              />
              {i}
            </span>
          ))}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <AmostraDoTraco
            tipo="cooperacao"
            cor={COR[vista]}
            espessura={2}
            seta
            largura={26}
          />
          sentido documentado
        </span>
        {/* atribuição exigida pela ODbL (paises-iso3.json); créditos completos em CREDITOS-DE-TERCEIROS.md */}
        <span className="sm:ml-auto">
          Mapa: Natural Earth · países:{" "}
          <a href="https://github.com/mledoze/countries" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-v3-texto-2">
            mledoze/countries
          </a>{" "}
          (ODbL 1.0)
        </span>
      </div>

      {/* ------------------------------------------------ detalhe da seleção */}
      <div ref={detalhe} aria-live="polite">
        {(relacaoSel || paisSel) && (
          <div className="v3-entra flex flex-col gap-3 rounded-[14px] border border-v3-linha-forte bg-v3-superficie p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <p className="m-0 flex flex-col gap-0.5">
                <span className="v3-corpo font-semibold text-v3-texto">
                  {relacaoSel ? parEmTexto(relacaoSel, nome) : nome(paisSel!)}
                </span>
                <span className="v3-legenda text-v3-texto-3">
                  {vista === "presente" ? "Hoje" : `Cenário ${vista}`}
                  {relacaoSel
                    ? ""
                    : ` · ${doPais.length === 1 ? "1 relação" : `${doPais.length} relações`} nesta vista`}
                </span>
              </p>
              <button
                type="button"
                className="mapa-rel-opcao shrink-0 px-2.5"
                aria-label="Fechar o detalhe"
                onClick={() => setSelecao(null)}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <ul className="m-0 flex list-none flex-col divide-y divide-v3-linha p-0">
              {(relacaoSel ? [relacaoSel] : doPais).map((x) => (
                <li key={chaveDe(x)} className="py-3 first:pt-0 last:pb-0">
                  <ItemDeRelacao
                    x={x}
                    nome={nome}
                    comFontes
                    mostrarPar={!relacaoSel}
                  />
                </li>
              ))}
            </ul>
            {paisSel && doPais.length === 0 && (
              <p className="m-0 v3-legenda text-v3-texto-2">
                Nenhuma relação deste país com os filtros atuais.
              </p>
            )}
          </div>
        )}
      </div>

      {/* ------------------------------------------------ alternativa em texto */}
      {estado.tipo === "pronto" && (
        <details className="group border-t border-v3-linha pt-3">
          <summary className="flex min-h-11 cursor-pointer list-none items-center v3-link v3-legenda [&::-webkit-details-marker]:hidden">
            {visiveis.length === 1
              ? "Ver a relação em lista"
              : `Ver as ${visiveis.length} relações em lista`}
          </summary>
          <ul className="m-0 mt-2 flex list-none flex-col divide-y divide-v3-linha p-0">
            {visiveis.map((x) => (
              <li key={chaveDe(x)} className="py-3">
                <ItemDeRelacao x={x} nome={nome} comFontes />
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

/** Uma relação em texto: par, tipo, intensidade e confiança em palavras, o que diz e as fontes. */
function ItemDeRelacao({
  x,
  nome,
  comFontes,
  mostrarPar = true,
}: {
  x: RelacaoEntrePaises;
  nome: (iso: string) => string;
  comFontes?: boolean;
  mostrarPar?: boolean;
}) {
  return (
    <div className="flex flex-col gap-2">
      <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1">
        <AmostraDoTraco
          tipo={x.tipo}
          cor={COR[x.cenario]}
          espessura={ESPESSURA[x.intensidade]}
          seta={x.direcao !== "bidirecional"}
        />
        {mostrarPar && (
          <span className="v3-corpo font-medium text-v3-texto">
            {parEmTexto(x, nome)}
          </span>
        )}
        <span className="v3-corpo text-v3-texto-2">{NOME_DO_TIPO[x.tipo]}</span>
      </p>
      <p className="m-0 v3-legenda text-v3-texto-2">
        Intensidade{" "}
        <strong className="font-medium text-v3-texto">{x.intensidade}</strong> ·
        confiança{" "}
        <strong className="font-medium text-v3-texto">{x.confianca}</strong>
        {x.mudanca && <> · {TEXTO_DA_MUDANCA[x.mudanca].toLowerCase()}</>}
      </p>
      {x.descricao && (
        <p className="m-0 v3-corpo text-v3-texto">{x.descricao}</p>
      )}
      {comFontes &&
        (x.fontes?.length ? (
          <ul
            aria-label="Fontes"
            className="m-0 flex list-none flex-col gap-2.5 p-0"
          >
            {x.fontes.map((f, i) => (
              <li
                key={`${f.veiculo}-${i}`}
                className="mapa-rel-citacao flex flex-col gap-1"
              >
                {f.citacao ? (
                  <q className="v3-legenda text-v3-texto">{f.citacao}</q>
                ) : (
                  <span className="v3-legenda text-v3-texto">{f.titulo}</span>
                )}
                <span className="v3-legenda text-v3-texto-3">
                  {f.url ? (
                    <a
                      href={f.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="v3-link"
                    >
                      {f.veiculo}
                    </a>
                  ) : (
                    f.veiculo
                  )}
                  , <span className="v3-dados">{dataCurta(f.data)}</span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="m-0 v3-legenda text-v3-texto-3">
            {x.cenario === "presente"
              ? `${x.evidencias.length === 1 ? "1 afirmação registrada" : `${x.evidencias.length} afirmações registradas`} na base. O trecho de cada uma aparece aqui quando a rota trouxer as fontes.`
              : "Projeção da análise, sem fonte direta para este cenário."}
          </p>
        ))}
    </div>
  );
}

export default MapaDeRelacoes;
