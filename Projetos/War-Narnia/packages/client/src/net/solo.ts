import { MAP } from '../game/map';
import {
  botAction,
  applyAction,
  createGame,
  getPlayerView,
  currentPlayer,
  mathRandomRng,
  type GameAction,
} from '@war/shared';

import { applyEvents, applyView, liveBackend, setBackend } from './api';
import { resetState, toast } from './store';

export function iniciarSolo() {
  const rng = mathRandomRng;
  const game = createGame(
    [
      { id: 'eu', name: 'Nárnia', color: 'vermelho' },
      { id: 'norte', name: 'Inverno', color: 'azul' },
      { id: 'oeste', name: 'Telmar', color: 'verde' },
      { id: 'sul', name: 'Calormânia', color: 'amarelo' },
    ],
    rng,
  );
  let state = game.state;
  let timer: number;
  function refresh(delay = 350) {
    applyView(getPlayerView(state, 'eu'));
    if (state.phase !== 'game-over' && currentPlayer(state) !== 'eu')
      timer = window.setTimeout(() => play(currentPlayer(state), botAction(state, rng)), delay);
  }
  function play(id: string, action: GameAction) {
    const result = applyAction(state, id, action, rng);
    state = result.state;
    applyEvents(result.events);
    const mar =
      action.type === 'attack' &&
      MAP.connections.some(
        (c) =>
          c.kind === 'sea' && ((c.a === action.from && c.b === action.to) || (c.a === action.to && c.b === action.from)),
      );
    const longo = state.log.filter((e) => e.type === 'attack' && e.attacker === id).length > 6;
    refresh(mar && !longo ? 3800 : action.type === 'attack' && !longo ? 1300 : longo ? 85 : 260);
  }
  setBackend({
    ...liveBackend,
    async leaveRoom() {
      clearTimeout(timer);
      setBackend(liveBackend);
      resetState();
    },
    async sync() {
      applyView(getPlayerView(state, 'eu'));
    },
    async sendAction(a) {
      try {
        play('eu', a);
        return true;
      } catch (e) {
        toast('warning', String(e));
        return false;
      }
    },
  });
  resetState({ conn: 'connected' });
  refresh();
}
