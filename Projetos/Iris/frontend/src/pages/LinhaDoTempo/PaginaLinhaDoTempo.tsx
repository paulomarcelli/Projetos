/**
 * Linha do tempo (rota nova do v3, /app/linha-do-tempo; Figma 13:1277, padrão aprovado em 24/11): os acontecimentos das
 * investigações em ordem, com fato e hipótese diferentes na forma (ponto cheio × losango e traço tracejado), o marcador
 * "Hoje" e as projeções depois dele. Os eventos vêm das investigações salvas; sem nenhuma, estado vazio honesto.
 */
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { CabecalhoDePagina } from "../../components/layout/CabecalhoDePagina";
import { ProvedorDoResultado } from "../../components/analysis/investigacao/contexto";
import { VerEvidencia } from "../../components/analysis/v3/pecas";
import { rotuloCurto, useResultados } from "../../components/research/historico/hooks/useResultados";
import { SeletorNativo } from "../../components/ui/native-select";
import { ChipEpistemico, EstadoV3, MarcaCenario } from "../../components/v3/primitivos";
import { cenarioDeReferencia } from "../../components/analysis/v3/prospectiva";
import { TrendingUp } from "lucide-react";
import LinhaDoTempoPipeline from "../../components/ui/linha-do-tempo-pipeline";
import { ROTAS } from "../../config/rotas";
import type { EventoTempo } from "../../types/evento";
import type { ResultadoDeInvestigacao } from "../../types/investigacao";

type Filtro = "tudo" | "fatos" | "tendencias" | "hipoteses";
const HOJE = new Date();
const ANO = HOJE.getFullYear();
const DATA_HOJE = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", year: "numeric" }).format(HOJE).replace(/\./g, "");

function Item({ e }: { e: EventoTempo }) {
  const fato = e.categoria === "observado";
  return (
    <li className="grid grid-cols-[6.5rem_1rem_minmax(0,1fr)] gap-x-3 sm:grid-cols-[8.5rem_1.25rem_minmax(0,1fr)]">
      <div className="flex flex-col pt-0.5">
        <span className={`v3-dados ${fato ? "text-v3-texto" : "text-v3-atencao"}`}>{e.data}</span>
        <span className="v3-legenda text-v3-texto-3">{fato ? "fato verificado" : e.categoria === "condicional" ? "condicional" : "projeção da análise"}</span>
      </div>
      <div className="relative flex justify-center">
        <span aria-hidden="true" className={`absolute top-4 bottom-0 w-px ${fato ? "bg-v3-linha-forte" : "border-l border-dashed border-v3-atencao"}`} />
        {fato ? (
          <span aria-hidden="true" className="relative mt-1.5 size-2 rounded-full bg-v3-texto" />
        ) : (
          <span aria-hidden="true" className="relative mt-1.5 size-2 rotate-45 border-[1.5px] border-v3-atencao bg-v3-fundo" />
        )}
      </div>
      <div className="flex flex-col gap-1.5 pb-6">
        <p className="m-0 v3-corpo font-semibold text-v3-texto">{e.texto}</p>
        {e.condicao && <p className="m-0 v3-legenda text-v3-texto-2">Condição: {e.condicao}</p>}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <ChipEpistemico tipo={fato ? "fato" : "hipotese"} />
          {e.cenarios?.map((c) => (
            <span key={c} className="inline-flex items-center gap-1 v3-legenda text-v3-texto-2">
              <MarcaCenario id={c} /> cenário {c}
            </span>
          ))}
          {e.inflexao && <span className="v3-legenda text-v3-texto-2">· ponto de inflexão</span>}
          {e.evidencias?.length ? <VerEvidencia evidencias={e.evidencias} rotulo="Ver fonte e trecho" /> : null}
        </div>
      </div>
    </li>
  );
}

