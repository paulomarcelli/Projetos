/**
 * Moldura da plataforma v3 (/app). Recebe a classe .iris-v3: os tokens novos valem daqui para dentro, e a landing
 * (fora desta moldura) não muda.
 *
 * - ≥ 1024 px: sidebar fixa à esquerda (264 px, recolhível para 72). Entre 1024 e 1279, começa recolhida.
 * - < 1024 px: a mesma sidebar numa gaveta sobreposta com véu (foco preso, Esc e toque no véu fecham, o foco volta).
 * - O chat da análise (quando a página tem) abre à direita: em ≥ 1280 empurra o conteúdo; abaixo, sobrepõe.
 * - A área de trabalho da investigação (§18) pede a tela inteira: no desktop esconde a barra (painel aberto); no celular
 *   e no tablet a barra fica (menu e tema) e só as margens da coluna saem (areaCheia).
 * - /app/relacoes usa o mapa de relações novo, com os tokens v3 (desde 07/12/2026 não é mais área protegida).
 * - O favicon da plataforma é a marca nova simplificada; ao sair de /app, volta o da landing.
 */
import { X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useLocation } from "react-router";
import { useMidia } from "../../hooks/useMidia";
import { PainelLateral, usePreCarregarPainelLateral } from "../ui/painel-lateral-preguicoso";
import { ajustarMenu, usePreferencias } from "../../store/preferencias";
import { useInterface } from "../../store/interface";
import { useNotificar } from "../../app/provedores/ProvedorDeNotificacoes";
import { FAVICON_DA_PLATAFORMA } from "../common/Marca";
import { LinkDeSalto } from "../common/LinkDeSalto";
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

/**
 * Menu do celular e do tablet: folha que vem da esquerda (Animate UI · Dialog com data-side, carregado sob demanda).
 * Entra e sai animada; foco preso, Esc e toque no véu fecham, e o foco volta ao botão que abriu, a não ser que a
 * gaveta tenha fechado por uma navegação (aí o foco vai ao conteúdo novo, como antes).
 */
function Gaveta({ aberta, aoFechar, aoNavegar, aoDevolverFoco }: { aberta: boolean; aoFechar: () => void; aoNavegar: () => void; aoDevolverFoco: (e: Event) => void }) {
  return (
    <PainelLateral
      aberto={aberta}
      aoFechar={aoFechar}
      lado="left"
      rotulo="Navegação"
      classeDoVeu="lg:hidden"
      aoDevolverFoco={aoDevolverFoco}
      className="flex w-[min(304px,86vw)] flex-col border-r border-v3-linha bg-v3-superficie shadow-v3-elevada lg:hidden"
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      <MenuLateral aoNavegar={aoNavegar} />
      <button
        type="button"
        className="absolute top-4 right-3 grid size-11 place-items-center rounded-[10px] text-v3-texto-2 hover:bg-v3-recuo"
        aria-label="Fechar navegação"
        onClick={aoFechar}
      >
        <X size={20} aria-hidden="true" />
      </button>
    </PainelLateral>
  );
}

