/**
 * Método e estado do projeto (landing v7, design-system-v3 §29), em tokens v3, sem cartão de vidro.
 * - `Camadas`: as quatro marcas de toda resposta (Fato, Inferência, Hipótese, Limitação) como uma lista de definição:
 *   o Chip epistêmico do app à esquerda, o que a marca quer dizer à direita.
 * - `EstadoDoProjeto`: o estado real da plataforma (README, "O que já existe") em duas colunas, "Pronto" e "Ainda não",
 *   com a palavra do estado em cada linha (círculo cheio = pronto; vazio = ainda não). Nenhum número de marketing.
 */
import { m } from "motion/react";
import { ChipEpistemico } from "../v3/primitivos";
import { SEQ, SURGE, useInicial, VISTA } from "./revela";
import { CAMADAS, ESTADO_PROJETO, ROTULO_ESTADO } from "./conteudo";

const TIPO = { Fato: "fato", Inferência: "inferencia", Hipótese: "hipotese", Limitação: "limitacao" } as const;

export function Camadas() {
  return (
    <m.dl initial={useInicial()} whileInView="visivel" viewport={VISTA} variants={SEQ(0.1, 0)} className="m-0 flex flex-col gap-7">
      {CAMADAS.map((c) => (
        <m.div key={c.rotulo} variants={SURGE} className="grid gap-2 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-6">
          <dt className="pt-1">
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
  const grupos = [
    { titulo: "Pronto", itens: ESTADO_PROJETO.filter((e) => e.estado === "pronto") },
    { titulo: "Ainda não", itens: ESTADO_PROJETO.filter((e) => e.estado !== "pronto") },
  ];
  return (
    <m.div initial={useInicial()} whileInView="visivel" viewport={VISTA} variants={SEQ(0.12, 0)} className="grid gap-12 lg:grid-cols-2 lg:gap-8">
      {grupos.map((g) => (
        <m.section key={g.titulo} variants={SURGE} aria-label={g.titulo} className="flex flex-col">
          <ul className="m-0 flex list-none flex-col p-0">
            {g.itens.map((e) => {
              const pronto = e.estado === "pronto";
              return (
                <li key={e.titulo} className="lp7-linha grid gap-1 py-5 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-6">
                  <span className={`flex items-center gap-2 lp7-estado ${pronto ? "lp7-estado-pronto" : ""}`}>
                    <span aria-hidden="true" className={`size-2 rounded-full ${pronto ? "bg-current" : "border border-current"}`} />
                    {ROTULO_ESTADO[e.estado]}
                  </span>
                  <span className="flex flex-col gap-1">
                    <span className="lp7-subtitulo-pequeno">{e.titulo}</span>
                    <span className="lp7-corpo">{e.texto}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </m.section>
      ))}
    </m.div>
  );
}
