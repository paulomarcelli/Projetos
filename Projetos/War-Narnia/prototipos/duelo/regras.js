// Regra do ataque do War, igual à do motor (packages/shared/src/engine/game.ts, função attack):
// atacante joga até 3 dados (exércitos − 1), defensor até 3 (exércitos), comparam do maior para o
// menor e empate é da defesa. Aqui é só para o protótipo do duelo; no jogo, quem rola é o servidor.

export const MAX_DADOS = 3;

export function dadosDoAtaque(exercitos) {
  return Math.max(0, Math.min(MAX_DADOS, exercitos - 1));
}

export function dadosDaDefesa(exercitos) {
  return Math.max(0, Math.min(MAX_DADOS, exercitos));
}

export function rolar(n, aleatorio = Math.random) {
  return Array.from({ length: n }, () => 1 + Math.floor(aleatorio() * 6));
}

/** Compara os dados já rolados. Devolve os pares (em ordem decrescente) e as perdas de cada lado. */
export function resolver(ataque, defesa) {
  const a = [...ataque].sort((x, y) => y - x);
  const d = [...defesa].sort((x, y) => y - x);
  const pares = [];
  let perdasAtaque = 0;
  let perdasDefesa = 0;
  for (let i = 0; i < Math.min(a.length, d.length); i++) {
    const venceAtaque = a[i] > d[i];
    pares.push({ ataque: a[i], defesa: d[i], venceAtaque });
    if (venceAtaque) perdasDefesa++;
    else perdasAtaque++;
  }
  return { ataque: a, defesa: d, pares, perdasAtaque, perdasDefesa };
}
