/**
 * Landing pública da Iris, direção v4 (design-system-v3 §17 revista na §18.8, 04/12/2026).
 *
 * A ideia em uma frase: um título grande sobre o presente e os futuros, com o horizonte que se abre em centelhas logo
 * abaixo, e a pergunta no centro. Depois, a página fala a língua do app: Inter, cantos arredondados, tokens v3 nos dois
 * temas (escuro por padrão; claro pelo sistema ou pela preferência), e nada de cara de jornal.
 *
 * Sequência: herói (selo → título → centelhas → texto → campo de pergunta → CTA) → temas → como funciona (ilustração
 * rotulada) → recursos → método → estado real do projeto → chamada final → rodapé.
 * Movimento: só as centelhas (canvas leve, para fora da tela) e a entrada curta do herói; tudo para com "reduzir
 * movimento". Sem números de marketing, depoimentos, planos ou pagamento. SEO/OG ficam no index.html e no roteador.
 */
import { ArrowDown, ArrowRight } from "lucide-react";
import { m, type Variants } from "motion/react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { LinkDeSalto } from "../../components/common/LinkDeSalto";
import { MarcaDaPlataforma } from "../../components/common/Marca";
import { Movimento } from "../../components/common/movimento";
import { CampoDeConvite } from "../../components/landing/CampoDeConvite";
import { Centelhas } from "../../components/landing/Centelhas";
import { Demonstracao } from "../../components/landing/Demonstracao";
import { Camadas, EstadoDoProjeto } from "../../components/landing/Metodo";
import { Navegacao } from "../../components/landing/Navegacao";
import { Recursos } from "../../components/landing/Recursos";
import { TEMAS } from "../../components/landing/conteudo";
import { MARCA } from "../../config/marca";
import { ROTAS } from "../../config/rotas";
import "../../components/landing/landing.css";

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
function Secao({ id, rotulo, titulo, texto, faixa = false, children }: { id: string; rotulo: string; titulo: ReactNode; texto?: string; faixa?: boolean; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`t-${id}`} className={`scroll-mt-16 ${faixa ? "lp4-faixa" : ""}`}>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-20 sm:px-6 sm:py-28">
        <div className="flex max-w-2xl flex-col gap-3">
          <p className="m-0 v3-rotulo text-v3-acao">{rotulo}</p>
          <h2 id={`t-${id}`} className="m-0 lp4-secao-titulo">
            {titulo}
          </h2>
          {texto && <p className="m-0 text-[1.0625rem] leading-relaxed text-v3-texto-2">{texto}</p>}
        </div>
        {children}
      </div>
    </section>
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

              <m.h1 id="t-heroi" variants={ITEM} className="m-0 lp4-titulo">
                <span className="block">Entenda o presente.</span>{" "}
                <span className="block">
                  Explore os <span className="lp4-titulo-futuros">futuros.</span>
                </span>
              </m.h1>

              {/* o horizonte com centelhas: o presente é a linha; o que vem depois ainda é poeira de possibilidades */}
              <m.div variants={ITEM} className="mt-3 -mb-16 flex w-full justify-center sm:mt-4 sm:-mb-28">
                <Centelhas />
              </m.div>

              <m.p variants={ITEM} className="relative m-0 max-w-2xl text-[1.0625rem] leading-relaxed text-v3-texto-2 sm:text-[1.1875rem]">
                Pergunte sobre uma questão internacional. A Iris explica o que está acontecendo, quem está envolvido e quais trajetórias são possíveis, com
                a fonte de cada afirmação.
              </m.p>

              <m.div variants={ITEM} className="relative mt-7 w-full max-w-2xl">
                <CampoDeConvite />
              </m.div>

              <m.div variants={ITEM} className="mt-6 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
                <Link to={ROTAS.inicio} className="v3-botao v3-botao-primario min-h-12 px-6">
                  Começar uma investigação
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
                <LinkDeSalto alvo="demonstracao" className="v3-botao v3-botao-secundario min-h-12 px-6">
                  Ver como funciona
                  <ArrowDown size={18} aria-hidden="true" />
                </LinkDeSalto>
              </m.div>

              <m.p variants={ITEM} className="m-0 mt-6 v3-legenda text-v3-texto-3">
                Projeto em desenvolvimento: a interface está pronta; o motor de investigação é a próxima fase.
              </m.p>
            </m.div>
          </section>

          {/* TEMAS: uma linha estática, sem letreiro que corre */}
          <div className="border-y border-v3-linha">
            <p className="mx-auto m-0 flex max-w-6xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-5 text-center v3-legenda text-v3-texto-2 sm:px-6">
              <span className="sr-only">Temas que a Iris investiga: </span>
              {TEMAS.map((t, i) => (
                <span key={t} className="inline-flex items-center gap-3">
                  {t}
                  {i < TEMAS.length - 1 && (
                    <span aria-hidden="true" className="text-v3-texto-3">
                      ·
                    </span>
                  )}
                </span>
              ))}
            </p>
          </div>

          <Secao
            id="demonstracao"
            rotulo="Como funciona"
            titulo="Uma pergunta. Uma investigação inteira."
            texto="A Iris lê a pergunta, reúne evidências, mapeia os atores e desenha os futuros possíveis. A análise fica de um lado; a conversa, do outro."
          >
            <Demonstracao />
          </Secao>

          <Secao id="recursos" faixa rotulo="Recursos" titulo="Análise e prospectiva na mesma resposta." texto="Logo abaixo de cada análise, os cenários; depois, o mapa, a linha do tempo e as fontes para aprofundar.">
            <Recursos />
          </Secao>

          <Secao id="metodo" rotulo="Método" titulo="Cada afirmação sabe o que é." texto="A Iris separa o que as fontes registram, o que se deduz delas e o que pode acontecer.">
            <Camadas />
          </Secao>

          <Secao id="projeto" faixa rotulo="Estado do projeto" titulo="O que já existe e o que vem a seguir." texto="Sem promessas: cada parte da investigação com o seu estado real.">
            <EstadoDoProjeto />
          </Secao>

          {/* CHAMADA FINAL */}
          <section aria-labelledby="t-chamada" className="lp4-palco relative isolate overflow-hidden px-4 py-24 sm:px-6 sm:py-32">
            <div className="mx-auto flex max-w-2xl flex-col items-center gap-7 text-center">
              <h2 id="t-chamada" className="m-0 lp4-secao-titulo">
                Faça a primeira pergunta.
              </h2>
              <div className="w-full">
                <CampoDeConvite grande />
              </div>
              <p className="m-0 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
                <Link to={ROTAS.inicio} className="v3-botao v3-botao-primario min-h-12 px-6">
                  Começar uma investigação
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
                <Link to={ROTAS.entrar} className="v3-botao v3-botao-secundario min-h-12 px-6">
                  Entrar
                </Link>
              </p>
            </div>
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
