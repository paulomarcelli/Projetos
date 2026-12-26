/**
 * Base de conhecimento: um campo que procura na hora em título, autoria e ano e, em seguida, dentro dos textos
 * (GET /search); dois filtros com o que a base tem (idioma e ano); e a lista. Enviar e remover ficam na gestão do
 * acervo. `?q=` chega da busca da barra superior, que some nesta página: aqui o campo é este.
 */
import { CirclePlus, Search } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { BuscaNosTextos } from "../../components/research/base-cientifica/BuscaNosTextos";
import { situacaoDoDocumento } from "../../components/research/base-cientifica/documento";
import { ListaDeDocumentos } from "../../components/research/base-cientifica/ListaDeDocumentos";
import { CabecalhoDePagina } from "../../components/layout/CabecalhoDePagina";
import { SeletorNativo } from "../../components/ui/native-select";
import { EstadoV3 } from "../../components/v3/primitivos";
import { PREVIA } from "../../config/env";
import { ROTAS } from "../../config/rotas";
import { useAtalhoDaBusca } from "../../hooks/useAtalhoDaBusca";
import { useDados } from "../../hooks/useDados";
import { listarDocumentos } from "../../services/api";
import type { DocumentoResumo } from "../../types/api";
import { contar, idioma, numero } from "../../utils/formatadores";
import { semAcento } from "../../utils/periodo";

/** Um campo só: na hora, os títulos; em seguida, os trechos dentro dos textos (na prévia, sem servidor, só os títulos). */
const ROTULO_DA_BUSCA = PREVIA ? "Buscar por título, autor ou ano" : "Buscar por título, autor, ano ou dentro dos textos";
/** Quantos documentos aparecem de cada vez. */
const PASSO = 30;

const FILTROS = [
  { chave: "idioma", rotulo: "Idioma", todos: "Idioma: todos", de: (d: DocumentoResumo) => d.language, nome: idioma },
  { chave: "ano", rotulo: "Ano", todos: "Ano: todos", de: (d: DocumentoResumo) => d.publication_year && String(d.publication_year), nome: (v: string) => v },
] as const;

/** Os valores que a base tem para um filtro: idiomas do mais ao menos frequente, anos do mais novo ao mais velho. */
function valores(itens: DocumentoResumo[], f: (typeof FILTROS)[number]): string[] {
  const n = new Map<string, number>();
  for (const d of itens) {
    const v = f.de(d);
    if (v) n.set(v, (n.get(v) ?? 0) + 1);
  }
  const lista = [...n.keys()];
  return f.chave === "ano" ? lista.sort((a, b) => b.localeCompare(a)) : lista.sort((a, b) => n.get(b)! - n.get(a)!);
}

