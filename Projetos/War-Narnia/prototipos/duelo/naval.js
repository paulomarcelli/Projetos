import { som, trilha } from './som.js';
import { FACCOES, combateNaval } from './partida.js';

const cache={};
export function nau(id,escala=1){
  const chave=id+":"+escala;
  if(cache[chave])return cache[chave];
  const canvas=document.createElement('canvas');
  canvas.width=192*escala;canvas.height=144*escala;
  const c=canvas.getContext('2d'),ink='#201526';
  c.scale(escala,escala);
  const [pano,luz,ouro,casco]=({
    narnia:['#155440','#378559','#ffcf62','#653323'],
    feiticeira:['#86badc','#e6fbff','#fffbe5','#233457'],
    telmarinos:['#781934','#bd303a','#ffbd65','#251c2c'],
    calormanos:['#d76621','#ffb335','#ffe695','#65253b']
  })[id];
  const gelo=id==='feiticeira',sol=id==='calormanos',torre=id==='telmarinos';
  function path(d,fill,stroke=ink,w=1.6){
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(p)}
  }
  function dot(x,y,r,f,b=ink){
    c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=f;c.fill();
    c.strokeStyle=b;c.lineWidth=1;c.stroke();
  }
  // Cordame e gurupés
  path('M8 95L48 33L95 13L143 53L184 90M48 33L75 107L95 13L129 108L143 53L157 98',null,ink,1);
  path('M137 107L188 85',null,ink,4);path('M137 106L188 84',null,ouro,1);
  function vela(x,y,k){
    c.save();c.translate(x,y);c.scale(k,k);
    path('M-2 99V0H2V99Z','#90532c');
    path('M0 2Q-22 -2 -28 5L-46 3L-34 10L-40 15Q-11 8 0 14Z',pano);
    path('M-2 5L-21 6L-28 10L-2 8',ouro,null);
    dot(0,1,2,ouro);
    path('M-35 21L34 18',null,ink,4);
    path('M-35 20L34 17',null,ouro,1);
    path(sol?'M-31 21L30 19Q52 53 26 84L-26 76L-9 63Z':
      gelo?'M-30 22L30 19Q50 51 27 85L21 74L14 82L6 72L0 81L-9 72L-23 84Q-8 47 -30 22Z':
      'M-30 22L30 19Q49 52 26 80Q5 72 -25 81Q-10 51 -30 22Z',pano);
    path('M-26 24L28 21Q40 43 31 63L21 69Q29 39 19 29L-23 31Z',luz,null);
    path('M-22 27L25 24Q42 48 23 73Q5 66 -18 74',null,ouro,1.4);
    path('M-14 34Q-6 54 -14 68L-4 64Q1 49 -6 35Z',luz,null);
    c.translate(6,49);
    if(gelo){
      for(let i=0;i<6;i++){c.rotate(Math.PI/3);path('M0 0V-17M-5 -13L0 -9L5 -13',null,'#24446a',2)}
      dot(0,0,4,ouro);
    }else if(sol){
      for(let i=0;i<12;i++){c.rotate(Math.PI/6);path('M-2 -9L0 -17L2 -9Z',ouro,null)}
      dot(0,0,8,ouro);dot(2,-1,6,pano,pano);
    }else if(torre){
      path('M-14 -12L-3 -4L0 -16L3 -4L14 -12L9 2L3 1L0 16L-3 1L-9 2Z',ink,ouro);
    }else{
      path('M-10 0L-16 4L-12 -5L-14 -8L-5 -12L-4 -16L4 -13L10 -14L9 -8L16 -3L13 2L6 1L12 5L10 8L4 6L-3 15L-5 9L-14 12Z',ouro);
      dot(6,-6,1,ink);
    }
    c.restore();
  }
  vela(47,torre?19:32,.73);vela(142,sol?26:39,.62);vela(95,4,1);
  path('M11 85L48 89L55 100L130 104L165 91L178 85L164 118L144 132L57 140L25 123Z',casco);
  path('M13 87L49 92L55 103L130 106L174 89L170 98L130 112L48 108L20 99Z',pano);
  path('M15 88L48 91L54 101L131 104L173 89M23 109Q104 132 165 109',null,ouro,2.4);
  path('M28 117Q91 139 159 116L144 131L57 139Z','#211a28',null);
  for(let x=39;x<146;x+=15){
    const y=112-((x-99)/23)**2;
    dot(x,y,5,ouro);dot(x,y,3,pano);dot(x-1,y-1,1,ouro,ouro);
    path('M'+x+' '+(y+10)+'l-13 16',null,'#bd8751',1.5);
  }
  if(torre)path('M11 85L9 64H16V69H23V64H30V69H36V64H43V88Z',casco,ouro);
  if(sol){path('M9 85Q11 74 26 68Q42 73 43 89Z',ouro);dot(26,66,3,ouro)}
  path(gelo?'M148 103L159 78L161 91L182 62L178 85L189 79L163 110Z':
    torre?'M151 103L177 81L184 83L167 106Z':
    'M150 104Q172 97 161 78L155 68L166 73L174 69L177 76L187 80L184 86L173 83Q181 103 150 104Z',gelo?luz:ouro);
  return cache[chave]=canvas;
}