function Linha({ r, filtro }: { r: ResultadoDeInvestigacao; filtro: Filtro }) {
  const eventos = useMemo(
    () =>
      [...r.linhaDoTempo]
        .filter((e) => (filtro === "tudo" ? true : filtro === "fatos" ? e.categoria === "observado" : e.categoria !== "observado"))
        .sort((a, b) => a.ano - b.ano),
    [r, filtro],
  );
  // Tendências pesadas: o que continua no cenário de referência (sem data; atravessam o "Hoje").
  const ref = cenarioDeReferencia(r);
  const tendencias = filtro === "tudo" || filtro === "tendencias" ? (ref?.tendencias ?? []) : [];
  const passado = eventos.filter((e) => filtro !== "tendencias" && e.ano <= ANO);
  const futuro = eventos.filter((e) => filtro !== "tendencias" && e.ano > ANO);
  const anos = [...new Set(passado.map((e) => e.ano))];
  if (!eventos.length && !tendencias.length) return <p className="m-0 v3-legenda text-v3-texto-3">Nenhum acontecimento neste filtro.</p>;
  return (
    <ProvedorDoResultado r={r}>
      <div className="flex max-w-[50rem] flex-col gap-6">
        {anos.map((a) => (
          <section key={a} aria-labelledby={`ano-${a}`} className="flex flex-col gap-4">
            <h2 id={`ano-${a}`} className="m-0 flex items-center gap-4 v3-secao text-v3-texto">
              {a}
              <span aria-hidden="true" className="h-px flex-1 bg-v3-linha" />
            </h2>
            <ol className="m-0 list-none p-0">
              {passado
                .filter((e) => e.ano === a)
                .map((e) => (
                  <Item key={e.id} e={e} />
                ))}
            </ol>
          </section>
        ))}
        <p className="m-0 flex items-center gap-3 v3-dados text-v3-acao" role="separator" aria-label={`Hoje, ${DATA_HOJE}`}>
          Hoje · {DATA_HOJE}
          <span aria-hidden="true" className="h-[1.5px] flex-1 bg-v3-acao" />
        </p>
        {tendencias.length > 0 && (
          <section aria-labelledby="tendencias" className="flex flex-col gap-3 rounded-[8px] border-l-[3px] border-v3-texto-2 bg-v3-superficie px-4 py-3">
            <h2 id="tendencias" className="m-0 flex items-center gap-2 v3-subtitulo text-v3-texto">
              <TrendingUp size={18} aria-hidden="true" />
              Tendências pesadas que continuam
            </h2>
            <p className="m-0 v3-legenda text-v3-texto-3">Do cenário de referência ({ref?.id} · {ref?.nome}): movimentos que já existem e devem seguir. Não têm data.</p>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {tendencias.map((x) => (
                <li key={x.texto} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="v3-corpo text-v3-texto">{x.texto}</span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-v3-texto-2 px-2 py-px v3-legenda text-v3-texto-2">
                    <TrendingUp size={13} aria-hidden="true" /> Tendência
                  </span>
                  {x.evidencias?.length ? <VerEvidencia evidencias={x.evidencias} rotulo="Ver fonte e trecho" /> : null}
                </li>
              ))}
            </ul>
          </section>
        )}
        {futuro.length > 0 && (
          <section aria-labelledby="projecoes" className="flex flex-col gap-4">
            <h2 id="projecoes" className="m-0 flex items-center gap-4 v3-secao text-v3-texto">
              {ANO + 1} em diante · projeções
              <span aria-hidden="true" className="h-px flex-1 bg-v3-linha" />
            </h2>
            <ol className="m-0 list-none p-0">
              {futuro.map((e) => (
                <Item key={e.id} e={e} />
              ))}
            </ol>
          </section>
        )}
      </div>
    </ProvedorDoResultado>
  );
}

export function PaginaLinhaDoTempo() {
  const { resultados, carregando } = useResultados();
  const [escolhida, setEscolhida] = useState<string>("");
  const [filtro, setFiltro] = useState<Filtro>("tudo");
  const r = resultados.find((x) => x.id === escolhida) ?? resultados[0];
  return (
    <>
      <CabecalhoDePagina rotulo="Linha do tempo" titulo="Linha do tempo">
        Fatos verificados, tendências que continuam e hipóteses prospectivas das suas investigações, em ordem. Fato tem ponto cheio; tendência, seta; hipótese, losango e traço tracejado.
      </CabecalhoDePagina>
      {carregando ? (
        <EstadoV3 tipo="carregando" titulo="Montando a linha do tempo" moldura={false} />
      ) : !r ? (
        <EstadoV3
          titulo="A linha do tempo se monta a partir das suas investigações"
          acao={
            <Link to={ROTAS.novaComParametros} className="v3-botao v3-botao-secundario v3-botao-pequeno">
              Começar uma investigação
            </Link>
          }
        >
          Ainda não há investigações processadas. Quando houver, os acontecimentos de cada uma (o que já aconteceu e o que cada cenário projeta) aparecem aqui, em
          ordem.
        </EstadoV3>
      ) : (
        <div className="flex flex-col gap-8">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex w-full max-w-[30rem] items-center gap-2 v3-legenda text-v3-texto-2 sm:w-auto">
              <span className="sr-only">Investigação</span>
              <SeletorNativo value={r.id} onChange={(e) => setEscolhida(e.target.value)} className="py-2">
                {resultados.map((x) => (
                  <option key={x.id} value={x.id}>
                    Investigação: {rotuloCurto(x)}
                  </option>
                ))}
              </SeletorNativo>
            </label>
            <div role="group" aria-label="Filtrar acontecimentos" className="flex flex-wrap gap-2">
              {(
                [
                  ["tudo", "Tudo"],
                  ["fatos", "Só fatos"],
                  ["tendencias", "Tendências"],
                  ["hipoteses", "Hipóteses prospectivas"],
                ] as const
              ).map(([id, rotulo]) => (
                <button key={id} type="button" className="v3-pilula" aria-pressed={filtro === id} onClick={() => setFiltro(id)}>
                  {rotulo}
                </button>
              ))}
            </div>
            <span className="ml-auto flex gap-2" aria-hidden="true">
              <ChipEpistemico tipo="fato" />
              <ChipEpistemico tipo="hipotese" />
            </span>
          </div>
          <LinhaDoTempoPipeline r={r} referencia={cenarioDeReferencia(r)?.id} hoje={DATA_HOJE} />
          <Linha r={r} filtro={filtro} />
          <p className="m-0 v3-legenda text-v3-texto-3">
            Os eventos vêm da investigação aberta.{" "}
            <Link to={ROTAS.parada(r.id, "futuros")} className="v3-link">
              Ver os futuros desta investigação
            </Link>
          </p>
        </div>
      )}
    </>
  );
}