export function PaginaExplorar() {
  const [params] = useSearchParams();
  const [consulta, setConsulta] = useState(params.get("q") ?? "");
  const [filtro, setFiltro] = useState({ idioma: "", ano: "" });
  const [ate, setAte] = useState(PASSO);
  const campo = useRef<HTMLInputElement>(null);
  useAtalhoDaBusca(campo);
  const lista = useDados(() => listarDocumentos({ limit: 100 }), []);
  const itens = useMemo(() => lista.dados?.items ?? [], [lista.dados]);
  const opcoes = useMemo(() => FILTROS.map((f) => ({ ...f, valores: valores(itens, f) })).filter((f) => f.valores.length > 1), [itens]);
  const achados = useMemo(() => {
    const q = semAcento(consulta.trim());
    return itens.filter(
      (d) =>
        (!q || semAcento([d.title, d.original_filename, ...(d.authors ?? []), d.publication_year].filter(Boolean).join(" ")).includes(q)) &&
        FILTROS.every((f) => !filtro[f.chave] || f.de(d) === filtro[f.chave]),
    );
  }, [consulta, itens, filtro]);
  const semLeitura = achados.filter(situacaoDoDocumento).length;
  const filtrando = Boolean(filtro.idioma || filtro.ano);

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoDePagina
        titulo="Base de conhecimento"
        acoes={
          <Link to={ROTAS.acervo} className="v3-botao v3-botao-secundario">
            <CirclePlus size={18} aria-hidden="true" />
            Enviar documento
          </Link>
        }
      >
        Os documentos que a Iris lê e cita nas análises, junto com as notícias que ela coleta.
      </CabecalhoDePagina>

      <div className="relative">
        <Search size={18} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-v3-texto-2" />
        <label htmlFor="busca-fontes" className="sr-only">
          {ROTULO_DA_BUSCA}
        </label>
        <input
          ref={campo}
          id="busca-fontes"
          type="search"
          className="v3-campo min-h-14 pl-12"
          placeholder={ROTULO_DA_BUSCA}
          value={consulta}
          onChange={(e) => {
            setConsulta(e.target.value);
            setAte(PASSO);
          }}
        />
      </div>

      {lista.tipo === "carregando" ? (
        <ListaDeDocumentos itens={[]} carregando />
      ) : lista.tipo === "erro" ? (
        <EstadoV3
          tipo="erro"
          titulo="Não foi possível consultar a base"
          acao={
            <button type="button" className="v3-botao v3-botao-secundario v3-botao-pequeno" onClick={lista.recarregar}>
              Tentar de novo
            </button>
          }
        >
          {lista.erro.message} Nada foi perdido: a busca volta assim que o servidor responder.
        </EstadoV3>
      ) : itens.length === 0 ? (
        <EstadoV3
          titulo="A base ainda está vazia"
          acao={
            <Link to={ROTAS.acervo} className="v3-botao v3-botao-secundario v3-botao-pequeno">
              Enviar o primeiro documento
            </Link>
          }
        >
          As análises só citam o que estiver aqui e as notícias coletadas.
        </EstadoV3>
      ) : (
        <section aria-labelledby="titulo-fontes" className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <h2 id="titulo-fontes" className="m-0 v3-legenda font-medium text-v3-texto" aria-live="polite">
              {contar(achados.length, "documento", "documentos")}
              {lista.dados.total > itens.length && ` entre os ${itens.length} mais recentes de ${numero(lista.dados.total)}`}
              {semLeitura > 0 && <span className="font-normal text-v3-texto-2">, {numero(semLeitura)} sem leitura ainda</span>}
            </h2>
            {opcoes.length > 0 && (
              <div role="group" aria-label="Filtros" className="flex min-w-0 gap-2 max-sm:w-full print:hidden">
                {opcoes.map((f) => (
                  <SeletorNativo
                    key={f.chave}
                    aria-label={f.rotulo}
                    value={filtro[f.chave]}
                    onChange={(e) => {
                      setFiltro((x) => ({ ...x, [f.chave]: e.target.value }));
                      setAte(PASSO);
                    }}
                    className="py-2"
                  >
                    <option value="">{f.todos}</option>
                    {f.valores.map((v) => (
                      <option key={v} value={v}>
                        {f.nome(v).replace(/^./, (c) => c.toLocaleUpperCase("pt-BR"))}
                      </option>
                    ))}
                  </SeletorNativo>
                ))}
              </div>
            )}
          </div>
          {achados.length > 0 ? (
            <ListaDeDocumentos itens={achados.slice(0, ate)} />
          ) : (
            <p className="m-0 py-6 v3-corpo text-v3-texto-2">
              {consulta.trim() && !PREVIA ? "Nenhum título, autor ou ano corresponde à busca. Veja abaixo se os textos falam disso." : "Nenhum documento corresponde à busca. Tente outro termo, um sobrenome ou um ano."}{" "}
              {filtrando && (
                <button type="button" className="v3-link" onClick={() => setFiltro({ idioma: "", ano: "" })}>
                  Tirar os filtros
                </button>
              )}
            </p>
          )}
          {achados.length > ate && (
            <button type="button" className="v3-botao v3-botao-secundario v3-botao-pequeno w-fit" onClick={() => setAte((n) => n + PASSO)}>
              Mostrar mais {numero(Math.min(PASSO, achados.length - ate))}
            </button>
          )}
          {PREVIA && consulta.trim() && <p className="m-0 v3-legenda text-v3-texto-3">Na prévia, a busca olha título, autoria e ano. Procurar dentro dos textos precisa do servidor.</p>}
          {!PREVIA && <BuscaNosTextos consulta={consulta} />}
        </section>
      )}
    </div>
  );
}

export default PaginaExplorar;
