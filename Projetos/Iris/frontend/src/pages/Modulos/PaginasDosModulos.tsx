/**
 * Páginas sem motor no servidor: Monitoramento (Figma 13:1119), Central de notícias e Ajuda e metodologia. Nada aqui é
 * simulado. O Monitoramento diz que ainda não está ligado, mostra como cada atualização vai aparecer e lista os sinais
 * que as análises abertas já definiram (dado real das investigações, não eventos).
 */
import { AlertTriangle, BookOpen } from "lucide-react";
import { Link } from "react-router";
import { CabecalhoDePagina } from "../../components/layout/CabecalhoDePagina";
import { rotuloCurto, useResultados } from "../../components/research/historico/hooks/useResultados";
import { EstadoV3, MarcaCenario, TituloDeBloco } from "../../components/v3/primitivos";
import { ROTAS } from "../../config/rotas";
import { METODO } from "../../config/metodo";

const COMO_VAI_APARECER = [
  { titulo: "Acontecimento observado", texto: "O que aconteceu, quando e onde foi verificado." },
  { titulo: "Impacto avaliado", texto: "Em qual cenário pesa e por quê, com rótulo, sem número." },
  { titulo: "Premissa revisada", texto: "O que mudou na análise: antes → depois." },
];

export function PaginaMonitoramento() {
  const { resultados, carregando } = useResultados();
  const sinais = resultados.flatMap((r) => r.sinais.map((s) => ({ s, r })));
  return (
    <>
      <CabecalhoDePagina rotulo="Monitoramento" titulo="Acompanhar o que muda">
        Eventos, atualizações e alertas ligados às suas investigações. Ainda sem fonte de dados automática.
      </CabecalhoDePagina>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-8">
          <EstadoV3 titulo="O monitoramento ainda não está ligado">
            A Iris ainda não recebe eventos de fora. Quando receber, cada evento novo vai aparecer aqui ligado à investigação, ao cenário e à premissa que ele
            afeta.
          </EstadoV3>
          <section aria-labelledby="como-aparece" className="flex flex-col gap-4">
            <h2 id="como-aparece" className="m-0 v3-subtitulo text-v3-texto">
              Como cada atualização vai aparecer
            </h2>
            <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-3">
              {COMO_VAI_APARECER.map((c) => (
                <li key={c.titulo} className="flex flex-col gap-2 rounded-[8px] border border-dashed border-v3-linha-forte p-4">
                  <span className="v3-corpo font-semibold text-v3-texto">{c.titulo}</span>
                  <span className="v3-legenda text-v3-texto-2">{c.texto}</span>
                  <span aria-hidden="true" className="v3-esqueleto mt-1 h-1.5 w-full" />
                  <span aria-hidden="true" className="v3-esqueleto h-1.5 w-4/5" />
                </li>
              ))}
            </ul>
          </section>
        </div>
        <aside aria-labelledby="sinais-definidos" className="flex h-fit flex-col gap-3 rounded-[8px] border border-v3-linha bg-v3-superficie p-5">
          <h2 id="sinais-definidos" className="m-0 v3-subtitulo text-v3-texto">
            Sinais definidos nas suas investigações
          </h2>
          <p className="m-0 v3-legenda text-v3-texto-2">Cada sinal é um indicador de cenário: ↑ reforça, ↓ enfraquece. Vêm das análises que você já abriu; a Iris ainda não os confere sozinha.</p>
          {carregando ? (
            <p role="status" className="m-0 v3-legenda text-v3-texto-3">
              Carregando…
            </p>
          ) : sinais.length ? (
            <ul className="m-0 flex list-none flex-col p-0">
              {sinais.map(({ s, r }) => (
                <li key={r.id + s.id} className="flex gap-2.5 border-t border-v3-linha py-3">
                  <AlertTriangle size={16} className="mt-0.5 shrink-0 text-v3-atencao" aria-hidden="true" />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <Link to={ROTAS.parada(r.id, "fundamentos")} className="v3-legenda text-v3-texto hover:underline">
                      {s.sinal}
                    </Link>
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 v3-legenda text-v3-texto-3">
                      {s.favorece.map((c) => (
                        <Link key={"f" + c} to={ROTAS.cenarioDaInvestigacao(r.id, c)} className="inline-flex items-center gap-1 hover:underline" aria-label={`Reforça o cenário ${c}`}>
                          ↑ <MarcaCenario id={c} />
                        </Link>
                      ))}
                      {s.enfraquece.map((c) => (
                        <Link key={"e" + c} to={ROTAS.cenarioDaInvestigacao(r.id, c)} className="inline-flex items-center gap-1 hover:underline" aria-label={`Enfraquece o cenário ${c}`}>
                          ↓ <MarcaCenario id={c} />
                        </Link>
                      ))}
                      <span>· {s.variavel} · {rotuloCurto(r, 28)}</span>
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="m-0 v3-legenda text-v3-texto-3">Nenhuma investigação com sinais ainda. Eles aparecem quando uma análise for processada.</p>
          )}
        </aside>
      </div>
    </>
  );
}

export function PaginaNoticias() {
  return (
    <>
      <CabecalhoDePagina rotulo="Monitoramento" titulo="Central de notícias">
        Acontecimentos recentes ligados às suas investigações, sempre com a fonte.
      </CabecalhoDePagina>
      <EstadoV3
        titulo="Nenhuma notícia coletada"
        acao={
          <Link to={ROTAS.base} className="v3-botao v3-botao-secundario v3-botao-pequeno">
            Abrir a base de conhecimento
          </Link>
        }
      >
        A Iris ainda não varre notícias. Quando a coleta existir, cada item terá veículo, data e link, e só entrará se a fonte puder ser verificada.
      </EstadoV3>
    </>
  );
}

const PRINCIPIOS = [
  ["Cenários, não previsões", "Cada futuro é uma trajetória condicional. Nenhuma probabilidade ou porcentagem é mostrada: a plausibilidade vem em palavras."],
  ["Tipo de cada afirmação", "Toda frase da análise diz se é fato, inferência ou hipótese, e mostra as fontes que a sustentam."],
  ["Um cenário de referência e os alternativos", "O tendencial continua as tendências pesadas; os alternativos dizem o que rompem em relação a ele."],
  ["O que contradiz também aparece", "Evidências contrárias e premissas frágeis ficam ao lado das que sustentam o cenário."],
  ["Marcos são hipóteses", "As datas da trajetória de um cenário são hipóteses de desenvolvimento, não eventos previstos."],
] as const;

export function PaginaAjuda() {
  return (
    <>
      <CabecalhoDePagina rotulo="Ajuda" titulo="Ajuda e metodologia">
        Como a Iris monta uma investigação e as regras que ela segue.
      </CabecalhoDePagina>
      <div className="grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="principios" className="flex flex-col gap-4">
          <TituloDeBloco id="principios">Princípios</TituloDeBloco>
          <ol className="m-0 flex list-none flex-col p-0">
            {PRINCIPIOS.map(([titulo, texto], i) => (
              <li key={titulo} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 border-t border-v3-linha py-4">
                <span className="pt-0.5 v3-numeral text-v3-texto-3">{String(i + 1).padStart(2, "0")}</span>
                <div className="flex flex-col gap-1">
                  <p className="m-0 v3-corpo font-semibold text-v3-texto">{titulo}</p>
                  <p className="m-0 v3-legenda text-v3-texto-2">{texto}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <section aria-labelledby="etapas-metodo" className="flex flex-col gap-4">
          <TituloDeBloco id="etapas-metodo">
            <span className="inline-flex items-center gap-2">
              <BookOpen size={20} aria-hidden="true" />O método prospectivo
            </span>
          </TituloDeBloco>
          <ol className="m-0 flex list-none flex-col p-0">
            {METODO.map((m, i) => (
              <li key={m.titulo} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 border-t border-v3-linha py-4">
                <span className="pt-0.5 v3-numeral text-v3-texto-3">{i + 1}</span>
                <div className="flex flex-col gap-1">
                  <p className="m-0 v3-corpo font-semibold text-v3-texto">{m.titulo}</p>
                  <p className="m-0 v3-legenda text-v3-texto-2">{m.texto}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="m-0 v3-legenda text-v3-texto-3">
            Cada investigação mostra o seu caminho em "Como foi feita?".{" "}
            <Link to={ROTAS.investigacoes} className="v3-link">
              Ver as investigações
            </Link>
          </p>
        </section>
      </div>
    </>
  );
}
