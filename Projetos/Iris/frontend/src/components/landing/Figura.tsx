/**
 * Foto com legenda e crédito (landing v7, §29). <picture> com srcset em WebP e `sizes` dado por quem usa; fora do topo,
 * carrega sob demanda (`loading="lazy"`). A proporção vai no próprio <img> (aspect-ratio), então a página não pula
 * quando a foto chega. A legenda diz o que a foto é; o crédito (autor e licença, com link) fica na mesma linha, pequeno.
 * Entrada: a foto aparece com um assentamento curto (escala de 1,03 para 1), uma vez; parada com "reduzir movimento".
 */
import { m } from "motion/react";
import type { CSSProperties } from "react";
import { CURVA_SAIDA } from "../common/movimento";
import { srcDe, srcsetDe, type Foto } from "./fotos";
import { useInicial, VISTA } from "./revela";

export function Figura({
  foto,
  sizes,
  prioridade = false,
  recorte,
  className = "",
  legendaClara = false,
}: {
  foto: Foto;
  sizes: string;
  prioridade?: boolean;
  /** proporção do recorte no desktop (ex.: "4 / 5"); abaixo de 1024 px o recorte é 3 / 2. Sem ela, a do arquivo. */
  recorte?: string;
  className?: string;
  legendaClara?: boolean;
}) {
  return (
    <figure className={`m-0 flex min-w-0 flex-col gap-3 ${className}`}>
      <div
        className={`overflow-hidden bg-v3-recuo ${recorte ? "lp7-recorte" : ""}`}
        style={recorte ? ({ "--lp7-recorte": recorte } as CSSProperties) : { aspectRatio: String(foto.proporcao) }}
      >
        <m.img
          initial={useInicial()}
          whileInView="visivel"
          viewport={VISTA}
          variants={{ oculto: { opacity: 0, scale: 1.03 }, visivel: { opacity: 1, scale: 1, transition: { duration: 0.9, ease: CURVA_SAIDA } } }}
          src={srcDe(foto, foto.larguras[1])}
          srcSet={srcsetDe(foto)}
          sizes={sizes}
          alt={foto.alt}
          loading={prioridade ? "eager" : "lazy"}
          fetchPriority={prioridade ? "high" : undefined}
          decoding="async"
          className="block h-full w-full object-cover"
        />
      </div>
      <Legenda foto={foto} clara={legendaClara} />
    </figure>
  );
}

export function Legenda({ foto, clara = false }: { foto: Foto; clara?: boolean }) {
  return (
    <figcaption className={`lp7-legenda ${clara ? "lp7-legenda-clara" : ""}`}>
      {foto.legenda}{" "}
      <span className="lp7-credito">
        Foto:{" "}
        <a href={foto.pagina} target="_blank" rel="noopener noreferrer">
          {foto.autor}
        </a>
        ,{" "}
        <a href={foto.licencaUrl} target="_blank" rel="noopener noreferrer">
          {foto.licenca}
        </a>
        .
      </span>
    </figcaption>
  );
}
