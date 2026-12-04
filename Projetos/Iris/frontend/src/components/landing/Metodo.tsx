/**
 * Método e estado do projeto (v4, §17/§18.8), em tokens v3.
 * - `Camadas`: as três camadas de toda resposta com o Chip epistêmico do app (Fato, Inferência, Hipótese) e, embaixo,
 *   o grafismo "presente e três futuros" (ilustração conceitual, sem dados; a referência é a Continuidade).
 * - `EstadoDoProjeto`: o roteiro real da Iris (config/metodo.ts): disponível, próxima fase e planejada, com forma e
 *   palavra (círculo cheio = disponível; tracejado = ainda não). Nenhum número de marketing.
 */
import { ESTADO_ETAPA, METODO } from "../../config/metodo";
import { GrafismoFuturos } from "../v3/GrafismoFuturos";
import { ChipEpistemico } from "../v3/primitivos";
import { CAMADAS } from "./conteudo";

const TIPO = { Fato: "fato", Inferência: "inferencia", Hipótese: "hipotese" } as const;

export function Camadas() {
  return (
    <div className="flex flex-col gap-10">
      <ol className="m-0 grid list-none gap-4 p-0 md:grid-cols-3">
        {CAMADAS.map((c, i) => (
          <li key={c.rotulo} className="flex flex-col gap-3 rounded-[16px] border border-v3-linha bg-v3-superficie p-5 shadow-v3-cartao sm:p-6">
            <span className="flex items-center justify-between gap-3">
              <ChipEpistemico tipo={TIPO[c.rotulo as keyof typeof TIPO]} />
              <span aria-hidden="true" className="v3-dados text-v3-texto-3">
                {String(i + 1).padStart(2, "0")}
              </span>
            </span>
            <h3 className="m-0 v3-subtitulo text-v3-texto">{c.titulo}</h3>
            <p className="m-0 v3-corpo text-v3-texto-2">{c.texto}</p>
          </li>
        ))}
      </ol>
      <figure className="m-0 flex flex-col gap-3 rounded-[16px] border border-v3-linha bg-v3-recuo/50 p-5 sm:p-8">
        <GrafismoFuturos tamanho="landing" className="max-md:hidden" />
        <GrafismoFuturos tamanho="landing-celular" className="md:hidden" />
        <figcaption className="v3-legenda text-v3-texto-3">
          Ilustração conceitual: um presente que se abre em três futuros possíveis. A referência é o que continua as
          tendências de hoje. Sem dados.
        </figcaption>
      </figure>
    </div>
  );
}

export function EstadoDoProjeto() {
  return (
    <ol className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
      {METODO.map((e, i) => {
        const disponivel = e.estado === "disponivel";
        const proxima = e.estado === "proxima";
        return (
          <li
            key={e.titulo}
            className={`flex flex-col gap-3 rounded-[16px] border bg-v3-superficie p-5 ${disponivel ? "border-v3-acao" : "border-v3-linha"} ${disponivel || proxima ? "shadow-v3-cartao" : ""}`}
          >
            <span className="flex items-center justify-between gap-3">
              <span aria-hidden="true" className="v3-dados text-v3-texto-3">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 v3-legenda font-medium ${
                  disponivel ? "border-v3-acao bg-v3-acao-suave text-v3-acao" : proxima ? "border-v3-linha-forte text-v3-texto" : "border-dashed border-v3-linha-forte text-v3-texto-2"
                }`}
              >
                <span aria-hidden="true" className={`size-2 rounded-full ${disponivel ? "bg-v3-acao" : "border border-dashed border-current"}`} />
                {ESTADO_ETAPA[e.estado]}
              </span>
            </span>
            <h3 className="m-0 v3-subtitulo text-v3-texto">{e.titulo}</h3>
            <p className="m-0 v3-legenda text-v3-texto-2">{e.texto}</p>
          </li>
        );
      })}
    </ol>
  );
}
