/**
 * Segunda leitura (Fundamentos): outro pedido ao modelo, com o mesmo material e sem ver a primeira análise. A tela mostra
 * onde as duas discordam e não diz quem tem razão. Sem comparação, não afirma concordância nem divergência.
 */
import type { Afirmacao } from "../../../types/fonte";
import type { LeituraRival } from "../../../types/investigacao";
import { useResultado } from "../investigacao/contexto";
import { NomeDoCenario } from "./LeiturasTeoricas";
import { AfirmacaoComEvidencia } from "./pecas";

export function resumoDaSegundaLeitura(x: LeituraRival): string {
  if (!x.comparada) return "Outra leitura do mesmo material, ainda sem comparação com a primeira.";
  const novos = x.futuros.filter((f) => !f.parecidoCom).length;
  const incerteza = x.incertezaIgualA ? "Vê a mesma incerteza central" : "Aponta outra incerteza central";
  if (!novos) return `${incerteza} e nenhum futuro diferente.`;
  return `${incerteza} e ${novos} ${novos === 1 ? "futuro que a análise não traz" : "futuros que a análise não traz"}.`;
}

function Evidencias({ titulo, itens }: { titulo: string; itens: Afirmacao[] }) {
  if (!itens.length) return null;
  return (
    <div className="flex flex-col gap-2">
      <p className="m-0 v3-legenda text-v3-texto-3">{titulo}</p>
      {itens.map((a) => (
        <AfirmacaoComEvidencia key={a.texto} a={a} semTipo={!!a.evidencias?.length} />
      ))}
    </div>
  );
}

export function SegundaLeitura({ x }: { x: LeituraRival }) {
  const { r } = useResultado();
  const igual = r.incertezas.find((i) => i.id === x.incertezaIgualA);
  return (
    <div className="flex flex-col gap-9">
      <div className="flex max-w-[var(--v4-leitura,68ch)] flex-col gap-3">
        <p className="m-0 v3-corpo text-v3-texto">{x.leitura}</p>
        <p className="m-0 v3-legenda text-v3-texto-3">
          Feita com as mesmas fontes, sem ver a primeira análise. É o mesmo modelo de IA: as duas podem errar do mesmo jeito, e concordar não prova nada. A Iris não diz qual está certa.
        </p>
      </div>

      <section aria-label="O que mais decide o caso, nesta leitura" className="flex max-w-[var(--v4-leitura,68ch)] flex-col gap-2">
        <h4 className="m-0 v3-corpo font-semibold text-v3-texto">O que mais decide o caso, nesta leitura</h4>
        <p className="m-0 v3-corpo text-v3-texto">{x.incerteza.pergunta}</p>
        <p className="m-0 v3-legenda text-v3-texto-2">
          {x.incerteza.nome}. De um lado: {x.incerteza.polos[0]}. Do outro: {x.incerteza.polos[1]}.
        </p>
        <AfirmacaoComEvidencia a={x.incerteza.porQue} semTipo={!!x.incerteza.porQue.evidencias?.length} />
        {x.comparada && (
          <p className="m-0 v3-legenda text-v3-texto-2">
            <span className="font-medium text-v3-texto">{igual ? `Mesma incerteza da análise: ${igual.nome}.` : "Não está entre as incertezas da análise."}</span> {x.diferencaDaIncerteza}
          </p>
        )}
      </section>

      <section aria-label="Os futuros desta leitura" className="flex flex-col gap-4">
        <h4 className="m-0 v3-corpo font-semibold text-v3-texto">Os futuros desta leitura</h4>
        <ul className="m-0 flex list-none flex-col gap-9 p-0">
          {x.futuros.map((f) => (
            <li key={f.id} data-futuro-rival={f.id} className="flex flex-col gap-3">
              <div className="flex max-w-[var(--v4-leitura,68ch)] flex-col gap-1">
                <h5 className="m-0 v3-corpo font-medium text-v3-texto">{f.nome}</h5>
                <p className="m-0 v3-corpo text-v3-texto-2">{f.ideia}</p>
                {x.comparada && (
                  <p className="m-0 v3-legenda text-v3-texto-2">
                    {f.parecidoCom ? (
                      <>
                        <span className="font-medium text-v3-texto">Parecido com o cenário</span> <NomeDoCenario id={f.parecidoCom} />.
                      </>
                    ) : (
                      <span className="font-medium text-v3-texto">Não está na análise.</span>
                    )}{" "}
                    {f.diferenca}
                  </p>
                )}
              </div>
              <div className="grid gap-x-10 gap-y-4 md:grid-cols-2">
                <Evidencias titulo="A favor" itens={f.favoraveis} />
                <Evidencias titulo="Contra" itens={f.contrarias} />
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
