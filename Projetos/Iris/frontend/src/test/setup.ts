import "@testing-library/jest-dom/vitest";
import { configure } from "@testing-library/react";

// O mapa e as páginas chegam por import() sob demanda. No primeiro uso, com a máquina ocupada, o arquivo pode
// passar de 1 s (o padrão do findBy e do waitFor) sem que nada esteja errado.
configure({ asyncUtilTimeout: 4000 });

// O jsdom não implementa IntersectionObserver, que o Motion usa para `whileInView` (revelar ao
// rolar). Este dublê nunca dispara: nos testes, o conteúdo existe no DOM desde o início e a
// revelação é só apresentação, então nada depende dela.
if (!("IntersectionObserver" in globalThis)) {
  class IntersectionObserverDeTeste {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  }
  Object.assign(globalThis, { IntersectionObserver: IntersectionObserverDeTeste });
}

// O jsdom também não tem ResizeObserver, que alguns componentes usam.
if (!("ResizeObserver" in globalThis)) {
  class ResizeObserverDeTeste {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  Object.assign(globalThis, { ResizeObserver: ResizeObserverDeTeste });
}

// O jsdom não tem matchMedia, que o Animate UI chama sem checar (painel lateral, useShouldReduceMotion). Este dublê
// responde `matches` indefinido para qualquer consulta: quem lia `matchMedia?.(q).matches` continua vendo "falso" e o
// useMidia continua caindo no padrão `?? true`, exatamente como antes do dublê.
if (typeof window !== "undefined" && typeof window.matchMedia !== "function") {
  Object.assign(window, {
    matchMedia: (media: string) => ({
      media,
      matches: undefined,
      onchange: null,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
      dispatchEvent: () => false,
    }),
  });
}

// O jsdom não desenha em canvas: getContext devolve null depois de imprimir "Not implemented". O dublê devolve o
// mesmo null, sem o aviso. O ParticleTitle (components/ui/particle-title) cai para o texto quando não há contexto.
if (typeof HTMLCanvasElement !== "undefined") {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as HTMLCanvasElement["getContext"];
}
