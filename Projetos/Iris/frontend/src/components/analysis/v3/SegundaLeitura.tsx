/**
 * Segunda leitura (Fundamentos): outro pedido ao modelo, com o mesmo material e sem ver a primeira análise. A tela mostra
 * onde as duas discordam e não diz quem tem razão. Sem comparação, não afirma concordância nem divergência.
 */
import type { LeituraRival } from "../../../types/investigacao";
import { MarcaCenario } from "../../v3/primitivos";
import { useResultado } from "../investigacao/contexto";
import { AfirmacaoComEvidencia } from "./pecas";

export function resumoDaSegundaLeitura(x: LeituraRival): string {
  if (!x.comparada) return "Outra leitura do mesmo material, ainda sem comparação com a primeira.";
  const novos = x.futuros.filter((f) => !f.parecidoCom).length;
  const incerteza = x.incertezaIgualA ? "Vê a mesma incerteza central" : "Aponta outra incerteza central";
  if (!novos) return `${incerteza} e nenhum futuro diferente.`;
  return `${incerteza} e ${novos} ${novos === 1 ? "futuro que a análise não traz" : "futuros que a análise não traz"}.`;
}

export function SegundaLeitura({ x }: { x: LeituraRival }) {
  const { r } = useResultado();
  const n = r.incertezas.findIndex((i) => i.id === x.incertezaIgualA);
  return (
    <div className="flex flex-col gap-6">
      <p className="m-0 max-w-[68ch] v3-legenda text-v3-texto-2">
        Feita com as mesmas fontes, sem ver a primeira análise. É o mesmo modelo de IA: as duas podem errar do mesmo jeito, e concordar não prova nada. A Iris não diz qual está certa.
      </p>
      <p className="m-0 max-w-[68ch] v3-corpo text-v3-texto">{x.leitura}</p>

      <div className="flex max-w-[68ch] flex-col gap-2">
        <h3 className="m-0 v3-rotulo text-v3-texto-3">O que mais decide o caso, nesta leitura</h3>
        <p className="m-0 v3-corpo font-semibold text-v3-texto">{x.incerteza.nome}</p>
        <p className="m-0 v3-corpo text-v3-texto">{x.incerteza.pergunta}</p>
        <p className="m-0 v3-legenda text-v3-texto-2">De um lado: {x.incerteza.polos[0]}. Do outro: {x.incerteza.polos[1]}.</p>
        <AfirmacaoComEvidencia a={x.incerteza.porQue} />
        {x.comparada && (
          <p className="m-0 v3-legenda text-v3-texto-2">
            <span className="font-medium text-v3-texto">{n >= 0 ? `Mesma incerteza que I${n + 1} ${r.incertezas[n].nome}.` : "Não está entre as incertezas da análise."}</span> {x.diferencaDaIncerteza}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="m-0 v3-rotulo text-v3-texto-3">Os futuros desta leitura</h3>
        <ul className="m-0 flex list-none flex-col p-0">
          {x.futuros.map((f) => (
            <li key={f.id} data-futuro-rival={f.id} className="flex flex-col gap-2 border-t border-v3-linha py-4">
              <h4 className="m-0 v3-corpo font-semibold text-v3-texto">{f.nome}</h4>
              <p className="m-0 max-w-[68ch] v3-corpo text-v3-texto">{f.ideia}</p>
              {x.comparada && (
                <p className="m-0 max-w-[68ch] v3-legenda text-v3-texto-2">
                  {f.parecidoCom ? (
                    <span className="mr-1 inline-flex items-center gap-1.5 font-medium text-v3-texto">
                      Parecido com o cenário <MarcaCenario id={f.parecidoCom} />
                    </span>
                  ) : (
                    <span className="font-medium text-v3-texto">Não está na análise. </span>
                  )}
                  {f.diferenca}
                </p>
              )}
              <div className="grid gap-x-8 gap-y-3 md:grid-cols-2">
                {([["A favor", f.favoraveis], ["Contra", f.contrarias]] as const).map(([titulo, lista]) => (
                  <div key={titulo} className="flex flex-col gap-2">
                    <p className="m-0 v3-legenda font-medium text-v3-texto">{titulo}</p>
                    {lista.map((a) => (
                      <AfirmacaoComEvidencia key={a.texto} a={a} />
                    ))}
                  </div>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
