import { OBJETIVOS, PORTOS, TERRITORIOS, VIZINHOS, jogadorDaVez, territoriosDe, alvosDe, podeAtacar, bloqueado, ordemNaval, estaleiro, desafiar, colocar, remanejar, proximaFase, trocaValida, trocar, ocupar, maxOcupar, registrarRolada, progressoObjetivo } from './partida.js';
import { comprarInvocacao, rodadaMagica } from './regras.js';

function trio(cartas){
  for(let a=0;a<cartas.length;a++)for(let b=a+1;b<cartas.length;b++)for(let c=b+1;c<cartas.length;c++){
    const grupo=[cartas[a],cartas[b],cartas[c]];
    if(trocaValida(grupo))return grupo;
  }
}
export function poderBot(mao,inimigos,atacando){
  return mao.find(id=>id!=='aslan'||inimigos>(atacando?1:2))||'';
}

// Duelo entre computadores. Usa a mesma resolução de cartas e dados do palco.
function resolverBots(p,de,para){
  const a=p.jogadores[p.dono[de]],d=p.jogadores[p.dono[para]],usou={};
  while(p.exercitos[de]>1&&p.exercitos[para]>0){
    const tropas={ataque:p.exercitos[de],defesa:p.exercitos[para]};
    const r=rodadaMagica(tropas,{
      ataque:usou.ataque?'':poderBot(a.invocacoes,tropas.defesa,true),
      defesa:usou.defesa?'':poderBot(d.invocacoes,tropas.ataque,false)
    });
    for(const [lado,t,j] of [['ataque',de,a],['defesa',para,d]]){
      if(r.gastas[lado]){
        usou[lado]=true;
        j.invocacoes=j.invocacoes.filter(id=>id!==r.gastas[lado]);
      }
      p.exercitos[t]+=r.extras[lado]-r.baixas[lado];
      j.almas=Math.min(6,j.almas+r.baixas[lado]);
    }
    registrarRolada(p,de,para,r.perdasAtaque,r.perdasDefesa);
  }
  if(!p.exercitos[para])ocupar(p,de,para,maxOcupar(p,de));
}

export function passoBot(p){
  const j=jogadorDaVez(p),bot=p.jogadores[j];
  if(!bot.bot||p.vencedor!=null)return;
  const meus=territoriosDe(p,j),t=p.exercitos;
  const [,metas,tipo]=OBJETIVOS[p.objetivos[j]];
  const prioridade=id=>metas.length?Number(metas.includes(id)):
    Number(meus.filter(x=>TERRITORIOS[x].regiao===TERRITORIOS[id].regiao).length<2);
  const pares=meus.flatMap(de=>alvosDe(p,de).filter(v=>!bloqueado(p,de,v)).map(para=>({de,para,
    nota:prioridade(para)*5+Math.min(t[de],7)-t[para]*1.5}))).sort((a,b)=>b.nota-a.nota);
  if(p.fase==='reforcar'){
    for(let grupo=trio(bot.cartas);grupo;grupo=trio(bot.cartas))if(!trocar(p,grupo))break;
    for(const id of ['aslan','jadis','susana','pedro','lucia'])if(comprarInvocacao(bot,id))break;
    if(p.frota&&p.reforco>=5){
      const i=PORTOS.findIndex((_,k)=>ordemNaval(p,k)==='Construir'&&p.dono[PORTOS[k^1].territorio]!==j);
      if(i>=0)estaleiro(p,i);
    }
    if(tipo==='forte')for(const id of metas)if(p.dono[id]===j&&t[id]<4&&p.reforco)colocar(p,id,Math.min(p.reforco,4-t[id]));
    const focos=[...new Set(pares.map(a=>a.de))].slice(0,2);
    if(focos.length>1&&p.reforco>=6)colocar(p,focos[1],Math.floor(p.reforco/3));
    if(p.reforco)colocar(p,focos[0]||meus[0],p.reforco);
    p.ataquesBot=0;
    return;
  }
  if(p.fase==='atacar'){
    if(progressoObjetivo(p,j).completo||(p.ataquesBot||0)>=4){proximaFase(p);return}
    const i=PORTOS.findIndex((_,k)=>['Desafiar','Romper'].includes(ordemNaval(p,k)));
    if(i>=0){desafiar(p,i);return}
    const alvo=pares.find(({de,para})=>podeAtacar(p,de,para)&&t[de]>t[para]+1);
    if(alvo){
      p.ataquesBot=(p.ataquesBot||0)+1;
      if(!p.jogadores[p.dono[alvo.para]].bot)return alvo;
      resolverBots(p,alvo.de,alvo.para);
      return;
    }
    proximaFase(p);
    return;
  }
  for(const de of meus){
    if(alvosDe(p,de).length||metas.includes(de))continue;
    const destino=[...VIZINHOS[de]].find(v=>p.dono[v]===j&&alvosDe(p,v).length);
    if(destino)while(remanejar(p,de,destino)){}
  }
}
