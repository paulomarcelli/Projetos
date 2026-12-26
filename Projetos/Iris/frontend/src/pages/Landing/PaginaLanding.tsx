/**
 * Landing pública da Iris, v8 (design-system-v3 §30, 08/12/2026). Histórico: v4 (§17/§18.8), v5 (§27), v6 (§28),
 * v7 (§29, tom editorial; saiu a pedido do Paulo).
 *
 * A ideia em uma frase: a landing é a porta do app, e fala a mesma língua visual dele (v4): o fundo escuro azulado, a
 * Inter, os cartões de 22 px, as pílulas, as marcas epistêmicas, as cores dos cenários, os botões arredondados e o arco
 * do horizonte. As fotos de Relações Internacionais ficam, dentro de cartões do app, com legenda e crédito.
 * Sequência: herói v6 (IRIS com a poeira de luz) → Assembleia Geral → temas em pílulas → problema (bandeiras) →
 * solução (miniaturas da interface) → como funciona (porto + janela do app) → método (mapa de Ortelius) → pausa
 * (Itamaraty e Conselho de Segurança) → estado do projeto → chamada com a caixa de pergunta e o arco → rodapé.
 * Movimento (§30): entrada orquestrada do herói, títulos e cartões que sobem ao rolar, fotos que abrem em cortina e
 * deslizam com a rolagem, mapa e cenários que se desenham, a janela que chega com a rolagem, navegação com a seção
 * ativa. Tudo parado com "reduzir movimento". Sem números de marketing, depoimentos, planos ou pagamento.
 */
import { ArrowDown, ArrowRight, ArrowUp } from "lucide-react";
import { m, useInView } from "motion/react";
import { useRef, type ReactNode } from "react";
import { Link } from "react-router";
import { ArcoDoHorizonte } from "../../components/common/Horizonte";
import { LinkDeSalto } from "../../components/common/LinkDeSalto";
import { MarcaDaPlataforma } from "../../components/common/Marca";
import { Movimento } from "../../components/common/movimento";
import { Demonstracao } from "../../components/landing/Demonstracao";
import { Figura } from "../../components/landing/Figura";
import { FOTOS, TODAS_AS_FOTOS } from "../../components/landing/fotos";
import { HeroiIris } from "../../components/landing/HeroiIris";
import { Camadas, EstadoDoProjeto } from "../../components/landing/Metodo";
import { Navegacao } from "../../components/landing/Navegacao";
import { Problema } from "../../components/landing/Problema";
import { Solucao } from "../../components/landing/Solucao";
import { TEMAS } from "../../components/landing/conteudo";
import { SEQ, SURGE, TITULO, useInicial, VISTA } from "../../components/landing/revela";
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

/** Rótulo da seção: a pílula do app com o ponto na cor de ação (o mesmo nome da âncora da navegação). */
function Rotulo({ children }: { children: ReactNode }) {
  return (
    <m.p variants={SURGE} className="m-0">
      <span className="v3-pilula lp7-rotulo">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-v3-acao" />
        {children}
      </span>
    </m.p>
  );
}

/** Cabeçalho de seção: rótulo, título e apoio (ao lado no desktop). */
function Cabecalho({ id, rotulo, titulo, texto, className = "" }: { id: string; rotulo: string; titulo: ReactNode; texto?: ReactNode; className?: string }) {
  return (
    <Entra as="header" className={`grid gap-5 lg:grid-cols-12 lg:items-end lg:gap-8 ${className}`}>
      <div className="flex flex-col items-start gap-5 lg:col-span-7">
        <Rotulo>{rotulo}</Rotulo>
        <m.h2 variants={TITULO} id={`t-${id}`} className="m-0 lp7-titulo">
          {titulo}
        </m.h2>
      </div>
      {texto && (
        <m.p variants={SURGE} className="m-0 lp7-apoio lg:col-span-5">
          {texto}
        </m.p>
      )}
    </Entra>
  );
}

