import { som, trilha } from './som.js';
import { FACCOES, combateNaval } from './partida.js';

const cache=new Map();
export function nau(id,escala=1,vento=0){
  const chave=[id,escala,vento].join(':');
  if(cache.has(chave))return cache.get(chave);
  const canvas=document.createElement('canvas');
  canvas.width=192*escala;canvas.height=144*escala;
  const c=canvas.getContext('2d'),ink='#100f15';
  c.scale(escala*3,escala*3);c.translate(31,26);
  c.lineJoin=c.lineCap='round';
  const [cor,bandeira,proa]={
    narnia:['#064932','#eaba48','M16 7L21 -2 26 -5 23 0 27 2 22 3 19 11'],
    feiticeira:['#d3f4ff','#5cace3','M16 7L23 -1 22 -5 26 -1 27 2 23 3 19 10'],
    telmarinos:['#bd2032','#251829','M16 7L20 0 26 -2 24 4 19 11'],
    calormanos:['#ffaf22','#62265a','M16 7L21 0 20 -5 24 -1 26 -5 25 2 19 11']
  }[id];
  function path(d,fill,stroke=ink,w=1.9){
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(p)}
  }
  c.fillStyle='#06131dbb';c.beginPath();c.ellipse(0,16,24,3.5,0,0,7);c.fill();
  path('M-24 13q7 4 15 2t13 0 18 -2M-16 19q5 -2 12 0t18 -1',null,'#a7e7ef',1.4);
  path('M-20 6L-2 -18 21 6',null,'#c09052',1);
  path('M-2 -24V9M-16 -15H11',null,'#f6cd81',1.35);
  const brisa=Math.sin(vento*Math.PI/6);c.save();c.transform(1,brisa*.1,0,1,0,brisa*.2);
  path('M-2 -23Q-8 -27 -18 -23L-13 -21 -17 -18Q-10 -21 -2 -18Z',bandeira,'#100f15',1.2);
  c.restore();
  path('M11 -13Q20 -6 19 3L13 2Q15 -5 11 -13Z',cor,'#e5c793',.9);
  path('M-15 -15Q-1 -17 10 -15Q15 -5 11 6Q-1 3 -16 6Q-11 -3 -15 -15Z',cor,'#0c101a',3);
  path('M-15 -15Q-1 -17 10 -15Q15 -5 11 6Q-1 3 -16 6Q-11 -3 -15 -15Z',null,'#ffe0a1',1.2);
  c.save();c.translate(-1,-5.5);
  if(id==='narnia'){
    path('M-2 -6L-5 -8 -4 -5 -7 -4 -8 -1 -6 0 -4 -1 -6 2 -3 1 -2 5 0 8 3 4 2 6 6 3 5 1 8 2 6 -2 7 -3 4 -4 5 -7 2 -6 0 -8Z','#ffd465',null);
    path('M-4 -4L1 -5 3 -3 2 0 0 2 -1 5 -4 0 -2 0 -2 -2 -5 -3Z','#834315',null);
    path('M-4 -3L-1 -2 -3 -2ZM-5 -1L-2 -1 -3 0 -5 0Z','#fff1a8',null);
  }else if(id==='feiticeira'){
    for(let j=0;j<6;j++){c.rotate(Math.PI/3);path('M0 0V-8M-2.4 -6L0 -4 2.4 -6',null,'#164b87',1.35)}
    path('M-2 0L0 -2 2 0 0 2Z','#fff','#164b87',.7);
  }else if(id==='telmarinos'){
    path('M-1 -2L-9 -7 -7 -2 -5 0 -7 0 -4 2 -2 2 -4 6 0 5 4 6 2 2 5 1 8 -1 6 -1 9 -7 2 -2 3 -5 1 -6 -2 -5 -3 -4 -1 -4Z','#181322','#ffd27c',.55);
  }else{
    for(let j=0;j<12;j++){c.rotate(Math.PI/6);path('M-1 -4L0 -8.5 1 -4Z','#642045',null)}
    c.beginPath();c.arc(0,0,3.7,0,7);c.fill();
  }
  c.restore();
  path('M-14 -14Q-10 -4 -14 5L-10 4Q-8 -4 -11 -14','#ffffff35',null,1.9);
  path(proa,'#daa04a','#100f15',1.9);
  path('M-24 1L-15 3 -13 7Q6 10 23 3L17 12 10 16H-13L-21 11Z','#52291f','#100f15',1.9);
  path('M-22 3L-16 5 -14 8Q4 11 21 5L18 9Q0 15 -19 9Z','#bc7141','#ffdc88',1.2);
  path('M-14 13Q0 16 14 12',null,'#dd974b',1);

  [-11,-5,1,7,13].forEach((x,j)=>{
    c.beginPath();c.arc(x,[10,10.7,10.9,10.3,9][j],1.65,0,7);
    c.fillStyle=cor;c.fill();c.strokeStyle='#ffda86';c.lineWidth=.7;c.stroke();
  });
  if(cache.size>=60)cache.delete(cache.keys().next().value);
  cache.set(chave,canvas);return canvas;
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
    const escala=Math.min(2,devicePixelRatio||1)*c.canvas.clientWidth/800;
    c.canvas.width=Math.round(800*escala);
    c.canvas.height=Math.round(372*escala);
    c.scale(c.canvas.width/800,c.canvas.height/372);
    const detalhe=Math.max(1,Math.ceil(1.5*escala));
    const barcos=[a,b];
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
      for(let j=0;j<90;j++){
        const x=(j*137+w*5)%810,y=188+(j*31)%82;
        c.fillStyle='rgba(234,255,249,'+(.18+.17*Math.sin(j*4+w*2))+')';
        c.fillRect(x,y+Math.sin(j+w)*2,5+j%12,1.5);
      }
      for(let k=0;k<2;k++){
        const dir=k?-1:1,perde=r&&r.venceu===!!k,queda=perde&&r.afunda;
        const recuo=Math.min(1,Math.max(0,u-1.45-(perde?0:.45)));
        c.save();c.translate(400-dir*(202+(queda?0:recuo*(perde?367:74))),278+5*Math.sin(w*2+k*4)+(queda?recuo*260:0));
        c.scale(dir,1);c.rotate(.045*Math.sin(w*2+k*4)+(queda?recuo*.96:0));
        c.drawImage(nau(barcos[k],detalhe,reduz?0:(Math.floor(t/80)+k*4)%12),-144,-199,288,216);c.restore();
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
