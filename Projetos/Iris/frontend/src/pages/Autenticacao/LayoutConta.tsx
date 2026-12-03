/**
 * Moldura única das telas de conta (design-system-v3.md §15.2, revista na §18.7 da direção v4): entrar, criar conta,
 * recuperar e redefinir senha. Tokens `--color-v3-*` (`.iris-v3`), claro e escuro pelo tema do app.
 *
 * v4 (sobre o trabalho da §15 da Karol): no lugar do `aside` de 600 px, o formulário fica num cartão centrado sobre um
 * fundo de grade fina com pontos de luz (CSS puro, `.v3-fundo-conta`; padrão do 21st.dev login-signup, reescrito). O
 * grafismo "presente e três futuros" continua, agora ao fundo e em baixa opacidade, com a legenda no rodapé.
 * - Barra do topo (64 px; 80 no desktop): lockup à esquerda, "← Voltar ao site" à direita, em todos os tamanhos.
 * - Ordem no DOM = ordem visual (M5): a marca e a volta ao site vêm antes do `main` no Tab.
 * - Troca de tela: o conteúdo do cartão sai (8 px para cima + opacidade, 160 ms) e o novo entra (8 px de baixo,
 *   220 ms); com "reduzir movimento", só a opacidade (Motion com reducedMotion="user"). O foco vai para o h1 novo.
 */
import { ArrowLeft } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import { Suspense, useEffect, useRef } from "react";
import { Link, useLocation, useOutlet } from "react-router";
import { MarcaDaPlataforma } from "../../components/common/Marca";
import { CURVA_SAIDA, Movimento } from "../../components/common/movimento";
import { GrafismoFuturos } from "../../components/v3/GrafismoFuturos";
import { MARCA } from "../../config/marca";
import { ROTAS } from "../../config/rotas";

function VoltarAoSite() {
  return (
    <Link to={ROTAS.landing} className="inline-flex min-h-11 items-center gap-1.5 rounded-[10px] px-2 v3-legenda font-medium text-v3-texto-2 hover:text-v3-texto">
      <ArrowLeft size={16} aria-hidden="true" />
      Voltar ao site
    </Link>
  );
}

export function LayoutConta() {
  const local = useLocation();
  const outlet = useOutlet();
  const area = useRef<HTMLDivElement>(null);
  const primeira = useRef(true);

  useEffect(() => {
    // Na primeira montagem o foco fica onde o navegador o pôs; nas trocas, vai para o novo título.
    if (primeira.current) {
      primeira.current = false;
      return;
    }
    const t = window.setTimeout(() => area.current?.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true }), 240);
    return () => window.clearTimeout(t);
  }, [local.pathname]);

  return (
    <Movimento>
      <div className="iris-v3 relative isolate flex min-h-dvh flex-col bg-v3-fundo text-v3-texto">
        <div className="v3-fundo-conta -z-10" aria-hidden="true">
          <GrafismoFuturos tamanho="landing" className="absolute top-1/2 left-1/2 w-[min(1200px,120vw)] -translate-x-1/2 -translate-y-1/2 opacity-[0.16] max-lg:hidden" />
        </div>

        <header
          className="flex h-16 items-center justify-between px-4 lg:h-20 lg:px-10"
          style={{ paddingLeft: "max(1rem, env(safe-area-inset-left))", paddingRight: "max(1rem, env(safe-area-inset-right))" }}
        >
          <Link to={ROTAS.landing} aria-label="Iris, voltar ao site" className="rounded-[10px]">
            <MarcaDaPlataforma altura={26} />
          </Link>
          <VoltarAoSite />
        </header>

        <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 pt-2 pb-10 sm:pt-6">
          <div ref={area} className="v3-cartao-conta w-full max-w-[440px] rounded-[20px] border border-v3-linha-forte p-6 shadow-v3-elevada sm:p-8">
            <AnimatePresence mode="wait" initial={false}>
              <m.div
                key={local.pathname}
                initial={{ opacity: 0, transform: "translateY(8px)" }}
                animate={{ opacity: 1, transform: "translateY(0px)", transition: { duration: 0.22, ease: CURVA_SAIDA } }}
                exit={{ opacity: 0, transform: "translateY(-8px)", transition: { duration: 0.16, ease: CURVA_SAIDA } }}
              >
                {/* Cada tela é carregada sob demanda: a espera fica dentro do cartão, sem piscar a moldura. */}
                <Suspense fallback={null}>{outlet}</Suspense>
              </m.div>
            </AnimatePresence>
          </div>
          <div className="flex max-w-[440px] flex-col gap-1 text-center v3-legenda text-v3-texto-3">
            <p className="m-0 text-v3-texto-2">{MARCA.conceito}</p>
            <p className="m-0 max-lg:hidden">Ao fundo, ilustração conceitual: um presente que se abre em três futuros possíveis. Sem dados.</p>
          </div>
        </main>

        <footer className="px-4 pb-6 text-center v3-legenda text-v3-texto-3" style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))" }}>
          {MARCA.descritor} · projeto em desenvolvimento
        </footer>
      </div>
    </Movimento>
  );
}

export default LayoutConta;
