/**
 * Sistema de movimento da landing (v6 em §28; tokens da v8 em §30). Uma curva só (CURVA_SAIDA, a mesma do CSS) e
 * quatro durações (DUR). Tudo toca UMA vez ao entrar na tela, menos o que é ligado à rolagem (parallax das fotos,
 * progresso da demonstração), que só usa transform.
 * Base de movimento da landing v6 (design-system-v3 §28). Tudo toca UMA vez, ao entrar na tela, e só com transform e
 * opacidade (pathLength nos desenhos SVG). Com "reduzir movimento", `useInicial` devolve o estado final e nada se mexe:
 * o `MotionConfig reducedMotion="user"` sozinho ainda deixaria a opacidade animar.
 */
import { useReducedMotion, type Variants } from "motion/react";
import { CURVA_SAIDA } from "../common/movimento";

/**
 * rev7: dispara um pouco antes (15% visível, com 8% de folga no pé da tela). Com 30%, os cartões altos (Método,
 * demonstração) já mostravam a moldura vazia no pé da tela antes de o conteúdo entrar.
 */
export const VISTA = { once: true, amount: 0.15, margin: "0px 0px -8% 0px" } as const;

/** Durações da casa, em segundos (espelhadas em landing.css como --lp8-dur-*). */
export const DUR = { micro: 0.18, curta: 0.35, media: 0.6, longa: 0.9 } as const;

/** Título de seção: sobe mais e demora um pouco mais que o texto, para abrir a seção. */
/** rev7: 18 px e 0,75 s (antes 28 px e 0,9 s, que pesava ao rolar rápido). */
export const TITULO: Variants = { oculto: { opacity: 0, y: 18 }, visivel: { opacity: 1, y: 0, transition: { duration: 0.75, ease: CURVA_SAIDA } } };

/** Entrada do quadro das fotos: sobe devagar, ganha opacidade e se abre um pouco das bordas (sem corte seco). */
export const CORTINA: Variants = {
  oculto: { opacity: 0, y: 20, scale: 0.985 },
  visivel: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.9, ease: CURVA_SAIDA } },
};

/** A foto dentro do quadro: só aparece quando o arquivo terminou de carregar, com um esmaecer e um leve recuo do zoom. */
export const FOTO_CARREGANDO = { opacity: 0, scale: 1.16 } as const;
export const FOTO_PRONTA = { opacity: 1, scale: 1.12, transition: { duration: 1, ease: CURVA_SAIDA } } as const;

/** Legenda: entra depois da foto. */
export const DEPOIS_DA_FOTO: Variants = { oculto: { opacity: 0, y: 6 }, visivel: { opacity: 1, y: 0, transition: { duration: DUR.media, ease: CURVA_SAIDA, delay: 0.45 } } };

/** Estado de partida: "oculto" normalmente; "visivel" (estado final) com movimento reduzido. */
export function useInicial() {
  return useReducedMotion() ? "visivel" : "oculto";
}

/** Grupo que escalona os filhos. */
export const SEQ = (atraso = 0.12, inicio = 0.1): Variants => ({ oculto: {}, visivel: { transition: { staggerChildren: atraso, delayChildren: inicio } } });

/** Entrada padrão: sobe 12 px e aparece. */
export const SURGE: Variants = { oculto: { opacity: 0, y: 12 }, visivel: { opacity: 1, y: 0, transition: { duration: 0.5, ease: CURVA_SAIDA } } };

/**
 * Bloco com moldura (cartão) que escalona os filhos: a moldura também entra (opacidade e 12 px), para nunca ficar um
 * cartão vazio na tela enquanto o conteúdo espera a vez (rev7).
 */
export const BLOCO = (atraso = 0.1, inicio = 0.08): Variants => ({
  oculto: { opacity: 0, y: 12 },
  visivel: { opacity: 1, y: 0, transition: { duration: 0.5, ease: CURVA_SAIDA, staggerChildren: atraso, delayChildren: inicio } },
});

/** Entrada lateral, para listas que leem da esquerda para a direita. */
export const DESLIZA: Variants = { oculto: { opacity: 0, x: -14 }, visivel: { opacity: 1, x: 0, transition: { duration: 0.5, ease: CURVA_SAIDA } } };

/** Barra que cresce a partir da esquerda (scaleX; a origem fica na classe `origin-left`). */
export const CRESCE: Variants = { oculto: { scaleX: 0 }, visivel: { scaleX: 1, transition: { duration: 0.7, ease: CURVA_SAIDA } } };

/** Marca que "assenta": começa um pouco menor e aparece (nunca de scale 0). */
export const ASSENTA: Variants = { oculto: { opacity: 0, scale: 0.85 }, visivel: { opacity: 1, scale: 1, transition: { duration: 0.35, ease: CURVA_SAIDA } } };
