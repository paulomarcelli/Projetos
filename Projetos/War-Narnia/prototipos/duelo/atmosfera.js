// Camadas no espaço lógico de 640 × 360. O painel é rasterizado só quando os valores mudam.
export function painel(cena,lado){
  const chave='brasao-'+lado;
  const textura=cena.textures.createCanvas(chave,768,234);
  const x=lado==='ataque'?9:375;
  cena.add.image(x,6,chave).setOrigin(0).setScale(1/3).setDepth(40);
  const c=textura.getContext();
  c.scale(3,3);
  const ouro='#f5d493',claro='#fff4d9';
  function forma(d,fill,stroke,w=.8){
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p)}
  }
  function texto(s,x,y,tam,cor,max,alinhamento='left'){
    c.font='bold '+tam+'px Georgia,serif';c.textAlign=alinhamento;c.fillStyle=cor;
    c.fillText(s,x,y,max);
  }
  return {xAlmas:x+181,yAlmas:54,desenhar(nome,titulo,n,dados,almas,cor,escala){
    c.clearRect(0,0,256,78);
    const grad=c.createLinearGradient(0,0,0,75);
    grad.addColorStop(0,'#28303a');grad.addColorStop(.6,'#181a23');grad.addColorStop(1,'#10141c');
    const base='M9 4H244L253 13V60L244 69H13L3 59V12Z';
    c.shadowColor='#170f0b';c.shadowBlur=9;c.shadowOffsetY=6;
    forma(base,grad,ouro,1);c.shadowBlur=c.shadowOffsetY=0;
    forma('M9 7H243L250 14V59L243 66H14L6 58V13Z',null,'#987953',.45);
    forma('M53 40H242M115 45V62',null,'#a78a61',.5);
    const ataque=lado==='ataque';
    forma('M12 11Q29 15 46 11V35Q46 51 29 61Q12 51 12 35Z',ataque?'#933328':'#214f65',ouro,1);
    forma('M15 15Q29 18 43 15V35Q43 48 29 57Q15 48 15 35Z',null,cor,.9);
    c.save();c.translate(0,-3);
    if(ataque){
      for(const dir of [-1,1]){
        c.save();c.translate(29,34);c.scale(dir,1);
        forma('M-10 11L6 -10L11 -13L9 -7L-9 12Z',claro,'#55301d');
        forma('M-11 3L-3 10M-8 7L-12 13',null,ouro,2);c.restore();
      }
    }else{
      forma('M19 24L29 20L39 24V32Q39 41 29 47Q19 41 19 32Z',null,ouro,1.6);
      forma('M29 24L31 31L36 33L31 35L29 42L27 35L22 33L27 31Z',claro);
    }
    c.restore();
    texto(titulo,54,19,9*escala,ouro,186);
    texto(nome,53,35,13.2*escala,claro,187);
    forma('M12 45H46L49 53L46 62H12L9 53Z',ataque?'#75251d':'#133f55',ouro);
    texto(String(n),29,58,14*escala,claro,29,'center');
    texto(n===1?'exército':'exércitos',51,57,10*escala,claro,35);
    forma('M88 47H100V59H88Z',ouro);
    for(const [dx,dy] of [[91,50],[97,56],[94,53]]){c.fillStyle='#37251d';c.fillRect(dx-1,dy-1,2,2)}
    texto(String(dados),103,58,12*escala,ouro,10);
    texto('Almas '+almas+'/6',122,57,10*escala,'#c4eafb',54);
    for(let i=0;i<6;i++){
      c.save();c.translate(185+i*11,53);
      forma('M0 -6L4 0L0 6L-4 0Z',i<almas?'#66d6ec':'#2b3948',i<almas?'#defbff':'#8097a5');
      if(i<almas)forma('M0 -5V2L-3 0Z','#efffff');
      c.restore();
    }
    textura.refresh();
  }};
}

