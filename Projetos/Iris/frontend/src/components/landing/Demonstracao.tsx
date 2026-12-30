/**
 * "Como funciona" (Figma 62:2): uma janela com a interface da Iris de hoje, a conversa à esquerda e a análise à direita,
 * com os três futuros na matriz. É uma ILUSTRAÇÃO, rotulada assim: linhas no lugar do texto, nada de afirmação
 * inventada, nenhum botão de verdade e nenhuma probabilidade. Quem usa leitor de tela ouve uma descrição só.
 *
 * Movimento (§28 e §30): a janela cresce de leve enquanto sobe com a rolagem e "trabalha" uma vez: a pergunta chega, a
 * resposta se escreve e os três futuros aparecem. Com "reduzir movimento", já aparece pronta.
 */
import { ArrowUp, ChevronRight } from "lucide-react";
import { m, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef, type CSSProperties } from "react";
import { EstrelaIris, MarcaDaPlataforma } from "../common/Marca";
import { COR_CENARIO, LetraCenario } from "../v3/primitivos";
import { CENARIOS } from "./conteudo";
import { ASSENTA, BLOCO, CRESCE, SEQ, SURGE, useInicial, VISTA } from "./revela";

const PERGUNTA = "Como a disputa entre EUA e China pode afetar o comércio do Brasil até 2030?";
const DESCRICAO = `À esquerda, a conversa com a pergunta “${PERGUNTA}” e a resposta com as fontes numeradas. À direita, os futuros possíveis: cenário A, continuidade, a referência; cenário B, transformação; cenário C, ruptura.`;
const RESPOSTA: { largura: string; cita?: string }[] = [{ largura: "83%", cita: "[1]" }, { largura: "92%" }, { largura: "74%", cita: "[2]" }, { largura: "54%" }];
/** As linhas no lugar do texto de cada futuro. */
const TEXTO: Record<string, string[]> = { A: ["96%", "74%"], B: ["90%", "81%"], C: ["77%"] };

const Traco = ({ largura, cor }: { largura: string; cor: string }) => <m.span variants={CRESCE} className="block h-2 origin-left rounded-full" style={{ width: largura, background: cor }} />;

function Futuro({ id, tipo }: { id: "A" | "B" | "C"; tipo: string }) {
  const cor = `var(--color-v3-cenario-${id.toLowerCase()})`;
  return (
    <m.div
      variants={BLOCO(0.12, 0.1)}
      className={`flex min-w-0 flex-col gap-2.5 rounded-[14px] border border-(--borda) p-3 sm:p-[18px] ${COR_CENARIO[id].suave} ${id === "C" ? "col-span-2" : ""}`}
      style={{ "--borda": `color-mix(in srgb, ${cor} 26%, transparent)` } as CSSProperties}
    >
      {/* no celular estreito, o papel desce para baixo da letra */}
      <span className={`flex flex-wrap items-start gap-x-[9px] v3-rotulo font-medium ${COR_CENARIO[id].texto}`}>
        <LetraCenario id={id} tamanho={24} />
        <span className="flex-1 pt-[3px] max-[389px]:basis-full">{tipo === "Continuidade" ? `${tipo} · referência` : tipo}</span>
      </span>
      <span className="v3-subtitulo font-semibold text-v3-texto">Cenário {id}</span>
      <span className="flex flex-col gap-2">
        {TEXTO[id].map((largura) => (
          <Traco key={largura} largura={largura} cor={`color-mix(in srgb, ${cor} 32%, transparent)`} />
        ))}
      </span>
      <span className="mt-auto flex items-center justify-end gap-0.5 pt-1 v3-legenda text-v3-texto-2">
        <span className="max-sm:hidden">Explorar</span>
        <ChevronRight size={15} />
      </span>
    </m.div>
  );
}

export function Demonstracao() {
  const reduzir = useReducedMotion();
  const palco = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: palco, offset: ["start end", "start 0.35"] });
  const escala = useTransform(scrollYProgress, [0, 1], reduzir ? [1, 1] : [0.97, 1]);
  return (
    <m.div ref={palco} style={{ scale: escala, transformOrigin: "50% 0%" }}>
      <m.figure initial={useInicial()} whileInView="visivel" viewport={VISTA} variants={BLOCO(0.15, 0.05)} data-ui className="m-0 overflow-hidden rounded-[var(--radius-v3-painel)] border border-v3-linha-forte bg-v3-superficie shadow-[var(--shadow-v3-elevada)]">
        <div className="flex items-center gap-3 border-b border-v3-linha bg-v3-recuo/60 px-4 py-3">
          <span className="flex gap-1.5 max-[359px]:hidden" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <span key={i} className="size-2.5 rounded-full bg-v3-linha-forte" />
            ))}
          </span>
          <MarcaDaPlataforma altura={18} />
          <span className="ml-auto v3-pilula min-h-0 py-0.5 v3-legenda">Ilustração da interface</span>
        </div>

        <div role="img" aria-label={DESCRICAO} className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <m.div variants={SEQ(0.35, 0.1)} className="flex min-w-0 flex-col gap-5 border-v3-linha p-5 max-lg:border-b lg:border-r">
            <m.p variants={SURGE} className="m-0 max-w-[min(88%,25rem)] self-end rounded-[20px] rounded-br-[6px] bg-v3-recuo px-4 py-2.5 v3-legenda text-v3-texto">
              {PERGUNTA}
            </m.p>
            <m.div variants={SEQ(0.18, 0)} className="flex max-w-[32rem] flex-col gap-3.5">
              <m.span variants={ASSENTA} className="flex items-center gap-2 v3-legenda font-semibold text-v3-texto">
                <EstrelaIris tamanho={18} />
                Iris
              </m.span>
              {RESPOSTA.map((l) => (
                <m.span key={l.largura} variants={SEQ(0.12, 0)} className="flex items-center gap-2">
                  <Traco largura={l.largura} cor="var(--color-v3-linha-forte)" />
                  {l.cita && (
                    <m.span variants={ASSENTA} className="shrink-0 v3-dados text-v3-acao">
                      {l.cita}
                    </m.span>
                  )}
                </m.span>
              ))}
            </m.div>
            <m.span variants={SURGE} className="mt-auto flex items-center justify-between gap-2 rounded-full border border-v3-linha-forte bg-v3-elevada py-1.5 pr-1.5 pl-[18px] v3-legenda text-v3-texto-3">
              Pergunte sobre os futuros…
              <span className="grid size-[34px] shrink-0 place-items-center rounded-full bg-v3-recuo">
                <ArrowUp size={16} />
              </span>
            </m.span>
          </m.div>

          <m.div variants={SEQ(0.2, 0.7)} className="flex min-w-0 flex-col gap-5 bg-v3-fundo p-5 sm:p-7 lg:pt-6 lg:pb-6">
            <m.div variants={SURGE} className="flex flex-col gap-1">
              <span className="v3-secao text-v3-texto">Futuros possíveis</span>
              <span className="v3-legenda text-v3-texto-2">São caminhos possíveis, não previsões.</span>
            </m.div>
            <m.div variants={SEQ(0.2, 0)} className="grid flex-1 grid-cols-2 gap-2 sm:gap-2.5">
              {CENARIOS.map((c) => (
                <Futuro key={c.id} id={c.id} tipo={c.tipo} />
              ))}
            </m.div>
          </m.div>
        </div>

        <figcaption className="border-t border-v3-linha px-5 py-3 v3-legenda text-v3-texto-3">Dados de exemplo, só para mostrar a interface. Não é uma análise real.</figcaption>
      </m.figure>
    </m.div>
  );
}