/** Chamada final: o começo de uma investigação no app. O arco do horizonte só nasce quando a seção chega à tela. */
function Chamada() {
  const ref = useRef<HTMLElement>(null);
  const vista = useInView(ref, { once: true, amount: 0.35 });
  return (
    <section ref={ref} aria-labelledby="t-chamada" className="lp7-chamada lp7-secao">
      {vista && <ArcoDoHorizonte />}
      <Entra className="lp7-moldura relative flex flex-col items-center gap-6 pb-[clamp(5rem,12vw,9rem)] text-center">
        <Rotulo>Comece agora</Rotulo>
        <m.h2 variants={TITULO} id="t-chamada" className="m-0 lp7-titulo">
          Faça a primeira pergunta.
        </m.h2>
        <m.p variants={SURGE} className="m-0 max-w-[46ch] lp7-apoio">
          A resposta traz três futuros possíveis para você examinar, com a marca e a fonte de cada frase.
        </m.p>
        <m.div variants={SURGE} className="flex w-full justify-center pt-2">
          <Link to={ROTAS.inicio} className="lp7-pergunta" aria-label="Começar uma investigação">
            <span className="truncate text-[0.9375rem] sm:text-base">
              <span className="sm:hidden">Pergunte sobre o mundo…</span>
              <span className="hidden sm:inline">Pergunte sobre Relações Internacionais…</span>
            </span>
            <span aria-hidden="true" className="lp7-pergunta-enviar">
              <ArrowUp size={18} />
            </span>
          </Link>
        </m.div>
        <m.p variants={SURGE} className="m-0 v3-legenda text-v3-texto-3">
          Já tem conta?{" "}
          <Link to={ROTAS.entrar} className="v3-link">
            Entrar
          </Link>
        </m.p>
      </Entra>
    </section>
  );
}

