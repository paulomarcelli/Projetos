/**
 * Grafismo "presente e três futuros" (Figma 45:97; design-system-v3.md §15.1 e §17.1). O presente é fato: linha cheia
 * em texto-2, ponto em texto e "HOJE". Os três futuros são hipóteses: tracejados 6/6, com a cor do cenário só no fio e
 * na letra. A (continuidade, referência) é a reta. Decorativo (`aria-hidden`): a legenda visível fica com quem o usa.
 *
 * `tamanho`: "conta" (painel institucional, 440 de largura), "landing" (1200 × 382, com os nomes dos cenários) e
 * "landing-celular" (358 × 114, só as letras). Os traços não engrossam com a escala (non-scaling-stroke).
 */
type Tamanho = "conta" | "landing" | "landing-celular";

const GEOMETRIA: Record<Tamanho, { w: number; h: number; hoje: number; fim: number; abertura: number; fonte: number; nomes: boolean }> = {
  conta: { w: 440, h: 140, hoje: 170, fim: 410, abertura: 48, fonte: 12, nomes: false },
  landing: { w: 1200, h: 382, hoje: 260, fim: 1190, abertura: 132, fonte: 13, nomes: true },
  "landing-celular": { w: 358, h: 114, hoje: 120, fim: 340, abertura: 38, fonte: 11, nomes: false },
};

const FUTUROS = [
  { id: "A", nome: "A · Continuidade (referência)", dy: 0 },
  { id: "B", nome: "B · Transformação", dy: -1 },
  { id: "C", nome: "C · Ruptura", dy: 1 },
] as const;

export function GrafismoFuturos({ tamanho = "conta", className = "" }: { tamanho?: Tamanho; className?: string }) {
  const g = GEOMETRIA[tamanho];
  const y = g.h / 2;
  const inicio = g.hoje + 8;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${g.w} ${g.h}`}
      width="100%"
      className={`block h-auto max-w-full overflow-visible ${className}`}
      data-grafismo="futuros"
    >
      {/* presente: fato */}
      <line x1={0} y1={y} x2={g.hoje} y2={y} stroke="var(--color-v3-texto-2)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      {FUTUROS.map((f) => {
        const yf = y + f.dy * g.abertura;
        const cor = `var(--color-v3-cenario-${f.id.toLowerCase()})`;
        const meio = inicio + (g.fim - inicio) * 0.45;
        const d = f.dy === 0 ? `M${inicio} ${y} H${g.fim}` : `M${inicio} ${y} C${meio} ${y} ${meio} ${yf} ${g.fim} ${yf}`;
        return (
          <g key={f.id}>
            <path d={d} fill="none" stroke={cor} strokeWidth="1.5" strokeDasharray="6 6" vectorEffect="non-scaling-stroke" />
            {g.nomes ? (
              <text x={g.fim} y={yf - 10} textAnchor="end" fontSize={g.fonte} fill={cor} fontFamily="var(--font-dados)">
                {f.nome}
              </text>
            ) : (
              <text x={g.fim + 10} y={yf + g.fonte * 0.35} fontSize={g.fonte} fill={cor} fontFamily="var(--font-dados)">
                {f.id}
              </text>
            )}
          </g>
        );
      })}
      <circle cx={g.hoje} cy={y} r={tamanho === "landing-celular" ? 3.5 : 4.5} fill="var(--color-v3-texto)" />
      <text x={g.hoje} y={y + g.fonte + 12} textAnchor="middle" fontSize={g.fonte} letterSpacing="0.06em" fill="var(--color-v3-texto-2)" fontFamily="var(--font-interface)">
        HOJE
      </text>
    </svg>
  );
}
