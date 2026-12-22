/**
 * Leituras teóricas e precedentes (Fundamentos). As lentes ficam lado a lado, com a mesma anatomia, para comparar: o
 * que cada uma vê, a incerteza que ela ilumina, o cenário que acharia mais natural e o que deixa de fora. Nenhuma é
 * apresentada como a certa. O precedente traz sempre a diferença junto da semelhança, e abre a fonte.
 */
import { TEORIAS } from "../../../lib/teorias";
import type { LeituraTeorica, Precedente } from "../../../types/investigacao";
import { MarcaCenario } from "../../v3/primitivos";
import { useResultado } from "../investigacao/contexto";
import { AfirmacaoComEvidencia } from "./pecas";

export function LeiturasTeoricas({ leituras }: { leituras: LeituraTeorica[] }) {
  const { r } = useResultado();
  return (
    <div className="flex flex-col gap-3">
      <h3 className="m-0 v3-rotulo text-v3-texto-3">O mesmo caso, por lentes diferentes</h3>
      <p className="m-0 max-w-[68ch] v3-legenda text-v3-texto-2">
        São interpretações da Iris, sem revisão de especialista. Servem para comparar: nenhuma é a resposta certa.
      </p>
      <ul className="m-0 flex list-none flex-col p-0">
        {leituras.map((l) => {
          const t = TEORIAS[l.teoria];
          const incertezas = l.incertezas.map((id) => r.incertezas.findIndex((i) => i.id === id)).filter((n) => n >= 0);
          return (
            <li key={l.teoria} data-teoria={l.teoria} className="grid gap-x-6 gap-y-2 border-t border-v3-linha py-4 md:grid-cols-[12rem_minmax(0,1fr)]">
              <div className="flex flex-col gap-1">
                <h4 className="m-0 v3-corpo font-semibold text-v3-texto">{t.nome}</h4>
                <p className="m-0 v3-legenda text-v3-texto-3">Olha para {t.olha}.</p>
              </div>
              <div className="flex max-w-[68ch] flex-col gap-2">
                <p className="m-0 v3-corpo text-v3-texto">{l.leitura}</p>
                <p className="m-0 v3-legenda text-v3-texto-2">
                  <span className="font-medium text-v3-texto">Deixa de fora:</span> {l.deixaDeFora}
                </p>
                {(incertezas.length > 0 || l.cenario) && (
                  <p className="m-0 flex flex-wrap items-center gap-x-4 gap-y-1 v3-legenda text-v3-texto-2">
                    {incertezas.length > 0 && <span>Ajuda a pensar: {incertezas.map((n) => `I${n + 1} ${r.incertezas[n].nome}`).join("; ")}</span>}
                    {l.cenario && (
                      <span className="inline-flex items-center gap-1.5">
                        Acharia mais natural o cenário <MarcaCenario id={l.cenario} />
                      </span>
                    )}
                  </p>
                )}
                <p className="m-0 v3-legenda text-v3-texto-3">Para ler: {t.paraLer}</p>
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
    <div className="flex flex-col gap-3">
      <h3 className="m-0 v3-rotulo text-v3-texto-3">Precedentes históricos</h3>
      {precedentes.length ? (
        <ul className="m-0 flex list-none flex-col p-0">
          {precedentes.map((p) => (
            <li key={`${p.ano}-${p.caso}`} className="flex flex-col gap-2 border-t border-v3-linha py-4">
              <h4 className="m-0 flex flex-wrap items-center gap-x-3 gap-y-1 v3-corpo font-semibold text-v3-texto">
                {p.caso} ({p.ano})
                {p.cenarios.map((c) => (
                  <MarcaCenario key={c} id={c} />
                ))}
              </h4>
              <AfirmacaoComEvidencia a={p.oQueHouve} />
              <dl className="m-0 grid gap-x-8 gap-y-2 md:grid-cols-2">
                <div className="flex flex-col gap-0.5">
                  <dt className="v3-legenda font-medium text-v3-texto">Parecido</dt>
                  <dd className="m-0 v3-legenda text-v3-texto-2">{p.semelhancas}</dd>
                </div>
                <div className="flex flex-col gap-0.5">
                  <dt className="v3-legenda font-medium text-v3-texto">Diferente</dt>
                  <dd className="m-0 v3-legenda text-v3-texto-2">{p.diferencas}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0 v3-legenda text-v3-texto-2">A análise não trouxe caso passado documentado nas fontes. A Iris não usa casos de memória: se o grupo conhecer um, traga a fonte.</p>
      )}
    </div>
  );
}

/** A premissa que segura o cenário, com o que acontece se ela cair. */
export function PremissaChave({ p }: { p: { texto: string; seCair: string } }) {
  return (
    <div className="flex flex-col gap-0.5" data-premissa-chave>
      <p className="m-0 v3-rotulo text-v3-texto-2">Premissa-chave</p>
      <p className="m-0 v3-corpo text-v3-texto">{p.texto}</p>
      <p className="m-0 v3-legenda text-v3-texto-2">
        <span className="font-medium text-v3-texto">Se cair:</span> {p.seCair}
      </p>
    </div>
  );
}
