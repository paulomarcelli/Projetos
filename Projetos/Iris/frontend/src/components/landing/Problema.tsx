/**
 * O problema (landing v5, design-system-v3 §27): quatro dores concretas de quem estuda ou trabalha com Relações
 * Internacionais. Texto conferido: nada de número de marketing nem promessa. Cada cartão entra uma vez ao rolar
 * (opacidade e um passo curto); com "reduzir movimento", só a opacidade.
 */
import { Clock, Dices, Link2Off, Newspaper, type LucideIcon } from "lucide-react";
import { m, type Variants } from "motion/react";
import { CURVA_SAIDA } from "../common/movimento";
import { PROBLEMAS } from "./conteudo";

const ICONE: Record<(typeof PROBLEMAS)[number]["icone"], LucideIcon> = { espalhada: Newspaper, tempo: Clock, fonte: Link2Off, certeza: Dices };

const GRADE: Variants = { oculto: {}, visivel: { transition: { staggerChildren: 0.09 } } };
const CARTAO: Variants = {
  oculto: { opacity: 0, y: 16 },
  visivel: { opacity: 1, y: 0, transition: { duration: 0.5, ease: CURVA_SAIDA } },
};

export function Problema() {
  return (
    <m.ul
      initial="oculto"
      whileInView="visivel"
      viewport={{ once: true, amount: 0.25 }}
      variants={GRADE}
      className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-4"
    >
      {PROBLEMAS.map((p) => {
        const Icone = ICONE[p.icone];
        return (
          <m.li key={p.titulo} variants={CARTAO} className="lp6-problema flex flex-col gap-4 p-5 sm:p-6">
            <span aria-hidden="true" className="grid size-11 place-items-center rounded-[12px] border border-v3-linha-forte bg-v3-recuo text-v3-texto-2">
              <Icone size={20} />
            </span>
            <h3 className="m-0 v3-subtitulo text-v3-texto">{p.titulo}</h3>
            <p className="m-0 v3-corpo text-v3-texto-2">{p.texto}</p>
          </m.li>
        );
      })}
    </m.ul>
  );
}
