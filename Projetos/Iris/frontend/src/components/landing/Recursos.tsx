/**
 * O que a Iris entrega em cada resposta (v4, §17/§18.8): cinco cartões em tokens v3, cantos de 16 px, cada um com uma
 * ilustração parada em SVG/HTML (sem animação contínua; a surpresa da página é só o herói). As cores dos cenários
 * ficam só nos fios e nas letras, como no app. Decorativas: aria-hidden; o texto do cartão diz o que é.
 */
import type { ReactNode } from "react";

function Cartao({ titulo, texto, children, className = "" }: { titulo: string; texto: string; children: ReactNode; className?: string }) {
  return (
    <article className={`flex flex-col gap-5 overflow-hidden rounded-[16px] border border-v3-linha bg-v3-superficie p-5 shadow-v3-cartao sm:p-6 ${className}`}>
      <div aria-hidden="true" className="relative h-36 overflow-hidden rounded-[12px] border border-v3-linha bg-v3-recuo/70">
        {children}
      </div>
      <div className="flex flex-col gap-1.5">
        <h3 className="m-0 v3-subtitulo text-v3-texto">{titulo}</h3>
        <p className="m-0 v3-corpo text-v3-texto-2">{texto}</p>
      </div>
    </article>
  );
}

export function Recursos() {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      <Cartao className="lg:col-span-2" titulo="Análise explicada" texto="Contexto, acontecimentos, atores e interesses, fatores em jogo e conclusão, em texto corrido. Cada afirmação traz a sua fonte.">
        <div className="absolute inset-0 flex flex-col justify-center gap-3 px-6">
          {[88, 70, 94, 58].map((w, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="h-2 rounded-full bg-v3-linha-forte" style={{ width: `${w}%` }} />
              {i !== 1 && <span className="shrink-0 v3-dados text-v3-acao">[{i + 1}]</span>}
            </div>
          ))}
        </div>
      </Cartao>

      <Cartao titulo="Cenários prospectivos" texto="Trajetórias condicionais, com premissas, indicadores e os eventos que as romperiam. Nunca previsões.">
        <svg viewBox="0 0 240 140" className="absolute inset-0 h-full w-full">
          <line x1="12" y1="70" x2="92" y2="70" stroke="var(--color-v3-texto-2)" strokeWidth="1.5" />
          <circle cx="92" cy="70" r="4" fill="var(--color-v3-texto)" />
          <text x="74" y="92" fontSize="10" fill="var(--color-v3-texto-3)">
            hoje
          </text>
          {(
            [
              ["M96 70 C140 70 150 70 226 70", "A", 64],
              ["M96 70 C140 70 150 30 226 30", "B", 24],
              ["M96 70 C140 70 150 110 226 110", "C", 104],
            ] as const
          ).map(([d, id, y]) => (
            <g key={id}>
              <path d={d} stroke={`var(--color-v3-cenario-${id.toLowerCase()})`} strokeWidth="1.5" strokeDasharray="6 6" fill="none" />
              <text x="214" y={y} fontSize="11" fontWeight="600" fill={`var(--color-v3-cenario-${id.toLowerCase()})`}>
                {id}
              </text>
            </g>
          ))}
        </svg>
      </Cartao>

      <Cartao titulo="Mapa de relações" texto="Países, organizações e empresas, com alianças, rivalidades e vínculos econômicos e militares da investigação.">
        <svg viewBox="0 0 240 140" className="absolute inset-0 h-full w-full">
          {[
            [120, 70, 50, 35],
            [120, 70, 190, 30],
            [120, 70, 60, 110],
            [120, 70, 195, 105],
            [50, 35, 190, 30],
          ].map(([x1, y1, x2, y2], i) => (
            <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={i < 4 ? "var(--color-v3-acao)" : "var(--color-v3-linha-forte)"} strokeWidth="1.2" strokeDasharray={i === 4 ? "3 4" : undefined} />
          ))}
          {[
            [50, 35],
            [190, 30],
            [60, 110],
            [195, 105],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="5" fill="var(--color-v3-superficie)" stroke="var(--color-v3-texto-2)" strokeWidth="1.2" />
          ))}
          <circle cx="120" cy="70" r="7" fill="var(--color-v3-acao)" />
        </svg>
      </Cartao>

      <Cartao titulo="Linha do tempo" texto="Os acontecimentos que trouxeram a questão até aqui, com data, atores, consequências e fontes.">
        <div className="absolute inset-x-6 top-1/2 h-px bg-v3-linha-forte" />
        {[8, 26, 44, 62, 80].map((x, i) => (
          <span key={i} className={`absolute top-1/2 size-2.5 -translate-y-1/2 rounded-full border ${i < 2 ? "border-v3-texto bg-v3-texto" : "border-v3-texto-2 bg-v3-superficie"}`} style={{ left: `${x}%` }} />
        ))}
        <span className="absolute top-[26%] bottom-[26%] left-[calc(1.5rem+((100%-3rem)*0.35))] w-px bg-v3-acao">
          <span className="absolute -top-5 -translate-x-1/2 v3-dados text-v3-acao">hoje</span>
        </span>
      </Cartao>

      <Cartao titulo="Evidências rastreáveis" texto="Da afirmação à evidência e da evidência ao documento: título, veículo, data e o trecho exato.">
        <div className="absolute inset-0 flex items-center justify-center gap-1.5 px-3">
          {["Afirmação", "Evidência", "Fonte"].map((r, i) => (
            <div key={r} className="flex items-center gap-1.5">
              <span className="v3-pilula min-h-0 bg-v3-superficie py-1 v3-legenda whitespace-nowrap">{r}</span>
              {i < 2 && <span className="h-px w-4 bg-v3-acao" />}
            </div>
          ))}
        </div>
      </Cartao>
    </div>
  );
}