export function ambiente(g,id,t){
  g.clear();
  margens(g,id,t);
  tempoLocal(g,id,t);
  const sin=Math.sin,cos=Math.cos;
  const neve=id==='neve'||id==='lampiao',sub=id==='cavernas',mar=id==='cair'||id==='ilhas';
  // Halo do lampião, sol do deserto e fornalhas subterrâneas.
  function halo(x,y,r,cor){
    const luz=.84+.12*sin(t*4)+.04*sin(t*10);
    for(let i=1;i<=7;i++)g.fillStyle(cor,.065*luz).fillCircle(x,y,i*r*luz/7);
  }
  if(id==='lampiao')halo(63,95,39,0xffb23e);
  if(id==='tashbaan')halo(540,136,54,0xffcd70);
  if(sub){halo(70,185,60,0xff801b);halo(608,197,48,0xffb02e)}
  if(id==='bosque'){
    for(let i=0;i<4;i++){
      const x=330+i*41+8*sin(t*.6+i);
      g.fillStyle(0xfff3b3,.055+.03*sin(t+i)).fillTriangle(x,30,x-154,260,x-90,260);
    }
  }
  if(!neve&&!sub&&id!=='bosque'){
    for(let i=0;i<5;i++){
      const x=(t*23+343-i*17)%720-32,y=96+9*sin(t*.8+i*.3)+Math.abs(i-2)*7;
      const asa=4*sin(t*6-i);
      g.lineStyle(1.25,0x293646,.86).beginPath().moveTo(x-5,y-asa).lineTo(x-2,y-1).lineTo(x,y+1).lineTo(x+3,y-1).lineTo(x+6,y-asa).strokePath();
    }
  }
  if(mar||id==='beruna'){
    for(let i=0;i<28;i++){
      const brilho=Math.max(0,sin(t*2+i*31));
      const x=15+(i*173%(id==='beruna'?470:id==='cair'?214:585));
      g.fillStyle(0xfff4cd,.72*brilho).fillRect(x+sin(t+i)*5,(mar?205:241)+i*7%17,brilho*9,.9);
    }
  }
  const folhas=['bosque','planicies','beruna'].includes(id);
  const areia=id==='tashbaan';
  for(let i=0;i<(neve?72:folhas?21:32);i++){
    const k=1+i%3*.32;
    const x=(i*137+t*(areia?46:folhas?17:6)*k+20+12*sin(i+t))%680-20;
    const y=sub?305-(i*83+t*12*k)%223:areia?190+i*53%118+sin(i+t)*9:
      (i*67+t*(neve?22:folhas?11:4)*k)%340+7*sin(t*1.8+i);
    if(folhas&&i%2===0){
      g.fillStyle(i%4?0xc39432:0x737f30,.85).fillTriangle(x-3,y,x+2,y-2*cos(i+t*4),x+3,y+1);
    }else{
      const brilho=.45+.35*sin(t*2+i);
      if(sub||folhas)g.fillStyle(0xffbd47,.21*brilho).fillCircle(x,y,4*k);
      g.fillStyle(neve?0xffffff:0xffea98,neve?.84:brilho).fillCircle(x,y,k*(mar?.58:1));
    }
  }
}

// Faixas de arrebentação, correnteza e vegetação nas margens do palco.
function margens(g,id,t){
  const {sin,cos}=Math;
  const praia=id==='ilhas',costa=id==='cair',rio=id==='beruna',mata=id==='bosque';
  if(praia||costa||rio||mata){
    const inicio=mata?202:0, fim=praia?640:costa?219:mata?444:490;
    const base=praia?219:costa?224:mata?233:244;
    for(let j=0;j<5;j++){
      const fase=(t*.23+j*.2)%1;
      const brilho=sin(fase*Math.PI);
      const y=base+(fase-.5)*(praia?61:costa?35:15);
      for(let x=inicio;x<fim-12;x+=12){
        const a=x*.05+t+j*5;
        const yy=y+sin(a)*1.3+cos(a*.45)*2;
        const espuma=brilho*(.5+.46*sin(t*1.8+x*.117+j));
        g.lineStyle(1.3,0xf1fffb,espuma*.85).lineBetween(x,yy,x+11,yy+cos(a)*.7);
        g.lineStyle(2,0x17516b,espuma*.39).lineBetween(x,yy+2,x+10,yy+2);
      }
    }
  }
  if(id==='cavernas'){
    for(const x of [245,545])for(let i=0;i<8;i++){
      const y=172+((t*59+i*21)%54);
      g.lineStyle(1,0xd2f3ff,.32).lineBetween(x+i,y,x+i-2,y+11);
    }
  }
}

