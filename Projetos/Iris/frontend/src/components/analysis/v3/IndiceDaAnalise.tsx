/**
 * Índice da análise: as três partes da leitura contínua, sempre à mão na barra do topo. A análise tem várias telas de
 * altura e os futuros, que são o que a pessoa veio ver, começam na quarta; sem índice, só se chegava lá rolando.
 *
 * Não são abas (a leitura continua uma página só, design-system-v3 §18.3): cada item rola até a parte, e a que está à
 * vista leva `aria-current`. Com espaço na barra, as letras dos cenários abrem cada futuro direto.
 */
import { useResultado } from "../investigacao/contexto";
import { COR_CENARIO } from "../../v3/primitivos";
import { PARADAS } from "./prospectiva";
import { useVisao } from "./visao";

export function IndiceDaAnalise() {
  const { r } = useResultado();
  const visao = useVisao();
  if (!visao) return null;
  return (
    <nav aria-label="Partes da análise" className="hz-indice min-w-0 flex-1">
      <ul className="m-0 flex list-none items-center p-0">
        {PARADAS.map((p) => (
          <li key={p.id} className="flex shrink-0 items-center">
            <button type="button" className="hz-indice-item v3-legenda" aria-current={visao.parada === p.id ? "location" : undefined} onClick={() => visao.irPara(p.id)}>
              {p.nome}
            </button>
            {p.id === "futuros" && r.cenarios.length > 0 && (
              <span className="hidden items-center pr-1 @[820px]:flex">
                {r.cenarios.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`hz-indice-letra v3-legenda ${COR_CENARIO[c.id].texto}`}
                    aria-label={`Abrir o cenário ${c.id}: ${c.nome}`}
                    aria-current={visao.cenario === c.id ? "location" : undefined}
                    title={c.nome}
                    onClick={() => visao.abrirCenario(c.id)}
                  >
                    {c.id}
                  </button>
                ))}
              </span>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