export function arena(a,b,decidir,romper=false){
  const dlg=document.createElement('dialog');
  dlg.id='mar';document.body.append(dlg);
  dlg.innerHTML='<h2>Mar Oriental</h2><p>Preparando os navios…</p>';
  dlg.showModal();
    trilha('batalha');som('sino');som('onda');
  const ondas=setInterval(()=>{som('onda');som(Math.random()<.5?'vento':'madeira')},2100);
  dlg.addEventListener('close',()=>{clearInterval(ondas);trilha(decidir?'mapa':'menu')});
  dlg.onclose=()=>dlg.remove();
  const fundo=new Image(),id='ilhas';
  fundo.src=`cenarios/${id}.webp`;
  const limite=setTimeout(falha,12000);
  function falha(){
    clearTimeout(limite);
    if(!dlg.open)return;
    dlg.innerHTML='<p>Não foi possível abrir a batalha.</p><button>Tentar de novo</button> <button>Voltar ao mapa</button>';
    dlg.querySelector('button').onclick=()=>{
      dlg.addEventListener('close',()=>arena(a,b,decidir,romper),{once:true});
      dlg.close();
    };
    dlg.lastChild.onclick=()=>dlg.close();
  }
  fundo.decode().then(()=>{
    clearTimeout(limite);
    if(!dlg.open||!dlg.querySelector('h2'))return;

    dlg.innerHTML='<div class="dupla"><b>'+FACCOES[a].nome+'</b> ⚓ <b>'+FACCOES[b].nome+'</b></div><canvas width="800" height="372"></canvas><strong></strong><button>ROLAR DADOS</button> <button>VOLTAR</button>';
    const c=dlg.querySelector('canvas').getContext('2d'),msg=dlg.querySelector('strong'),btn=dlg.querySelector('button');
    const escala=Math.min(2,(devicePixelRatio||1)*c.canvas.clientWidth/800);
    c.canvas.width=Math.round(800*escala);
    c.canvas.height=Math.round(372*escala);
    c.scale(c.canvas.width/800,c.canvas.height/372);
    const detalhe=Math.max(1,Math.ceil(1.5*escala));
    const barcos=[nau(a,detalhe),nau(b,detalhe)];
    const reduz=matchMedia('(prefers-reduced-motion: reduce)').matches||document.querySelector('#op-movimento').checked;
    let r,t0;
    msg.textContent=romper?'Romper bloqueio • 1 dado contra 1':'Três pares • empate favorece a defesa';
    dlg.lastChild.onclick=()=>dlg.close();
    btn.onclick=()=>{
      if(r)return dlg.close();
      r=decidir?decidir():combateNaval();
      if(!r)return dlg.close();
      t0=performance.now();
    som('dado');
      for(const [ms,id] of [[540,'balista'],[670,'flecha'],[810,'parar'],[1160,'agua'],[1480,r.afunda?'afundar':'madeira']])
        setTimeout(()=>{if(dlg.open)som(id)},reduz?ms*.32:ms);btn.disabled=true;dlg.lastChild.hidden=true;
    };
    const sea=c.createLinearGradient(0,174,0,372);
    sea.addColorStop(0,'#75afa9');sea.addColorStop(.48,'#226479');sea.addColorStop(1,'#122942');
    function onda(y,t){
      // Uma faixa contínua por onda, com espuma só nas cristas.
      c.beginPath();
      const espuma=new Path2D();
      let crista=false;
      for(let x=-4;x<=804;x+=4){
        const pulso=Math.sin(x*.055+t+y);
        const h=y+pulso*5+Math.sin(x*.018-t)*4;
        c.lineTo(x,h);
        if(pulso<-.6){
          if(crista)espuma.lineTo(x,h);else espuma.moveTo(x,h);
        }
        crista=pulso<-.6;
      }
      c.lineTo(804,380);c.lineTo(-4,380);
      c.fillStyle=sea;c.fill();
      c.strokeStyle='#478499';c.lineWidth=1.5;c.stroke();
      c.strokeStyle='#b3e4d9';c.stroke(espuma);
    }
    function frame(t){
      if(!dlg.open)return;
      const u=r?(t-t0)/(reduz?320:1000):0,w=reduz?0:t*.002;
      c.drawImage(fundo,0,0,800,450);
      for(let y=181;y<=268;y+=17)onda(y,w);
      for(let k=0;k<2;k++){
        const dir=k?-1:1,perde=r&&r.venceu===!!k,queda=perde&&r.afunda;
        const recuo=Math.min(1,Math.max(0,u-1.45-(perde?0:.45)));
        c.save();c.translate(400-dir*(202+(queda?0:recuo*(perde?367:74))),278+5*Math.sin(w*2+k*4)+(queda?recuo*260:0));
        c.scale(dir,1);c.rotate(.045*Math.sin(w*2+k*4)+(queda?recuo*.96:0));
        c.drawImage(barcos[k],-144,-199,288,216);c.restore();
        if(r){
          for(let i=0;i<r.a.length;i++){
            const x=400-dir*(160+45*i),win=(r.a[i]>r.d[i])===!k;
            c.fillStyle=u<.8||!win?'#321d24':k?'#ffcb4c':'#af2324';c.fillRect(x-19,10,38,38);
            c.fillStyle=k&&win&&u>=.8?'#241506':'white';c.font='bold 29px Georgia';
            c.fillText(u<.8?1+Math.floor(t/54+i+k)%6:(k?r.d:r.a)[i],x-8,39);
          }
          if(!reduz)for(let i=0;i<6;i++){
            const h=(u-.55-i*.058)*1.55;
            if(h<0||h>1)continue;
            c.fillStyle=i?'#ffe3ac':'#54220e';
            c.fillRect(400+dir*(h-.5)*300,219-i*4-245*h*(1-h),dir*(i?17:35),i?2:6);
          }
          if(perde&&u>1.2&&u<2.26)for(let j=0;j<(reduz?3:35);j++){
            const v=(u-1.2+j*.024)%1;
            c.fillStyle=j%2?'#edead5be':'#302b3899';
            c.beginPath();c.arc(400-188*dir+Math.sin(j)*v*94,250-v*133,3+v*15,0,7);c.fill();
          }
        }
      }
      for(let y=287;y<368;y+=21)onda(y,w);
      if(!reduz)for(let i=0;i<55;i++){
        const h=(t/830+i*.035)%1;
        c.fillStyle='#d4f9ee';c.fillRect(400+(i%2?1:-1)*(93-h*35),292-4*h*(1-h)*(u>1.2&&u<2?100:20)*Math.abs(Math.sin(i)),4,4);
      }
      if(u>1.4&&btn.disabled){
        msg.textContent=(r.venceu?'Vitória do ataque':'Vitória da defesa')+' • '+(r.romper&&!r.venceu?'Uma tropa perdida':r.afunda?'Navio afundado':'Navio recolhido');
        if(u>2.9){btn.disabled=false;btn.textContent=decidir?'VOLTAR AO MAPA':'CONCLUIR'}
      }
      requestAnimationFrame(frame);
    }
    frame(performance.now());
  }).catch(falha);
}
