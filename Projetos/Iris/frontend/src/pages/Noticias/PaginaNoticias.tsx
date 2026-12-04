/**
 * Central de notícias (Fase 3): lista das matérias coletadas (GDELT + RSS), novas em tempo real (SSE),
 * busca nas notícias (híbrida ou por palavras) e perguntas com resposta citada (RAG + GraphRAG).
 *
 * Integridade: nada é simulado. Sem servidor (prévia publicada) ou sem banco, a tela diz isso. Cada item
 * mostra veículo, data e link; a Iris guarda só um trecho, o texto integral fica no veículo.
 */
import { ArrowUp, Loader2, Radio, RefreshCw, Search, Sparkles, X } from "lucide-react";
import { type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LinkExterno } from "../../components/common/LinkExterno";
import { CabecalhoDePagina } from "../../components/layout/CabecalhoDePagina";
import { AvisoV3, EstadoV3 } from "../../components/v3/primitivos";
import { useDados } from "../../hooks/useDados";
import { ErroApi } from "../../services/api";
import { acompanharNoticias, listarNoticias, perguntarSobreNoticias, pesquisarNoticias } from "../../services/noticias";
import type { Noticia, RespostaComFontes, ResultadoDaBusca, TrechoEncontrado } from "../../types/noticias";

const POR_PAGINA = 30;

const FORMATO_DATA = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

export function dataDaNoticia(iso: string | null | undefined): string {
  if (!iso) return "sem data";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "sem data" : FORMATO_DATA.format(d);
}

const IDIOMAS: Record<string, string> = { pt: "Português", en: "Inglês", es: "Espanhol", fr: "Francês", de: "Alemão" };

// ------------------------------------------------------------------ estados de erro

function EstadoDoServidor({ erro, tentarDeNovo }: { erro: ErroApi; tentarDeNovo: () => void }) {
  if (erro.codigo === "previa") {
    return (
      <EstadoV3 titulo="Sem notícias na prévia">
        A prévia publicada roda sem servidor, então não recebe notícias. Com a API e o coletor em execução, as matérias aparecem aqui
        com veículo, data e link, e chegam sozinhas a cada rodada.
      </EstadoV3>
    );
  }
  if (erro.codigo === "database_not_configured") {
    return (
      <EstadoV3 tipo="erro" titulo="O servidor está sem banco de dados">
        A API respondeu, mas falta configurar o banco (DATABASE_URL). Sem ele, a coleta não tem onde guardar as notícias.
      </EstadoV3>
    );
  }
  return (
    <EstadoV3
      tipo="erro"
      titulo="Não deu para carregar as notícias"
      acao={
        <button type="button" onClick={tentarDeNovo} className="v3-botao v3-botao-secundario v3-botao-pequeno">
          <RefreshCw size={16} aria-hidden="true" />
          Tentar de novo
        </button>
      }
    >
      {erro.message}
    </EstadoV3>
  );
}

// ------------------------------------------------------------------ uma notícia

function ItemDeNoticia({ n }: { n: Noticia }) {
  return (
    <li className="flex flex-col gap-2 border-t border-v3-linha py-5 first:border-t-0 first:pt-0">
      <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 v3-legenda text-v3-texto-3">
        <span className="font-semibold text-v3-texto-2">{n.veiculo}</span>
        <span aria-hidden="true">·</span>
        <time dateTime={n.publicada_em ?? n.coletada_em}>{dataDaNoticia(n.publicada_em ?? n.coletada_em)}</time>
        {n.idioma && IDIOMAS[n.idioma] && (
          <>
            <span aria-hidden="true">·</span>
            <span>{IDIOMAS[n.idioma]}</span>
          </>
        )}
      </p>
      <h3 className="m-0 v3-corpo text-[1.0625rem] font-semibold leading-snug text-v3-texto">
        <LinkExterno href={n.url} className="hover:underline focus-visible:underline">
          {n.titulo}
        </LinkExterno>
      </h3>
      {n.trecho && <p className="m-0 line-clamp-3 max-w-[70ch] v3-legenda text-v3-texto-2">{n.trecho}</p>}
    </li>
  );
}

