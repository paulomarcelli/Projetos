/**
 * O desenho do mapa de relações (só o SVG): o mundo, as ligações, os nós e os nomes. Não busca nem guarda dados: recebe
 * a rede, a câmera e a seleção. É o mesmo desenho na página, na análise, na comparação dos futuros e na landing.
 *
 * O que cada coisa quer dizer:
 * - traço cheio: observado hoje, com fonte. Traço partido: projeção do cenário;
 * - espessura: intensidade; seta: um age sobre o outro;
 * - cor em Hoje: neutra, e âmbar onde há tensão. Cor no cenário: a do cenário só no que MUDA; o que segue igual apaga;
 * - bolinha: país; quadrado: organização, na sede; ponto vazado ligado por um fio: ator de dentro do país.
 */
import { memo, useCallback, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import type { Vista } from "../../../types/cenario";
import { prepararMapa, type PaisDesenhado } from "../geo/mundo";
import { infoDoPais, NOME_DO_TIPO } from "./dados";
import { ALTURA_DA_PILULA, caminhoDaCurva, larguraDoTexto, pontaDaSeta, pontoDaCurva, textoDoRotulo, type Camera, type NoPosto, type Retangulo, type Tela } from "./geometria";
import { SimboloNoMapa } from "./Glifos";
import { FAMILIA, nomeDoPar, type LigacaoNaVista, type No, type Rede } from "./rede";
import { abrirPais, acompanhar, desenhar as desenharParado, lugaresDoMundo, type Desenho, type Lugares } from "./tracado";

export type Selecao = { tipo: "no"; id: string } | { tipo: "ligacao"; id: string } | null;

export const ESPESSURA = [1.4, 2.5, 4] as const;

type Papel = "citado" | "foco" | "membro" | "selecionado" | "muda";

/** O mundo. Só redesenha quando o papel de algum país muda; mover a câmera mexe só no `transform` de fora. */
const Mundo = memo(
  function Mundo({ paises, papeis }: { paises: PaisDesenhado[]; papeis: Map<string, Papel>; assinatura: string }) {
    return (
      <>
        {paises.map((p, i) => (
          <path key={`${p.id}-${i}`} d={p.d} className="mapa-rel-terra" data-papel={papeis.get(p.id)} vectorEffect="non-scaling-stroke" />
        ))}
      </>
    );
  },
  (a, b) => a.paises === b.paises && a.assinatura === b.assinatura,
);

export interface PropsDoMapa {
  rede: Rede;
  itens: LigacaoNaVista[];
  vista: Vista;
  tela: Tela;
  cam: Camera;
  /** Durante um gesto, curvas, nomes e pílulas só acompanham a câmera; o lugar deles é escolhido quando ela para. */
  emMovimento?: boolean;
  finos?: PaisDesenhado[] | null;
  selecao?: Selecao;
  onEscolher?: (s: Selecao) => void;
  /** Mapa parado (comparação, landing): nada recebe foco nem toque. */
  estatico?: boolean;
  /** As linhas se desenham uma a uma quando o mapa entra na tela (landing). */
  desenhar?: boolean;
  /** Escreve em cima da linha o que ela é, só nas ligações do que foi escolhido. */
  comTexto?: boolean;
  /** Área coberta por controles, onde nenhum nome deve cair. */
  reservado?: Retangulo[];
  rotulo?: string;
}

const NOME_DA_VISTA: Record<Vista, string> = { presente: "hoje", A: "cenário A", B: "cenário B", C: "cenário C" };

/** O que se guarda de um desenho para o outro: o mundo daquela câmera e o último desenho parado. */
interface Guarda {
  mundo: { rede: Rede; cam: Camera; tela: Tela; reservado?: Retangulo[]; lugares: Lugares } | null;
  parado: { conteudo: string; desenho: Desenho } | null;
}

export function Mapa({ rede, itens, vista, tela, cam, emMovimento = false, finos, selecao = null, onEscolher, estatico = false, desenhar = false, comTexto = true, reservado, rotulo }: PropsDoMapa) {
  const mundo = prepararMapa();
  const [sobre, setSobre] = useState<Selecao>(null);
  const noSel = selecao?.tipo === "no" ? (rede.nos.find((n) => n.id === selecao.id) ?? null) : null;
  const ligSel = selecao?.tipo === "ligacao" ? (itens.find((x) => x.l.id === selecao.id) ?? null) : null;

  // O país aberto: o escolhido, ou o dono do ator interno escolhido, ou o da ligação escolhida.
  const aberto = useMemo(() => {
    if (noSel) return noSel.especie === "interno" ? noSel.pais! : noSel.especie === "pais" ? noSel.id : null;
    if (ligSel) return rede.nos.find((n) => n.especie === "interno" && (n.id === ligSel.l.de || n.id === ligSel.l.para))?.pais ?? null;
    return null;
  }, [noSel, ligSel, rede]);

  // ---------------------------------------------------------------- lugar de tudo (ver tracado.ts)
  const daVista = useMemo(() => new Set(itens.flatMap((x) => [x.l.de, x.l.para])), [itens]);
  const ligadoASel = useCallback((x: LigacaoNaVista) => ligSel?.l.id === x.l.id || (!!noSel && (x.l.de === noSel.id || x.l.para === noSel.id)), [ligSel, noSel]);
  const guarda = useRef<Guarda>({ mundo: null, parado: null });
  const desenho = useMemo((): Desenho => {
    const g = guarda.current;
    const conteudo = [vista, aberto, noSel?.id, ligSel?.l.id, ...itens.map((x) => x.l.id)].join("|");
    if (emMovimento && g.parado?.conteudo === conteudo) return acompanhar(g.parado.desenho, rede, cam, tela, reservado);
    if (!g.mundo || g.mundo.rede !== rede || g.mundo.cam !== cam || g.mundo.tela !== tela || g.mundo.reservado !== reservado)
      g.mundo = { rede, cam, tela, reservado, lugares: lugaresDoMundo(rede, cam, tela, { reservado, comInternos: !estatico }) };
    const lugares = aberto ? abrirPais(g.mundo.lugares, rede, aberto, tela) : g.mundo.lugares;
    const escolhidos = new Set([noSel?.id, ligSel?.l.de, ligSel?.l.para].filter((i): i is string => !!i));
    const desenho = desenharParado(lugares, itens, { vista, foco: rede.foco, tela, escolhidos, ligado: ligadoASel, comTexto });
    g.parado = { conteudo, desenho };
    return desenho;
  }, [rede, itens, vista, cam, tela, reservado, estatico, comTexto, aberto, noSel, ligSel, ligadoASel, emMovimento]);

  // ---------------------------------------------------------------- cor de cada país
  const { papeis, assinatura } = useMemo(() => {
    const m = new Map<string, Papel>();
    const por = (iso: string | null | undefined, papel: Papel) => {
      const n = iso ? infoDoPais(iso)?.isoNum : undefined;
      if (n) m.set(n, papel);
    };
    const no = (id: string) => rede.nos.find((n) => n.id === id);
    for (const iso of rede.paisesCitados) por(iso, "citado");
    if (vista === "presente") por(rede.foco, "foco");
    else for (const x of itens) if (x.muda) for (const id of [x.l.de, x.l.para]) if (no(id)?.especie === "pais") por(id, "muda");
    for (const n of [noSel, ...(ligSel ? [no(ligSel.l.de), no(ligSel.l.para)] : [])]) for (const iso of n?.membros?.[vista] ?? []) por(iso, "membro");
    if (noSel) por(noSel.especie === "interno" ? noSel.pais : noSel.especie === "pais" ? noSel.id : null, "selecionado");
    if (ligSel) for (const id of [ligSel.l.de, ligSel.l.para]) if (no(id)?.especie === "pais") por(id, "selecionado");
    return { papeis: m, assinatura: [...m].map(([k, v]) => k + v).join() };
  }, [rede, vista, itens, noSel, ligSel]);

  if (tela.w <= 0) return null;
  const temSelecao = !!noSel || !!ligSel;
  const escolher = (s: Selecao) => onEscolher?.(selecao && s && selecao.tipo === s.tipo && selecao.id === s.id ? null : s);
  const alvo = (s: NonNullable<Selecao>) => ({
    onClick: () => escolher(s),
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      e.stopPropagation();
      escolher(s);
    },
    onPointerEnter: () => setSobre(s),
    onPointerLeave: () => setSobre(null),
    onFocus: () => setSobre(s),
    onBlur: () => setSobre(null),
  });
  const linhaSobre = sobre?.tipo === "ligacao" ? sobre.id : null;
  // a marca de borda só aparece quando alguma linha sai dela: sozinha, ela não diz nada
  const comLinha = new Set(desenho.curvas.flatMap(({ x }) => [x.l.de, x.l.para]));
  const nos = desenho.nos.filter((p) => !p.fora || comLinha.has(p.no.id) || p.no.id === noSel?.id);

  return (
    <svg
      width={tela.w}
      height={tela.h}
      viewBox={`0 0 ${tela.w} ${tela.h}`}
      role={estatico ? "img" : "group"}
      aria-label={rotulo ?? `Mapa de relações, ${NOME_DA_VISTA[vista]}: ${itens.length} ${itens.length === 1 ? "relação" : "relações"}. A mesma informação está na lista.`}
      className="mapa-rel-svg"
      data-vista={vista}
      data-desenha={desenhar || undefined}
      onClick={(e) => {
        const t = e.target as Element;
        if (t === e.currentTarget || t.classList.contains("mapa-rel-terra")) onEscolher?.(null);
      }}
    >
      <g transform={`translate(${cam.x.toFixed(2)} ${cam.y.toFixed(2)}) scale(${cam.k.toFixed(4)})`} aria-hidden="true">
        <Mundo paises={finos ?? mundo.paises} papeis={papeis} assinatura={assinatura} />
      </g>

      {/* ligações: primeiro o que segue igual, por cima o que muda */}
      <g className="mapa-rel-linhas" key={vista} aria-hidden="true">
        {[...desenho.curvas]
          .sort((a, b) => Number(a.x.muda) - Number(b.x.muda) || Number(ligadoASel(a.x)) - Number(ligadoASel(b.x)))
          .map(({ x, curva, grau, seta }, i) => {
            const d = caminhoDaCurva(curva);
            // no cenário, o que segue igual não disputa espessura com o que muda
            const w = x.e.mudanca === "mantida" ? 1.4 : ESPESSURA[grau];
            const minha = ligadoASel(x);
            return (
              <g
                key={x.l.id}
                className="mapa-rel-linha"
                data-tom={x.e.mudanca ? undefined : FAMILIA[x.e.tipo]}
                data-muda={x.muda || undefined}
                data-acaba={!x.e.existe || undefined}
                data-apagada={(temSelecao && !minha) || undefined}
                data-sobre={linhaSobre === x.l.id || undefined}
                style={desenhar ? ({ "--i": i } as CSSProperties) : undefined}
              >
                <path d={d} className="mapa-rel-capa" strokeWidth={w + 4} pathLength={desenhar ? 1 : undefined} />
                {(minha || linhaSobre === x.l.id) && <path d={d} className="mapa-rel-brilho" strokeWidth={w + 9} />}
                <path d={d} className="mapa-rel-traco" strokeWidth={w} pathLength={desenhar ? 1 : undefined} strokeDasharray={desenhar ? undefined : !x.e.existe ? "1 6" : x.muda ? `${6 + w} ${4 + w}` : undefined} />
                {seta && <path d={pontaDaSeta(curva, 9 + w * 1.5)} className="mapa-rel-seta" />}
              </g>
            );
          })}
      </g>

      {/* fios: do ator interno ao país, e do nó afastado ao lugar certo */}
      <g aria-hidden="true">
        {nos.map((p) => {
          if (p.no.especie === "interno") {
            // com uma relação entre os dois, a própria linha já os liga
            const pais = desenho.curvas.some(({ x }) => (x.l.de === p.no.id && x.l.para === p.no.pais) || (x.l.para === p.no.id && x.l.de === p.no.pais)) ? null : desenho.nos.find((q) => q.no.id === p.no.pais);
            return pais ? <line key={p.no.id} x1={pais.x} y1={pais.y} x2={p.x} y2={p.y} className="mapa-rel-fio" /> : null;
          }
          return !p.fora && Math.hypot(p.x - p.ax, p.y - p.ay) > 5 ? (
            <g key={p.no.id}>
              <line x1={p.ax} y1={p.ay} x2={p.x} y2={p.y} className="mapa-rel-fio" />
              <circle cx={p.ax} cy={p.ay} r={1.6} className="mapa-rel-lugar" />
            </g>
          ) : null;
        })}
      </g>

      {/* área de toque de cada linha, larga e invisível */}
      {!estatico && (
        <g aria-hidden="true">
          {desenho.curvas.map(({ x, curva }) => {
            const { onClick, onPointerEnter, onPointerLeave } = alvo({ tipo: "ligacao", id: x.l.id });
            return <path key={x.l.id} d={caminhoDaCurva(curva)} className="mapa-rel-toque" {...{ onClick, onPointerEnter, onPointerLeave }} />;
          })}
        </g>
      )}

      {/* as pílulas: o que é (hoje) ou o que muda (cenário), em cima da própria linha */}
      <g>
        {desenho.curvas.map(({ x, curva, grau }) => {
          const p = desenho.pilulas.get(x.l.id);
          const sel = ligSel?.l.id === x.l.id;
          const minha = ligadoASel(x);
          // com algo escolhido, só as ligações dele falam
          const dentro = p && (!temSelecao || minha) && (
            <g
              transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}
              className="mapa-rel-pilula"
              data-tom={x.e.mudanca ? undefined : FAMILIA[x.e.tipo]}
              data-muda={x.muda || undefined}
              data-selecionada={sel || undefined}
            >
              <rect x={-p.largura / 2} y={-ALTURA_DA_PILULA / 2} width={p.largura} height={ALTURA_DA_PILULA} rx={ALTURA_DA_PILULA / 2} />
              <g transform={`translate(${p.texto ? -p.largura / 2 + ALTURA_DA_PILULA / 2 + 1 : 0} 0)`} className="mapa-rel-simbolo">
                <SimboloNoMapa e={x.e} />
              </g>
              {p.texto && (
                <text x={-p.largura / 2 + ALTURA_DA_PILULA} y={4}>
                  {p.texto}
                </text>
              )}
            </g>
          );
          if (estatico) return dentro ? <g key={x.l.id}>{dentro}</g> : null;
          return (
            <g
              key={x.l.id}
              role="button"
              // o Tab passa pelos países; as ligações entram na fila quando o país delas está aberto (e estão sempre na lista)
              tabIndex={minha ? 0 : -1}
              aria-pressed={sel}
              aria-label={`${nomeDoPar(rede, x.l, x.e)}: ${descreverEstado(x)}.`}
              className="mapa-rel-alvo"
              {...alvo({ tipo: "ligacao", id: x.l.id })}
            >
              <path d={caminhoDaCurva(curva)} className="mapa-rel-anel" strokeWidth={ESPESSURA[grau] + 6} />
              {p && <circle cx={p.x} cy={p.y} r={22} fill="transparent" />}
              {dentro}
            </g>
          );
        })}
      </g>

      {/* nós */}
      <g>
        {nos.map((p) => {
          const sel = noSel?.id === p.no.id;
          const naLigacao = !!ligSel && (ligSel.l.de === p.no.id || ligSel.l.para === p.no.id);
          const vizinho = !!noSel && itens.some((x) => (x.l.de === noSel.id && x.l.para === p.no.id) || (x.l.para === noSel.id && x.l.de === p.no.id));
          const apagado = temSelecao ? !(sel || naLigacao || vizinho || p.no.especie === "interno") : !daVista.has(p.no.id);
          const marca = (
            <>
              <g className="mapa-rel-marca" data-apagado={apagado || undefined}>
                {(sel || naLigacao) && <circle cx={p.x} cy={p.y} r={p.r + 5} className="mapa-rel-halo" />}
                {p.fora ? (
                  <circle cx={p.x} cy={p.y} r={p.r} className="mapa-rel-no-fora" />
                ) : p.no.especie === "organizacao" ? (
                  <rect x={p.x - p.r} y={p.y - p.r} width={p.r * 2} height={p.r * 2} rx={2.5} className="mapa-rel-no-org" />
                ) : p.no.especie === "interno" ? (
                  <circle cx={p.x} cy={p.y} r={p.r} className="mapa-rel-no-interno" />
                ) : (
                  <circle cx={p.x} cy={p.y} r={p.r} className="mapa-rel-no-pais" />
                )}
              </g>
              {p.rotulo && (
                <text x={p.rotulo.x} y={p.rotulo.y} textAnchor={p.rotulo.ancora} className="mapa-rel-rotulo" data-apagado={apagado || undefined} data-foco={p.no.id === rede.foco || sel || naLigacao || undefined}>
                  {textoDoRotulo(p)}
                  {p.extra && <tspan className="mapa-rel-extra"> {p.extra}</tspan>}
                </text>
              )}
            </>
          );
          if (estatico) return <g key={p.no.id}>{marca}</g>;
          return (
            <g key={p.no.id} role="button" tabIndex={0} aria-pressed={sel} aria-label={descreverNo(p, itens)} className="mapa-rel-alvo" {...alvo({ tipo: "no", id: p.no.id })}>
              <circle cx={p.x} cy={p.y} r={22} fill="transparent" />
              <circle cx={p.x} cy={p.y} r={p.r + 6} className="mapa-rel-anel" strokeWidth={2.5} />
              {marca}
            </g>
          );
        })}
      </g>

      {!estatico && sobre && !emMovimento && !(selecao?.tipo === sobre.tipo && selecao.id === sobre.id) && <Dica sobre={sobre} desenho={desenho} rede={rede} tela={tela} />}
    </svg>
  );
}

