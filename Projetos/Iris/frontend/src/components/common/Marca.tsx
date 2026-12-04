import { MARCA } from "../../config/marca";
import { SIMBOLO, WORDMARK } from "../../config/marca-geometria";
import simboloHorizonte from "../../assets/marca-v3/iris-simbolo-horizonte.svg";
import { useId } from "react";

/**
 * Marca Iris: um único componente para todos os usos (navegação, login, landing, rodapé).
 *
 * O símbolo é uma íris que olha para fora do próprio círculo: o anel aberto é o sistema
 * observado, a pupila voltada ao vão é o olhar analítico, e o nó em ciano é o que se investiga
 * (o outro ator, a relação, o futuro). Os SVGs em public/recursos/icones/marca/ têm a mesma geometria.
 *
 * Cores: em fundo escuro, tinta clara e o ciano da interface; em fundo claro, tinta abismo e um
 * ciano mais escuro (o ciano de interface não tem contraste suficiente sobre branco).
 */
const TONS = {
  escuro: { tinta: "var(--color-texto)", acento: "var(--color-ciano)" },
  claro: { tinta: "var(--color-abismo)", acento: "#0A6F91" },
} as const;

type Tom = keyof typeof TONS;

/** Só o símbolo (botão de menu, marca d'água). Decorativo: o nome vem de quem o usa. */
export function SimboloIris({ tamanho = 28, tom = "escuro" }: { tamanho?: number; tom?: Tom }) {
  const { tinta, acento } = TONS[tom];
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
      <path d={SIMBOLO.anel} fill="none" stroke={tinta} strokeWidth="2.6" strokeLinecap="round" />
      <circle {...SIMBOLO.pupila} fill={tinta} />
      <circle {...SIMBOLO.no} fill={acento} />
    </svg>
  );
}

/**
 * Versão horizontal (símbolo + wordmark). `altura` é a do conjunto em px; a largura segue a
 * proporção da grade. `compacta` mostra só o símbolo, para espaços estreitos.
 * O SVG tem `role="img"` e o nome da marca: o link que o envolve não precisa de outro rótulo.
 */
export function Marca({ compacta = false, altura = 26, tom = "escuro" }: { compacta?: boolean; altura?: number; tom?: Tom }) {
  if (compacta) return <SimboloIris tamanho={altura} tom={tom} />;
  const { tinta, acento } = TONS[tom];
  return (
    <svg
      height={altura}
      width={(altura * WORDMARK.largura) / 32}
      viewBox={`0 0 ${WORDMARK.largura} 32`}
      role="img"
      aria-label={MARCA.nomeCurto}
      className="block shrink-0"
    >
      <path d={SIMBOLO.anel} fill="none" stroke={tinta} strokeWidth="2.6" strokeLinecap="round" />
      <circle {...SIMBOLO.pupila} fill={tinta} />
      <circle {...SIMBOLO.no} fill={acento} />
      <path d={WORDMARK.d} transform={WORDMARK.transform} fill={tinta} />
    </svg>
  );
}

// ================================================================== marca da plataforma (v3, aprovada em 01/12/2026)
// A logo nova da Sofia (docs/redesign-v3/logo-nova/), em petróleo no tema claro e papel no escuro. O roxo não entra no
// app. A landing e as telas de conta continuam com a Marca de cima até o Paulo decidir: por isso esta é outra função,
// usada só dentro de /app. Até 24 px vai a versão simplificada (sem a estrela pequena); a partir de 32 px, a completa.

/** Favicon da plataforma: a estrela pequena com o gradiente da IA. */
export const FAVICON_DA_PLATAFORMA = simboloHorizonte;

