/**
 * Landing pública da Iris, v7 (design-system-v3 §29, 08/12/2026). Histórico: v4 (§17/§18.8), v5 (§27), v6 (§28).
 *
 * A ideia em uma frase: a Iris pensa o mundo das relações internacionais em cenários, e a página tem o tom de um
 * centro de estudos, com fotos reais dos lugares onde a política internacional acontece. Por isso a v7 tirou o que
 * dava cara de IA: degradês, vidro, brilhos, estrelinhas, selo em pílula, rótulo acima de título e cartões com ícone.
 * No lugar: a serifa editorial nos títulos (Source Serif 4), cor chapada, um degrau de tom entre as superfícies, cantos
 * retos nas fotos e legenda com crédito em cada uma.
 *
 * v7.1 (08/12/2026, pedido do Paulo): o herói voltou a ser o da v6 (selo, IRIS em degradê com a poeira de luz, frase
 * com o trecho em degradê, botões), e a Assembleia Geral virou a faixa logo abaixo dele, abrindo a parte editorial.
 * Sequência: herói v6 → faixa da Assembleia Geral → temas →
 * problema (bandeiras) → solução (recortes da interface) → como funciona (porto) → método (mapa de Ortelius) → pausa
 * (Itamaraty) → estado do projeto → chamada sobre o Conselho de Segurança → rodapé com o nome e os créditos.
 * Movimento sóbrio: entradas curtas ao rolar e as miniaturas da solução; tudo parado com "reduzir movimento".
 * Sem números de marketing, depoimentos, planos ou pagamento. SEO/OG ficam no index.html e no roteador.
 */
import { ArrowDown, ArrowRight } from "lucide-react";
import { m } from "motion/react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { LinkDeSalto } from "../../components/common/LinkDeSalto";
import { Movimento } from "../../components/common/movimento";
import { Demonstracao } from "../../components/landing/Demonstracao";
import { Figura } from "../../components/landing/Figura";
import { FOTOS, srcDe, srcsetDe, TODAS_AS_FOTOS } from "../../components/landing/fotos";
import { HeroiIris } from "../../components/landing/HeroiIris";
import { Camadas, EstadoDoProjeto } from "../../components/landing/Metodo";
import { Navegacao } from "../../components/landing/Navegacao";
import { Problema } from "../../components/landing/Problema";
import { Solucao } from "../../components/landing/Solucao";
import { TEMAS } from "../../components/landing/conteudo";
import { SEQ, SURGE, useInicial, VISTA } from "../../components/landing/revela";
import { MARCA } from "../../config/marca";
import { ROTAS } from "../../config/rotas";
import "../../components/landing/landing.css";

const ANO = new Date().getFullYear();

/** Bloco que entra ao rolar: filhos com `SURGE` sobem 16 px e aparecem, em sequência. */
function Entra({ children, className = "", as = "div" }: { children: ReactNode; className?: string; as?: "div" | "header" }) {
  const C = as === "header" ? m.header : m.div;
  return (
    <C initial={useInicial()} whileInView="visivel" viewport={VISTA} variants={SEQ(0.1, 0)} className={className}>
      {children}
    </C>
  );
}

/** Título de seção em serifa; o apoio vai ao lado no desktop. */
function Cabecalho({ id, titulo, texto, className = "" }: { id: string; titulo: ReactNode; texto?: ReactNode; className?: string }) {
  return (
    <Entra as="header" className={`grid gap-5 lg:grid-cols-12 lg:items-end lg:gap-8 ${className}`}>
      <m.h2 variants={SURGE} id={`t-${id}`} className="m-0 lp7-titulo lg:col-span-7">
        {titulo}
      </m.h2>
      {texto && (
        <m.p variants={SURGE} className="m-0 lp7-apoio lg:col-span-5">
          {texto}
        </m.p>
      )}
    </Entra>
  );
}

