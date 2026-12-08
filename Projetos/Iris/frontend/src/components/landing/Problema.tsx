/**
 * O problema (landing v8, design-system-v3 §30): as quatro dores reais de quem estuda ou trabalha com Relações
 * Internacionais, em cartões do app (superfície, fio de 1 px, 14 px) com o número de parte da análise (hz-numero-secao,
 * o círculo com a borda no gradiente da IA). Cada cartão entra uma vez ao rolar; parado com "reduzir movimento".
 */
import { m } from "motion/react";
import { PROBLEMAS } from "./conteudo";
import { SEQ, SURGE, useInicial, VISTA } from "./revela";

export function Problema() {
  return (
    <m.ul initial={useInicial()} whileInView="visivel" viewport={VISTA} variants={SEQ(0.1, 0)} className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 sm:gap-4">
      {PROBLEMAS.map((p, i) => (
        <m.li key={p.titulo} variants={SURGE} className="lp7-peca flex flex-col gap-3 p-5">
          <span aria-hidden="true" className="hz-numero-secao !size-8 !text-[0.8125rem]">
            {i + 1}
          </span>
          <h3 className="m-0 lp7-subtitulo">{p.titulo}</h3>
          <p className="m-0 lp7-corpo">{p.texto}</p>
        </m.li>
      ))}
    </m.ul>
  );
}
