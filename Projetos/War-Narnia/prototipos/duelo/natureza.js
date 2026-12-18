// A vegetação é desenhada uma única vez por espécie. Ramos distintos têm
// pontos de apoio fixos e respondem à mesma rajada em tempos diferentes.
const biomas={
  cair:['carvalho','campo',0xffeec3],
  bosque:['carvalho','samambaia',0xc2e4ae],
  beruna:['outono','campo',0xffb578],
  planicies:['florido','campo',0xfff8c6],
  lampiao:['pinheiro','geada',0xb2cdee],
  neve:['pinheiro','geada',0xffe9ed],
  ilhas:['palmeira','praia',0xacf4f3],
  tashbaan:['tamara','praia',0xffad54],
  cavernas:[null,'cristal',0xe9c2ac]
};

function textura(cena,tipo){
  const chave='flora-'+tipo;
  if(cena.textures.exists(chave))return chave;
  const atlas=cena.textures.createCanvas(chave,512,384),c=atlas.getContext();
  c.scale(2,2);
  let seed=5521;
  function sorte(){seed=seed*16807%2147483647;return seed/2147483647}
  function linha(x,y,a,b,l,cor){
    c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=cor;c.lineWidth=l;c.stroke();
  }
  function folha(x,y,angulo,l,r,cor,brilho){
    c.save();c.translate(x,y);c.rotate(angulo);
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(l*.46,-r*1.7,l,0);
    c.quadraticCurveTo(l*.52,r*1.4,0,0);c.fillStyle=cor;c.fill();
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(l*.46,-r*1.7,l,0);
    c.fillStyle=brilho;c.fill();c.restore();
  }
  function flor(x,y,r,cor){
    for(let j=0;j<5;j++)folha(x,y,j*1.257,r,r*.37,cor,'#fffae766');
    c.beginPath();c.arc(x,y,r*.27,0,7);c.fillStyle='#ffc449';c.fill();
  }
  if(tipo==='bruma'){
    c.translate(128,96);c.scale(1,.72);
    const grad=c.createRadialGradient(0,0,0,0,0,128);
    grad.addColorStop(0,'rgba(255,255,255,0.94)');grad.addColorStop(.55,'rgba(255,255,255,.38)');grad.addColorStop(1,'rgba(255,255,255,0)');
    c.fillStyle=grad;c.fillRect(-128,-130,256,260);
  }else if(['campo','praia','geada','samambaia','cristal'].includes(tipo)){
    const gelo=tipo==='geada',areia=tipo==='praia';
    for(let i=0;i<175;i++){
      const x=sorte()*220,h=(1-x/240)*(12+sorte()*78),a=-1.6+.8*sorte();
      if(tipo==='cristal'){
        if(i%6)continue;
        folha(x,194,a,h,h*.18,'#66362e',i%2?'#cc7439':'#ffb151');
        continue;
      }
      const cor=gelo?'#657192':areia?'#997039':i%2?'#365132':'#59722c';
      folha(x,194,a,h,1+sorte()*3,cor,gelo?'#eceffe':areia?'#edc778':'#a1ac49');
      if(tipo==='campo'&&i%8===0)flor(x+Math.cos(a)*h,194+Math.sin(a)*h,4+sorte()*5,i%3?'#fff5cf':'#af78ae');
      if(tipo==='samambaia'&&i%16===0){
        for(let j=1;j<11;j++)for(const d of [-1,1]){
          folha(x+Math.cos(a)*h*j/11,194+Math.sin(a)*h*j/11,a+d*.95,(12-j)*1.7,3,cor,'#88a34c');
        }
      }
    }
  }else if(tipo==='palmeira'||tipo==='tamara'){
    for(let i=0;i<52;i++){
      const x=i*4,y=50-i*.6+i*i*.031;
      linha(x,y,x+4,y-0.6+i*.062,5-i*.08,'#605126');
      for(const d of [-1,1]){
        const a=(d===1?1.4:-.65)+i*.011;
        folha(x,y,a,(61-i)*(1+sorte()*.65),5,tipo==='tamara'?'#534423':'#153f36',tipo==='tamara'?'#a17734':'#56854a');
      }
    }
  }else{
    const neve=tipo==='pinheiro',outono=tipo==='outono';
    function ramo(x,y,a,l,n){
      const u=x+Math.cos(a)*l,v=y+Math.sin(a)*l;
      linha(x,y,u,v,n*1.6+.8,'#382719');linha(x,y-1,u,v-1,n*.6,'#946839');
      if(n){
        ramo(u,v,a-.18+sorte()*.28,l*.73,n-1);
        ramo(u,v,a+(sorte()>.5?1:-1)*.65,l*.68,n-1);
      }
      if(n>2)return;
      for(let k=0;k<(neve?39:16);k++){
        const q=sorte(),xx=x+(u-x)*q,yy=y+(v-y)*q;
        const angle=a+(k%2?1:-1)*(.4+sorte()*1.2);
        if(neve)folha(xx,yy,angle,9+sorte()*17,2,'#24354c','#869fb9');
        else{
          folha(xx,yy,angle,7+sorte()*15,3+sorte()*5,outono?'#8b3918':'#27442a',
            outono?(k%3?'#cb6725':'#f3ad39'):(k%3?'#587628':'#9aa540'));
          if(tipo==='florido'&&k%3===0)flor(xx,yy,4+sorte()*3,k%2?'#e3a1ac':'#ffecd8');
        }
      }
      if(neve)for(let k=0;k<14;k++){
        const q=sorte();
        folha(x+(u-x)*q,y+(v-y)*q-4,a,11+sorte()*10,4+sorte()*5,'#b4c4df','#f2f6ff');
      }
    }
    ramo(-4,44,.23,73,4);ramo(-7,56,.78,48,3);
  }
  atlas.refresh();
  return chave;
}