export function PaginaLanding() {
  const inicial = useInicial();
  return (
    <Movimento>
      <div className="iris-v3 lp7 min-h-(--tela) bg-v3-fundo text-v3-texto">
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
            <m.div initial={inicial} animate="visivel" variants={SEQ(0.12, 0.1)} className="mx-auto flex max-w-5xl flex-col items-center px-4 text-center sm:px-6">
              <m.p variants={SURGE} className="m-0 mb-6">
                <Link to={ROTAS.inicio} className="v3-pilula min-h-11 bg-v3-superficie/60 px-4 v3-legenda font-medium hover:text-v3-texto">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-v3-acao" />
                  <span className="sm:hidden">IA para Relações Internacionais</span>
                  <span className="hidden sm:inline">Inteligência artificial para Relações Internacionais</span>
                  <ArrowRight size={14} aria-hidden="true" className="lp8-seta" />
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
                  <ArrowRight size={18} aria-hidden="true" className="lp8-seta" />
                </Link>
                <LinkDeSalto alvo="solucao" className="v3-botao v3-botao-secundario min-h-12 px-6">
                  Ver o que a Iris faz
                  <ArrowDown size={18} aria-hidden="true" className="lp8-seta lp8-seta-baixo" />
                </LinkDeSalto>
              </m.div>
              <m.p variants={SURGE} className="m-0 mt-6 v3-legenda text-v3-texto-3">
                Projeto em desenvolvimento: o motor já gera análises no servidor de testes; esta prévia mostra uma análise de exemplo.
              </m.p>
            </m.div>
          </section>

          {/* TRANSIÇÃO: a Assembleia Geral em faixa larga logo abaixo do herói, num cartão do app */}
          <div className="lp7-moldura pt-4 sm:pt-8">
            <Figura foto={FOTOS.assembleia} sizes="(min-width: 1344px) 1280px, 100vw" recorte="21 / 8" prioridade />
          </div>

          {/* TEMAS: as pílulas do app, como as sugestões da tela de início */}
          <Entra className="lp7-moldura pt-8 pb-4">
            <h2 className="sr-only">Temas que a Iris investiga</h2>
            <m.ul variants={SEQ(0.04, 0)} className="m-0 flex list-none flex-wrap gap-2 p-0">
              {TEMAS.map((t) => (
                <m.li key={t} variants={SURGE} className="v3-pilula">
                  {t}
                </m.li>
              ))}
            </m.ul>
          </Entra>

          {/* PROBLEMA: as bandeiras de um lado, as quatro dores do outro */}
          <section id="problema" aria-labelledby="t-problema" className="lp7-secao scroll-mt-16">
            <div className="lp7-moldura grid gap-12 lg:grid-cols-12 lg:gap-8">
              <Figura foto={FOTOS.bandeiras} sizes="(min-width: 1024px) 40vw, 100vw" recorte="4 / 5" className="lg:col-span-5 max-lg:order-2" />
              <div className="flex flex-col gap-10 lg:col-span-6 lg:col-start-7">
                <Entra className="flex flex-col items-start gap-5">
                  <Rotulo>O problema</Rotulo>
                  <m.h2 variants={TITULO} id="t-problema" className="m-0 lp7-titulo">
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
                rotulo="O que faz"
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
                <Entra className="flex flex-col items-start gap-5 lg:col-span-6">
                  <Rotulo>Como funciona</Rotulo>
                  <m.h2 variants={TITULO} id="t-demonstracao" className="m-0 lp7-titulo">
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
                <Entra className="flex flex-col items-start gap-5">
                  <Rotulo>Método</Rotulo>
                  <m.h2 variants={TITULO} id="t-metodo" className="m-0 lp7-titulo">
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

          {/* PAUSA: dois lugares da diplomacia lado a lado, sem texto além da legenda */}
          <div className="lp7-moldura lp7-secao-curta grid gap-8 md:grid-cols-2 md:gap-4">
            <Figura foto={FOTOS.itamaraty} sizes="(min-width: 768px) 50vw, 100vw" recorte="16 / 10" />
            <Figura foto={FOTOS.conselho} sizes="(min-width: 768px) 50vw, 100vw" recorte="16 / 10" />
          </div>

          {/* ESTADO DO PROJETO */}
          <section id="projeto" aria-labelledby="t-projeto" className="lp7-secao scroll-mt-16">
            <div className="lp7-moldura flex flex-col gap-12">
              <Cabecalho id="projeto" rotulo="Projeto" titulo="O que já existe e o que vem a seguir." texto="Cada parte da plataforma com o seu estado real, sem data prometida." />
              <EstadoDoProjeto />
            </div>
          </section>

          {/* CHAMADA FINAL: a caixa de pergunta do app sobre o arco do horizonte */}
          <Chamada />
        </main>

        {/* RODAPÉ: a marca, o descritor, os links e os créditos de todas as fotos */}
        <footer className="lp7-rodape">
          <div className="lp7-moldura flex flex-col gap-8 py-12">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-col gap-3">
                <Link to={ROTAS.landing} aria-label="Iris, início" className="inline-flex min-h-11 w-fit items-center rounded-[10px]">
                  <MarcaDaPlataforma altura={26} />
                </Link>
                <p className="m-0 max-w-[44ch] lp7-nota">{MARCA.descritor}. Projeto em desenvolvimento.</p>
              </div>
              <nav aria-label="Rodapé" className="flex flex-wrap gap-x-6 gap-y-1">
                {[
                  [ROTAS.inicio, "Começar"],
                  [ROTAS.entrar, "Entrar"],
                  [ROTAS.criarConta, "Criar conta"],
                ].map(([para, rotulo]) => (
                  <Link key={para} to={para} className="lp7-link">
                    {rotulo}
                  </Link>
                ))}
              </nav>
            </div>
            <p className="m-0 border-t border-v3-linha pt-6 lp7-creditos">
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