export function PaginaLanding() {
  const inicial = useInicial();
  return (
    <Movimento>
      <div className="iris-v3 lp7 min-h-dvh bg-v3-fundo text-v3-texto">
        <LinkDeSalto
          alvo="conteudo"
          className="sr-only z-[60] bg-v3-primario px-4 py-2 text-v3-sobre-primario focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Pular para o conteúdo
        </LinkDeSalto>
        <Navegacao />

        <main id="conteudo">
          {/* HERÓI (o da v6, restaurado na v7.1 a pedido do Paulo): selo, IRIS com a poeira de luz, a frase, o apoio e as
              ações, centralizados no palco escuro. Os brilhinhos param com "reduzir movimento" (HeroiIris). */}
          <section aria-labelledby="t-heroi" className="lp4-palco relative isolate -mt-16 overflow-hidden pt-24 pb-16 sm:pt-28 sm:pb-24">
            <m.div initial={inicial} animate="visivel" variants={SEQ(0.08, 0.05)} className="mx-auto flex max-w-5xl flex-col items-center px-4 text-center sm:px-6">
              <m.p variants={SURGE} className="m-0 mb-6">
                <Link to={ROTAS.inicio} className="v3-pilula min-h-11 bg-v3-superficie/60 px-4 v3-legenda font-medium hover:text-v3-texto">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-v3-acao" />
                  <span className="sm:hidden">IA para Relações Internacionais</span>
                  <span className="hidden sm:inline">Inteligência artificial para Relações Internacionais</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </m.p>
              <m.div variants={SURGE} className="flex w-full justify-center">
                <HeroiIris />
              </m.div>
              <m.p variants={SURGE} className="relative m-0 -mt-10 mb-5 lp5-lema sm:-mt-16">
                Pense <span className="lp4-titulo-futuros">o amanhã em cenários</span>,
                <br className="max-sm:hidden" /> a partir dos sinais de hoje.
              </m.p>
              <m.p variants={SURGE} className="relative m-0 max-w-2xl text-[1.0625rem] leading-relaxed text-v3-texto-2 sm:text-[1.1875rem]">
                Faça uma pergunta sobre Relações Internacionais. A Iris reúne os sinais nas fontes e desenha três futuros
                possíveis, como hipóteses, com a marca e a fonte de cada frase.
              </m.p>
              <m.div variants={SURGE} className="relative mt-8 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
                <Link to={ROTAS.inicio} className="v3-botao v3-botao-primario min-h-12 px-6">
                  Começar uma investigação
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
                <LinkDeSalto alvo="solucao" className="v3-botao v3-botao-secundario min-h-12 px-6">
                  Ver o que a Iris faz
                  <ArrowDown size={18} aria-hidden="true" />
                </LinkDeSalto>
              </m.div>
              <m.p variants={SURGE} className="m-0 mt-6 v3-legenda text-v3-texto-3">
                Projeto em desenvolvimento: o motor já gera análises no servidor de testes; esta prévia mostra uma análise de exemplo.
              </m.p>
            </m.div>
          </section>

          {/* TRANSIÇÃO: a Assembleia Geral em faixa larga logo abaixo do herói, abrindo a parte editorial */}
          <div className="lp7-moldura pt-4 sm:pt-8">
            <Figura foto={FOTOS.assembleia} sizes="(min-width: 1344px) 1280px, 100vw" recorte="21 / 8" prioridade />
          </div>

          {/* TEMAS: uma frase corrida, não uma nuvem de etiquetas */}
          <div className="lp7-moldura py-10">
            <h2 className="sr-only">Temas que a Iris investiga</h2>
            <p className="m-0 max-w-5xl lp7-temas">
              {TEMAS.map((t, i) => (
                <span key={t}>
                  {t}
                  {i < TEMAS.length - 1 && <span aria-hidden="true"> · </span>}
                </span>
              ))}
            </p>
          </div>

          {/* PROBLEMA: as bandeiras de um lado, as quatro dores do outro */}
          <section id="problema" aria-labelledby="t-problema" className="lp7-secao scroll-mt-16">
            <div className="lp7-moldura grid gap-12 lg:grid-cols-12 lg:gap-8">
              <Figura foto={FOTOS.bandeiras} sizes="(min-width: 1024px) 40vw, 100vw" recorte="4 / 5" className="lg:col-span-5 max-lg:order-2" />
              <div className="flex flex-col gap-10 lg:col-span-6 lg:col-start-7">
                <Entra className="flex flex-col gap-5">
                  <m.h2 variants={SURGE} id="t-problema" className="m-0 lp7-titulo">
                    Estudar o mundo hoje é separar fato de palpite.
                  </m.h2>
                  <m.p variants={SURGE} className="m-0 lp7-apoio">
                    Quem estuda ou trabalha com Relações Internacionais conhece a rotina: muita coisa para ler, pouco tempo
                    e textos que não dizem de onde tiraram o que afirmam.
                  </m.p>
                </Entra>
                <Problema />
              </div>
            </div>
          </section>

          {/* SOLUÇÃO: recortes da interface */}
          <section id="solucao" aria-labelledby="t-solucao" className="lp7-secao lp7-campo scroll-mt-16">
            <div className="lp7-moldura flex flex-col gap-12">
              <Cabecalho
                id="solucao"
                titulo="Cada frase diz o que é e de onde veio."
                texto="Você faz a pergunta. A Iris monta a análise, marca cada frase, desenha os cenários e mostra quem está envolvido. Depois, você conversa com ela para ir mais fundo."
              />
              <Solucao />
            </div>
          </section>

          {/* COMO FUNCIONA: o porto ao lado do título (a pergunta do exemplo é sobre comércio), depois a janela */}
          <section id="demonstracao" aria-labelledby="t-demonstracao" className="lp7-secao scroll-mt-16">
            <div className="lp7-moldura flex flex-col gap-12">
              <div className="grid gap-10 lg:grid-cols-12 lg:items-end lg:gap-8">
                <Entra className="flex flex-col gap-5 lg:col-span-6">
                  <m.h2 variants={SURGE} id="t-demonstracao" className="m-0 lp7-titulo">
                    Da pergunta à análise, à vista.
                  </m.h2>
                  <m.p variants={SURGE} className="m-0 lp7-apoio">
                    A análise fica de um lado e a conversa do outro. Os cenários vêm logo abaixo, cada um com as suas
                    premissas.
                  </m.p>
                </Entra>
                <Figura foto={FOTOS.porto} sizes="(min-width: 1024px) 42vw, 100vw" recorte="16 / 10" className="lg:col-span-5 lg:col-start-8" />
              </div>
              <Demonstracao />
            </div>
          </section>

          {/* MÉTODO: o mapa antigo ao lado das quatro marcas */}
          <section id="metodo" aria-labelledby="t-metodo" className="lp7-secao lp7-campo scroll-mt-16">
            <div className="lp7-moldura grid gap-12 lg:grid-cols-12 lg:gap-8">
              <div className="flex flex-col gap-10 lg:col-span-6">
                <Entra className="flex flex-col gap-5">
                  <m.h2 variants={SURGE} id="t-metodo" className="m-0 lp7-titulo">
                    Quatro marcas, a mesma régua em toda resposta.
                  </m.h2>
                  <m.p variants={SURGE} className="m-0 lp7-apoio">
                    A Iris separa o que as fontes registram, o que se deduz delas, o que pode acontecer e onde a base acaba.
                  </m.p>
                </Entra>
                <Camadas />
              </div>
              <Figura foto={FOTOS.mapa} sizes="(min-width: 1024px) 40vw, 100vw" className="lg:col-span-5 lg:col-start-8 lg:self-center" />
            </div>
          </section>

          {/* PAUSA: o Itamaraty, a única imagem sem texto ao lado */}
          <div className="lp7-moldura lp7-secao-curta">
            <Figura foto={FOTOS.itamaraty} sizes="(min-width: 1280px) 1200px, 100vw" recorte="21 / 9" />
          </div>

          {/* ESTADO DO PROJETO */}
          <section id="projeto" aria-labelledby="t-projeto" className="lp7-secao scroll-mt-16">
            <div className="lp7-moldura flex flex-col gap-12">
              <Cabecalho id="projeto" titulo="O que já existe e o que vem a seguir." texto="Cada parte da plataforma com o seu estado real, sem data prometida." />
              <EstadoDoProjeto />
            </div>
          </section>

          {/* CHAMADA FINAL: sobre a sala do Conselho de Segurança, com um véu neutro sob o texto */}
          <section aria-labelledby="t-chamada" className="lp7-chamada">
            <img
              src={srcDe(FOTOS.conselho, 1280)}
              srcSet={srcsetDe(FOTOS.conselho)}
              sizes="100vw"
              alt=""
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div aria-hidden="true" className="lp7-veu" />
            <Entra className="lp7-moldura relative flex flex-col items-start gap-6 py-28 sm:py-40">
              <m.h2 variants={SURGE} id="t-chamada" className="m-0 lp7-titulo lp7-sobre-foto">
                Faça a primeira pergunta.
              </m.h2>
              <m.p variants={SURGE} className="m-0 max-w-[44ch] text-[1.125rem] leading-relaxed lp7-sobre-foto">
                A resposta traz três futuros possíveis para você examinar, com a marca e a fonte de cada frase.
              </m.p>
              <m.p variants={SURGE} className="m-0 flex flex-wrap items-center gap-x-6 gap-y-3">
                <Link to={ROTAS.inicio} className="lp7-botao lp7-botao-claro">
                  Começar uma investigação
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
                <Link to={ROTAS.entrar} className="lp7-link lp7-sobre-foto">
                  Entrar
                </Link>
              </m.p>
            </Entra>
            <p className="lp7-moldura relative m-0 pb-5 lp7-legenda lp7-legenda-clara">
              {FOTOS.conselho.legenda} Foto:{" "}
              <a href={FOTOS.conselho.pagina} target="_blank" rel="noopener noreferrer">
                {FOTOS.conselho.autor}
              </a>
              ,{" "}
              <a href={FOTOS.conselho.licencaUrl} target="_blank" rel="noopener noreferrer">
                {FOTOS.conselho.licenca}
              </a>
              .
            </p>
          </section>
        </main>

        {/* RODAPÉ: o nome volta grande; links simples; créditos de todas as fotos */}
        <footer className="lp7-rodape">
          <div className="lp7-moldura flex flex-col gap-10 py-14">
            <p className="m-0 lp7-iris-rodape" aria-hidden="true">
              IRIS
            </p>
            <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
              <p className="m-0 max-w-[40ch] lp7-nota">{MARCA.descritor}. Projeto em desenvolvimento.</p>
              <nav aria-label="Rodapé" className="flex flex-wrap gap-x-6 gap-y-2">
                {[
                  [ROTAS.inicio, "Começar"],
                  [ROTAS.entrar, "Entrar"],
                  [ROTAS.criarConta, "Criar conta"],
                ].map(([para, rotulo]) => (
                  <Link key={para} to={para} className="lp7-link inline-flex min-h-11 items-center">
                    {rotulo}
                  </Link>
                ))}
              </nav>
            </div>
            <p className="m-0 lp7-creditos">
              Fotos de acervos abertos, via Wikimedia Commons:{" "}
              {TODAS_AS_FOTOS.map((f, i) => (
                <span key={f.arquivo}>
                  <a href={f.pagina} target="_blank" rel="noopener noreferrer">
                    {f.autor}
                  </a>{" "}
                  ({f.licenca}){i < TODAS_AS_FOTOS.length - 1 ? "; " : "."}
                </span>
              ))}{" "}
              © {ANO} Iris.
            </p>
          </div>
        </footer>
      </div>
    </Movimento>
  );
}

export default PaginaLanding;
