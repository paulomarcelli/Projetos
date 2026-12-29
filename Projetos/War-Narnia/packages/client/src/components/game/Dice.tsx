import { useEffect, useRef, useState } from 'react';
import type { Bandeja } from './Dados3D';
import './Dados3D.css';

/** Representação acessível e alternativa sem WebGL. */
const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [
    [-1, -1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  4: [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  5: [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  6: [
    [-1, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, 1],
  ],
};

export function Die({
  value,
  side,
  index = 0,
  lost = false,
}: {
  value: number;
  side: 'attack' | 'defense';
  index?: number;
  lost?: boolean;
}) {
  const pips = PIPS[value] ?? [];
  return (
    <span
      className={`die die--${side}${lost ? ' die--lost' : ''}`}
      style={{ animationDelay: `${index * 50}ms` }}
      role="img"
      aria-label={`${value}${lost ? ' (perdeu)' : ''}`}
    >
      <svg viewBox="-12 -12 24 24" width="100%" height="100%" aria-hidden="true" focusable="false">
        {pips.map(([x, y], i) => (
          <circle key={i} cx={x * 5.5} cy={y * 5.5} r={2.1} />
        ))}
      </svg>
    </span>
  );
}

/** Compara pares (maior × maior): marca qual dado perdeu cada duelo. */
export function DiceDuel({ attack, defense, seq }: { attack: number[]; defense: number[]; seq: number }) {
  const sa = [...attack].sort((x, y) => y - x);
  const sd = [...defense].sort((x, y) => y - x);
  const pairs = Math.min(sa.length, sd.length);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cena = useRef<Bandeja | null>(null);
  const [ativa, ativar] = useState(false);
  const chave = JSON.stringify([sa, sd]);
  useEffect(() => {
    const tela = canvas.current;
    if (!tela || !window.WebGL2RenderingContext) return;
    let atual = true;
    function falha() {
      atual = false;
      cena.current?.liberar();
      cena.current = null;
      ativar(false);
    }
    tela.addEventListener('webglcontextlost', falha);
    void import('./Dados3D')
      .then(({ criarBandeja }) => {
        if (!atual) return;
        cena.current = criarBandeja(tela);
        ativar(true);
      })
      .catch(falha);
    return () => {
      atual = false;
      tela.removeEventListener('webglcontextlost', falha);
      cena.current?.liberar();
      cena.current = null;
    };
  }, []);
  useEffect(() => {
    if (!ativa) return;
    const [ataque, defesa] = JSON.parse(chave) as [number[], number[]];
    cena.current?.mostrar(ataque, defesa);
  }, [ativa, chave, seq]);
  return (
    <div className={ativa ? 'dice-duel bandeja-ativa' : 'dice-duel'}>
      <button
        type="button"
        className="bandeja-dados"
        hidden={!ativa}
        aria-label="Repetir animação dos dados sem alterar o resultado"
        onClick={() => cena.current?.repetir()}
      >
        <canvas ref={canvas} width="384" height="224" aria-hidden="true" />
        <span aria-hidden="true">↻ Repetir</span>
      </button>
      <div className="dice-duel__row" aria-label="Dados de ataque">
        <span className="dice-duel__label">Ataque</span>
        {ativa && <strong aria-hidden="true">{sa.join(' · ')}</strong>}
        {sa.map((v, i) => (
          <Die key={`a${seq}-${i}`} value={v} side="attack" index={i} lost={i < pairs && v <= sd[i]!} />
        ))}
      </div>
      <div className="dice-duel__row" aria-label="Dados de defesa">
        <span className="dice-duel__label">Defesa</span>
        {ativa && <strong aria-hidden="true">{sd.join(' · ')}</strong>}
        {sd.map((v, i) => (
          <Die key={`d${seq}-${i}`} value={v} side="defense" index={i} lost={i < pairs && sa[i]! > v} />
        ))}
      </div>
    </div>
  );
}