export function LayoutDoApp({ children }: { children: ReactNode }) {
  const [gaveta, setGaveta] = useState(false);
  const local = useLocation();
  const principal = useRef<HTMLElement>(null);
  const topo = useRef<HTMLElement>(null);
  const { menu } = usePreferencias();
  const { chatAberto, chatDisponivel, painel, areaCheia } = useInterface();
  const notificar = useNotificar();
  const painelAberto = !!painel?.aberto;
  // Com o painel da análise aberto (spec §14.3), o menu recolhe para 72 px; se a pessoa o expandir, vale a escolha dela
  // até o painel fechar, e então volta ao estado anterior.
  const [menuComPainel, setMenuComPainel] = useState(false);
  const avisou = useRef(false);
  useEffect(() => {
    if (!painelAberto) {
      setMenuComPainel(false);
      avisou.current = false;
      return;
    }
    // v4: sem aviso (o toast cobria o campo da conversa, à direita); recolher o menu é o comportamento esperado
    avisou.current = true;
  }, [painelAberto, notificar]);
  const desktop = useMidia("(min-width: 1024px)");
  const largo = useMidia("(min-width: 1280px)");
  // No notebook (1024–1279) a sidebar começa recolhida; o botão abre só nesta visita.
  const [abertaNoNotebook, setAbertaNoNotebook] = useState(false);
  const recolhidoSemPainel = largo ? menu.recolhido : !abertaNoNotebook;
  const recolhido = painelAberto ? !menuComPainel : recolhidoSemPainel;
  const alternar = () => (painelAberto ? setMenuComPainel((v) => !v) : largo ? ajustarMenu({ recolhido: !menu.recolhido }) : setAbertaNoNotebook((v) => !v));
  const desktopRef = useRef(desktop);
  desktopRef.current = desktop;
  const menuRecolhidoRef = useRef(recolhidoSemPainel);
  menuRecolhidoRef.current = recolhidoSemPainel;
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
  // Fechou por navegação: o foco fica no conteúdo novo, não volta ao botão do menu.
  const fechouNavegando = useRef(false);
  const devolverFocoDaGaveta = useCallback((e: Event) => {
    if (!fechouNavegando.current) return;
    fechouNavegando.current = false;
    e.preventDefault();
    principal.current?.focus({ preventScroll: true });
  }, []);
  // Um link do menu fecha a gaveta antes de a rota mudar: marca aqui que o fechamento veio de uma navegação.
  const navegarPelaGaveta = useCallback(() => {
    fechouNavegando.current = true;
    setGaveta(false);
  }, []);
  usePreCarregarPainelLateral();

  // Ao trocar de página: fecha a gaveta e leva o foco ao conteúdo (leitores de tela).
  useEffect(() => {
    setGaveta((aberta) => {
      if (aberta) fechouNavegando.current = true;
      return false;
    });
    principal.current?.focus({ preventScroll: true });
    window.scrollTo?.({ top: 0 });
  }, [local.pathname]);

  const empurraChat = chatDisponivel && chatAberto && largo;

  return (
    <div className="iris-v3 min-h-(--tela) lg:flex print:block">
      <LinkDeSalto alvo="conteudo" className="sr-only z-[60] rounded-[10px] bg-v3-primario px-3 py-2 text-v3-sobre-primario focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Pular para o conteúdo
      </LinkDeSalto>

      {desktop && (
        <aside
          className={`v3-transicao-largura hz-lateral shrink-0 self-stretch border-r border-v3-linha print:hidden ${recolhido ? "w-[72px]" : "w-[264px]"}`}
          data-recolhido={recolhido || undefined}
        >
          <div className="sticky top-0 h-(--tela)">
            <MenuLateral recolhido={recolhido} aoAlternar={alternar} />
          </div>
        </aside>
      )}
      {!desktop && <Gaveta aberta={gaveta} aoFechar={fecharGaveta} aoNavegar={navegarPelaGaveta} aoDevolverFoco={devolverFocoDaGaveta} />}

      {/* --hz-largura-area: a largura da área de conteúdo (a janela menos o menu e o chat), para o arco do horizonte
          ocupar a área inteira; overflow-x: clip corta a sobra da barra de rolagem sem criar rolagem. */}
      <div
        className={`v3-transicao-largura flex min-w-0 flex-1 flex-col overflow-x-clip ${empurraChat ? "pr-[360px] print:pr-0" : ""}`}
        style={{ "--hz-largura-area": `calc(100vw - ${desktop ? (recolhido ? 72 : 264) : 0}px - ${empurraChat ? 360 : 0}px)` } as CSSProperties}
      >
        {/* Com o painel da análise aberto, a barra superior sai: a conversa e o painel têm os seus cabeçalhos. */}
        {!painelAberto && <Cabecalho ref={topo} desktop={desktop} gavetaAberta={gaveta} aoAbrirGaveta={() => setGaveta(true)} />}
        <ConteudoPrincipal ref={principal} cheio={painelAberto || areaCheia}>{children}</ConteudoPrincipal>
      </div>
    </div>
  );
}
