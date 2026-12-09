/**
 * Método e estado do projeto (landing v8, design-system-v3 §30), nos cartões e pílulas do app.
 * - `Camadas`: as quatro marcas de toda resposta (Fato, Inferência, Hipótese, Limitação) num cartão, uma por linha:
 *   o Chip epistêmico do app à esquerda, o que a marca quer dizer à direita.
 * - `EstadoDoProjeto`: o estado real da plataforma (README, "O que já existe") em cartões, cada um com a pílula do
 *   estado (verde só no que está pronto). Nenhum número de marketing, nenhuma data prometida.
 */
import { m } from "motion/react";
import { ChipEpistemico } from "../v3/primitivos";
import { ASSENTA, BLOCO, SEQ, SURGE, useInicial, VISTA } from "./revela";
import { CAMADAS, ESTADO_PROJETO, ROTULO_ESTADO } from "./conteudo";

const TIPO = { Fato: "fato", Inferência: "inferencia", Hipótese: "hipotese", Limitação: "limitacao" } as const;

export function Camadas() {
  return (
    <m.dl initial={useInicial()} whileInView="visivel" viewport={VISTA} variants={BLOCO(0.08)} className="lp7-peca m-0 flex flex-col divide-y divide-v3-linha px-5">
      {CAMADAS.map((c) => (
        <m.div key={c.rotulo} variants={SURGE} className="grid gap-2 py-5 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-5">
          <dt className="pt-0.5">
            <ChipEpistemico tipo={TIPO[c.rotulo as keyof typeof TIPO]} />
          </dt>
          <dd className="m-0 flex flex-col gap-1">
            <span className="lp7-subtitulo">{c.titulo}</span>
            <span className="lp7-corpo">{c.texto}</span>
          </dd>
        </m.div>
      ))}
    </m.dl>
  );
}

export function EstadoDoProjeto() {
  const itens = [...ESTADO_PROJETO].sort((a, b) => Number(b.estado === "pronto") - Number(a.estado === "pronto"));
  return (
    <m.ul initial={useInicial()} whileInView="visivel" viewport={VISTA} variants={SEQ(0.08, 0)} className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
      {itens.map((e) => {
        const pronto = e.estado === "pronto";
        return (
          <m.li key={e.titulo} variants={SURGE} className="lp7-peca flex flex-col items-start gap-3 p-5">
            <span className={`v3-pilula lp7-estado ${pronto ? "lp7-estado-pronto" : ""}`}>
              <m.span variants={ASSENTA} aria-hidden="true" className={`size-1.5 rounded-full ${pronto ? "bg-current" : "border border-current"}`} />
              {ROTULO_ESTADO[e.estado]}
            </span>
            <span className="flex flex-col gap-1">
              <span className="lp7-subtitulo-pequeno">{e.titulo}</span>
              <span className="lp7-corpo">{e.texto}</span>
            </span>
          </m.li>
        );
      })}
    </m.ul>
  );
}
