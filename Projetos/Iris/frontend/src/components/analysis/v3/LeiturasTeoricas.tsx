/**
 * Leituras teóricas e precedentes (Fundamentos). As lentes têm a mesma anatomia, para comparar: o que cada uma vê, o que
 * deixa de fora, a incerteza que ela ilumina e o cenário que acharia mais natural. Nenhuma é apresentada como a certa. O
 * precedente traz sempre a diferença junto da semelhança, e abre a fonte.
 */
import { TEORIAS } from "../../../lib/teorias";
import type { CenarioId } from "../../../types/cenario";
import type { LeituraTeorica, Precedente } from "../../../types/investigacao";
import { COR_CENARIO } from "../../v3/primitivos";
import { useResultado } from "../investigacao/contexto";
import { AfirmacaoComEvidencia } from "./pecas";
import { noMeio } from "./prospectiva";

/** O nome do cenário, na cor dele: a letra sozinha obrigava a lembrar qual era qual. */
export function NomeDoCenario({ id }: { id: CenarioId }) {
  const { r } = useResultado();
  const c = r.cenarios.find((x) => x.id === id);
  return (
    <span className={`font-medium ${COR_CENARIO[id].texto}`}>
      {id}
      {c && `, ${c.nome}`}
    </span>
  );
}

export function LeiturasTeoricas({ leituras }: { leituras: LeituraTeorica[] }) {
  const { r } = useResultado();
  return (
    <div className="flex flex-col gap-7">
      <p className="m-0 max-w-[var(--v4-leitura,68ch)] v3-legenda text-v3-texto-2">São interpretações da Iris, sem revisão de especialista. Servem para comparar: nenhuma é a resposta certa.</p>
      <ul className="m-0 flex list-none flex-col gap-9 p-0">
        {leituras.map((l) => {
          const t = TEORIAS[l.teoria];
          const incertezas = l.incertezas.flatMap((id) => r.incertezas.find((i) => i.id === id)?.nome ?? []);
          return (
            <li key={l.teoria} data-teoria={l.teoria} className="grid gap-x-8 gap-y-2 md:grid-cols-[12rem_minmax(0,1fr)]">
              <div className="flex flex-col gap-1">
                <h4 className="m-0 v3-corpo font-semibold text-v3-texto">{t.nome}</h4>
                <p className="m-0 v3-legenda text-v3-texto-3">Olha para {t.olha}.</p>
              </div>
              <div className="flex max-w-[var(--v4-leitura,68ch)] flex-col gap-1.5 v3-legenda text-v3-texto-2">
                <p className="m-0 v3-corpo text-v3-texto">{l.leitura}</p>
                <p className="m-0">
                  <span className="text-v3-texto">Deixa de fora:</span> {l.deixaDeFora}
                </p>
                {incertezas.length > 0 && (
                  <p className="m-0">
                    <span className="text-v3-texto">Ajuda a pensar:</span> {incertezas.map((n, i) => (i ? noMeio(r, n) : n)).join("; ")}.
                  </p>
                )}
                {l.cenario && (
                  <p className="m-0">
                    <span className="text-v3-texto">Acharia mais natural o cenário</span> <NomeDoCenario id={l.cenario} />.
                  </p>
                )}
                <p className="m-0 text-v3-texto-3">Para ler: {t.paraLer}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function Precedentes({ precedentes }: { precedentes: Precedente[] }) {
  return (
    <section aria-label="Precedentes históricos" className="flex max-w-[var(--v4-leitura,68ch)] flex-col gap-4">
      <h4 className="m-0 v3-corpo font-semibold text-v3-texto">Já aconteceu algo parecido?</h4>
      {precedentes.length ? (
        <ul className="m-0 flex list-none flex-col gap-7 p-0">
          {precedentes.map((p) => (
            <li key={`${p.ano}-${p.caso}`} className="flex flex-col gap-2">
              <h5 className="m-0 v3-corpo font-medium text-v3-texto">
                {p.caso} ({p.ano})
              </h5>
              <AfirmacaoComEvidencia a={p.oQueHouve} semTipo />
              <dl className="m-0 flex flex-col gap-1 v3-legenda text-v3-texto-2">
                <div>
                  <dt className="inline text-v3-texto">Parecido:</dt> <dd className="m-0 inline">{p.semelhancas}</dd>
                </div>
                <div>
                  <dt className="inline text-v3-texto">Diferente:</dt> <dd className="m-0 inline">{p.diferencas}</dd>
                </div>
                {p.cenarios.length > 0 && (
                  <div>
                    <dt className="inline text-v3-texto">{p.cenarios.length > 1 ? "Ajuda a pensar os cenários" : "Ajuda a pensar o cenário"}</dt>{" "}
                    <dd className="m-0 inline">
                      {p.cenarios.map((c, i) => (
                        <span key={c}>
                          {i > 0 && "; "}
                          <NomeDoCenario id={c} />
                        </span>
                      ))}
                      .
                    </dd>
                  </div>
                )}
              </dl>
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0 v3-legenda text-v3-texto-2">A análise não trouxe caso passado documentado nas fontes. A Iris não usa casos de memória: se o grupo conhecer um, traga a fonte.</p>
      )}
    </section>
  );
}