export function natureza(cena){
  let atual;
  const camadas=[];
  function item(tipo,x,y,w,h,ox,oy,espelho,prof){
    const s=cena.add.image(x,y,textura(cena,tipo)).setOrigin(ox,oy).setFlipX(espelho).setDisplaySize(w,h).setDepth(prof);
    camadas.push(s);
    return s;
  }
  function montar(id){
    for(const s of camadas)s.destroy();
    camadas.length=0;atual=id;
    const [arvore,solo,cor]=biomas[id];
    for(const d of [1,-1]){
      const x=d===1?0:640;
      const forte=id==='bosque'||id==='lampiao'||id==='neve';
      if(arvore&&(forte||id==='ilhas'||d===(id==='planicies'?-1:1))){
        for(let j=0;j<2;j++){
          const w=(forte?169:142)-j*46-(d<0?18:0);
          const y=id==='lampiao'&&d===1 ? 12+j*19 : 71+j*40;
          const s=item(arvore,x,y,w,w*.75,d===1?0:1,.26,d<0,3);
          s.vento=d*(1+j*.38);s.fase=j*1.4+d;
        }
      }
      for(let j=0;j<3;j++){
        const w=148-j*24;
        const s=item(solo,x+d*j*34,364,w,w*.74,d===1?0:1,1,d<0,4);
        s.vento=d*(.75+j*.25);s.fase=d+j*1.3;
        if(solo==='cristal')s.vento=0;
      }
    }
    // A renderização Canvas não aplica tint a imagens. A névoa recebe a cor na textura.
    const chave='nevoa-'+cor;
    if(!cena.textures.exists('flora-'+chave)){
      const nuvem=cena.textures.createCanvas('flora-'+chave,512,384),ctx=nuvem.getContext();
      ctx.drawImage(cena.textures.get(textura(cena,'bruma')).getSourceImage(),0,0);
      ctx.globalCompositeOperation='source-in';ctx.fillStyle='#'+cor.toString(16).padStart(6,'0');ctx.fillRect(0,0,512,384);nuvem.refresh();
    }
    for(let i=0;i<5;i++){
      const s=item(chave,0,0,360,38+i*9,.5,.5,false,1);
      s.nuvem=i;
    }
  }
  return (id,t)=>{
    if(atual!==id)montar(id);
    const vento=1+.55*Math.sin(t*.63)+.26*Math.sin(t*1.15);
    for(const s of camadas){
      if(s.nuvem!==undefined){
        const i=s.nuvem,areia=id==='tashbaan';
        s.x=(i*213+t*(areia?38:8+i*2))%1060-210;
        s.y=(areia?243:id==='cavernas'?218:181)+i*11+7*Math.sin(t*.42+i);
        s.alpha=(areia?.33:id==='bosque'||id==='neve'?.29:.17)*(.86+.14*Math.cos(t+i));
      }else s.angle=s.vento*vento*(1.15*Math.sin(t*1.72+s.fase)+.4*Math.sin(t*3.3+s.fase));
    }
  };
}
