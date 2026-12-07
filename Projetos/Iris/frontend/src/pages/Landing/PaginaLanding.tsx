/**
 * Landing pública da Iris, direção v4 (design-system-v3 §17 revista na §18.8, 04/12/2026).
 *
 * v5 (§27, 07/12/2026): a ideia em uma frase é "veja de onde vem cada resposta". O herói mantém o IRIS grande; depois
 * vêm o problema (quatro dores reais) e a solução mostrada com miniaturas da interface que tocam uma vez ao rolar.
 * Ideia anterior (v4): um título grande sobre o presente e os futuros, com o horizonte que se abre em centelhas. Depois, a página fala a língua do app: Inter, cantos arredondados, tokens v3 nos dois
 * temas (escuro por padrão; claro pelo sistema ou pela preferência), e nada de cara de jornal.
 *
 * Sequência: herói (selo → IRIS → lema → texto → CTA → nota honesta) → temas → problema → ponte com a estrela →
 * solução (miniaturas) → como funciona (ilustração rotulada) → método (quatro marcas) → estado real → chamada → rodapé.
 * Movimento: as centelhas do herói, a entrada curta do herói e as miniaturas da solução (uma vez cada); tudo para com
 * "reduzir movimento". Sem números de marketing, depoimentos, planos ou pagamento. SEO/OG ficam no index.html e no roteador.
 */
import { ArrowDown, ArrowRight } from "lucide-react";
import { m, type Variants } from "motion/react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { ArcoDoHorizonte } from "../../components/common/Horizonte";
import { LinkDeSalto } from "../../components/common/LinkDeSalto";
import { EstrelaIris, MarcaDaPlataforma } from "../../components/common/Marca";
import { Movimento } from "../../components/common/movimento";
import { HeroiIris } from "../../components/landing/HeroiIris";
import { Demonstracao } from "../../components/landing/Demonstracao";
import { Camadas, EstadoDoProjeto } from "../../components/landing/Metodo";
import { Navegacao } from "../../components/landing/Navegacao";
import { Problema } from "../../components/landing/Problema";
import { Solucao } from "../../components/landing/Solucao";
import { TEMAS } from "../../components/landing/conteudo";
import { MARCA } from "../../config/marca";
import { ROTAS } from "../../config/rotas";
import "../../components/landing/landing.css";
import { SEQ, SURGE, useInicial, VISTA } from "../../components/landing/revela";

const ANO = new Date().getFullYear();
const SAIDA = [0.23, 1, 0.32, 1] as const;

const ENTRADA: Variants = {
  oculto: {},
  visivel: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};
const ITEM: Variants = {
  oculto: { opacity: 0, y: 12 },
  visivel: { opacity: 1, y: 0, transition: { duration: 0.5, ease: SAIDA } },
};

/** Cabeçalho de seção: rótulo, título e apoio; a seção pode ficar numa faixa de superfície. */
function Secao({ id, rotulo, titulo, texto, faixa = false, sinal, children }: { id: string; rotulo: string; titulo: ReactNode; texto?: string; faixa?: boolean; sinal?: ReactNode; children: ReactNode }) {
  const inicial = useInicial();
  return (
    <section id={id} aria-labelledby={`t-${id}`} className={`scroll-mt-16 ${faixa ? "lp4-faixa" : ""}`}>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-20 sm:px-6 sm:py-28">
        {/* v4: título à esquerda, apoio à direita no desktop (o mesmo bloco centralizado em toda seção deixava a página
            num ritmo só) */}
        <m.div
          initial={inicial}
          whileInView="visivel"
          viewport={VISTA}
          variants={SEQ(0.1, 0)}
          className="grid gap-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:items-end md:gap-12"
        >
          <m.div variants={SURGE} className="flex flex-col gap-3">
            <p className="m-0 flex items-center gap-2 v3-rotulo text-v3-acao">
              {sinal}
              {rotulo}
            </p>
            <h2 id={`t-${id}`} className="m-0 lp4-secao-titulo">
              {titulo}
            </h2>
          </m.div>
          {texto && (
            <m.p variants={SURGE} className="m-0 max-w-[46ch] text-[1.0625rem] leading-relaxed text-v3-texto-2">
              {texto}
            </m.p>
          )}
        </m.div>
        {children}
      </div>
    </section>
  );
}

