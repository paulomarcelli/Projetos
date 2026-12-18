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

// A carta pertence ao jogador. O soldado não participa do cálculo dos poderes.
export const PODERES = {
  aslan: {nome:'Aslam', titulo:'Rugido do Grande Leão', custo:6, texto:'Retira até 3 inimigos. Preserva 2 atacantes ou 1 defensor para a rolagem.'},
  pedro: {nome:'Pedro', titulo:'Pela Honra de Nárnia', custo:3, texto:'Role um dado extra e descarte o menor.'},
  susana: {nome:'Susana', titulo:'Trompa Mágica', custo:4, texto:'Chama 3 soldados para o seu território em combate antes dos dados.'},
  edmundo: {nome:'Edmundo', titulo:'Manobra do Justo', custo:4, texto:'Transforma o menor dado aliado em 6 antes da comparação.'},
  lucia: {nome:'Lúcia', titulo:'Cordial de Fogo', custo:3, texto:'Salva até 2 soldados nesta rolagem. Sem perdas, a carta fica na mão.'},
  jadis: {nome:'Jadis', titulo:'Inverno Eterno', custo:5, texto:'Congela o maior dado inimigo em 1, depois dos bônus.'}
};
export function comprarInvocacao(j,id) {
  const poder=PODERES[id];
  const mao=j.invocacoes??=[];
  if (!poder || j.almas<poder.custo || mao.length>=2 || mao.includes(id)) return false;
  j.almas-=poder.custo;
  mao.push(id);
  return true;
}
export function rodadaMagica(tropas, escolhas, rng=Math.random){
  const lados=['ataque','defesa'];
  const extras={},baixas={},dados={},efeitos=[],gastas={},salvos={};
  const outro=l=>l==='ataque'?'defesa':'ataque';
  function efeito(l,detalhe){
    gastas[l]=escolhas[l];
    efeitos.push({lado:l,id:escolhas[l],detalhe});
  }
  for(const l of lados){
    extras[l]=escolhas[l]==='susana'?3:0;
    if(extras[l]) efeito(l,'+3 soldados');
  }
  for(const l of lados){
    const n=tropas[l]+extras[l];
    baixas[l]=escolhas[outro(l)]==='aslan'?Math.min(3,n-(l==='ataque'?2:1)):0;
    if(baixas[l]) efeito(outro(l),'−'+baixas[l]+' inimigos');
    const qtd=(l==='ataque'?dadosDoAtaque:dadosDaDefesa)(n-baixas[l]);
    dados[l]=rolar(qtd+(escolhas[l]==='pedro'?1:0),rng).sort((a,b)=>b-a);
  }
  for(const l of lados){
    const v=dados[l];
    if(escolhas[l]==='pedro') efeito(l,'Dado descartado · '+v.pop());
    if(escolhas[l]==='edmundo'){
      const antes=v.pop();v.unshift(6);efeito(l,'Menor dado · '+antes+' → 6');
    }
  }
  for(const l of lados)if(escolhas[l]==='jadis'){
    const v=dados[outro(l)];const antes=v.shift();v.push(1);efeito(l,'Dado rival · '+antes+' → 1');
  }
  const r=resolver(dados.ataque,dados.defesa);
  for(const l of lados){
    const campo=l==='ataque'?'perdasAtaque':'perdasDefesa';
    salvos[l]=escolhas[l]==='lucia'?Math.min(2,r[campo]):0;
    if(salvos[l]){r[campo]-=salvos[l];efeito(l,'Soldados salvos · '+salvos[l]);}
  }
  return {...r,extras,baixas,salvos,efeitos,gastas};
}
