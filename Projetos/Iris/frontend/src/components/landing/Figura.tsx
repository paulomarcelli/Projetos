/**
 * Foto com legenda e crédito (landing v7, §29; no visual do app desde a v8, §30: cartão de 22 px com fio de 1 px e
 * uma sombra de tom no pé, legenda com o ícone de câmera). <picture> com srcset em WebP e `sizes` dado por quem usa; fora do topo,
 * carrega sob demanda (`loading="lazy"`). A proporção vai no próprio <img> (aspect-ratio), então a página não pula
 * quando a foto chega. A legenda diz o que a foto é; o crédito (autor e licença, com link) fica na mesma linha, pequeno.
 * Movimento (v8, §30): a foto abre como cortina (clip-path de cima para baixo), a legenda entra depois, e a foto
 * desliza devagar com a rolagem (parallax de ±5%, só transform). Com "reduzir movimento": parada e inteira.
 */
import { Camera } from "lucide-react";
import { m, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef, type CSSProperties } from "react";
import { srcDe, srcsetDe, type Foto } from "./fotos";
import { CORTINA, DEPOIS_DA_FOTO, useInicial, VISTA } from "./revela";

export function Figura({
  foto,
  sizes,
  prioridade = false,
  recorte,
  className = "",
}: {
  foto: Foto;
  sizes: string;
  prioridade?: boolean;
  /** proporção do recorte no desktop (ex.: "4 / 5"); abaixo de 1024 px o recorte é 3 / 2. Sem ela, a do arquivo. */
  recorte?: string;
  className?: string;
}) {
  const reduzir = useReducedMotion();
  const quadro = useRef<HTMLDivElement>(null);
  // Parallax: a foto (12% maior que o quadro) desliza ±5% enquanto o quadro atravessa a tela. Só transform.
  const { scrollYProgress } = useScroll({ target: quadro, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], reduzir ? ["0%", "0%"] : ["-5%", "5%"]);
  return (
    <m.figure initial={useInicial()} whileInView="visivel" viewport={VISTA} className={`m-0 flex min-w-0 flex-col gap-3 ${className}`}>
      <m.div
        ref={quadro}
        variants={CORTINA}
        className={`lp7-quadro ${recorte ? "lp7-recorte" : ""}`}
        style={recorte ? ({ "--lp7-recorte": recorte } as CSSProperties) : { aspectRatio: String(foto.proporcao) }}
      >
        <m.img
          style={{ y, scale: reduzir ? 1 : 1.12 }}
          src={srcDe(foto, foto.larguras[1])}
          srcSet={srcsetDe(foto)}
          sizes={sizes}
          alt={foto.alt}
          loading={prioridade ? "eager" : "lazy"}
          fetchPriority={prioridade ? "high" : undefined}
          decoding="async"
          className="block h-full w-full object-cover"
        />
      </m.div>
      <m.div variants={DEPOIS_DA_FOTO}>
        <Legenda foto={foto} />
      </m.div>
    </m.figure>
  );
}

export function Legenda({ foto }: { foto: Foto }) {
  return (
    <figcaption className="lp7-legenda">
      <Camera size={14} aria-hidden="true" className="mt-[2px] shrink-0" />
      <span>
        {foto.legenda}{" "}
        <span className="whitespace-nowrap">
          Foto:{" "}
          <a href={foto.pagina} target="_blank" rel="noopener noreferrer">
            {foto.autor}
          </a>
          ,
        </span>{" "}
        <a href={foto.licencaUrl} target="_blank" rel="noopener noreferrer">
          {foto.licenca}
        </a>
        .
      </span>
    </figcaption>
  );
}
