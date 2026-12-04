/**
 * "Como funciona" (v4, §17/§18.8): uma janela PARADA com a interface da Iris, montada com as peças do app em tokens
 * v3: a pergunta, as etapas do método, as linhas da análise com as marcas epistêmicas e os três cenários. É uma
 * ILUSTRAÇÃO, rotulada assim ("Ilustração da interface" e "Dados de exemplo"): o texto da análise aparece como linhas,
 * não como afirmações inventadas, e nenhum cenário recebe probabilidade. A referência é o tendencial (Continuidade),
 * marcado pelo dado do exemplo, não pela letra.
 * A encenação animada de antes saiu: a surpresa da página fica só no herói (centelhas).
 */
import { Check } from "lucide-react";
import { MarcaDaPlataforma } from "../common/Marca";
import { ChipEpistemico, COR_CENARIO, LetraCenario } from "../v3/primitivos";
import { CENARIOS } from "./conteudo";

const PERGUNTA = "Como a disputa entre EUA e China pode afetar o comércio do Brasil até 2030?";
const ETAPAS = ["Evidências", "Sistema e atores", "Fatores de mudança", "Cenários", "Indicadores"];

const LINHAS: { largura: string; marca?: "fato" | "inferencia" | "hipotese"; cita?: string }[] = [
  { largura: "92%", marca: "fato", cita: "[1]" },
  { largura: "74%" },
  { largura: "86%", marca: "inferencia", cita: "[2] [3]" },
  { largura: "60%" },
  { largura: "82%", marca: "hipotese", cita: "[4]" },
];

export function Demonstracao() {
  return (
    <figure className="m-0 overflow-hidden rounded-[20px] border border-v3-linha-forte bg-v3-superficie shadow-v3-elevada">
      {/* barra da janela */}
      <div className="flex items-center gap-3 border-b border-v3-linha bg-v3-recuo/60 px-4 py-3">
        <span className="flex gap-1.5" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span key={i} className="size-2.5 rounded-full bg-v3-linha-forte" />
          ))}
        </span>
        <MarcaDaPlataforma altura={18} />
        <span className="ml-auto v3-pilula min-h-0 py-0.5 v3-legenda">Ilustração da interface</span>
      </div>

      <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:gap-8">
        <div className="flex min-w-0 flex-col gap-6">
          {/* pergunta, como na conversa */}
          <div className="flex justify-end">
            <p className="m-0 max-w-[30rem] rounded-[20px] rounded-br-[6px] bg-v3-recuo px-4 py-3 v3-corpo text-v3-texto">{PERGUNTA}</p>
          </div>

          {/* etapas do método */}
          <ol className="m-0 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-5" aria-label="Etapas do método (ilustração)">
            {ETAPAS.map((e) => (
              <li key={e} className="flex items-center gap-2 rounded-[12px] border border-v3-linha-forte bg-v3-elevada px-3 py-2 sm:flex-col sm:items-start sm:gap-1">
                <span aria-hidden="true" className="grid size-5 place-items-center rounded-full bg-v3-texto text-v3-fundo">
                  <Check size={12} strokeWidth={2.5} />
                </span>
                <span className="v3-legenda font-medium text-v3-texto">{e}</span>
              </li>
            ))}
          </ol>

          {/* análise: linhas com as marcas epistêmicas e as citações */}
          <div className="flex flex-col gap-3" aria-label="Análise (ilustração: linhas no lugar do texto)">
            {LINHAS.map((l, i) => (
              <div key={i} className="flex items-center gap-2.5">
                {l.marca && <ChipEpistemico tipo={l.marca} compacto />}
                <span aria-hidden="true" className="h-2 rounded-full bg-v3-linha-forte" style={{ width: l.largura }} />
                {l.cita && <span className="shrink-0 v3-dados text-v3-acao">{l.cita}</span>}
              </div>
            ))}
          </div>
        </div>

        {/* cenários */}
        <div className="flex min-w-0 flex-col gap-3">
          <p className="m-0 v3-rotulo text-v3-texto-3">Futuros possíveis</p>
          {CENARIOS.map((c) => {
            const referencia = c.tipo === "Continuidade";
            return (
              <div
                key={c.id}
                className={`flex items-center gap-3 rounded-[14px] border bg-v3-elevada px-3.5 py-3 ${referencia ? `border-[1.5px] ${COR_CENARIO[c.id].borda}` : "border-v3-linha-forte"}`}
              >
                <LetraCenario id={c.id} tamanho={30} />
                <span className="min-w-0 flex-1">
                  <span className="block v3-corpo font-semibold text-v3-texto">Cenário {c.id}</span>
                  <span className={`block v3-legenda ${COR_CENARIO[c.id].texto}`}>
                    {c.tipo} · {referencia ? "referência" : "alternativo"}
                  </span>
                </span>
                <span className="shrink-0 v3-legenda text-v3-texto-3">Sem probabilidade</span>
              </div>
            );
          })}
          <p className="m-0 v3-legenda text-v3-texto-3">
            A referência é o futuro que continua as tendências de hoje; os outros dizem o que rompem. Plausibilidade só em
            palavras.
          </p>
        </div>
      </div>
      <figcaption className="border-t border-v3-linha px-5 py-3 v3-legenda text-v3-texto-3 sm:px-7">
        Dados de exemplo, só para mostrar a interface. Não é uma análise real.
      </figcaption>
    </figure>
  );
}