/** A dica ao passar o mouse (ou focar): quem são os dois lados e como está a relação. Do nó, só o que o nome não diz. */
function Dica({ sobre, desenho, rede, tela }: { sobre: NonNullable<Selecao>; desenho: Desenho; rede: Rede; tela: Tela }) {
  let ponto: { x: number; y: number; r: number };
  let linhas: [string, string];
  if (sobre.tipo === "ligacao") {
    const c = desenho.curvas.find((y) => y.x.l.id === sobre.id);
    if (!c) return null;
    const p = desenho.pilulas.get(sobre.id) ?? pontoDaCurva(c.curva, 0.5);
    ponto = { x: p.x, y: p.y, r: 13 };
    linhas = [nomeDoPar(rede, c.x.l, c.x.e, "curto"), maiuscula(descreverEstado(c.x))];
  } else {
    const p = desenho.nos.find((n) => n.no.id === sobre.id);
    if (!p || (p.rotulo && !p.extra)) return null;
    ponto = { x: p.x, y: p.y, r: 12 };
    linhas = [p.no.nome, p.extra ? `${p.extra.slice(1) === "1" ? "1 ator" : `${p.extra.slice(1)} atores`} de dentro do país: toque para abrir` : ""];
  }
  const w = Math.max(larguraDoTexto(linhas[0], 13, 600), larguraDoTexto(linhas[1], 12)) + 26;
  const h = linhas[1] ? 48 : 30;
  const x = Math.max(6, Math.min(tela.w - w - 6, ponto.x - w / 2));
  const y = ponto.y - ponto.r - 6 - h > 4 ? ponto.y - ponto.r - 6 - h : ponto.y + ponto.r + 6;
  return (
    <g className="mapa-rel-dica" transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} aria-hidden="true">
      <rect width={w} height={h} rx={10} />
      <text x={13} y={20} className="mapa-rel-dica-titulo">
        {linhas[0]}
      </text>
      {linhas[1] && (
        <text x={13} y={37}>
          {linhas[1]}
        </text>
      )}
    </g>
  );
}

