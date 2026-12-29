import type { PlayerColor } from '@war/shared';

export const leao =
  'M25 4 34 9 45 9 43 19 46 29 38 42 25 49 12 42 4 29 7 19 5 9 16 9Z M9 14 21 19 18 23 13 20 17 31 24 37 24 31 20 27H30L26 31V37L33 31 37 20 32 23 29 19 41 14 39 26 32 39 25 43 18 39 11 26Z';
export const aguia =
  'm24 11 7-5 8 6-9 1 1 6 16-9-2 8-10 6 10-2-3 6-10 1 6 5-5 2-5-4 6 12-9-4-9 4 6-12-5 4-5-2 6-5-10-1-3-6 10 2-10-6-2-8 17 9Z';
export const glifo = { vermelho: '♛', azul: '❄', verde: '◆', amarelo: '☀', preto: '▲', branco: '✦' };
export function Brasao({ cor }: { cor: PlayerColor }) {
  if (cor !== 'vermelho' && cor !== 'verde') return <>{glifo[cor]}</>;
  return (
    <svg aria-hidden="true" viewBox="0 0 50 50" width="17" height="17" style={{ verticalAlign: 'middle' }}>
      <path fill="#ffebae" fillRule="evenodd" d={cor === 'verde' ? aguia : leao} />
    </svg>
  );
}
