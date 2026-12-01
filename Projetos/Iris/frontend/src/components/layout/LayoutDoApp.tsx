/**
 * Moldura da plataforma v3 (/app). Recebe a classe .iris-v3: os tokens novos valem daqui para dentro, e a landing
 * (fora desta moldura) não muda.
 *
 * - ≥ 1024 px: sidebar fixa à esquerda (264 px, recolhível para 72). Entre 1024 e 1279, começa recolhida.
 * - < 1024 px: a mesma sidebar numa gaveta sobreposta com véu (foco preso, Esc e toque no véu fecham, o foco volta).
 * - O chat da análise (quando a página tem) abre à direita: em ≥ 1280 empurra o conteúdo; abaixo, sobrepõe.
 * - /app/relacoes (área protegida) fica dentro de .escopo-mapa: o conteúdo dele continua exatamente como era.
 * - O favicon da plataforma é a marca nova simplificada; ao sair de /app, volta o da landing.
 */
import { X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router";
import { useMidia } from "../../hooks/useMidia";
import { usePrenderFoco } from "../../hooks/usePrenderFoco";
import { ajustarMenu, usePreferencias } from "../../store/preferencias";
import { useInterface } from "../../store/interface";
import { FAVICON_DA_PLATAFORMA } from "../common/Marca";
import { Cabecalho } from "./Cabecalho";
import { ConteudoPrincipal } from "./ConteudoPrincipal";
import { MenuLateral } from "./MenuLateral";

function useFaviconDaPlataforma() {
  useEffect(() => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) return;
    const antes = link.href;
    link.href = FAVICON_DA_PLATAFORMA;
    return () => {
      link.href = antes;
    };
  }, []);
}

function Gaveta({ aoFechar }: { aoFechar: () => void }) {
  const ref = usePrenderFoco<HTMLDivElement>(true, aoFechar);
  return (
    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navegação">
      <button type="button" tabIndex={-1} aria-label="Fechar navegação" className="v3-veu absolute inset-0 cursor-default" onClick={aoFechar} />
      <div
        ref={ref}
        className="v3-entra-esquerda absolute inset-y-0 left-0 flex w-[min(300px,86vw)] flex-col border-r border-v3-linha bg-v3-superficie shadow-v3-elevada"
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <MenuLateral aoNavegar={aoFechar} />
        <button
          type="button"
          className="absolute top-4 right-3 grid size-11 place-items-center rounded-[4px] text-v3-texto-2 hover:bg-v3-recuo"
          aria-label="Fechar navegação"
          onClick={aoFechar}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export function LayoutDoApp({ children }: { children: ReactNode }) {
  const [gaveta, setGaveta] = useState(false);
  const local = useLocation();
  const principal = useRef<HTMLElement>(null);
  const topo = useRef<HTMLElement>(null);
  const { menu } = usePreferencias();
  const { chatAberto, chatDisponivel } = useInterface();
  const desktop = useMidia("(min-width: 1024px)");
  const largo = useMidia("(min-width: 1280px)");
  // No notebook (1024–1279) a sidebar começa recolhida; o botão abre só nesta visita.
  const [abertaNoNotebook, setAbertaNoNotebook] = useState(false);
  const recolhido = largo ? menu.recolhido : !abertaNoNotebook;
  const alternar = () => (largo ? ajustarMenu({ recolhido: !menu.recolhido }) : setAbertaNoNotebook((v) => !v));
  useFaviconDaPlataforma();

  // Altura da barra do topo: as partes presas (paradas, barra de módulos, chat) encaixam abaixo dela.
  useEffect(() => {
    const el = topo.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty("--altura-topo", `${Math.round(el.getBoundingClientRect().height)}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fecharGaveta = useCallback(() => setGaveta(false), []);

  // Ao trocar de página: fecha a gaveta e leva o foco ao conteúdo (leitores de tela).
  useEffect(() => {
    setGaveta(false);
    principal.current?.focus({ preventScroll: true });
    window.scrollTo?.({ top: 0 });
  }, [local.pathname]);

  const mapaProtegido = local.pathname === "/app/relacoes" || local.pathname.startsWith("/app/relacoes/");
  const empurraChat = chatDisponivel && chatAberto && largo;

  return (
    <div className="iris-v3 min-h-dvh lg:flex print:block">
      <a href="#conteudo" className="sr-only z-[60] rounded-[4px] bg-v3-primario px-3 py-2 text-v3-sobre-primario focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Pular para o conteúdo
      </a>

      {desktop && (
        <aside
          className={`v3-transicao-largura shrink-0 self-stretch border-r border-v3-linha bg-v3-superficie print:hidden ${recolhido ? "w-[72px]" : "w-[264px]"}`}
          data-recolhido={recolhido || undefined}
        >
          <div className="sticky top-0 h-dvh">
            <MenuLateral recolhido={recolhido} aoAlternar={alternar} />
          </div>
        </aside>
      )}
      {gaveta && !desktop && <Gaveta aoFechar={fecharGaveta} />}

      <div className={`v3-transicao-largura flex min-w-0 flex-1 flex-col ${empurraChat ? "pr-[360px] print:pr-0" : ""}`}>
        <Cabecalho ref={topo} desktop={desktop} gavetaAberta={gaveta} aoAbrirGaveta={() => setGaveta(true)} />
        <ConteudoPrincipal ref={principal}>{mapaProtegido ? <div className="escopo-mapa fundo-cartografico -mx-4 min-h-[60vh] px-4 py-6 sm:-mx-8 sm:px-8">{children}</div> : children}</ConteudoPrincipal>
      </div>
    </div>
  );
}
