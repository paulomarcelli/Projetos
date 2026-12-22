/**
 * Os futuros lado a lado, região por região: fecha a seção Futuros (design-system-v3 §31). Uma linha por região de que
 * dois ou mais cenários falam; uma coluna por cenário. Só o que a análise já diz (`consequencias`), sem nota, peso ou
 * seta: onde um cenário não fala da região, a célula diz isso.
 *
 * Tabela de verdade no desktop. Com o painel estreito (consulta de contêiner), cada região vira um bloco com A, B e C
 * empilhados; os papéis ARIA ficam escritos porque `display: block` os tiraria da árvore de acessibilidade.
 */
import { COR_CENARIO, LetraCenario, TituloDeBloco } from "../../v3/primitivos";
import { useResultado } from "../investigacao/contexto";
import { cenarioDeReferencia, cenariosAlternativos, regioesComparaveis } from "./prospectiva";

export function ComparacaoPorRegiao() {
  const { r } = useResultado();
  const regioes = regioesComparaveis(r);
  if (!regioes.length) return null;
  const ref = cenarioDeReferencia(r);
  const cenarios = [...(ref ? [ref] : []), ...cenariosAlternativos(r)];
  return (
    <section aria-labelledby="lado-a-lado" className="flex flex-col gap-4">
      <TituloDeBloco id="lado-a-lado" nivel={3} apoio="O que cada cenário muda para quem está em volta. As consequências completas estão em cada cenário.">
        Os futuros lado a lado, por região
      </TituloDeBloco>
      <div className="@container">
        <table role="table" aria-labelledby="lado-a-lado" className="hz-comparacao">
          <thead role="rowgroup">
            <tr role="row">
              <th role="columnheader" scope="col">
                Região
              </th>
              {cenarios.map((c) => (
                <th key={c.id} role="columnheader" scope="col">
                  <span className="flex items-center gap-2">
                    <LetraCenario id={c.id} tamanho={24} />
                    <span className="text-v3-texto">{c.nome}</span>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup">
            {regioes.map((g) => (
              <tr key={g} role="row">
                <th role="rowheader" scope="row">
                  {g}
                </th>
                {cenarios.map((c) => {
                  const q = c.consequencias.find((x) => x.regiao === g);
                  return (
                    <td key={c.id} role="cell">
                      <span aria-hidden="true" className={`hz-comparacao-letra ${COR_CENARIO[c.id].texto}`}>
                        {c.id}
                      </span>
                      {q ? q.texto : <span className="text-v3-texto-3">A análise não diz.</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
