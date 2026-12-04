/**
 * Palavra IRIS com centelhas (21st.dev / Aceternity "sparkles", demo "SparklesPreview"), no herói da landing.
 *
 * Como no demo: a palavra enorme e, logo abaixo, um horizonte de 40rem com quatro fios de gradiente (dois largos e
 * desfocados, dois finos) e a poeira de partículas, apagada nas bordas por uma máscara radial. O demo apaga as bordas
 * com um retângulo preto por cima; aqui a máscara vai no próprio bloco, para funcionar sobre o fundo com aurora e nos
 * dois temas. As cores dos fios seguem o gradiente da IA (azul → violeta), e as partículas são brancas no escuro e
 * azul-noite no claro.
 *
 * Movimento: com "reduzir movimento" (sistema ou preferência "Reduzir sempre"), as partículas não sobem e ficam só os
 * fios. O canvas é decorativo (aria-hidden).
 */
import { useReducedMotion } from "motion/react";
import { SparklesCore } from "@/components/ui/sparkles";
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
        <div className="absolute inset-x-[12%] top-0 h-[2px] w-3/4 bg-gradient-to-r from-transparent via-indigo-500 to-transparent blur-sm" />
        <div className="absolute inset-x-[12%] top-0 h-px w-3/4 bg-gradient-to-r from-transparent via-indigo-500 to-transparent" />
        <div className="absolute inset-x-[37.5%] top-0 h-[5px] w-1/4 bg-gradient-to-r from-transparent via-sky-500 to-transparent blur-sm" />
        <div className="absolute inset-x-[37.5%] top-0 h-px w-1/4 bg-gradient-to-r from-transparent via-sky-500 to-transparent" />
        {!semMovimento && (
          <SparklesCore
            background="transparent"
            minSize={0.4}
            maxSize={1}
            particleDensity={1200}
            className="h-full w-full"
            particleColor={temaEfetivo === "claro" ? "#2a3a78" : "#FFFFFF"}
          />
        )}
      </div>
    </div>
  );
}
