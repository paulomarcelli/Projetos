/**
 * Mapa de relações de uma análise (design-system-v3 §33, refeito em 25/12/2026): na página Mapa de relações e nos
 * Fundamentos da análise.
 *
 * Quem lê vê quem se relaciona com quem hoje e o que muda em cada futuro, e chega à fonte com um toque:
 * - Hoje junta a análise e a base (GET /graph/countries). Se a base não responder, o mapa segue com a análise e avisa.
 * - Em A, B e C só o que MUDA ganha a cor do cenário; o resto apaga. É projeção, nunca previsão.
 * - Três jeitos de ver a mesma rede: o mapa, a comparação lado a lado e a tabela (a alternativa em texto).
 * - A legenda é o filtro: cada símbolo diz o que é e liga ou desliga o que ele marca.
 * - Ao lado do mapa (largo) ou embaixo (estreito), a lista e o detalhe com as fontes.
 */
import "./mapa-relacoes.css";
import { Columns2, Expand, LocateFixed, Map as IconeMapa, Minus, Plus, Table2, X } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import type { Vista } from "../../../types/cenario";
import type { Periodo } from "../../../types/grafo";
import type { Mudanca, TipoRelacao } from "../../../types/relacao";
import { useResultado } from "../../analysis/investigacao/contexto";
import { SeletorNativo } from "../../ui/native-select";
import { Segmentado } from "../../ui/segmentado";
import { useContornosFinos } from "../geo/finos";
import { useImprimindo } from "../../../hooks/useImprimindo";
import { Comparacao, TabelaDeRelacoes } from "./Comparar";
import { NOME_DO_TIPO } from "./dados";
import { DetalheDaLigacao, DetalheDoNo, ListaDeRelacoes } from "./Detalhes";
import { caixaEstreita, FAIXA_DE_BAIXO } from "./geometria";
import { GlifoDaMudanca, GlifoDoTipo } from "./Glifos";
import { Mapa, type Selecao } from "./Mapa";
import { anosDaRede, FAMILIA, ligacoesDaVista, noRecorte, ORDEM_DOS_TIPOS, ordenar, redeDaAnalise, resumoDaVista, SENTIDO_DO_TIPO, VISTAS, type LigacaoNaVista } from "./rede";
import { TelaCheia } from "./TelaCheia";
import { useCamera } from "./useCamera";
import { useMedida } from "./useMedida";
import { useRelacoesEntrePaises } from "./useRelacoesEntrePaises";

type Modo = "mapa" | "comparar" | "tabela";
const MODOS: { id: Modo; nome: string; icone: ReactNode }[] = [
  { id: "mapa", nome: "Mapa", icone: <IconeMapa size={16} aria-hidden="true" /> },
  { id: "comparar", nome: "Comparar", icone: <Columns2 size={16} aria-hidden="true" /> },
  { id: "tabela", nome: "Tabela", icone: <Table2 size={16} aria-hidden="true" /> },
];

const ORDEM_DAS_MUDANCAS: Mudanca[] = ["transformada", "nova", "reforcada", "enfraquecida", "ausente", "mantida"];
const NOME_DA_MUDANCA: Record<Mudanca, string> = {
  transformada: "Muda de natureza",
  nova: "Nasce",
  reforcada: "Ganha força",
  enfraquecida: "Perde força",
  ausente: "Acaba",
  mantida: "Segue como hoje",
};

/** O que a legenda liga e desliga: em Hoje, o tipo da relação; no cenário, o que muda. */
const chaveDoFiltro = (x: LigacaoNaVista): string => x.e.mudanca ?? x.e.tipo;

/** A partir desta largura a lista fica ao lado do mapa. */
const LARGO = 900;

