/**
 * Os futuros lado a lado, região por região: fecha a seção Futuros (design-system-v3 §31), recolhido (§34): é consulta,
 * e aberto ocupava uma tela. Uma linha por região de que dois ou mais cenários falam; uma coluna por cenário. Só o que
 * a análise já diz (`consequencias`), sem nota, peso ou seta: onde um cenário não fala da região, a célula diz isso.
 *
 * Tabela de verdade no desktop. Com o painel estreito (consulta de contêiner), cada região vira um bloco com A, B e C
 * empilhados; os papéis ARIA ficam escritos porque `display: block` os tiraria da árvore de acessibilidade.
 */
import { COR_CENARIO, LetraCenario, TituloDeBloco } from "../../v3/primitivos";
import { useResultado } from "../investigacao/contexto";
import { Expansivel } from "./pecas";
import { cenarioDeReferencia, cenariosAlternativos, regioesComparaveis } from "./prospectiva";
import "./analise.css";

export function ComparacaoPorRegiao() {
  const { r } = useResultado();
  const regioes = regioesComparaveis(r);
  if (!regioes.length) return null;
  const ref = cenarioDeReferencia(r);
  const cenarios = [...(ref ? [ref] : []), ...cenariosAlternativos(r)];
  return (
    <Expansivel
      resumo={
        <TituloDeBloco id="lado-a-lado" nivel={3} apoio="O que cada futuro muda para quem está em volta, lado a lado.">
          Os futuros por região
        </TituloDeBloco>
      }
    >
      <div className="@container pt-5">
        <table role="table" aria-labelledby="lado-a-lado" className="hz-comparacao">
          <thead role="rowgroup">
            <tr role="row">
              <th role="columnheader" scope="col">
                Região
              </th>
              {cenarios.map((c) => (
                <th key={c.id} role="columnheader" scope="col">
                  {/* a letra na altura da primeira linha: com um nome que quebra, as três continuam alinhadas */}
                  <span className="flex items-start gap-2">
                    <LetraCenario id={c.id} tamanho={24} />
                    <span className="pt-px text-v3-texto">{c.nome}</span>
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
    </Expansivel>
  );
}
