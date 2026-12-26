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

/** Favicon da plataforma: as estrelas da logo nova, no gradiente roxo. */
export const FAVICON_DA_PLATAFORMA = simboloHorizonte;

/**
 * Logo nova da Iris (Paulo, 05/12/2026): três estrelas de quatro pontas (grande, média e mínima) no gradiente roxo,
 * do ameixa escuro no alto à lavanda clara embaixo. Geometria tirada da imagem enviada, em grade de 512.
 */
const ESTRELAS = {
  grande: "M294.6,24.4Q318.8,201.9 496.2,226.1Q318.8,250.3 294.6,427.7Q270.4,250.3 92.9,226.1Q270.4,201.9 294.6,24.4Z",
  media: "M127.6,311.1Q138.1,388.1 215.0,398.6Q138.1,409.1 127.6,486.0Q117.1,409.1 40.2,398.6Q117.1,388.1 127.6,311.1Z",
  minima: "M43.3,275.7Q46.2,297.9 67.0,300.9Q46.2,303.9 43.3,326.1Q40.5,303.9 19.7,300.9Q40.5,297.9 43.3,275.7Z",
};

/**
 * A estrela da Iris. Até 24 px a estrela mínima sai (viraria um ponto borrado). As cores vêm de --iris-marca-1..3
 * (tokens.css): mais claras no tema escuro, para o roxo não sumir no fundo.
 */
export function EstrelaIris({ tamanho = 24, className = "" }: { tamanho?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  const pequena = tamanho <= 24;
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 512 512" aria-hidden="true" className={`block shrink-0 ${className}`}>
      <defs>
        <linearGradient id={`g${id}`} x1="0.15" y1="0.1" x2="0.85" y2="0.9">
          <stop offset="0" stopColor="var(--iris-marca-1, #5c3a8a)" />
          <stop offset="0.5" stopColor="var(--iris-marca-2, #8a62b0)" />
          <stop offset="1" stopColor="var(--iris-marca-3, #d4bde2)" />
        </linearGradient>
      </defs>
      <path d={ESTRELAS.grande} fill={`url(#g${id})`} />
      <path d={ESTRELAS.media} fill={`url(#g${id})`} />
      {!pequena && <path d={ESTRELAS.minima} fill="var(--iris-marca-1, #5c3a8a)" />}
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
