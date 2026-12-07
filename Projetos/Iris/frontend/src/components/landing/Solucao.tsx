/**
 * A solução (landing v5, design-system-v3 §27): o que a Iris faz, mostrado com pedaços da interface em miniatura e
 * não com mockup genérico. Cinco cartões, cada um com uma demonstração curta que toca UMA vez ao entrar na tela:
 * as marcas chegam às frases, os três caminhos se desenham a partir de "hoje", o mapa acende, a conversa responde e
 * os documentos entram no acervo. Com "reduzir movimento", tudo já nasce no estado final.
 * As frases são linhas neutras (sem conteúdo inventado); as miniaturas são decorativas (aria-hidden) e o texto de
 * cada cartão diz o que ela mostra. Sem probabilidade em nenhum cenário.
 */
import { m, useReducedMotion, type Variants } from "motion/react";
import type { ReactNode } from "react";
import { CURVA_SAIDA } from "../common/movimento";
import { ChipEpistemico, COR_CENARIO } from "../v3/primitivos";
import { CENARIOS } from "./conteudo";

const VISTA = { once: true, amount: 0.4 } as const;
const SEQ = (atraso = 0.12): Variants => ({ oculto: {}, visivel: { transition: { staggerChildren: atraso, delayChildren: 0.1 } } });
const SURGE: Variants = { oculto: { opacity: 0, y: 8 }, visivel: { opacity: 1, y: 0, transition: { duration: 0.45, ease: CURVA_SAIDA } } };
const CRESCE: Variants = { oculto: { scaleX: 0 }, visivel: { scaleX: 1, transition: { duration: 0.6, ease: CURVA_SAIDA } } };

/** Moldura de cada cartão: palco da miniatura em cima, título e texto embaixo. */
function Cartao({ titulo, texto, palco, className = "", alturaPalco = "h-52" }: { titulo: string; texto: string; palco: ReactNode; className?: string; alturaPalco?: string }) {
  const reduzir = useReducedMotion();
  return (
    <m.li
      initial={reduzir ? "visivel" : "oculto"}
      whileInView="visivel"
      viewport={VISTA}
      variants={SEQ()}
      className={`hz-cartao-futuro flex flex-col gap-5 p-4 sm:p-5 ${className}`}
    >
      <div aria-hidden="true" className={`lp6-palco relative overflow-hidden rounded-[12px] border border-v3-linha ${alturaPalco}`}>
        {palco}
      </div>
      <div className="flex flex-col gap-1.5 px-1 pb-1">
        <h3 className="m-0 v3-subtitulo text-v3-texto">{titulo}</h3>
        <p className="m-0 v3-corpo text-v3-texto-2">{texto}</p>
      </div>
    </m.li>
  );
}

const FRASES = [
  { tipo: "fato", largura: "86%" },
  { tipo: "inferencia", largura: "72%" },
  { tipo: "hipotese", largura: "80%" },
  { tipo: "limitacao", largura: "54%" },
] as const;

/** 1. Cada frase recebe a sua marca e a nota da fonte; embaixo, a fonte aberta com o trecho. */
function PalcoFrases() {
  return (
    <div className="absolute inset-0 flex flex-col gap-3 p-4 sm:flex-row sm:gap-4 sm:p-5">
      <m.div variants={SEQ(0.18)} className="flex min-w-0 flex-1 flex-col justify-center gap-3">
        {FRASES.map((f, i) => (
          <m.div key={f.tipo} variants={SURGE} className="flex min-w-0 items-center gap-2.5">
            <span className="w-[6.75rem] shrink-0">
              <ChipEpistemico tipo={f.tipo} compacto />
            </span>
            <m.span variants={CRESCE} className="h-2 origin-left rounded-full bg-v3-linha-forte" style={{ width: f.largura }} />
            {f.tipo !== "limitacao" && <span className="shrink-0 v3-dados text-v3-acao">[{i + 1}]</span>}
          </m.div>
        ))}
      </m.div>
      <m.div variants={SURGE} className="hidden w-[15rem] shrink-0 flex-col gap-2.5 rounded-[12px] border border-v3-linha-forte bg-v3-superficie p-4 sm:flex">
        <span className="v3-dados text-v3-acao">[1] Fonte</span>
        <span className="v3-legenda font-medium text-v3-texto">Veículo · data</span>
        <span className="border-l-2 border-v3-acao pl-3 v3-legenda text-v3-texto-2">“o trecho exato do documento, como foi publicado”</span>
      </m.div>
    </div>
  );
}

