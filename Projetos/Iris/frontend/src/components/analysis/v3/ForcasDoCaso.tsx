/**
 * Os fatores de mudança (design-system-v3 §34). Três grupos, na ordem do que pesa: os que decidem o rumo, os que contam
 * em qualquer futuro e os que só se acompanham. Cada linha diz para onde a força vai em A, B e C; aberta, conta por que
 * importa, como está hoje e com que outras forças mexe. Os códigos (V1, V2) saíram: o nome já identifica.
 */
import type { Variavel } from "../../../types/cenario";
import { NIVEL_DE_ANALISE } from "../../../lib/teorias";
import type { RelacaoEntreFatores } from "../../../types/investigacao";
import { useResultado } from "../investigacao/contexto";
import { useChatDaAnalise } from "./chatContexto";
import { agruparForcas, influenciasDa, PAPEL } from "./futuros";
import { VerEvidencia } from "./pecas";
import { PorFuturo, PorquePorFuturo } from "./PorFuturo";
import { rumosDaForca } from "./prospectiva";

const FORCA = { fraca: "um pouco", media: "", forte: "muito" } as const;
const VERBO = { reforca: "reforça", freia: "freia" } as const;

/** "Relação com a China (freia muito): …" */
function Influencias({ titulo, itens, nome }: { titulo: string; itens: { id: string; i: RelacaoEntreFatores }[]; nome: (id: string) => string }) {
  if (!itens.length) return null;
  return (
    <div className="an-dimensao">
      <p className="m-0 v3-legenda text-v3-texto-3">{titulo}</p>
      <ul className="m-0 flex list-none flex-col gap-1.5 p-0 v3-legenda text-v3-texto-2">
        {itens.map(({ id, i }) => (
          <li key={id}>
            <span className="text-v3-texto">
              {nome(id)}
              {i.sentido && ` (${[VERBO[i.sentido], i.forca && FORCA[i.forca]].filter(Boolean).join(" ")})`}:
            </span>{" "}
            {i.texto}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Detalhe({ v }: { v: Variavel }) {
  const { r } = useResultado();
  const { focar } = useChatDaAnalise();
  const nome = (id: string) => r.variaveis.find((x) => x.id === id)?.nome ?? id;
  const { saem, chegam } = influenciasDa(v.id, r.relacoesEntreFatores);
  const rumos = rumosDaForca(v);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex max-w-leitura flex-col items-start gap-1">
        {v.porQueImporta && <p className="m-0 v3-corpo text-v3-texto-2">{v.porQueImporta}</p>}
        <p className="m-0 v3-corpo text-v3-texto">Hoje: {v.estadoAtual.texto}</p>
        {v.estadoAtual.evidencias?.length ? <VerEvidencia evidencias={v.estadoAtual.evidencias} /> : null}
      </div>
      {rumos && <PorquePorFuturo textos={rumos} />}
      {(saem.length > 0 || chegam.length > 0) && (
        <div className="an-influencias">
          <Influencias titulo="Mexe com" nome={nome} itens={saem.map((i) => ({ id: i.para, i }))} />
          <Influencias titulo="É movida por" nome={nome} itens={chegam.map((i) => ({ id: i.de, i }))} />
          {/* o papel é calculado das influências acima: vem depois delas, como conclusão */}
          {v.papel && <p className="m-0 v3-legenda text-v3-texto-3">{PAPEL[v.papel]}</p>}
        </div>
      )}
      <p className="m-0 flex flex-wrap items-baseline gap-x-5 gap-y-1 v3-legenda text-v3-texto-3">
        {v.nivel && <span>Nível: {NIVEL_DE_ANALISE[v.nivel]}</span>}
        <button type="button" onClick={() => focar({ tipo: "fator", rotulo: v.nome })} className="hz-alvo v3-link print:hidden">
          Perguntar sobre este fator
        </button>
      </p>
    </div>
  );
}

export function ForcasDoCaso() {
  const { r } = useResultado();
  return (
    <div className="flex flex-col gap-10">
      {agruparForcas(r.variaveis).map((g) => (
        <section key={g.id} aria-label={g.nome || "Fatores de mudança"} data-grupo={g.id}>
          <PorFuturo
            rotulo={g.nome || "Fatores de mudança"}
            titulo={
              g.nome && (
                <>
                  <h4 className="m-0 v3-corpo font-semibold text-v3-texto">{g.nome}</h4>
                  <p className="m-0 v3-legenda text-v3-texto-3">{g.explica}</p>
                </>
              )
            }
            linhas={g.forcas.map((v) => ({
              id: v.id,
              nome: v.nome,
              celulas: v.estados ? Object.fromEntries(Object.entries(v.estados).map(([id, estado]) => [id, { estado }])) : undefined,
              detalhe: <Detalhe v={v} />,
            }))}
          />
        </section>
      ))}
    </div>
  );
}
