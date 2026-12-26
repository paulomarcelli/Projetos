/**
 * Moldura única das telas de conta (design-system-v3.md §15.2, revista na §18.7 da direção v4): entrar, criar conta,
 * recuperar e redefinir senha. Tokens `--color-v3-*` (`.iris-v3`), claro e escuro pelo tema do app.
 *
 * v4 (sobre o trabalho da §15 da Karol): no lugar do `aside` de 600 px, o formulário fica num cartão centrado sobre um
 * fundo de grade fina com pontos de luz (CSS puro, `.v3-fundo-conta`; padrão do 21st.dev login-signup, reescrito). O
 * grafismo "presente e três futuros" continua, agora ao fundo e em baixa opacidade, com a legenda no rodapé.
 * - Barra do topo (64 px; 80 no desktop): lockup à esquerda, "← Voltar ao site" à direita, em todos os tamanhos.
 * - Ordem no DOM = ordem visual (M5): a marca e a volta ao site vêm antes do `main` no Tab.
 * - Troca de tela (rev7): o conteúdo do cartão sai (6 px para cima, opacidade e 2 px de desfoque, 140 ms) e o novo
 *   entra (10 px de baixo, 280 ms, curva de saída); com "reduzir movimento", só a opacidade (Motion com
 *   reducedMotion="user"). O foco vai para o h1 novo.
 * - Cartão (rev7): do tablet em diante, superfície com fio e sombra elevada (.v4-cartao-conta, v4.css).
 */
import { ArrowLeft } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import { Suspense, useEffect, useRef } from "react";
import { Link, useLocation, useOutlet } from "react-router";
import { MarcaDaPlataforma } from "../../components/common/Marca";
import { CURVA_SAIDA, Movimento } from "../../components/common/movimento";
import { ArcoDoHorizonte } from "../../components/common/Horizonte";
import { CAMADAS } from "../../components/landing/conteudo";
import { ChipEpistemico } from "../../components/v3/primitivos";
import { MARCA } from "../../config/marca";
import { ROTAS } from "../../config/rotas";

const TIPO = { Fato: "fato", Inferência: "inferencia", Hipótese: "hipotese", Limitação: "limitacao" } as const;

/**
 * v4 (Sofia, 04/12/2026): o lado da marca, só em telas largas. Diz o que a Iris faz e como ela separa o que sabe do
 * que supõe (as três camadas da landing). O arco do horizonte mora aqui, embaixo, e nunca passa por trás do formulário.
 */
function LadoDaMarca() {
  return (
    <aside aria-label="Sobre a Iris" className="v4-conta-lado relative isolate hidden overflow-hidden lg:flex lg:flex-col">
      <ArcoDoHorizonte className="hz-arco-conta" />
      <p className="m-0 px-12 pt-9 v3-legenda text-v3-texto-3 xl:px-16">{MARCA.descritor}</p>
      <div className="flex flex-col gap-10 px-12 pt-[14vh] xl:px-16">
        <p className="m-0 max-w-[22ch] v4-conta-frase text-v3-texto">{MARCA.conceito}</p>
        <ul className="m-0 flex max-w-md list-none flex-col gap-4 p-0">
          {CAMADAS.map((c) => (
            <li key={c.rotulo} className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-baseline gap-4">
              <span>
                <ChipEpistemico tipo={TIPO[c.rotulo as keyof typeof TIPO]} />
              </span>
              <span className="v3-corpo text-v3-texto-2">{c.titulo}</span>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}

/** Enquanto uma tela de conta carrega: o esqueleto do formulário, para o cartão não encolher a uma faixa vazia. */
function EsperaDoCartao() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <span className="v3-esqueleto block h-7 w-32" />
        <span className="v3-esqueleto block h-4 w-3/4" />
      </div>
      {[0, 1].map((i) => (
        <div key={i} className="flex flex-col gap-2">
          <span className="v3-esqueleto block h-3.5 w-16" />
          <span className="v3-esqueleto block h-11 w-full" />
        </div>
      ))}
      <span className="v3-esqueleto block h-11 w-full rounded-full" />
    </div>
  );
}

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
    // rev7: a tela nova pode ainda estar carregando (sob demanda) quando a saída termina; espera o h1 aparecer (até 3 s)
    // em vez de tentar uma vez só e deixar o foco no <body>.
    let t = 0;
    let tentativas = 0;
    const focar = () => {
      const h1 = area.current?.querySelector<HTMLElement>("h1");
      if (h1) h1.focus({ preventScroll: true });
      else if (tentativas++ < 30) t = window.setTimeout(focar, 100);
    };
    t = window.setTimeout(focar, 240);
    return () => window.clearTimeout(t);
  }, [local.pathname]);

  // rev7: as quatro telas de conta são leves; buscá-las logo evita o cartão vazio na primeira troca.
  useEffect(() => {
    void import("./PaginaEntrar");
    void import("./PaginaCriarConta");
    void import("./PaginaRecuperarSenha");
    void import("./PaginaRedefinirSenha");
  }, []);

  return (
    <Movimento>
      <div className="iris-v3 grid min-h-(--tela) bg-v3-fundo text-v3-texto lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <LadoDaMarca />

        <div className="relative flex min-h-(--tela) flex-col">
          <header
            className="flex h-16 items-center justify-between px-4 lg:h-20 lg:px-10"
            style={{ paddingLeft: "max(1rem, env(safe-area-inset-left))", paddingRight: "max(1rem, env(safe-area-inset-right))" }}
          >
            <Link to={ROTAS.landing} aria-label="Iris, voltar ao site" className="rounded-[10px]">
              <MarcaDaPlataforma altura={26} />
            </Link>
            <VoltarAoSite />
          </header>

          <main className="flex flex-1 flex-col items-center justify-center px-4 pt-2 pb-10 sm:pt-6">
            <div ref={area} className="v4-cartao-conta w-full max-w-[420px]">
              <AnimatePresence mode="wait" initial={false}>
                <m.div
                  key={local.pathname}
                  initial={{ opacity: 0, transform: "translateY(10px)", filter: "blur(2px)" }}
                  animate={{ opacity: 1, transform: "translateY(0px)", filter: "blur(0px)", transition: { duration: 0.28, ease: CURVA_SAIDA } }}
                  exit={{ opacity: 0, transform: "translateY(-6px)", filter: "blur(2px)", transition: { duration: 0.14, ease: CURVA_SAIDA } }}
                >
                  {/* Cada tela é carregada sob demanda: a espera fica dentro do cartão, sem piscar a moldura. */}
                  <Suspense fallback={<EsperaDoCartao />}>{outlet}</Suspense>
                </m.div>
              </AnimatePresence>
            </div>
            <p className="m-0 mt-8 max-w-[420px] text-center v3-legenda text-v3-texto-2 lg:hidden">{MARCA.conceito}</p>
          </main>

          <footer className="px-4 pb-6 text-center v3-legenda text-v3-texto-3 lg:hidden" style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))" }}>
            {MARCA.descritor} · projeto em desenvolvimento
          </footer>
        </div>
      </div>
    </Movimento>
  );
}

export default LayoutConta;
