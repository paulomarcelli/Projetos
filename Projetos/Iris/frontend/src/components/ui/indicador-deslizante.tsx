/**
 * Indicador deslizante dos controles segmentados.
 *
 * Origem: receita "indicator" do Animate UI (animate-ui.com, imskyleen/animate-ui, MIT + Commons Clause), lida na skill
 * oficial `animate-ui` (references/recipes/indicator.md). Reescrita sem o pacote `@animate-ui/react`, que não está no
 * projeto, e sem Motion: a plataforma (/app) anima com CSS (veja components/common/movimento.tsx).
 *
 * O que a receita pede e esta versão cumpre:
 * - uma superfície só, que desliza do item anterior para o novo (nunca duas cruzando opacidade);
 * - a mola `spring.selection` (rigidez 300, amortecimento 30), convertida para `linear()` do CSS em segmentado.css;
 * - os rótulos ficam por cima da superfície (z-index), e o teclado move como o clique;
 * - nada se move ao carregar a página: a primeira medida chega parada, a transição só liga no quadro seguinte;
 * - em repouso, acompanha o controle quando ele muda de tamanho (sem animar);
 * - movimento reduzido: a superfície salta (regra em segmentado.css).
 *
 * Uso: `const ref = useIndicadorDeslizante<HTMLDivElement>(valor)`; o contêiner recebe `ref` e a classe
 * `v3-segmentado-area`, e o primeiro filho é `<IndicadorDeslizante />`. O item marcado é o filho com aria-selected ou aria-checked "true".
 */
import { useLayoutEffect, useRef } from "react";
import "./segmentado.css";

const SELETOR_MARCADO = ':scope > [aria-selected="true"], :scope > [aria-checked="true"]';

export function useIndicadorDeslizante<T extends HTMLElement>(valor: unknown) {
  const ref = useRef<T>(null);

  useLayoutEffect(() => {
    const trilho = ref.current;
    if (!trilho) return;
    let larguraMedida = -1;
    const medir = () => {
      larguraMedida = trilho.offsetWidth;
      const alvo = trilho.querySelector<HTMLElement>(SELETOR_MARCADO);
      if (!alvo) {
        delete trilho.dataset.indicador;
        return false;
      }
      trilho.style.setProperty("--ind-x", `${alvo.offsetLeft}px`);
      trilho.style.setProperty("--ind-y", `${alvo.offsetTop}px`);
      trilho.style.setProperty("--ind-w", `${alvo.offsetWidth}px`);
      trilho.style.setProperty("--ind-h", `${alvo.offsetHeight}px`);
      return true;
    };
    let quadro = 0;
    /** Mede sem animar e liga a transição no quadro seguinte (carga da página, mudança de tamanho). */
    const medirParado = () => {
      cancelAnimationFrame(quadro);
      trilho.dataset.indicador = "parado";
      if (!medir()) return;
      quadro = requestAnimationFrame(() => {
        quadro = requestAnimationFrame(() => {
          if (trilho.dataset.indicador === "parado") trilho.dataset.indicador = "pronto";
        });
      });
    };
    if (trilho.dataset.indicador === "pronto") medir();
    else medirParado();

    if (typeof ResizeObserver === "undefined") return () => cancelAnimationFrame(quadro);
    // O primeiro aviso do observador chega logo ao observar: ignorá-lo, senão ele cortaria o deslize que acabou de começar.
    let primeiro = true;
    const observador = new ResizeObserver(() => {
      if (primeiro) {
        primeiro = false;
        // …a não ser que a largura já tenha mudado entre a medida e o aviso (a página ainda se ajustava): mede de novo.
        if (trilho.offsetWidth !== larguraMedida) medirParado();
        return;
      }
      // Só o tamanho mudou (texto maior, largura da tela): acompanha sem deslizar. Vale também para uma segunda mudança
      // antes de a transição religar (girar o celular, arrastar a janela), senão ficaria a medida do meio do caminho.
      if (trilho.dataset.indicador) medirParado();
    });
    observador.observe(trilho);
    return () => {
      cancelAnimationFrame(quadro);
      observador.disconnect();
    };
  }, [valor]);

  return ref;
}

/** A superfície que desliza. Decorativa: o estado continua em aria-selected / aria-checked dos itens. */
export function IndicadorDeslizante() {
  return <span aria-hidden="true" className="hz-indicador" />;
}
