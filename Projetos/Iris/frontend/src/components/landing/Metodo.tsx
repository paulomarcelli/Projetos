/**
 * Método e estado do projeto (v4, §17/§18.8), em tokens v3.
 * - `Camadas`: as quatro marcas de toda resposta com o Chip epistêmico do app (Fato, Inferência, Hipótese, Limitação). O grafismo
 *   "presente e três futuros" saiu daqui na v5: os três caminhos agora aparecem na solução, e repetir cansava.
 * - `EstadoDoProjeto` (v5, §27): o estado real da plataforma, tirado do README ("O que já existe"): pronto, desligado,
 *   preparada e a fazer, com forma e palavra (círculo cheio = pronto; tracejado = ainda não). Nenhum número de marketing.
 */
import { m } from "motion/react";
import { ChipEpistemico } from "../v3/primitivos";
import { SEQ, SURGE, useInicial, VISTA } from "./revela";
import { CAMADAS, ESTADO_PROJETO, ROTULO_ESTADO } from "./conteudo";

const TIPO = { Fato: "fato", Inferência: "inferencia", Hipótese: "hipotese", Limitação: "limitacao" } as const;

export function Camadas() {
  return (
    <div className="flex flex-col gap-10">
      <m.ol initial={useInicial()} whileInView="visivel" viewport={VISTA} variants={SEQ(0.12, 0)} className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-4">
        {CAMADAS.map((c) => (
          <m.li variants={SURGE} key={c.rotulo} className="hz-cartao-futuro lp6-elevar flex flex-col gap-3 p-5 sm:p-6">
            <span className="flex items-center justify-between gap-3">
              <ChipEpistemico tipo={TIPO[c.rotulo as keyof typeof TIPO]} />
              <span aria-hidden="true" className="hz-astro" />
            </span>
            <h3 className="m-0 v3-subtitulo text-v3-texto">{c.titulo}</h3>
            <p className="m-0 v3-corpo text-v3-texto-2">{c.texto}</p>
          </m.li>
        ))}
      </m.ol>
    </div>
  );
}

export function EstadoDoProjeto() {
  return (
    <m.ol initial={useInicial()} whileInView="visivel" viewport={VISTA} variants={SEQ(0.07, 0)} className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-4">
      {ESTADO_PROJETO.map((e) => {
        const pronto = e.estado === "pronto";
        return (
          <m.li variants={SURGE} key={e.titulo} className="hz-cartao-futuro lp6-elevar flex flex-col gap-3 p-5">
            <span
              className={`inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-0.5 v3-legenda font-medium ${
                pronto ? "border-v3-acao bg-v3-acao-suave text-v3-acao" : "border-dashed border-v3-linha-forte text-v3-texto-2"
              }`}
            >
              <span aria-hidden="true" className={`size-2 rounded-full ${pronto ? "bg-v3-acao" : "border border-dashed border-current"}`} />
              {ROTULO_ESTADO[e.estado]}
            </span>
            <h3 className="m-0 v3-subtitulo text-v3-texto">{e.titulo}</h3>
            <p className="m-0 v3-legenda text-v3-texto-2">{e.texto}</p>
          </m.li>
        );
      })}
    </m.ol>
  );
}