/** Chamada final: título, apoio e botões sobem em sequência. */
function ChamadaFinal({ children }: { children: ReactNode }) {
  return (
    <m.div initial={useInicial()} whileInView="visivel" viewport={VISTA} variants={SEQ(0.12, 0)} className="relative mx-auto flex max-w-2xl flex-col items-center gap-7 text-center">
      {children}
    </m.div>
  );
}

/** Os temas aparecem um a um, da esquerda para a direita (só opacidade: a linha não pula). */
function TemasEmFila() {
  return (
    <m.ul
      initial={useInicial()}
      whileInView="visivel"
      viewport={VISTA}
      variants={SEQ(0.06, 0.2)}
      className="mx-auto m-0 flex max-w-5xl list-none flex-wrap items-center justify-center gap-x-7 gap-y-2 p-0"
    >
      {TEMAS.map((t) => (
        <m.li key={t} variants={{ oculto: { opacity: 0 }, visivel: { opacity: 1, transition: { duration: 0.4 } } }} className="v3-legenda font-medium text-v3-texto-2">
          {t}
        </m.li>
      ))}
    </m.ul>
  );
}

/** Ponte entre o problema e a solução: a linha desce e a estrela da Iris acende no fim (uma vez). */
function Ponte() {
  return (
    <m.div aria-hidden="true" initial={useInicial()} whileInView="visivel" viewport={VISTA} className="flex flex-col items-center gap-3 -mt-10 sm:-mt-16">
      <m.span
        className="lp6-ponte origin-top"
        variants={{ oculto: { scaleY: 0 }, visivel: { scaleY: 1, transition: { duration: 0.7, ease: SAIDA } } }}
      />
      <m.span variants={{ oculto: { opacity: 0, scale: 0.7, rotate: -30 }, visivel: { opacity: 1, scale: 1, rotate: 0, transition: { duration: 0.6, delay: 0.55, ease: SAIDA } } }}>
        <EstrelaIris tamanho={40} />
      </m.span>
    </m.div>
  );
}

