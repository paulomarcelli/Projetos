import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MAP, NEIGHBORS } from '../src/game/map';
import { pontos, perto } from '../src/components/map/cartografia';
import { DiceDuel } from '../src/components/game/Dice';
import { TerritoryCardView } from '../src/components/game/TerritoryCardView';
import { createGame, createSeededRng, getPlayerView } from '@war/shared';

describe('Maquete de campanha', () => {
  it('cada um dos 42 centros seleciona o território correto', () => {
    expect(pontos).toHaveLength(MAP.territories.length);
    expect(pontos).toHaveLength(42);
    pontos.forEach(([x, y], i) => expect(perto(x, y)).toBe(i));
    expect(perto(0, 0)).toBe(-1);
  });
  it('as 13 rotas de mar permitem reação naval nas duas direções', () => {
    const mar = MAP.connections.filter(c => c.kind === 'sea');
    expect(mar).toHaveLength(13);
    for (const { a, b } of mar) {
      expect(NEIGHBORS.get(a)).toContainEqual({ id: b, kind: 'sea' });
      expect(NEIGHBORS.get(b)).toContainEqual({ id: a, kind: 'sea' });
    }
  });
  it('indica seis faces e três derrotas em empates sem precisar de WebGL', () => {
    const html = renderToStaticMarkup(<DiceDuel attack={[1, 3, 5]} defense={[5, 1, 3]} seq={1} />);
    expect(html.match(/die--attack/g)).toHaveLength(3);
    expect(html.match(/die--defense/g)).toHaveLength(3);
    expect(html.match(/die--lost/g)).toHaveLength(3);
  });
  it('usa a mesma pintura para toda carta de território e mantém os coringas neutros', () => {
    const {state} = createGame([
      {id:'a', name:'Aurora', color:'azul'},
      {id:'b', name:'Estrela', color:'verde'}
    ],createSeededRng(1017));
    const locais = new Set<string>();
    for (const card of state.deck) {
      const html = renderToStaticMarkup(<TerritoryCardView card={card}/>);
      if (card.territory) {
        locais.add(card.territory);
        expect(html).toContain('mesa.png');
      } else expect(html).not.toContain('mesa.png');
    }
    expect(locais.size).toEqual(42);
    expect(getPlayerView(state,null).myObjective).toBeNull();
    expect(getPlayerView(state,null).myCards).toEqual([]);
  });
});