// Ciclos contínuos, sem trocas bruscas de luminosidade. A camada fica atrás dos lutadores.
function tempoLocal(g,id,t){
  const {sin,cos}=Math;
  const rajada=.5+.5*sin(t*.63);
  if(id==='beruna'||id==='ilhas'){
    // Chuva de sol intermitente no rio e pequenas pancadas tropicais.
    const rio=id==='beruna';
    const chuva=Math.max(0,sin(t*.32+(rio?.8:-1)));
    if(chuva>0){
      g.fillStyle(0x243d68,.16*chuva).fillRect(0,0,640,360);
      g.lineStyle(.8,0xe0f5ff,.6*chuva);
      for(let i=0;i<98;i++){
        const v=(i*.618+t*(.95+i%4*.09))%1;
        const x=(i*137+v*73+t*8)%700-30;
        const y=v*(271+i%81);
        if(v<.96)g.lineBetween(x,y,x+2,y+8+i%5);
        else g.lineBetween(x-2,y,x+2,y);
      }
    }
  }
  if(id==='neve'||id==='lampiao'){
    const forte=id==='neve';
    const vento=(forte?44:14)*(t-1.4*cos(.63*t));
    g.fillStyle(0xb3d8ef,rajada*(forte?.15:.04)).fillRect(0,0,640,360);
    for(let i=0;i<(forte?70:18);i++){
      const x=(720+vento*(1+i%3*.27)+i*149+9*sin(t+i))%700-30;
      const y=(i*57+t*(29+i%6*5))%364;
      g.fillStyle(0xfafcff,.75).fillCircle(x,y,.5+i%4*.44);
      if(forte&&i%2)g.lineStyle(1,0xf7fcff,.38).lineBetween(x,y,x-rajada*6,y-3);
    }
  }
  if(id==='tashbaan'){
    for(let i=0;i<32;i++){
      const x=(i*127+t*(55+i%6*13))%710-45;
      const y=248+i%9*11+sin(t*2+i)*5;
      g.lineStyle(1,0xffecaa,.46*rajada).lineBetween(x,y,x+8+i%7*3,y-1);
    }
  }
  if(id==='cavernas'){
    for(let i=0;i<34;i++){
      const v=(t*.36+i*.47)%1;
      const x=(i%2?605:50)+sin(t*2+i)*13+cos(i*7)*26;
      g.fillStyle(0xff862a,.28*(1-v)).fillCircle(x,212-109*v,4);
      g.fillStyle(0xffdf73,1-v).fillCircle(x,212-109*v,1.4);
    }
  }
  if(id==='planicies'||id==='bosque'){
    for(let i=0;i<4;i++){
      const fase=t*.58+i*1.63;
      const x=320+263*cos(fase)+10*sin(5*fase),y=207+42*sin(fase*2)+8*cos(t*3+i);
      const asa=1.1+3.8*Math.abs(sin(t*8+i));
      for(const d of [-1,1]){
        g.fillStyle(0x38251b,.9).fillTriangle(x,y,x+d*asa,y-5,x+d*asa*.65,y+3);
        g.fillStyle(i%2?0xffb538:0xfef4db,1).fillTriangle(x,y,x+d*asa*.84,y-4,x+d*asa*.57,y+2);
      }
    }
  }
}