export function PaginaLanding() {
  return (
    <Movimento>
      <div className="iris-v3 min-h-dvh bg-v3-fundo text-v3-texto">
        <LinkDeSalto
          alvo="conteudo"
          className="sr-only z-[60] rounded-full bg-v3-primario px-4 py-2 text-v3-sobre-primario focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Pular para o conteúdo
        </LinkDeSalto>
        <Navegacao />

        <main id="conteudo">
          {/* HERÓI */}
          <section aria-labelledby="t-heroi" className="lp4-palco relative isolate -mt-16 overflow-hidden pt-24 pb-16 sm:pt-28 sm:pb-24">
            <m.div initial="oculto" animate="visivel" variants={ENTRADA} className="mx-auto flex max-w-5xl flex-col items-center px-4 text-center sm:px-6">
              <m.p variants={ITEM} className="m-0 mb-6">
                <Link to={ROTAS.inicio} className="v3-pilula min-h-11 bg-v3-superficie/60 px-4 v3-legenda font-medium hover:text-v3-texto">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-v3-acao" />
                  <span className="sm:hidden">IA para Relações Internacionais</span>
                  <span className="hidden sm:inline">Inteligência artificial para Relações Internacionais</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </m.p>

              {/* IRIS com centelhas (21st.dev "sparkles"): a palavra é o horizonte; abaixo dela, poeira de futuros */}
              <m.div variants={ITEM} className="flex w-full justify-center">
                <HeroiIris />
              </m.div>

              <m.p variants={ITEM} className="relative m-0 -mt-10 mb-5 lp5-lema sm:-mt-16">
                Pense <span className="lp4-titulo-futuros">o amanhã em cenários</span>,
                <br className="max-sm:hidden" /> a partir dos sinais de hoje.
              </m.p>

              <m.p variants={ITEM} className="relative m-0 max-w-2xl text-[1.0625rem] leading-relaxed text-v3-texto-2 sm:text-[1.1875rem]">
                Faça uma pergunta sobre Relações Internacionais. A Iris reúne os sinais nas fontes e desenha três futuros possíveis, como hipóteses,
                com a marca e a fonte de cada frase.
              </m.p>

              <m.div variants={ITEM} className="relative mt-8 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
                <Link to={ROTAS.inicio} className="v3-botao v3-botao-primario min-h-12 px-6">
                  Começar uma investigação
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
                <LinkDeSalto alvo="solucao" className="v3-botao v3-botao-secundario min-h-12 px-6">
                  Ver o que a Iris faz
                  <ArrowDown size={18} aria-hidden="true" />
                </LinkDeSalto>
              </m.div>

              <m.p variants={ITEM} className="m-0 mt-6 v3-legenda text-v3-texto-3">
                Projeto em desenvolvimento: o motor já gera análises no servidor de testes; esta prévia mostra uma análise de exemplo.
              </m.p>
            </m.div>
          </section>

          {/* TEMAS (v4): uma linha de texto com separadores, não uma nuvem de pílulas. São rótulos, não botões. */}
          <div className="border-y border-v3-linha px-4 py-5 sm:px-6">
            <h2 className="sr-only">Temas que a Iris investiga</h2>
            <TemasEmFila />
          </div>

          <Secao
            id="problema"
            rotulo="O problema"
            titulo="Estudar o mundo hoje é separar fato de palpite."
            texto="Quem estuda ou trabalha com Relações Internacionais conhece a rotina: muita coisa para ler, pouco tempo e textos que não dizem de onde tiraram o que afirmam."
          >
            <Problema />
          </Secao>

          {/* Ponte: uma linha desce do problema até a estrela da Iris, que abre a solução */}
          <Ponte />

          <Secao
            id="solucao"
            rotulo="O que a Iris faz"
            titulo={
              <>
                Cada frase diz o que é e <span className="lp4-titulo-futuros">de onde veio.</span>
              </>
            }
            texto="Você faz a pergunta. A Iris monta a análise, marca cada frase, desenha os cenários e mostra quem está envolvido. Depois, você conversa com ela para ir mais fundo."
          >
            <Solucao />
          </Secao>

          <Secao
            id="demonstracao"
            faixa
            rotulo="Como funciona"
            titulo="Da pergunta à análise, à vista."
            texto="A análise fica de um lado e a conversa do outro. Os cenários vêm logo abaixo, cada um com as suas premissas."
          >
            <Demonstracao />
          </Secao>

          <Secao id="metodo" rotulo="Método" titulo="Quatro marcas, a mesma régua em toda resposta." texto="A Iris separa o que as fontes registram, o que se deduz delas, o que pode acontecer e onde a base acaba.">
            <Camadas />
          </Secao>

          <Secao id="projeto" faixa rotulo="Estado do projeto" titulo="O que já existe e o que vem a seguir." texto="Cada parte da plataforma com o seu estado real, sem data prometida.">
            <EstadoDoProjeto />
          </Secao>

          {/* CHAMADA FINAL */}
          <section aria-labelledby="t-chamada" className="lp4-palco relative isolate overflow-hidden px-4 py-24 sm:px-6 sm:py-32">
            <ArcoDoHorizonte className="hz-arco-chamada" />
            <ChamadaFinal>
              <m.h2 variants={SURGE} id="t-chamada" className="m-0 lp4-secao-titulo">
                Faça a primeira pergunta.
              </m.h2>
              <m.p variants={SURGE} className="m-0 max-w-[44ch] text-[1.0625rem] leading-relaxed text-v3-texto-2">
                A resposta traz três futuros possíveis para você examinar, com a marca e a fonte de cada frase.
              </m.p>
              <m.p variants={SURGE} className="m-0 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
                <Link to={ROTAS.inicio} className="v3-botao v3-botao-primario min-h-12 px-6">
                  Começar uma investigação
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
                <Link to={ROTAS.entrar} className="v3-botao v3-botao-secundario min-h-12 px-6">
                  Entrar
                </Link>
              </m.p>
            </ChamadaFinal>
          </section>
        </main>

        <footer className="border-t border-v3-linha">
          <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex flex-col gap-2">
              <MarcaDaPlataforma altura={22} />
              <p className="m-0 v3-legenda text-v3-texto-3">{MARCA.descritor}. Projeto em desenvolvimento.</p>
            </div>
            <nav aria-label="Rodapé" className="flex flex-wrap gap-1">
              {[
                [ROTAS.inicio, "Começar"],
                [ROTAS.entrar, "Entrar"],
                [ROTAS.criarConta, "Criar conta"],
              ].map(([para, rotulo]) => (
                <Link key={para} to={para} className="inline-flex min-h-11 items-center rounded-[10px] px-3 v3-legenda font-medium text-v3-texto-2 hover:bg-v3-recuo hover:text-v3-texto">
                  {rotulo}
                </Link>
              ))}
            </nav>
            <p className="m-0 v3-legenda text-v3-texto-3">© {ANO} Iris</p>
          </div>
        </footer>
      </div>
    </Movimento>
  );
}

export default PaginaLanding;
