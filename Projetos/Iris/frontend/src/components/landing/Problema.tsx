/**
 * O problema (landing v7, design-system-v3 §29): as quatro dores reais de quem estuda ou trabalha com Relações
 * Internacionais, como uma lista editorial (título em serifa e uma frase), sem ícone e sem cartão: a v7 tirou os
 * cartões com ícone, que davam cara de modelo pronto. Cada item entra uma vez ao rolar; parado com "reduzir movimento".
 */
import { m } from "motion/react";
import { PROBLEMAS } from "./conteudo";
import { SEQ, SURGE, useInicial, VISTA } from "./revela";

export function Problema() {
  return (
    <m.ul initial={useInicial()} whileInView="visivel" viewport={VISTA} variants={SEQ(0.1, 0)} className="m-0 grid list-none gap-x-8 gap-y-9 p-0 sm:grid-cols-2">
      {PROBLEMAS.map((p) => (
        <m.li key={p.titulo} variants={SURGE} className="flex flex-col gap-2">
          <h3 className="m-0 lp7-subtitulo">{p.titulo}</h3>
          <p className="m-0 lp7-corpo">{p.texto}</p>
        </m.li>
      ))}
    </m.ul>
  );
}