/** 2. Três caminhos que partem de "hoje", desenhados em sequência. */
function PalcoCenarios() {
  const reduzir = useReducedMotion();
  const caminhos = [
    ["M70 96 C110 96 140 96 196 96", 96],
    ["M70 96 C110 96 140 44 196 44", 44],
    ["M70 96 C110 96 140 148 196 148", 148],
  ] as const;
  return (
    <svg viewBox="0 0 320 192" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid meet">
      <line x1="14" y1="96" x2="70" y2="96" stroke="var(--color-v3-texto-2)" strokeWidth="1.5" />
      <circle cx="70" cy="96" r="4.5" fill="var(--color-v3-texto)" />
      <text x="56" y="120" fontSize="11" fill="var(--color-v3-texto-3)">
        hoje
      </text>
      {caminhos.map(([d, y], i) => {
        const c = CENARIOS[i];
        const cor = `var(--color-v3-cenario-${c.id.toLowerCase()})`;
        return (
          <g key={c.id}>
            <m.path
              d={d}
              fill="none"
              stroke={cor}
              strokeWidth="1.75"
              strokeLinecap="round"
              variants={{ oculto: { pathLength: 0 }, visivel: { pathLength: 1, transition: { duration: reduzir ? 0 : 0.9, delay: reduzir ? 0 : 0.2 + i * 0.25, ease: CURVA_SAIDA } } }}
            />
            <m.g variants={{ oculto: { opacity: 0 }, visivel: { opacity: 1, transition: { duration: 0.3, delay: reduzir ? 0 : 0.9 + i * 0.25 } } }}>
              <circle cx="196" cy={y} r="4" fill={cor} />
              <text x="206" y={y + 4} fontSize="12" fontWeight="600" fill={cor}>
                {c.id} · {c.tipo}
              </text>
            </m.g>
          </g>
        );
      })}
    </svg>
  );
}

/** 3. Mapa de relações em miniatura e, embaixo, a linha do tempo até "hoje". */
function PalcoMapa() {
  const nos = [
    [48, 40],
    [150, 26],
    [214, 70],
    [64, 106],
  ] as const;
  const centro = [132, 78] as const;
  return (
    <svg viewBox="0 0 260 192" className="absolute inset-0 h-full w-full">
      {nos.map(([x, y], i) => (
        <m.line
          key={i}
          x1={centro[0]}
          y1={centro[1]}
          x2={x}
          y2={y}
          stroke={i === 2 ? "var(--color-v3-linha-forte)" : "var(--color-v3-acao)"}
          strokeWidth="1.3"
          strokeDasharray={i === 2 ? "3 4" : undefined}
          variants={{ oculto: { opacity: 0 }, visivel: { opacity: 1, transition: { duration: 0.4 } } }}
        />
      ))}
      {nos.map(([x, y], i) => (
        <m.circle key={i} cx={x} cy={y} r="6" fill="var(--color-v3-superficie)" stroke="var(--color-v3-texto-2)" strokeWidth="1.3" variants={SURGE} />
      ))}
      <circle cx={centro[0]} cy={centro[1]} r="8" fill="var(--color-v3-acao)" />
      <line x1="16" y1="160" x2="244" y2="160" stroke="var(--color-v3-linha-forte)" strokeWidth="1" />
      {[28, 70, 112, 154].map((x, i) => (
        <m.circle key={x} cx={x} cy="160" r="4" fill={i < 3 ? "var(--color-v3-texto)" : "var(--color-v3-superficie)"} stroke="var(--color-v3-texto-2)" strokeWidth="1" variants={SURGE} />
      ))}
      <line x1="196" y1="146" x2="196" y2="174" stroke="var(--color-v3-acao)" strokeWidth="1.5" />
      <text x="203" y="152" fontSize="11" fill="var(--color-v3-acao)">
        hoje
      </text>
    </svg>
  );
}

