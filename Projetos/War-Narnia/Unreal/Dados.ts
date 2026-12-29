import { NARNIA_MAP, createGame, getPlayerView, createSeededRng } from '@war/shared';
import { pontos } from '../packages/client/src/components/map/cartografia';
import { writeFileSync } from 'node:fs';
const jogo = createGame(
  [
    { id: 'n', name: 'Nárnia', color: 'vermelho' },
    { id: 'g', name: 'Inverno', color: 'azul' },
    { id: 't', name: 'Telmar', color: 'verde' },
    { id: 'c', name: 'Calormânia', color: 'amarelo' },
  ],
  createSeededRng(51),
  0,
);
const { territories, players } = getPlayerView(jogo.state, null);
const mapa = NARNIA_MAP.territories.map(({ id, name, region }, i) => {
  const [x, y] = pontos[i]!;
  const { owner, armies } = territories[id]!;
  return { id, name, region, x, y, armies, color: players.find((p) => p.id === owner)!.color };
});
if (mapa.length !== 42 || NARNIA_MAP.connections.length !== 89) throw Error('Verifique os dados do mapa');
writeFileSync(
  'Unreal/Import/mesa.json',
  JSON.stringify({ mapa, rotas: NARNIA_MAP.connections.map(({ a, b, kind }) => ({ a, b, kind })) }, null, 2),
);