const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

const TEXTO_DA_MUDANCA: Record<string, string> = {
  mantida: "segue como hoje",
  reforcada: "ganha força",
  enfraquecida: "perde força",
  transformada: "muda de natureza",
  nova: "não existe hoje",
  ausente: "acaba neste cenário",
};

/** O estado em palavras, para a dica e o leitor de tela: "competição, intensidade alta, confiança moderada". */
export function descreverEstado({ e }: LigacaoNaVista): string {
  const partes = [NOME_DO_TIPO[e.tipo].toLowerCase()];
  if (e.mudanca) partes.push(TEXTO_DA_MUDANCA[e.mudanca]);
  if (e.intensidade) partes.push(`intensidade ${e.intensidade}`);
  if (!e.mudanca) partes.push(`confiança ${e.confianca}`);
  return partes.join(", ");
}

function descreverNo(p: NoPosto, itens: LigacaoNaVista[]): string {
  const { no } = p as { no: No };
  const n = itens.filter((x) => x.l.de === no.id || x.l.para === no.id).length;
  const partes = [`${no.nome}: ${n === 1 ? "1 relação" : `${n} relações`} nesta vista`];
  if (p.extra) partes.push(`${p.extra === "+1" ? "1 ator" : `${p.extra.slice(1)} atores`} de dentro do país`);
  if (p.fora) partes.push("fora do quadro");
  return `${partes.join(", ")}.`;
}