const ESTRELA = [
  "M262.13,56.7C286.74,144.57 310.78,181.34 368.89,216.66C395.6,232.9 395.6,239.1 368.89,255.34C310.78,290.66 286.74,327.43 262.13,415.3C253.72,445.35 250.28,445.35 241.87,415.3C217.26,327.43 193.22,290.66 135.11,255.34C108.4,239.1 108.4,232.9 135.11,216.66C193.22,181.34 217.26,144.57 241.87,56.7C250.28,26.65 253.72,26.65 262.13,56.7Z",
  "M218.216,382.656C191.087,403.743 180.461,423.855 173.2,466.17C169.91,485.39 167.76,485.69 159.29,468.12C140.56,429.24 124.73,412.87 92.49,400.05C74.37,392.85 73.92,389.6 89.35,377.68C116.8,356.47 127.5,336.37 134.8,293.83C138.09,274.61 140.24,274.31 148.71,291.88C166.001,327.773 180.821,344.482 208.362,356.924C208.793,357.927 209.222,358.942 209.65,359.97C211.37,364.08 213.05,368.36 214.71,372.84C215.893,376.013 217.056,379.282 218.216,382.656Z",
  "M405.49,36.52C410.52,52.64 415.83,60.61 426.64,67.68C435.13,73.23 435.13,74.77 426.64,80.32C415.83,87.39 410.52,95.36 405.49,111.48C402.47,121.16 401.53,121.16 398.51,111.48C393.48,95.36 388.17,87.39 377.36,80.32C368.87,74.77 368.87,73.23 377.36,67.68C388.17,60.61 393.48,52.64 398.51,36.52C401.53,26.84 402.47,26.84 405.49,36.52Z",
];
const ESTRELA_PEQUENA = [
  "M302.17,54.86C331.03,126.7 358.69,164.8 410.66,203.09C443.38,227.19 443.38,236.81 410.66,260.91C358.69,299.2 331.03,337.3 302.17,409.14C287.01,446.87 280.99,446.87 265.83,409.14C236.97,337.3 209.31,299.2 157.34,260.91C124.62,236.81 124.62,227.19 157.34,203.09C209.31,164.8 236.97,126.7 265.83,54.86C280.99,17.13 287.01,17.13 302.17,54.86Z",
  "M129.48,306.37C147.48,334.08 163.96,349.62 189.96,363.12C213.53,375.36 214.25,380.5 194.97,398.76C173.7,418.9 162.14,438.39 152.47,469.98C144.7,495.35 140.98,495.87 126.52,473.63C108.52,445.92 92.04,430.38 66.04,416.88C42.47,404.64 41.75,399.5 61.03,381.24C82.3,361.1 93.86,341.61 103.53,310.02C111.3,284.65 115.02,284.13 129.48,306.37Z",
];

/**
 * A estrela da Iris (Horizonte, 04/12/2026): a mesma geometria da logo da Sofia, preenchida com o gradiente da IA
 * (azul → violeta → rosa, ref. Gemini), com a ponta nítida no alto e a cor se espalhando para baixo.
 */
export function EstrelaIris({ tamanho = 24, className = "" }: { tamanho?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  const pequena = tamanho <= 24;
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 512 512" aria-hidden="true" className={`block shrink-0 ${className}`}>
      <defs>
        <linearGradient id={`g${id}`} x1="0.85" y1="0.05" x2="0.15" y2="0.95">
          <stop offset="0" stopColor="var(--hz-ia-1, #4c8dff)" />
          <stop offset="0.55" stopColor="var(--hz-ia-2, #9a7bff)" />
          <stop offset="1" stopColor="var(--hz-ia-3, #f08bb4)" />
        </linearGradient>
      </defs>
      {(pequena ? ESTRELA_PEQUENA : ESTRELA).map((d) => (
        <path key={d.slice(0, 12)} d={d} fill={`url(#g${id})`} />
      ))}
    </svg>
  );
}

/**
 * `altura` em px. `simbolo` mostra só a estrela (menu recolhido). O nome vai em texto, na fonte da interface:
 * a palavra serifada espaçada dava ar de jornal.
 */
export function MarcaDaPlataforma({ altura = 32, simbolo = false }: { altura?: number; simbolo?: boolean }) {
  if (simbolo) {
    return (
      <span role="img" aria-label={MARCA.nomeCurto} className="inline-block">
        <EstrelaIris tamanho={altura} />
      </span>
    );
  }
  return (
    <span role="img" aria-label={MARCA.nomeCurto} className="hz-marca inline-flex shrink-0 items-center" style={{ gap: altura * 0.28, height: altura }}>
      <EstrelaIris tamanho={Math.round(altura * 0.92)} />
      <span aria-hidden="true" style={{ fontSize: altura * 0.66, lineHeight: 1 }}>
        Iris
      </span>
    </span>
  );
}