/** 4. Uma pergunta de acompanhamento e a resposta, já marcada, com a fonte ao alcance. */
function PalcoConversa() {
  return (
    <m.div variants={SEQ(0.35)} className="absolute inset-0 flex flex-col justify-center gap-3 p-4">
      <m.span variants={SURGE} className="ml-auto max-w-[85%] rounded-[14px] rounded-br-[4px] bg-v3-primario px-3.5 py-2 v3-legenda text-v3-sobre-primario">
        E se o acordo for suspenso?
      </m.span>
      <m.span variants={SURGE} className="flex max-w-[92%] flex-col gap-2 rounded-[14px] rounded-bl-[4px] border border-v3-linha bg-v3-superficie p-3">
        <span className="flex flex-wrap gap-1.5">
          <ChipEpistemico tipo="hipotese" compacto />
          <span className={`v3-legenda font-medium ${COR_CENARIO.C.texto}`}>Cenário de ruptura</span>
        </span>
        <span className="h-2 w-[88%] rounded-full bg-v3-linha-forte" />
        <span className="h-2 w-[64%] rounded-full bg-v3-linha-forte" />
        <span className="v3-legenda font-medium text-v3-acao">Ver fonte e trecho</span>
      </m.span>
    </m.div>
  );
}

/** 5. Documentos abertos entram no acervo, cada um com a sua licença. */
function PalcoAcervo() {
  const docs = [
    ["PDF", "Domínio público"],
    ["HTML", "Documento oficial"],
    ["EPUB", "Licença aberta"],
  ] as const;
  return (
    <m.div variants={SEQ(0.2)} className="absolute inset-0 flex flex-col justify-center gap-2.5 p-4">
      {docs.map(([tipo, licenca]) => (
        <m.span key={tipo} variants={SURGE} className="flex items-center gap-3 rounded-[10px] border border-v3-linha bg-v3-superficie px-3 py-2">
          <span className="w-11 shrink-0 v3-dados text-v3-texto-2">{tipo}</span>
          <span className="h-2 flex-1 rounded-full bg-v3-linha-forte" />
          <span className="shrink-0 rounded-full border border-v3-acao px-2 py-0.5 v3-legenda font-medium text-v3-acao">{licenca}</span>
        </m.span>
      ))}
      <m.span variants={SURGE} className="v3-legenda text-v3-texto-3">
        Origem e licença em cada envio
      </m.span>
    </m.div>
  );
}

export function Solucao() {
  return (
    <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2 lg:grid-cols-3">
      <Cartao
        className="md:col-span-2"
        titulo="Cada frase com a sua marca e a sua fonte"
        texto="Fato, inferência, hipótese ou limitação: você sabe o peso de cada frase antes de usar. A nota leva ao documento, à data e ao trecho exato."
        palco={<PalcoFrases />}
      />
      <Cartao
        titulo="Três cenários, como hipóteses"
        texto="Continuidade, transformação e ruptura, cada um com premissas e sinais a observar. Nenhum vem com chance em número."
        palco={<PalcoCenarios />}
      />
      <Cartao titulo="Mapa de relações e linha do tempo" texto="Em cada análise, quem se relaciona com quem e os acontecimentos que trouxeram a questão até hoje." palco={<PalcoMapa />} />
      <Cartao titulo="Uma conversa para ir mais fundo" texto="Pergunte sobre um cenário ou uma frase. A resposta chega marcada do mesmo jeito, com as fontes." palco={<PalcoConversa />} />
      <Cartao
        titulo="Um acervo aberto"
        texto="Alunos e professores enviam documentos de domínio público, oficiais ou com licença aberta. A Iris busca neles."
        palco={<PalcoAcervo />}
      />
    </ul>
  );
}
