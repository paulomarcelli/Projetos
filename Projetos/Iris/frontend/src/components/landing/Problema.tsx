/**
 * O problema (landing v5, design-system-v3 §27): quatro dores concretas de quem estuda ou trabalha com Relações
 * Internacionais. Texto conferido: nada de número de marketing nem promessa. Cada cartão entra uma vez ao rolar
 * (sobe e aparece, o ícone chega com um giro curto); no hover, o cartão ganha profundidade. Com "reduzir
 * movimento", tudo parado.
 */
import { Clock, Dices, Link2Off, Newspaper, type LucideIcon } from "lucide-react";
import { m, type Variants } from "motion/react";
import { CURVA_SAIDA } from "../common/movimento";
import { PROBLEMAS } from "./conteudo";
import { useInicial, VISTA } from "./revela";

const ICONE: Record<(typeof PROBLEMAS)[number]["icone"], LucideIcon> = { espalhada: Newspaper, tempo: Clock, fonte: Link2Off, certeza: Dices };

const GRADE: Variants = { oculto: {}, visivel: { transition: { staggerChildren: 0.12 } } };
const CARTAO: Variants = {
  oculto: { opacity: 0, y: 28 },
  visivel: { opacity: 1, y: 0, transition: { duration: 0.6, ease: CURVA_SAIDA, delayChildren: 0.25 } },
};
/** O ícone chega depois do cartão, com um giro curto: a dor "entra" na cena. */
const ICONE_ENTRA: Variants = {
  oculto: { opacity: 0, rotate: -12, scale: 0.85 },
  visivel: { opacity: 1, rotate: 0, scale: 1, transition: { duration: 0.45, ease: CURVA_SAIDA } },
};

export function Problema() {
  return (
    <m.ul
      initial={useInicial()}
      whileInView="visivel"
      viewport={VISTA}
      variants={GRADE}
      className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-4"
    >
      {PROBLEMAS.map((p) => {
        const Icone = ICONE[p.icone];
        return (
          <m.li key={p.titulo} variants={CARTAO} whileHover={{ y: -4, transition: { duration: 0.26, ease: CURVA_SAIDA } }} className="lp6-problema lp6-elevar flex flex-col gap-4 p-5 sm:p-6">
            <m.span variants={ICONE_ENTRA} aria-hidden="true" className="grid size-11 place-items-center rounded-[12px] border border-v3-linha-forte bg-v3-recuo text-v3-texto-2">
              <Icone size={20} />
            </m.span>
            <h3 className="m-0 v3-subtitulo text-v3-texto">{p.titulo}</h3>
            <p className="m-0 v3-corpo text-v3-texto-2">{p.texto}</p>
          </m.li>
        );
      })}
    </m.ul>
  );
}
