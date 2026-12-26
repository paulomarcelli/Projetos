/**
 * O que fazer em cada futuro (design-system-v3 §34): os caminhos de ação postos à prova em A, B e C (teste de
 * wind-tunnelling) e a hipótese fora dos três futuros (curinga). A Iris não recomenda: mostra onde cada opção se
 * sustenta. O veredito vem calculado do servidor.
 */
import type { CenarioId } from "../../../types/cenario";
import type { Curinga } from "../../../types/investigacao";
import { TituloDeBloco } from "../../v3/primitivos";
import { useResultado } from "../investigacao/contexto";
import { ordenarOpcoes, VEREDITO } from "./futuros";
import { PorFuturo, PorquePorFuturo } from "./PorFuturo";

export function OpcoesNosFuturos() {
  const { r, ix } = useResultado();
  if (!r.opcoes?.length) return null;
  return (
    <section aria-labelledby="o-que-fazer">
      <PorFuturo
        rotulo="Opções postas à prova"
        titulo={
          <TituloDeBloco id="o-que-fazer" nivel={3} apoio="Cada opção foi posta à prova nos três futuros. A escolha é de quem decide.">
            O que fazer em cada futuro
          </TituloDeBloco>
        }
        linhas={ordenarOpcoes(r.opcoes).map((o) => {
          const quem = o.quem ? ix.atores.get(o.quem)?.nome : undefined;
          return {
            id: o.id,
            nome: o.nome,
            apoio: `${VEREDITO[o.veredito].nome}: ${VEREDITO[o.veredito].explica}`,
            celulas: Object.fromEntries(Object.entries(o.cenarios).map(([id, x]) => [id, { prova: x.resultado }])),
            detalhe: (
              <div className="flex flex-col gap-3">
                <p className="m-0 max-w-[var(--v4-leitura,68ch)] v3-corpo text-v3-texto-2">
                  {o.descricao}
                  {quem ? ` Quem decide: ${quem}.` : ""}
                </p>
                <PorquePorFuturo textos={Object.fromEntries(Object.entries(o.cenarios).map(([id, x]) => [id, x.porQue])) as Record<CenarioId, string>} />
              </div>
            ),
          };
        })}
      />
    </section>
  );
}

/** O acontecimento que ninguém pôs nos futuros. Hipótese, e dita como tal. */
export function ForaDosFuturos({ x }: { x: Curinga }) {
  return (
    <section aria-labelledby="fora-dos-futuros" className="flex max-w-[var(--v4-leitura,68ch)] flex-col gap-2">
      <TituloDeBloco id="fora-dos-futuros" nivel={3} apoio="Um acontecimento pouco provável que mudaria tudo. É hipótese.">
        E se o rumo for outro?
      </TituloDeBloco>
      <p className="m-0 v3-subtitulo text-v3-texto">{x.evento}</p>
      <p className="m-0 v3-corpo text-v3-texto-2">
        {x.como} {x.oQueMudaria}
      </p>
      <p className="m-0 v3-corpo text-v3-texto-2">
        <span className="text-v3-texto">Primeiro sinal:</span> {x.primeiroSinal}
      </p>
    </section>
  );
}