/** `nivel` do título: 2 na página Mapa de relações (o mapa é o assunto da tela); 3 dentro da análise. */
export function MapaDeRelacoes({ nivel = 3 }: { nivel?: 2 | 3 } = {}) {
  const { r } = useResultado();
  const naPagina = nivel === 2;
  const Titulo = naPagina ? "h2" : "h3";
  const Subtitulo = naPagina ? "h3" : "h4";
  const idTitulo = useId();
  const [vista, setVista] = useState<Vista>("presente");
  const [modo, setModo] = useState<Modo>("mapa");
  const [periodo, setPeriodo] = useState<Periodo>(null);
  const [ocultos, setOcultos] = useState<Set<string>>(new Set());
  const [selecao, setSelecao] = useState<Selecao>(null);
  const [veioDaLista, setVeioDaLista] = useState(false);
  const [listaAberta, setListaAberta] = useState(false);
  const imprimindo = useImprimindo();
  const [cheio, setCheio] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const grafo = useRelacoesEntrePaises(r, periodo, tentativa);

  // ---------------------------------------------------------------- a rede
  const base = grafo.tipo === "pronto" ? grafo : null;
  const completa = useMemo(() => redeDaAnalise(r, base?.todos ?? []), [r, base?.todos]);
  // No recorte de período os nós, o quadro e as linhas continuam no lugar da rede inteira: o mapa não pula.
  const rede = useMemo(() => (periodo && base ? { ...redeDaAnalise(r, base.presente), nos: completa.nos, tracadas: completa.ligacoes, foco: completa.foco } : completa), [r, base, periodo, completa]);
  const daVista = useMemo(() => {
    const itens = ligacoesDaVista(rede, vista);
    return ordenar(vista === "presente" ? noRecorte(itens, periodo) : itens, rede.foco);
  }, [rede, vista, periodo]);
  const itens = useMemo(() => daVista.filter((x) => !ocultos.has(chaveDoFiltro(x))), [daVista, ocultos]);
  const anos = useMemo(() => anosDaRede(completa), [completa]);

  const ligSel = selecao?.tipo === "ligacao" ? (itens.find((x) => x.l.id === selecao.id) ?? null) : null;
  const noSel = selecao?.tipo === "no" ? (rede.nos.find((n) => n.id === selecao.id) ?? null) : null;
  const cenario = vista === "presente" ? null : (r.cenarios.find((c) => c.id === vista) ?? null);
  const semLugar = rede.nos.filter((n) => n.especie === "solto" && itens.some((x) => x.l.de === n.id || x.l.para === n.id));

  // ---------------------------------------------------------------- caixa e câmera
  const quadro = useMedida<HTMLDivElement>();
  const caixa = useMedida<HTMLDivElement>();
  const largo = quadro.tela.w >= LARGO;
  const mapa = useCamera({ caixa: caixa.el, tela: caixa.tela, nos: completa.nos, foco: completa.foco, assunto: r.id, rodaLivre: naPagina || cheio });
  const [perto, setPerto] = useState(false);
  useEffect(() => {
    if (!mapa.emMovimento) setPerto((p) => mapa.cam.k > (p ? 1.75 : 2.05));
  }, [mapa.emMovimento, mapa.cam.k]);
  const finos = useContornosFinos(perto);
  // onde ficam os controles e os atores sem lugar: nenhum nome cai embaixo deles
  const reservado = useMemo(() => {
    const { w, h } = caixa.tela;
    if (caixaEstreita(caixa.tela)) return [{ x0: 0, y0: h - FAIXA_DE_BAIXO, x1: w, y1: h }];
    return [
      { x0: w - 58, y0: h - 218, x1: w, y1: h },
      ...(semLugar.length ? [{ x0: 0, y0: h - 58, x1: Math.min(w - 70, 40 + semLugar.length * 120), y1: h }] : []),
    ];
  }, [caixa.tela, semLugar.length]);

  // ---------------------------------------------------------------- escolher e voltar
  const lado = useRef<HTMLElement>(null);
  const sentinela = useRef<HTMLSpanElement>(null);
  const ultima = useRef<string | null>(null);
  const noDe = (id: string) => rede.nos.find((n) => n.id === id);
  const escolher = (s: Selecao, daLista = false) => {
    setSelecao(s);
    setVeioDaLista(daLista);
    if (s?.tipo === "ligacao") {
      ultima.current = s.id;
      const l = rede.ligacoes.find((x) => x.id === s.id);
      const pontas = l ? [l.de, l.para].map(noDe).map((n) => (n?.especie === "interno" ? noDe(n.pais!) : n)) : [];
      mapa.mostrar(pontas.filter((n) => !!n));
    } else if (s) {
      const n = noDe(s.id);
      if (n) mapa.mostrar([n.especie === "interno" ? noDe(n.pais!)! : n]);
    }
    // embaixo do mapa, o começo do detalhe precisa aparecer sem a pessoa procurar
    if (s && !daLista && !largo) requestAnimationFrame(() => sentinela.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" }));
  };
  const voltar = () => {
    setSelecao(null);
    requestAnimationFrame(() => (lado.current?.querySelector<HTMLElement>(`[data-ligacao="${CSS.escape(ultima.current ?? "")}"]`) ?? lado.current)?.focus({ preventScroll: true }));
  };
  const trocarVista = (v: Vista) => {
    setVista(v);
    setOcultos(new Set());
  };
  const abrirNoMapa = (v: Vista, id?: string) => {
    trocarVista(v);
    setModo("mapa");
    if (id) {
      ultima.current = id;
      setSelecao({ tipo: "ligacao", id });
      setVeioDaLista(true);
    }
  };
  const alternar = (chave: string) =>
    setOcultos((o) => {
      const n = new Set(o);
      if (!n.delete(chave)) n.add(chave);
      return n;
    });
  const abreCheio = useRef<HTMLButtonElement>(null);
  const fecharCheio = useCallback(() => {
    setCheio(false);
    // o mapa volta para a página com um botão novo no lugar do que abriu: o foco vai para ele
    requestAnimationFrame(() => abreCheio.current?.focus({ preventScroll: true }));
  }, []);

  // sem relação nenhuma, hoje ou num cenário, um mapa vazio só ocuparia a tela
  if (!completa.ligacoes.length)
    return (
      <section aria-labelledby={idTitulo} className="flex flex-col gap-1">
        <Titulo id={idTitulo} className={naPagina ? "sr-only" : "m-0 v3-subtitulo text-v3-texto"}>
          Quem se relaciona com quem
        </Titulo>
        <p role="status" className="m-0 v3-corpo text-v3-texto-2">
          {grafo.tipo === "carregando" ? (
            "Buscando as relações entre os atores…"
          ) : grafo.tipo === "pronto" ? (
            "A análise não registrou relações entre os atores."
          ) : (
            <>
              A análise não registrou relações entre os atores, e a base de relações não respondeu.{" "}
              <button type="button" className="v3-link" onClick={() => setTentativa((t) => t + 1)}>
                Tentar de novo
              </button>
            </>
          )}
        </p>
      </section>
    );

  // ---------------------------------------------------------------- partes
  const vistas = (
    <Segmentado
      rotulo="Vista: hoje ou um cenário"
      valor={vista}
      onMudar={trocarVista}
      classe="v3-escolha mapa-rel-vistas"
      opcoes={VISTAS.filter((v) => v === "presente" || r.cenarios.some((c) => c.id === v)).map((v) => {
        const c = r.cenarios.find((x) => x.id === v);
        return {
          id: v,
          rotulo: c ? `Cenário ${v}, ${c.arquetipo.toLowerCase()}: ${c.nome}` : "Hoje",
          conteudo: c ? (
            <>
              <span className="v3-dados font-semibold">{v}</span>
              <span className="mapa-rel-so-largo">{c.arquetipo}</span>
            </>
          ) : (
            "Hoje"
          ),
        };
      })}
    />
  );

  const resumo = (
    <p className="m-0 v3-corpo text-v3-texto" aria-live="polite">
      {cenario && <span className="font-medium">{cenario.nome}. </span>}
      <span className={cenario ? "text-v3-texto-2" : undefined}>{resumoDaVista(itens, vista)}</span>
      {cenario && <span className="block v3-legenda text-v3-texto-3">Projeção da análise para {r.horizonte.inicio} a {r.horizonte.fim}, não previsão.</span>}
    </p>
  );

  const periodos = vista === "presente" && anos.length > 1 && (
    <SeletorNativo
      aria-label="Período das fontes"
      className="mapa-rel-periodo"
      value={periodo?.desde ?? ""}
      onChange={(e) => setPeriodo(e.target.value ? { desde: Number(e.target.value), ate: Number(e.target.value) } : null)}
    >
      <option value="">Todo o período</option>
      {anos.map((a) => (
        <option key={a} value={a}>
          Fontes de {a}
        </option>
      ))}
    </SeletorNativo>
  );

  const legenda = (
    <Legenda vista={vista} daVista={daVista} ocultos={ocultos} onAlternar={alternar} comInternos={rede.nos.some((n) => n.especie === "interno")}>
      {periodos}
    </Legenda>
  );

  const palco = (
    <div ref={quadro.ref} className="mapa-rel-palco" data-largo={largo || undefined} data-pagina={naPagina || undefined}>
      <div
        ref={caixa.ref}
        className="mapa-rel-caixa"
        role="group"
        tabIndex={0}
        aria-label="Mapa. Setas movem, mais e menos aproximam e afastam, zero centraliza."
        data-movendo={mapa.emMovimento || undefined}
        data-estreita={caixaEstreita(caixa.tela) || undefined}
        {...mapa.eventos}
      >
        <Mapa rede={rede} itens={itens} vista={vista} tela={caixa.tela} cam={mapa.cam} emMovimento={mapa.emMovimento} finos={finos} selecao={selecao} onEscolher={(s) => escolher(s)} reservado={reservado} />
        {semLugar.length > 0 && (
          <div role="group" aria-label="Atores sem lugar próprio no mapa" className="mapa-rel-soltos">
            {semLugar.map((n) => (
              <button key={n.id} type="button" className="mapa-rel-solto" aria-pressed={selecao?.tipo === "no" && selecao.id === n.id} title={n.nome} onClick={() => escolher(selecao?.tipo === "no" && selecao.id === n.id ? null : { tipo: "no", id: n.id })}>
                {n.curto}
              </button>
            ))}
          </div>
        )}
        <div className="mapa-rel-controles print:hidden">
          <button type="button" aria-label="Aproximar" onClick={() => mapa.aproximar(1.6, noSel ?? noDe(rede.foco ?? ""))}>
            <Plus size={18} aria-hidden="true" />
          </button>
          <button type="button" aria-label="Afastar" onClick={() => mapa.aproximar(1 / 1.6)}>
            <Minus size={18} aria-hidden="true" />
          </button>
          <button type="button" aria-label="Centralizar" disabled={!mapa.mexido} onClick={mapa.centralizar}>
            <LocateFixed size={17} aria-hidden="true" />
          </button>
          {!cheio && (
            <button ref={abreCheio} type="button" aria-label="Abrir em tela cheia" onClick={() => setCheio(true)}>
              <Expand size={17} aria-hidden="true" />
            </button>
          )}
        </div>
        {itens.length === 0 && (
          <p className="mapa-rel-vazio">
            {daVista.length > 0
              ? "Tudo está desligado na legenda. Ligue um item para ver as relações."
              : vista !== "presente"
                ? `A análise não descreve relações no cenário ${vista}.`
                : periodo
                  ? "Nenhuma relação tem fonte deste período."
                  : "Esta análise não registra relações hoje. Veja os cenários."}
          </p>
        )}
      </div>

      {!largo && !ligSel && !noSel && legenda}

      <aside ref={lado} aria-label="Relações em texto" tabIndex={-1} className="mapa-rel-lado">
        <span ref={sentinela} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 h-44 w-px" />
        {ligSel ? (
          <div key={ligSel.l.id} className="v3-entra">
            <DetalheDaLigacao Titulo={Subtitulo} x={ligSel} vista={vista} rede={rede} onVista={trocarVista} onVoltar={voltar} focar={veioDaLista} />
          </div>
        ) : noSel ? (
          <div key={noSel.id} className="v3-entra">
            <DetalheDoNo Titulo={Subtitulo} no={noSel} itens={itens} vista={vista} rede={rede} r={r} onAbrir={(id) => escolher({ tipo: "ligacao", id }, true)} onVoltar={voltar} focar={veioDaLista} />
          </div>
        ) : largo || naPagina || cheio || listaAberta || imprimindo ? (
          <ListaDeRelacoes Titulo={Subtitulo} itens={itens} vista={vista} rede={rede} onAbrir={(id) => escolher({ tipo: "ligacao", id }, true)} />
        ) : itens.length > 0 ? (
          <button type="button" className="hz-alvo v3-link v3-legenda" onClick={() => setListaAberta(true)}>
            {itens.length === 1 ? "Ver a relação em lista" : `Ver as ${itens.length} relações em lista`}
          </button>
        ) : null}
      </aside>
      {/* com algo escolhido no celular, o detalhe vem colado no mapa e a legenda desce */}
      {!largo && (ligSel || noSel) && legenda}
    </div>
  );

  const fecharSelecaoComEsc = (e: { key: string; preventDefault: () => void }) => {
    if (e.key === "Escape" && selecao && !cheio) {
      e.preventDefault();
      voltar();
    }
  };

  return (
    <section aria-labelledby={idTitulo} className="mapa-rel" onKeyDown={fecharSelecaoComEsc}>
      <div className={naPagina ? "sr-only" : "flex min-w-0 flex-col gap-1"}>
        <Titulo id={idTitulo} className="m-0 v3-subtitulo text-v3-texto">
          Quem se relaciona com quem
        </Titulo>
        {!naPagina && <p className="m-0 v3-legenda text-v3-texto-2 print:hidden">Hoje e em cada cenário. Toque num país ou numa linha para ver o porquê e as fontes.</p>}
      </div>
      <div className="mapa-rel-barra">
        {modo === "mapa" && !cheio && vistas}
        <Segmentado
          rotulo="Jeito de ver"
          valor={modo}
          onMudar={setModo}
          classe="v3-escolha mapa-rel-modos"
          opcoes={MODOS.map((m) => ({
            id: m.id,
            rotulo: m.nome,
            conteudo: (
              <>
                {m.icone}
                <span className="mapa-rel-so-largo">{m.nome}</span>
              </>
            ),
          }))}
        />
      </div>

      {modo === "mapa" &&
        (cheio ? (
          <TelaCheia titulo={`Mapa de relações: ${r.pergunta}`} aoFechar={fecharCheio} aoEsc={selecao ? voltar : undefined}>
            <div className="mapa-rel-barra">
              {vistas}
              <div className="mapa-rel-fechar">
                <button type="button" aria-label="Fechar a tela cheia" onClick={fecharCheio}>
                  <X size={20} aria-hidden="true" />
                </button>
              </div>
            </div>
            {resumo}
            {palco}
            {largo && legenda}
          </TelaCheia>
        ) : (
          <>
            {resumo}
            {palco}
            {largo && legenda}
          </>
        ))}
      {modo === "comparar" && <Comparacao rede={completa} r={r} onAbrir={abrirNoMapa} />}
      {modo === "tabela" && <TabelaDeRelacoes rede={completa} r={r} onAbrir={(id, v) => abrirNoMapa(v, id)} />}

      <div className="mapa-rel-pe">
        {grafo.tipo === "erro" && (
          <p className="m-0" role="status">
            A base de relações não respondeu: aqui está só o que a análise registra.{" "}
            <button type="button" className="v3-link" onClick={() => setTentativa((t) => t + 1)}>
              Tentar de novo
            </button>
          </p>
        )}
        {/* atribuição exigida pela ODbL (paises-iso3.json); créditos completos em CREDITOS-DE-TERCEIROS.md */}
        <p className="m-0">
          {base?.exemplo && "Dados de exemplo: relações e fontes são as da análise; a intensidade é ilustrativa. "}
          Mapa: Natural Earth · países:{" "}
          <a href="https://github.com/mledoze/countries" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-v3-texto-2">
            mledoze/countries
          </a>{" "}
          (ODbL 1.0)
        </p>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ legenda

function Legenda({ vista, daVista, ocultos, onAlternar, comInternos, children }: { vista: Vista; daVista: LigacaoNaVista[]; ocultos: Set<string>; onAlternar: (chave: string) => void; comInternos: boolean; children?: ReactNode }) {
  const presentes = new Set(daVista.map(chaveDoFiltro));
  const hoje = vista === "presente";
  const chaves: string[] = (hoje ? ORDEM_DOS_TIPOS : ORDEM_DAS_MUDANCAS).filter((c) => presentes.has(c));
  if (!chaves.length) return <div className="mapa-rel-legenda">{children}</div>;
  return (
    <div className="mapa-rel-legenda">
      <div role="group" aria-label={hoje ? "Tipos de relação (marque para mostrar)" : "O que muda (marque para mostrar)"} className="mapa-rel-chaves">
        {chaves.map((c) => (
          <button
            key={c}
            type="button"
            className="mapa-rel-chave"
            aria-pressed={!ocultos.has(c)}
            title={hoje ? SENTIDO_DO_TIPO[c as TipoRelacao] : undefined}
            data-tom={hoje ? FAMILIA[c as TipoRelacao] : undefined}
            data-vista={vista}
            data-muda={(!hoje && c !== "mantida") || undefined}
            onClick={() => onAlternar(c)}
          >
            {hoje ? <GlifoDoTipo tipo={c as TipoRelacao} tamanho={15} /> : <GlifoDaMudanca mudanca={c as Mudanca} tamanho={15} />}
            {hoje ? NOME_DO_TIPO[c as TipoRelacao] : NOME_DA_MUDANCA[c as Mudanca]}
          </button>
        ))}
      </div>
      {/* o período e a ajuda quebram de linha juntos: nenhum dos dois fica sozinho embaixo */}
      <div className="mapa-rel-legenda-fim">
        {children}
        <details className="v3-expansivel">
          <summary className="hz-alvo v3-link v3-legenda">Como ler</summary>
          <ul className="mapa-rel-como-ler">
            <li>
              <Amostra /> <span>Linha cheia: observado hoje, com fonte.</span>
            </li>
            <li>
              <Amostra tracejada /> <span>Linha partida, na cor do cenário: o que muda nele. É projeção.</span>
            </li>
            <li>
              <Amostra acaba /> <span>Linha de pontos: existe hoje e acaba no cenário.</span>
            </li>
            <li>
              <Amostra grossa /> <span>Mais grossa: relação mais intensa. Com seta: um lado age sobre o outro.</span>
            </li>
            <li>
              <Amostra tensa /> <span>Âmbar, em Hoje: competição ou conflito.</span>
            </li>
            <li>
              <svg width="30" height="14" viewBox="0 0 30 14" aria-hidden="true">
                <circle cx="7" cy="7" r="4.5" className="mapa-rel-no-pais" />
                <rect x="18" y="2.5" width="9" height="9" rx="2.5" className="mapa-rel-no-org" />
              </svg>
              <span>Bolinha: país. Quadrado: organização, na cidade da sede.</span>
            </li>
            {comInternos && (
              <li>
                <span className="mapa-rel-mais">+4</span> <span>Atores de dentro do país. Toque no país para abrir.</span>
              </li>
            )}
          </ul>
        </details>
      </div>
    </div>
  );
}

function Amostra({ tracejada, acaba, grossa, tensa }: { tracejada?: boolean; acaba?: boolean; grossa?: boolean; tensa?: boolean }) {
  return (
    <svg width="30" height="14" viewBox="0 0 30 14" aria-hidden="true" className="mapa-rel-amostra" data-tensa={tensa || undefined}>
      <path d={grossa ? "M2 7H20" : "M2 7H28"} strokeWidth={grossa ? 4 : 2} strokeDasharray={tracejada ? "6 4" : acaba ? "0.5 5" : undefined} />
      {grossa && <path d="M19 2 28 7 19 12Z" className="mapa-rel-amostra-seta" />}
    </svg>
  );
}

export default MapaDeRelacoes;
