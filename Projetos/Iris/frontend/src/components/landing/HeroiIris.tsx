/**
 * Palavra IRIS com poeira de luz no herói da landing (código próprio desde 07/12/2026; antes, o "sparkles" do
 * Aceternity, que não pode ser redistribuído).
 *
 * A palavra enorme e, logo abaixo, um horizonte: um fio de luz com o gradiente da IA (um largo e desfocado, um fino) e a
 * poeira de luz (PoeiraDeLuz, canvas), apagada nas bordas por uma máscara elíptica, para funcionar sobre o fundo com
 * aurora e nos dois temas. Os pontos são brancos no escuro e azul-noite no claro.
 *
 * Movimento: com "reduzir movimento" (sistema ou preferência "Reduzir sempre"), as partículas não sobem e ficam só os
 * fios. O canvas é decorativo (aria-hidden). Na v8 (§30) os fios se abrem do centro logo depois do IRIS (.lp8-abre).
 */
import { useReducedMotion } from "motion/react";
import { PoeiraDeLuz } from "./PoeiraDeLuz";
import { usePreferencias } from "@/store/preferencias";

export function HeroiIris() {
  const { temaEfetivo, movimento } = usePreferencias();
  const sistemaReduz = useReducedMotion();
  const semMovimento = sistemaReduz || movimento === "reduzido";
  return (
    <div className="flex w-full flex-col items-center">
      <h1 id="t-heroi" className="relative z-20 m-0 lp5-iris">
        IRIS
      </h1>
      <div aria-hidden="true" className="lp5-horizonte relative h-28 w-[min(40rem,100%)] sm:h-40">
        <div className="lp5-fio lp5-fio-largo lp8-abre" />
        <div className="lp5-fio lp8-abre" />
        {!semMovimento && <PoeiraDeLuz className="h-full w-full" cor={temaEfetivo === "claro" ? "#2a3a78" : "#ffffff"} />}
      </div>
    </div>
  );
}
