import { createServer } from 'node:http';
import { randomBytes, randomInt } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { applyAction, botAction, createGame, createSeededRng, currentPlayer, getPlayerView,
  legalActions, NARNIA_MAP, type GameAction, type GameEvent, type Rng } from '@war/shared';
import { pontos, gravuras } from '../packages/client/src/components/map/cartografia';

const houses = [
  { id: 'n', name: 'Nárnia', color: 'vermelho' },
  { id: 't', name: 'Telmar', color: 'verde' },
  { id: 'g', name: 'Inverno', color: 'azul' },
  { id: 'c', name: 'Calormânia', color: 'amarelo' },
] as const;
const me = 'n';
const map = NARNIA_MAP.territories.map(({id,name},i)=>({ id,name,x:pontos[i]![0],y:pontos[i]![1] }));
const names = Object.fromEntries(map.map(t=>[t.id,t.name]));
const phases = {reinforce:'Reforços',attack:'Ataque',occupy:'Ocupação',fortify:'Remanejamento','game-over':'Fim da partida'};
const house = (id:string) => houses.findIndex(p=>p.id===id);

// Amostragem das curvas do mapa. O cliente só recebe segmentos no plano da câmera.
function borders(){
  const tokens=gravuras.match(/[MLQT]|[0-9]+/g)!;
  let x=0,y=0,cx=0,cy=0;
  const lines:number[][]=[];
  while(tokens.length){
    const cmd=tokens.shift(), n=()=>Number(tokens.shift());
    if(cmd==='M'){x=cx=n();y=cy=n();continue}
    const a=cmd==='T'?2*x-cx:cmd==='Q'?n():x;
    const b=cmd==='T'?2*y-cy:cmd==='Q'?n():y;
    const endX=n(),endY=n(),sx=x,sy=y;
    for(let i=1;i<=8;i++){
      const t=i/8,u=1-t,X=u*u*sx+2*t*u*a+t*t*endX,Y=u*u*sy+2*t*u*b+t*t*endY;
      lines.push([x,y,X,Y]);x=X;y=Y;
    }
    cx=cmd==='L'?x:a;cy=cmd==='L'?y:b;
  }
  // Recorte na costa e nas silhuetas dos castelos.
  return lines.filter(([x=0,y=0]) =>
    !(x<450 && y>541) && !(x>1110 && y>600) &&
    !(x>994 && x<1114 && y>552 && y<624) &&
    !(x>877 && x<957 && y>288 && y<355));

}
const lines=borders();
const sea = (from:string,to:string) => NARNIA_MAP.connections.some(c=>c.kind==='sea'&&
  ((c.a===from&&c.b===to)||(c.b===from&&c.a===to)));
function campaign(rng:Rng){
  let state=createGame([...houses],rng).state;
  // O motor lista os extremos para os bots. A interface oferece os valores intermediários.
  function options():GameAction[]{
    const actions:GameAction[]=[];
    for(const move of legalActions(state,me)){
      if(move.type==='place'||move.type==='fortify'){
        for(let count=2;count<move.count;count++)actions.push({...move,count});
      }
      actions.push(move);
    }
    return actions;
  }
  function snapshot(events:GameEvent[]=[],initial=false){
    const v=getPlayerView(state,me);
    const moves=options();
    const battle=events.find(e=>e.type==='attack');
    return {
      version:v.version, round:v.round, phase:v.phase, title:phases[v.phase],
      turn:house(v.currentPlayer), left:v.reinforcementsTotal, winner:v.winner?house(v.winner):-1,
      mission:v.winnerObjective??v.myObjective?.description??'',
      cards:v.myCards.map(c=>({id:c.id,label:(c.territory?names[c.territory]:'Coringa')+' · '+c.symbol})),
      bonus:v.nextTradeValue,
      pieces:map.map(p=>({...p,team:house(v.territories[p.id]!.owner),units:v.territories[p.id]!.armies})),
      moves:moves.map((a,i)=>({i,kind:a.type,from:'territory' in a?a.territory:'from' in a?a.from:'',
        to:'to' in a?a.to:'',n:'dice' in a?a.dice:'count' in a?a.count:0,
        cards:'cardIds' in a?a.cardIds:[]})),
      ...(initial?{lines}:{}),
      ...(battle?{battle:{...battle,sea:sea(battle.from,battle.to),a:house(battle.attacker),d:house(battle.defender)}}:{}),
    };
  }
  function play(version:number,index:number,auto=false){
    if(version!==state.version || state.winner) return snapshot();
    const player=currentPlayer(state);
    const action:GameAction|undefined=(player!==me||auto)?botAction(state,rng):options()[index];
    if(!action || (player!==me&&index!==-1)) return snapshot();
    const result=applyAction(state,player,action,rng);
    state=result.state;
    return snapshot(result.events);
  }
  return {snapshot,play};
}

if(process.argv.includes('--test')){
  let attacks=0,naval=0,inputs=0,turns=0;
  assert(lines.flat().every(Number.isFinite));
  for(let seed=1;seed<=5;seed++){
    const game=campaign(createSeededRng(seed));
    let view=game.snapshot([],true);
    assert.equal(view.pieces.length,42);
    assert(!('private' in view || 'deck' in view));
    for(let i=0;view.winner<0&&i<50000;i++){
      const previous=view.version;
      if(view.turn===0&&seed===1&&inputs<45){
        const act=view.moves.find(a=>a.kind==='attack')??view.moves[0]!;
        view=game.play(previous,act.i);inputs++;
      }else view=game.play(previous,-1,true);
      assert.equal(view.version,previous+1);
      assert.equal(game.play(previous,-1,true).version,view.version);
      if(view.turn!==0)assert(!view.moves.length);
      if(view.battle){
        attacks++; if(view.battle.sea)naval++;
        for(const d of [view.battle.attackDice,view.battle.defenseDice])
          assert(d.length>=1&&d.length<=3&&d.every(n=>n>=1&&n<=6));
      }
    }
    assert(view.winner>=0); turns+=view.round;
  }
  assert(naval>0&&inputs>0);
  console.log({partidas:5,turns,inputs,attacks,naval});
}else{
  const path=process.argv[2];
  if(!path)throw Error('Falta caminho de comunicação');
  const token=randomBytes(24).toString('hex');
  const test=process.argv.includes('--ensaio');
  const rng=test?createSeededRng(51):{int:(a:number,b:number)=>randomInt(a,b+1)};
  let game=campaign(rng);
  const server=createServer((req,res)=>{
    if(req.method!=='POST'||req.headers.authorization!==token||req.headers.origin){
      res.writeHead(403).end();return;
    }
    const match=req.url?.match(/^\/play\/(\d+)\/(-?\d+)$/);
    if(req.url==='/new')game=campaign(rng);
    if(!match&&req.url!=='/read'&&req.url!=='/new'){res.writeHead(404).end();return;}
    const value=match?game.play(+match[1]!,+match[2]!,test&&+match[2]===-2):game.snapshot([],true);
    res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
    res.end(JSON.stringify(value));
  });
  server.listen(0,'127.0.0.1',()=>{
    const addr=server.address();
    if(addr&&typeof addr==='object')writeFileSync(path,addr.port+' '+token,{flag:'wx'});
  });
}