// ------------------------------------------------------------------ busca

/** Um resultado por matéria (o melhor trecho de cada uma), na ordem da busca. */
export function porMateria(itens: TrechoEncontrado[]): TrechoEncontrado[] {
  const vistos = new Set<string>();
  return itens.filter((t) => (vistos.has(t.article_id) ? false : (vistos.add(t.article_id), true)));
}

function ResultadosDaBusca({ resultado, termo }: { resultado: ResultadoDaBusca; termo: string }) {
  const itens = porMateria(resultado.itens);
  return (
    <section aria-labelledby="t-busca" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="t-busca" className="m-0 v3-subtitulo text-v3-texto">
          {itens.length ? `${itens.length} ${itens.length === 1 ? "matéria" : "matérias"} para “${termo}”` : `Nada encontrado para “${termo}”`}
        </h2>
        <p className="m-0 v3-legenda text-v3-texto-3">
          {resultado.modo === "hibrida" ? "Busca por sentido e por palavras." : "Busca só por palavras: o servidor está sem a chave de IA."}
        </p>
      </div>
      {itens.length > 0 && (
        <ul className="m-0 flex list-none flex-col p-0">
          {itens.map((t) => (
            <li key={t.chunk_id} className="flex flex-col gap-2 border-t border-v3-linha py-5 first:border-t-0 first:pt-0">
              <p className="m-0 flex flex-wrap items-center gap-x-2 v3-legenda text-v3-texto-3">
                <span className="font-semibold text-v3-texto-2">{t.veiculo}</span>
                <span aria-hidden="true">·</span>
                <span>{dataDaNoticia(t.publicada_em)}</span>
              </p>
              <h3 className="m-0 v3-corpo text-[1.0625rem] font-semibold leading-snug text-v3-texto">
                <LinkExterno href={t.url} className="hover:underline focus-visible:underline">
                  {t.titulo}
                </LinkExterno>
              </h3>
              <p className="m-0 line-clamp-3 max-w-[70ch] v3-legenda text-v3-texto-2">{t.texto}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ------------------------------------------------------------------ perguntar à Iris

/** Troca [n] por links para a fonte n da lista (só os números que existem). */
export function TextoComCitacoes({ texto, total, prefixo }: { texto: string; total: number; prefixo: string }) {
  const partes = texto.split(/(\[\d{1,3}\])/g);
  return (
    <>
      {partes.map((p, i) => {
        const m = /^\[(\d{1,3})\]$/.exec(p);
        const n = m ? Number(m[1]) : 0;
        if (m && n >= 1 && n <= total) {
          return (
            <a key={i} href={`#${prefixo}${n}`} className="v3-numeral mx-0.5 rounded-[4px] px-1 text-[0.8125rem] text-v3-acao hover:underline" aria-label={`Fonte ${n}`}>
              [{n}]
            </a>
          );
        }
        return <span key={i}>{p}</span>;
      })}
    </>
  );
}

function PerguntarSobreNoticias() {
  const [pergunta, setPergunta] = useState("");
  const [enviada, setEnviada] = useState("");
  const [estado, setEstado] = useState<{ tipo: "parado" } | { tipo: "enviando" } | { tipo: "ok"; r: RespostaComFontes } | { tipo: "erro"; erro: ErroApi }>({
    tipo: "parado",
  });

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const texto = pergunta.trim();
    if (texto.length < 3 || estado.tipo === "enviando") return;
    setEnviada(texto);
    setEstado({ tipo: "enviando" });
    try {
      setEstado({ tipo: "ok", r: await perguntarSobreNoticias(texto) });
    } catch (erro) {
      setEstado({ tipo: "erro", erro: erro instanceof ErroApi ? erro : new ErroApi(0, "desconhecido", "Algo deu errado ao perguntar.") });
    }
  }

  return (
    <section aria-labelledby="t-perguntar" className="flex h-fit flex-col gap-4 rounded-[14px] border border-v3-linha bg-v3-superficie p-5 sm:p-6">
      <div className="flex flex-col gap-1">
        <h2 id="t-perguntar" className="m-0 flex items-center gap-2 v3-subtitulo text-v3-texto">
          <Sparkles size={18} className="text-v3-acao" aria-hidden="true" />
          Perguntar sobre as notícias
        </h2>
        <p className="m-0 v3-legenda text-v3-texto-3">A Iris responde só com as notícias coletadas e cita cada uma.</p>
      </div>
      <form onSubmit={enviar} className="flex flex-col gap-2">
        <label htmlFor="pergunta-noticias" className="sr-only">
          Sua pergunta sobre as notícias
        </label>
        <div className="relative">
          <textarea
            id="pergunta-noticias"
            rows={3}
            maxLength={500}
            value={pergunta}
            onChange={(e) => setPergunta(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            placeholder="Ex.: O que mudou nas negociações entre Mercosul e União Europeia?"
            className="v3-campo w-full resize-none rounded-[12px] py-3 pr-14 pl-3.5"
          />
          <button
            type="submit"
            disabled={pergunta.trim().length < 3 || estado.tipo === "enviando"}
            className="v3-botao v3-botao-primario absolute right-2 bottom-2 size-11 rounded-full p-0"
            aria-label="Enviar pergunta"
          >
            {estado.tipo === "enviando" ? <Loader2 size={18} className="v3-gira" aria-hidden="true" /> : <ArrowUp size={18} aria-hidden="true" />}
          </button>
        </div>
      </form>

      <div aria-live="polite" className="flex flex-col gap-4">
        {estado.tipo === "enviando" && (
          <p role="status" className="m-0 flex items-center gap-2 v3-legenda text-v3-texto-2">
            <Loader2 size={16} className="v3-gira" aria-hidden="true" />
            Buscando nas notícias e no grafo…
          </p>
        )}
        {estado.tipo === "erro" &&
          (estado.erro.codigo === "llm_not_configured" ? (
            <AvisoV3 tipo="informacao" titulo="Perguntas com IA estão desligadas">
              O servidor está sem a chave da OpenAI. A lista e a busca por palavras funcionam sem ela.
            </AvisoV3>
          ) : (
            <AvisoV3 titulo="Não deu para responder">{estado.erro.message}</AvisoV3>
          ))}
        {estado.tipo === "ok" && (
          <article aria-label="Resposta da Iris" className="flex flex-col gap-4">
            <p className="m-0 rounded-[10px] bg-v3-recuo px-3 py-2 v3-legenda text-v3-texto-2">
              <span className="sr-only">Você perguntou: </span>
              {enviada}
            </p>
            <div className="flex flex-col gap-3 v3-corpo text-v3-texto">
              {estado.r.resposta.split(/\n{2,}/).map((par, i) => (
                <p key={i} className="m-0">
                  <TextoComCitacoes texto={par} total={estado.r.fontes.length} prefixo="fonte-noticia-" />
                </p>
              ))}
            </div>
            {estado.r.fontes.length > 0 && (
              <div className="flex flex-col gap-2">
                <h3 className="m-0 v3-rotulo text-v3-texto-3">Fontes</h3>
                <ol className="m-0 flex list-none flex-col gap-2 p-0">
                  {estado.r.fontes.map((f) => (
                    <li key={f.numero} id={`fonte-noticia-${f.numero}`} className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-2 scroll-mt-24">
                      <span className={`v3-numeral text-[0.8125rem] ${estado.r.citadas.includes(f.numero) ? "text-v3-acao" : "text-v3-texto-3"}`}>[{f.numero}]</span>
                      <span className="flex min-w-0 flex-col">
                        <LinkExterno href={f.url} className="v3-legenda font-semibold text-v3-texto hover:underline">
                          {f.titulo}
                        </LinkExterno>
                        <span className="v3-legenda text-v3-texto-3">
                          {f.veiculo} · {dataDaNoticia(f.publicada_em)}
                        </span>
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
            {estado.r.relacoes.length > 0 && (
              <details className="rounded-[10px] border border-v3-linha px-3 py-2">
                <summary className="cursor-pointer v3-legenda font-semibold text-v3-texto-2">
                  Relações do grafo usadas ({estado.r.relacoes.length})
                </summary>
                <ul className="m-0 mt-2 flex list-none flex-col gap-2 p-0">
                  {estado.r.relacoes.map((r, i) => (
                    <li key={i} className="v3-legenda text-v3-texto-2">
                      <span className="font-semibold text-v3-texto">{r.origem}</span> {r.tipo.replaceAll("_", " ")}{" "}
                      <span className="font-semibold text-v3-texto">{r.destino}</span>: “{r.evidencia}”
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </article>
        )}
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ página

export function PaginaNoticias() {
  const [extras, setExtras] = useState<Noticia[]>([]);
  const [carregandoMais, setCarregandoMais] = useState(false);
  const [chegando, setChegando] = useState<Noticia[]>([]);
  const [aoVivo, setAoVivo] = useState<boolean | null>(null);
  const [termo, setTermo] = useState("");
  const [busca, setBusca] = useState<{ termo: string; tipo: "carregando" } | { termo: string; tipo: "ok"; r: ResultadoDaBusca } | { termo: string; tipo: "erro"; erro: ErroApi } | null>(null);
  const lista = useDados(() => listarNoticias({ limite: POR_PAGINA }), []);
  const campoBusca = useRef<HTMLInputElement>(null);

  const conhecidas = useMemo(() => {
    const ids = new Set<string>();
    for (const n of [...chegando, ...(lista.dados?.itens ?? []), ...extras]) ids.add(n.id);
    return ids;
  }, [chegando, lista.dados, extras]);
  const conhecidasRef = useRef(conhecidas);
  conhecidasRef.current = conhecidas;

  const servidorOk = lista.tipo === "ok";
  useEffect(() => {
    if (!servidorOk) return;
    // Novas matérias não empurram a lista enquanto a pessoa lê: ficam num aviso até ela pedir.
    return acompanharNoticias(
      (n) => {
        if (!conhecidasRef.current.has(n.id)) setChegando((atual) => [n, ...atual]);
      },
      setAoVivo,
    );
  }, [servidorOk]);

  const mostrarNovas = useCallback(() => {
    setChegando([]);
    setExtras([]);
    lista.recarregar();
  }, [lista]);

  async function carregarMais() {
    if (!lista.dados) return;
    setCarregandoMais(true);
    try {
      const mais = await listarNoticias({ limite: POR_PAGINA, deslocamento: lista.dados.itens.length + extras.length });
      setExtras((atual) => [...atual, ...mais.itens]);
    } finally {
      setCarregandoMais(false);
    }
  }

  async function pesquisar(e: FormEvent) {
    e.preventDefault();
    const t = termo.trim();
    if (t.length < 2) return;
    setBusca({ termo: t, tipo: "carregando" });
    try {
      setBusca({ termo: t, tipo: "ok", r: await pesquisarNoticias(t) });
    } catch (erro) {
      setBusca({ termo: t, tipo: "erro", erro: erro instanceof ErroApi ? erro : new ErroApi(0, "desconhecido", "Algo deu errado na busca.") });
    }
  }

  const itens = [...(lista.dados?.itens ?? []), ...extras];
  const total = lista.dados?.total ?? 0;

  return (
    <>
      <CabecalhoDePagina
        rotulo="Monitoramento"
        titulo="Central de notícias"
        acoes={
          servidorOk && aoVivo !== null ? (
            <span role="status" className="inline-flex items-center gap-2 rounded-full border border-v3-linha px-3 py-1.5 v3-legenda text-v3-texto-2">
              <Radio size={14} className={aoVivo ? "text-v3-sucesso" : "text-v3-texto-3"} aria-hidden="true" />
              {aoVivo ? "Ao vivo" : "Reconectando…"}
            </span>
          ) : undefined
        }
      >
        Notícias internacionais de veículos e da GDELT, com veículo, data e link. A Iris guarda só um trecho de cada matéria; o texto integral fica no
        veículo.
      </CabecalhoDePagina>

      {lista.tipo === "carregando" && (
        <EstadoV3 tipo="carregando" titulo="Carregando as notícias" />
      )}
      {lista.tipo === "erro" && <EstadoDoServidor erro={lista.erro} tentarDeNovo={lista.recarregar} />}

      {lista.tipo === "ok" && (
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <div className="flex min-w-0 flex-col gap-6">
            <form role="search" onSubmit={pesquisar} className="flex gap-2">
              <label htmlFor="busca-noticias" className="sr-only">
                Buscar nas notícias
              </label>
              <div className="relative min-w-0 flex-1">
                <Search size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-v3-texto-3" aria-hidden="true" />
                <input
                  ref={campoBusca}
                  id="busca-noticias"
                  type="search"
                  value={termo}
                  onChange={(e) => setTermo(e.target.value)}
                  placeholder="Buscar: Gaza, sanções, Mercosul…"
                  className="v3-campo h-12 w-full rounded-full pr-4 pl-10"
                />
              </div>
              <button type="submit" disabled={termo.trim().length < 2} className="v3-botao v3-botao-secundario h-12 rounded-full px-5">
                Buscar
              </button>
            </form>

            {busca ? (
              <div className="flex flex-col gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setBusca(null);
                    setTermo("");
                    campoBusca.current?.focus();
                  }}
                  className="v3-botao v3-botao-fantasma v3-botao-pequeno self-start"
                >
                  <X size={16} aria-hidden="true" />
                  Limpar busca e voltar às recentes
                </button>
                {busca.tipo === "carregando" && <EstadoV3 tipo="carregando" titulo={`Buscando “${busca.termo}”`} moldura={false} />}
                {busca.tipo === "erro" && <AvisoV3 titulo="A busca não respondeu">{busca.erro.message}</AvisoV3>}
                {busca.tipo === "ok" && <ResultadosDaBusca resultado={busca.r} termo={busca.termo} />}
              </div>
            ) : (
              <section aria-labelledby="t-recentes" className="flex flex-col gap-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 id="t-recentes" className="m-0 v3-subtitulo text-v3-texto">
                    Mais recentes
                  </h2>
                  {total > 0 && <span className="v3-legenda text-v3-texto-3">{total} no total</span>}
                </div>
                <div aria-live="polite">
                  {chegando.length > 0 && (
                    <button type="button" onClick={mostrarNovas} className="v3-botao v3-botao-primario v3-botao-pequeno rounded-full">
                      <ArrowUp size={16} aria-hidden="true" />
                      {chegando.length === 1 ? "1 notícia nova" : `${chegando.length} notícias novas`} · mostrar
                    </button>
                  )}
                </div>
                {itens.length === 0 ? (
                  <EstadoV3 titulo="Nenhuma notícia coletada ainda">
                    O coletor ainda não trouxe matérias. Com ele em execução (<code>python -m daily_intelligence.worker</code>), elas aparecem aqui
                    sozinhas.
                  </EstadoV3>
                ) : (
                  <ul className="m-0 flex list-none flex-col p-0">
                    {itens.map((n) => (
                      <ItemDeNoticia key={n.id} n={n} />
                    ))}
                  </ul>
                )}
                {itens.length < total && (
                  <button type="button" onClick={carregarMais} disabled={carregandoMais} className="v3-botao v3-botao-secundario self-center">
                    {carregandoMais && <Loader2 size={16} className="v3-gira" aria-hidden="true" />}
                    Carregar mais
                  </button>
                )}
              </section>
            )}
          </div>
          <aside className="order-first lg:sticky lg:top-6 lg:order-none">
            <PerguntarSobreNoticias />
          </aside>
        </div>
      )}
    </>
  );
}
