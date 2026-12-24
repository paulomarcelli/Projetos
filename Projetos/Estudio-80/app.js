{
const $=i=>document.getElementById(i),cv=$('c'),vid=$('v')
const ESTILOS=[['vhs','Fita VHS','Desbotado e quente'],['tubo','TV de tubo','Neon, preto fundo'],['polaroid','Polaroid','Inverno creme e rosa'],['noite','Noite azul','Flash e violeta']]
const VS=`#version 300 es
in vec2 p;out vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`
// Brilho: separa as luzes e desfoca em 1/4 do tamanho.
const FB=`#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D T;uniform vec2 d;uniform float corte;
void main(){vec3 s=vec3(0.);float w=0.;for(int i=-8;i<=8;i+=2){float g=exp(-float(i*i)/28.);vec3 c=texture(T,uv+d*float(i)).rgb;if(corte>=0.)c=max(c-corte,0.)/(1.-corte);s+=c*g;w+=g;}o=vec4(s/w,1.);}`
const FS=`#version 300 es
precision highp float;in vec2 uv;out vec4 o;
uniform sampler2D T,B,D,G;uniform vec2 R;uniform int E;uniform float t,forca,sem,gente,expo,fundo;uniform vec2 foco;
const vec3 Y=vec3(.299,.587,.114);
#define C(r,g,b) (vec3(r,g,b)/255.)
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float lin2(float y){return floor(y*.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y)-.5;}
vec3 rampa(float x,vec3 a,vec3 b,vec3 c,vec3 d,vec3 e,vec3 q){return x<q.x?mix(a,b,x/q.x):x<q.y?mix(b,c,(x-q.x)/(q.y-q.x)):x<q.z?mix(c,d,(x-q.y)/(q.z-q.y)):mix(d,e,clamp((x-q.z)/(1.-q.z),0.,1.));}
float quem=0.;
vec3 cor(vec3 c){
 float y=dot(c,Y);vec3 k=c-y;float m=(c.r-c.b)/(max(c.r,max(c.g,c.b))+.04);
 if(E==0)return rampa(pow(y,.92),C(48,37,41),C(94,75,70),C(142,124,126),C(186,173,173),C(226,221,214),vec3(.2,.46,.72))+k*vec3(.80,.74,.78);
 if(E==1){float z=clamp(pow(y,1.18)*1.12,0.,1.);
  return rampa(z,C(15,13,10),C(40,35,41),C(104,98,110),C(166,162,175),C(202,202,217),vec3(.09,.34,.7))+k*1.4*clamp(z/(y+.03),.3,1.);}
 if(E==2){float z=pow(y,.68),s=smoothstep(.14,.36,m)*smoothstep(.12,.3,y);
  vec3 a=rampa(z,C(6,20,12),C(16,43,45),C(84,96,126),C(168,158,172),C(233,212,203),vec3(.2,.4,.6))+k*.6;
  a=mix(a,rampa(z,C(6,20,12),C(16,43,45),C(84,96,126),C(224,206,206),C(233,212,203),vec3(.2,.4,.8))+k*.6,step(.6,z)*.5);
  return mix(a,rampa(z,C(34,24,22),C(112,78,72),C(204,164,148),C(232,204,188),C(234,212,196),vec3(.3,.6,.85))+k*.38,s*.85);}
 float z=clamp(pow(y,.8)*1.08,0.,1.),s=smoothstep(mix(.19,.09,quem),mix(.38,.27,quem),m)*smoothstep(.12,.3,y); // na pessoa, a pele clara continua quente
 vec3 a=rampa(z,C(42,42,92),C(70,82,153),C(132,146,198),C(190,212,234),C(210,238,243),vec3(.27,.58,.78))+k*.35;
 return mix(a,rampa(z,C(54,46,62),C(118,92,90),C(202,170,150),C(240,220,202),C(246,238,222),vec3(.3,.6,.85))+k*.28,s*.8);
}
vec2 base(){return uv;}
// Recorte da pessoa: a máscara é pequena, então cada ponto da foto grande usa a relação local entre luz e recorte (filtro guiado).
float pessoa(vec2 u){vec4 g=texture(G,u);float m=g.r*dot(texture(T,u).rgb,Y)+g.g;return smoothstep(.34,.95,clamp(m,g.b-.35,g.b+.35));}
float sombraDe(vec2 u,float asp){float s=0.;for(int i=0;i<10;i++){float a=float(i)*2.4,r=.004+.0032*float(i);s+=texture(G,u+vec2(cos(a)/max(asp,1.),sin(a)*min(asp,1.))*r).b;}return s/10.;}
void main(){
 vec2 uv=base();vec3 or=texture(T,uv).rgb;float vidro=1.;
 if(E==1){ // vidro curvo da TV: as bordas dobram e os cantos somem
  vec2 q=uv*2.-1.;q*=1.+q.yx*q.yx*vec2(.030,.042);uv=q*.5+.5;
  vec2 b=(abs(q)-1.)*R/min(R.x,R.y)+.09;vidro=1.-smoothstep(-.012,.004,length(max(b,0.))-.09);}
 vec2 px=1./R;float s=min(R.x,R.y)/576.,f=floor(t*30.);vec2 g=uv*R/s;vec3 c=or;float asp=R.x/R.y;vec2 df=(uv-foco)*(asp>1.?vec2(asp,1.):vec2(1.,1./asp));float perto=length(df),lampejo=0.,M=0.,sb=0.,volume=0.,noite=0.,larga=0.;
 if(E>1&&gente>0.){M=pessoa(uv);sb=sombraDe(uv+vec2(-.022/max(asp,1.),.030*min(asp,1.)),asp)*(1.-M);}
 {
  vec2 u=uv;float lin=floor(g.y);
  if(E==0)u.x+=((h(vec2(lin*.5,f))-.5)*.12+n(vec2(g.y*.03,t*3.))*.8)*s*px.x;
  if(E==0){ // fita gasta: ondas irregulares e a faixa torta na borda de baixo
   float a=floor(t*1.7)+sem*91.,y0=fract(h(vec2(a,17.))+t*.11),on=step(.55,h(vec2(a,29.)));
   u.x+=on*3.2*s*px.x*exp(-pow((uv.y-y0)/.035,2.))*(.6+.8*n(vec2(g.y*.22,f)));
   float cab=1.-smoothstep(.010,.020,uv.y);u.x+=cab*(9.+7.*n(vec2(lin*.9,f)))*s*px.x;}
  if(E<2){ // vídeo analógico: luz nítida com halo, cor borrada para o lado
   vec3 m=vec3(0.),q=vec3(0.);float cr=E==0?2.2:1.2;
   for(int i=-4;i<=4;i++){float a=float(i);if((i&1)==0)m+=texture(T,u+vec2(a*.9*s*px.x,0.)).rgb;q+=texture(T,u+vec2((a*2.1-cr)*s*px.x,0.)).rgb;}
   m/=5.;q/=9.;
   vec3 c0=(texture(T,u).rgb*2.+texture(T,u+vec2(s*.8*px.x,0.)).rgb+texture(T,u-vec2(s*.8*px.x,0.)).rgb+texture(T,u+vec2(0.,s*.7*px.y)).rgb+texture(T,u-vec2(0.,s*.7*px.y)).rgb)/6.;
   float y=dot(c0,Y);y+=(y-dot(m,Y))*(E==0?.32:.35);
   c=mix(or,y+(q-dot(q,Y)),1.);
   if(E==1){float d=1.5*s*px.x;c.r+=dot(texture(T,u-vec2(d,0.)).rgb,Y)-dot(c0,Y);c.b+=dot(texture(T,u+vec2(d,0.)).rgb,Y)-dot(c0,Y);}
  }else{vec3 a=vec3(0.);for(int i=0;i<8;i++){float z=float(i)*.785;a+=texture(T,uv+vec2(cos(z),sin(z))*px*s*(E==2?1.1:1.4)).rgb;}c=mix(or,a/8.,.65*(1.-.5*M*gente));}
 }
 c=pow(max(c,0.),vec3(expo));
 if(E==3){ // flash da câmera: clareia o assunto e deixa o fundo cair para o azul
  lampejo=exp(-pow(length(df*vec2(1.,.72))/.56,2.))*(1.+.10*n(uv*3.));
  float tp=(or.r-or.b)/(or.r+.04),pele=smoothstep(.14,.28,tp)*(1.-smoothstep(.62,.75,tp))*step(or.g,or.r)*step(or.b,or.g)*smoothstep(.22,.42,dot(or,Y)); // tom de pele que escapou do recorte não fica no escuro
  larga=texture(G,uv).a;pele*=mix(1.,smoothstep(.04,.30,larga),gente);quem=M*gente; // longe de gente, madeira e pedra não contam como pele
  volume=smoothstep(.35,.95,1.-(1.-larga)*1.15); // a luz do flash cai perto do contorno do corpo, em vez de parar de repente
  float luz=mix(.60,.80,volume)+.20*lampejo;
  noite=gente*(1.-max(M,pele*.7));
  lampejo=mix(lampejo,mix(mix(.42*larga*larga,.55,pele*.8),luz,M),gente);
  float ex=mix(mix(.55,1.10,lampejo),mix(fundo,.98,smoothstep(0.,.85,lampejo)),gente)*(1.-.30*sb*gente);c*=ex;
  float jo=mix(.68,.56,gente);c=min(c,jo+(c-jo)*.42);
  float y=dot(c,Y);c=mix(c,vec3(y),.55*(1.-lampejo));}
 if(E==2)c*=mix(1.,mix(.86,1.05,M)*(1.-.30*sb),gente);
 c=clamp(c,0.,1.);c=cor(c);
 if(E==3){float y=dot(c,Y);c=mix(c,y*vec3(.74,.84,1.42)+vec3(.0,.01,.07),.62*(1.-lampejo));y=dot(c,Y);vec3 az=y*vec3(.64,.76,1.50)+vec3(.01,.01,.09);c=mix(c,az*mix(.62,1.04,smoothstep(.10,.50,y)),noite*(1.-.55*larga));}
 if(E==0){float y=dot(c,Y);c=mix(c,y+(c-y)*.80,1.)+vec3(.012,-.004,.006);}
 {
  vec3 b=texture(B,uv).rgb*min(1.,1.5/expo-.5);
  vec3 tb=E==0?vec3(.20,.15,.15):E==1?vec3(.62,.36,.58):E==2?vec3(.30,.26,.26):vec3(.22,.29,.36);
  c=1.-(1.-clamp(c,0.,1.))*(1.-clamp(b*tb,0.,.9));
  vec2 ps=vec2(f*17.3,f*9.7);float gr=n(g*1.05+ps)+.6*n(g*.45-ps);vec3 gc=vec3(n(g*.3+ps),n(g*.3+ps+40.),n(g*.3+ps+80.));
  if(E==0){c+=gr*.016+gc*.012;
   c+=(n(vec2(g.x*.018+f*3.1,g.y*.42+f*7.7))*vec3(.030,-.012,.026)+n(uv*1.7+sem*23.)*vec3(.030,.0,-.026)); // cor instável da fita
   float cb=1.-smoothstep(.010,.020,uv.y);c=mix(c,c*.72+.30*step(.62,h(vec2(floor(g.x/3.),floor(g.y)+f))),cb*.42);
   {float a=f*.37+sem*53.;if(h(vec2(a,3.))>.45){vec2 q=vec2(h(vec2(a,7.)),h(vec2(a,11.)));q.y=q.y<.5?q.y*.3:.7+q.y*.28;float dx=(uv.x-q.x)*R.x/s;c+=.5*step(abs(g.y-q.y*R.y/s),1.)*smoothstep(0.,3.,dx)*(1.-smoothstep(6.,26.,dx));}}}
  if(E==1){c*=1.-.2*cos(g.y*6.2832/2.133);c*=1.-.018*cos(g.x*6.2832/4.);c+=gr*.03+gc*.02;
   float y0=h(vec2(floor(f/5.),21.));if(h(vec2(floor(f/5.),5.))>.86)c+=.45*step(abs(uv.y-y0)*R.y/s,1.)*step(.25,h(vec2(floor(g.x/9.),f)));
   vec2 q=uv-.5;c*=1.-smoothstep(.3,.85,length(q))*.40;
   c+=vec3(.030,.034,.045)*smoothstep(.55,.0,length((uv-vec2(.24,.90))*vec2(1.,1.9)));c*=vidro;}
  if(E==2){c=1.-(1.-c)*(1.-clamp((uv.y-.55)/.45,0.,1.)*vec3(.03,.06,.08));c+=clamp((.4-uv.y)/.4,0.,1.)*vec3(.016,.006,-.004);
   vec2 q=(uv-.5)*vec2(1.1,1.);c*=1.-smoothstep(.45,.85,length(q))*.16;c+=gr*.016;
   // química do filme: manchas largas, borda mais lavada de um lado e pontos de poeira, diferentes em cada arquivo
   vec2 z=uv*vec2(asp,1.)*1.5+sem*37.;float m1=n(z)+.5*n(z*2.3+5.),m2=n(z*.8+11.),livre=mix(.35+.65*smoothstep(.12,.42,perto),1.-.75*M,gente),y=dot(c,Y);
   c*=1.+m1*.19*livre;c+=m2*vec3(.075,.010,-.070)*livre*(.4+.6*y);
   float ld=sem<.5?uv.x:1.-uv.x,al=sem*2.-floor(sem*2.)<.5?uv.y:1.-uv.y,bo=exp(-ld*7.)*(.55+.9*n(vec2(uv.y*3.,sem*19.)))+.7*exp(-al*10.)*(.6+.8*n(vec2(uv.x*3.,sem*29.)));
   c=1.-(1.-clamp(c,0.,1.))*(1.-clamp(bo,0.,1.)*vec3(.27,.17,.09));
   vec2 cp=floor(g/58.);float q1=h(cp+sem*71.);if(q1>.955){vec2 z1=(cp+vec2(h(cp+sem+1.),h(cp+sem+2.)))*58.;c+=.28*smoothstep(1.2,.3,length((g-z1)*vec2(1.,.55+q1*.4)))*smoothstep(.10,.2,perto);}}
  if(E==3){float v=exp(-pow((uv.y+.02)/.13,2.))*(.55+.45*cos(uv.x*3.4+.5*sin(t*.7)));c=1.-(1.-c)*(1.-v*vec3(.42,.10,.40)*(.72+.1*sin(t*1.3)));c+=gr*.016;
   vec2 ce=floor(g/46.);float q=h(ce+floor(f/2.)*3.1);if(q>.80){vec2 z=(ce+vec2(h(ce+1.),h(ce+2.)))*46.;float ra=mix(.9,2.3,h(ce+5.));c+=vec3(.34,.38,.46)*(.45+.55*h(ce+9.))*smoothstep(ra,ra*.25,length(g-z))*smoothstep(.10,.22,perto);}}
 }
 vec4 dt=texture(D,uv);if(E>1)c=clamp(c,0.,1.)*(1.-dt.a)+dt.rgb;
 o=vec4(mix(or,clamp(c,0.,1.),forca),1.);
}`
const gl=cv.getContext('webgl2',{preserveDrawingBuffer:true,antialias:false})
let P,PB,tex,texD,texG,carimbo='',alvo=[],est=0,fonte=null,tipo='foto',nome='exemplo',w=0,hh=0,quatro=false,original=false,gravando=false,audio=null,pronto=null,arquivo=null
const aviso=t=>$('aviso').textContent=t
if(!gl)aviso('Este navegador não abriu o editor de imagem (WebGL 2). Tente no Chrome atualizado.')
function programa(fs){const p=gl.createProgram();for(const [k,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,fs]]){const x=gl.createShader(k);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));gl.attachShader(p,x)}
 gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n)}return {p,u}}
function textura(){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const [k,v] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t}
if(gl){P=programa(FS);PB=programa(FB);tex=textura();texD=textura();texG=textura();gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true)}
const corte=document.createElement('canvas'),cc=corte.getContext('2d')
// Ajusta o tamanho de trabalho; em 4:3 corta o centro. A prévia usa uma versão menor; "cheio" é o tamanho de salvar.
function medir(cheio=false){
 const W=fonte.videoWidth||fonte.width,H=fonte.videoHeight||fonte.height;let cw=W,ch=H
 if(quatro){if(W/H>4/3)cw=H*4/3;else ch=W*3/4}
 const lim=cheio!==true?(cheio==='leve'?1280:innerWidth<760?960:1280):tipo==='video'?(vid.duration>90?1280:1920):Math.min(4096,gl.getParameter(gl.MAX_TEXTURE_SIZE)),k=Math.min(1,lim/Math.max(cw,ch))
 w=Math.round(cw*k/2)*2;hh=Math.round(ch*k/2)*2;corte.width=w;corte.height=hh;corte.r=[(W-cw)/2,(H-ch)/2,cw,ch];corte.todo=!quatro&&Math.max(cw,ch)<=2.2*Math.max(w,hh);cv.width=w;cv.height=hh
 alvo.forEach(a=>{gl.deleteTexture(a.t);gl.deleteFramebuffer(a.f)})
 alvo=[0,1].map(()=>{const t=textura(),f=gl.createFramebuffer(),x=Math.max(1,w>>2),y=Math.max(1,hh>>2);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,x,y,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return {t,f,x,y}})
}
// Data: na VHS e na TV entra na imagem antes do efeito; na Polaroid e na Noite azul é gravada por cima, como nas câmeras de filme.
const MES=['JAN','FEV','MAR','ABR','MAI','JUN','JUL','AGO','SET','OUT','NOV','DEZ'],SEG={0:63,1:6,2:91,3:79,4:102,5:109,6:125,7:7,8:127,9:111}
const dcv=document.createElement('canvas'),dg=dcv.getContext('2d')
const partes=()=>$('data').getAttribute('aria-pressed')==='true'&&/^\d{4}-\d\d-\d\d$/.test($('dia').value)?$('dia').value.split('-'):null
function filmadora(){const p=partes();if(!p)return;const m=Math.min(w,hh),t=m*.085;cc.font=`${t}px VT323,monospace`;cc.textAlign='right';cc.lineJoin='round';const x=w-m*.06,y=hh-m*.075,s=`${+p[2]} ${MES[p[1]-1]} ${p[0]}`;cc.strokeStyle='#000c';cc.lineWidth=t*.13;cc.strokeText(s,x,y);cc.fillStyle='#fff';cc.fillText(s,x,y)}
function filme(){
 const p=partes(),k=p?p+'|'+w+'|'+hh:'';gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,texD)
 if(k===carimbo&&filme.ok)return;carimbo=k;filme.ok=true;dcv.width=p?w:1;dcv.height=p?hh:1
 if(p){const m=Math.min(w,hh),a=m*.05,l=a*.52,e=a*.13,inc=.1,txt=`'${p[0].slice(2)} ${String(+p[1]).padStart(2)} ${String(+p[2]).padStart(2)}`
  const tr=new Path2D();let x=w-m*.065-[...txt].reduce((n,c)=>n+(c==="'"?l*.5:c===' '?l*.75:l*1.45),0);const y=hh-m*.065
  const L=(x1,y1,x2,y2)=>{const q=(u,v)=>[x+u*l-(v-1)*a*inc,y-a+v*a];tr.moveTo(...q(x1,y1));tr.lineTo(...q(x2,y2))}
  for(const c of txt){if(c==="'"){L(.2,.02,.05,.2);x+=l*.5;continue}if(c===' '){x+=l*.75;continue}
   const b=SEG[c],g=.06;[[g,0,1-g,0],[1,g,1,.5-g],[1,.5+g,1,1-g],[g,1,1-g,1],[0,.5+g,0,1-g],[0,g,0,.5-g],[g,.5,1-g,.5]].forEach((q,i)=>{if(b>>i&1)L(...q)});x+=l*1.45}
  dg.lineCap='round';dg.shadowColor='#ff4a00';dg.strokeStyle='#ff6a1e';dg.lineWidth=e;dg.shadowBlur=a*.35;dg.stroke(tr);dg.shadowBlur=a*.12;dg.strokeStyle='#ffab4d';dg.lineWidth=e*.55;dg.stroke(tr)}
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,dcv);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
}
// Onde o flash aponta: média dos tons de pele mais centrais (não reconhece ninguém); sem pele, fica perto do centro.
let semente=.31,foco=[.5,.45],expo=1
function focar(px){
 // Foto estourada escurece e foto muito escura abre um pouco, antes do efeito; no meio, nada muda.
 const md=px.reduce((s,[r,g,b])=>s+.299*r+.587*g+.114*b,0)/px.length/255;expo=md>.5?1+Math.min(.9,(md-.5)*3.2):md<.16?1-Math.min(.28,(.16-md)*2.6):1
 let X=0,Y=0,S=0;px.forEach(([r,g,b],i)=>{i%=2304;const x=(i%48+.5)/48,y=(Math.floor(i/48)+.5)/48,k=r-b,p=r>60&&r>g&&g>b&&k>.14*r&&k<.68*r&&(r-g)<.45*r&&(r-g)>.08*r?1:0,v=p*Math.exp(-((x-.5)**2+(y-.42)**2)/.17);X+=v*x;Y+=v*y;S+=v})
 const c=Math.min(1,S/(px.length*.03)),lim=(v,a,b)=>Math.min(b,Math.max(a,v));foco=S?[lim(.5+(X/S-.5)*1.15*c,.16,.84),lim(.45+(Y/S-.45)*c,.28,.62)]:[.5,.45]
 let h=7;for(let i=0;i<px.length;i+=37)h=(h*31+px[i][0]+px[i][1]*3+px[i][2]*7)%99991;return h/99991}
function focoTela(){const W=fonte.videoWidth||fonte.displayWidth||fonte.width,H=fonte.videoHeight||fonte.displayHeight||fonte.height,[x,y,a,b]=corte.r;return [(foco[0]*W-x)/a,1-(foco[1]*H-y)/b]}
// Recorte de pessoa, no próprio aparelho: separa quem aparece do fundo para o flash e a sombra. Não reconhece ninguém.
const LADO=256,gcv=document.createElement('canvas'),gg=gcv.getContext('2d',{willReadFrequently:true}),gm=new Float32Array(LADO*LADO),gt=new Float32Array(LADO*LADO*4),gl8=new Float32Array(LADO*LADO);gcv.width=gcv.height=LADO
let ia=null,iaVem=null,gente=0,duvida=0,fundo=.4,marca='',ultimoT=-9,trocas=0
const carregarIA=()=>iaVem??=(async()=>{try{
 const u=n=>new URL('ia/'+n,document.baseURI).href,m=await import(u('visao.js'))
 ia=await m.ImageSegmenter.createFromOptions({wasmLoaderPath:u('vision_wasm_internal.js'),wasmBinaryPath:u('vision_wasm_internal.wasm')},{baseOptions:{modelAssetPath:u('selfie_segmenter.tflite'),delegate:'CPU'},runningMode:'IMAGE',outputConfidenceMasks:true,outputCategoryMask:false})
 return true}catch(e){console.info('Recorte de pessoa indisponível:',e?.message||e);return false}})()
// Uma olhada da IA em um pedaço da imagem (x, y, largura e altura de 0 a 1), esticado ou na proporção certa.
function olhar(x,y,a,b,proporcao){
 const [X,Y,W,H]=corte.r,sw=W*a,sh=H*b,k=LADO/Math.max(sw,sh),dw=proporcao?sw*k:LADO,dh=proporcao?sh*k:LADO,ox=(LADO-dw)/2,oy=(LADO-dh)/2
 gg.fillStyle='#000';gg.fillRect(0,0,LADO,LADO);gg.drawImage(fonte,X+W*x,Y+H*y,sw,sh,ox,oy,dw,dh)
 const r=ia.segment(gcv),v=r.confidenceMasks[0].getAsFloat32Array(),inteiro=!proporcao&&a===1&&b===1,m=inteiro?v.slice():new Float32Array(LADO*LADO);r.close();let s=0,du=0
 for(const q of v){s+=q>.5;du+=q>.15&&q<.85}
 if(!inteiro)for(let j=0;j<LADO;j++){const fy=oy+((j+.5)/LADO-y)/b*dh-.5;if(fy<oy-.5||fy>oy+dh-.5)continue
  for(let i=0;i<LADO;i++){const fx=ox+((i+.5)/LADO-x)/a*dw-.5;if(fx<ox-.5||fx>ox+dw-.5)continue
   const x0=Math.min(254,Math.max(0,Math.floor(fx))),y0=Math.min(254,Math.max(0,Math.floor(fy))),p=Math.min(1,Math.max(0,fx-x0)),q=Math.min(1,Math.max(0,fy-y0)),o=y0*LADO+x0
   m[j*LADO+i]=(v[o]*(1-p)+v[o+1]*p)*(1-q)+(v[o+LADO]*(1-p)+v[o+LADO+1]*p)*q}}
 return {m,s,d:du/(s+1)}
}
// Região onde a primeira olhada viu gente, com folga: serve para foto pequena no meio de uma captura de tela.
function ondeHaGente(m,corte=.4){const cx=new Uint32Array(LADO),cy=new Uint32Array(LADO);let n=0;m.forEach((v,i)=>{if(v>corte){n++;cx[i%LADO]++;cy[i/LADO|0]++}});if(n<200)return null
 const lim=c=>{let s=0,a=0,b=LADO-1;for(let i=0;i<LADO;i++){s+=c[i];if(s<n*.03)a=i+1;if(s<n*.97)b=i+1}const f=(b-a)*.2;return [Math.max(0,a-f)/LADO,Math.min(LADO,b+f)/LADO]},[x0,x1]=lim(cx),[y0,y1]=lim(cy);return [x0,y0,x1-x0,y1-y0]}
const contar=m=>{let n=0;for(const v of m)n+=v>.5;return n}
// Fecha o quadro aos poucos até a dúvida cair, sem aceitar um recorte que perca gente já encontrada.
function aproximar(r){
 const visto=contar(r.m);let atual=r
 for(let v=0;v<3&&atual.d>.12;v++){let melhor=atual
  for(const c of [.4,.75]){const z=ondeHaGente(atual.m,c);if(!z||z[2]*z[3]>.9)continue
   for(const pr of [false,true]){const q=olhar(...z,pr);if(q.d<melhor.d*.95&&contar(q.m)>=visto*.75)melhor=q}}
  if(melhor===atual)break;atual=melhor}
 return atual}
// Média em janela quadrada de raio r, em duas passadas.
function media(e,r){const n=LADO,a=new Float32Array(n*n),o=new Float32Array(n*n)
 for(let p=0;p<2;p++){const x=p?a:e,y=p?o:a,D=p?n:1,L=p?1:n
  for(let l=0;l<n;l++){const b=l*L;let s=0,q=0;for(let i=0;i<=r;i++){s+=x[b+i*D];q++}
   for(let i=0;i<n;i++){y[b+i*D]=s/q;const d=i+r+1,f=i-r;if(d<n){s+=x[b+d*D];q++}if(f>=0){s-=x[b+f*D];q--}}}}
 return o}
// Filtro guiado (He, Sun e Tang, 2010): a borda do recorte passa a seguir cabelo, pele e tecido da foto.
function guiar(m){const n=LADO*LADO,[X,Y,W,H]=corte.r;gg.drawImage(fonte,X,Y,W,H,0,0,LADO,LADO);const d=gg.getImageData(0,0,LADO,LADO).data,I=gl8,II=new Float32Array(n),IP=new Float32Array(n)
 let q=0,z=0;for(let i=0;i<n;i++){const v=(.299*d[i*4]+.587*d[i*4+1]+.114*d[i*4+2])/255;I[i]=v;II[i]=v*v;IP[i]=v*m[i];if(m[i]<.3){q+=v;z++}}
 const r=5,mi=media(I,r),mp=media(m,r),ii=media(II,r),ip=media(IP,r),a=new Float32Array(n),b=new Float32Array(n)
 for(let i=0;i<n;i++){a[i]=(ip[i]-mi[i]*mp[i])/(ii[i]-mi[i]*mi[i]+.0025);b[i]=mp[i]-a[i]*mi[i]}
 const A=media(a,2),B=media(b,2),V=media(media(m,9),9);for(let i=0;i<n;i++){gt[i*4]=A[i];gt[i*4+1]=B[i];gt[i*4+2]=m[i];gt[i*4+3]=V[i]}
 return z?q/z:.4}
let modo=false
function recortar(tempo){
 if(!ia||est<2)return
 const video=tipo==='video',k=trocas+'|'+corte.r.map(Math.round)+'|'+(video?tempo:'');if(k===marca)return
 const seguido=video&&tempo>=ultimoT&&tempo-ultimoT<.25;if(seguido&&!gravando&&tempo-ultimoT<.06)return // na prévia, um quadro sim, outro não
 marca=k;ultimoT=tempo
 try{let r=olhar(0,0,1,1,seguido&&modo),s=0
  if(!seguido){modo=false;if(r.d>.2){const p=olhar(0,0,1,1,true);if(p.d<r.d){r=p;modo=true}
   if(!video&&r.d>.2)r=aproximar(r)}}
  const m=r.m;for(let i=0;i<gm.length;i++){gm[i]=seguido?gm[i]*.35+m[i]*.65:m[i];s+=gm[i]>.5}
  duvida=r.d // recorte incerto (cena tremida, gente cortada): volta ao flash redondo
  const q=Math.min(1,Math.max(0,(s/gm.length-.012)/.02))*Math.min(1,Math.max(0,(.34-duvida)/.12));gente=seguido?gente*.8+q*.2:q
  const claro=guiar(gm),alvoF=Math.min(.62,Math.max(.26,.17/Math.max(claro,.05)));fundo=seguido?fundo*.9+alvoF*.1:alvoF // quanto mais claro o fundo, mais ele escurece
  gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,texG);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,LADO,LADO,0,gl.RGBA,gl.FLOAT,gt)
 }catch(e){console.info('Recorte falhou:',e?.message||e);ia=null;gente=0}
}
function desenhar(tempo=0,forca=original?0:1){
 if(!gl||!fonte)return
 // vídeo sem corte nem data vai direto para a placa de vídeo, sem passar por outro canvas
 const data=est<2&&!original&&partes(),direto=tipo==='video'&&corte.todo&&!data
 if(!direto)cc.drawImage(fonte,...corte.r,0,0,w,hh)
 if(!original)recortar(tempo)
 if(data)filmadora()
 else if(est>1)filme()
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,direto?fonte:corte)
 const s=Math.min(w,hh)/576
 gl.useProgram(PB.p);gl.uniform1i(PB.u.T,0)
 for(let i=0;i<4;i++){const a=alvo[i%2],r=(i<2?1.1:2.6)*s;gl.bindFramebuffer(gl.FRAMEBUFFER,a.f);gl.viewport(0,0,a.x,a.y);gl.bindTexture(gl.TEXTURE_2D,i?alvo[1-i%2].t:tex);gl.uniform2f(PB.u.d,i%2?0:r/w,i%2?r/hh:0);gl.uniform1f(PB.u.corte,i?-1:est===1?.45:.6);gl.drawArrays(gl.TRIANGLES,0,3)}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,hh);gl.useProgram(P.p)
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,alvo[1].t);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex)
 const u=P.u;gl.uniform1i(u.T,0);gl.uniform1i(u.B,1);gl.uniform1i(u.D,2);gl.uniform2f(u.R,w,hh);gl.uniform1i(u.E,est);gl.uniform1f(u.t,tempo);gl.uniform1f(u.forca,forca);gl.uniform1f(u.sem,semente);gl.uniform2f(u.foco,...focoTela());gl.uniform1f(u.expo,expo);gl.uniform1f(u.fundo,fundo);gl.uniform1f(u.gente,ia?gente:0);gl.uniform1i(u.G,3);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,texG);gl.activeTexture(gl.TEXTURE0)
 gl.drawArrays(gl.TRIANGLES,0,3)
}
const atualizar=()=>{if(tipo==='foto'||vid.paused)desenhar(tipo==='video'?vid.currentTime:1.2)}
// Um único ciclo de desenho por vez: cada chamada nova encerra a anterior, e ele para quando o vídeo pausa.
let volta=0
function laco(v=++volta){if(v!==volta||tipo!=='video'||vid.paused)return;desenhar(vid.currentTime);vid.requestVideoFrameCallback?vid.requestVideoFrameCallback(()=>laco(v)):requestAnimationFrame(()=>laco(v))}
vid.addEventListener('play',()=>laco())
function usar(f,t,n){trocas++;gente=0;fonte=f;tipo=t;nome=n;medir();$('salvar').textContent=t==='video'?'Salvar vídeo':'Salvar foto';$('tocar').hidden=t!=='video';atualizar()}
function exemplo(){const c=document.createElement('canvas');c.width=1200;c.height=900;const g=c.getContext('2d'),G=(a,b,...s)=>{const x=g.createLinearGradient(0,a,0,b);s.forEach((v,i)=>x.addColorStop(i/(s.length-1),v));return x}
 g.fillStyle=G(0,520,'#3d6fc4','#9fb4e2','#ffd2a0','#ff9d62');g.fillRect(0,0,1200,520);g.fillStyle='#fff3cf';g.beginPath();g.arc(860,410,64,0,7);g.fill()
 const m=(y,a,cor,q)=>{g.fillStyle=cor;g.beginPath();g.moveTo(0,560);for(let x=0;x<=1200;x+=12)g.lineTo(x,y-a*Math.abs(Math.sin(x*.004+q)+.5*Math.sin(x*.013+q*2)+.16*Math.sin(x*.05)));g.lineTo(1200,560);g.fill()};m(500,95,'#6f6c9c',1);m(526,60,'#6b4a50',3)
 g.fillStyle=G(520,900,'#c9955c','#8c5a34');g.fillRect(0,520,1200,380);g.fillStyle=G(520,900,'#77706f','#3b383c');g.beginPath();g.moveTo(560,520);g.lineTo(600,520);g.lineTo(1060,900);g.lineTo(200,900);g.fill()
 g.fillStyle='#f4d35e';for(let i=0;i<7;i++){const a=i/7,y=530+a*a*370,k=1+a*9;g.beginPath();g.moveTo(580+a*a*48-k*.5,y);g.lineTo(580+a*a*48+k*.5,y);g.lineTo(584+a*a*56+k*.7,y+8+a*44);g.lineTo(584+a*a*56-k*.7,y+8+a*44);g.fill()}
 g.fillStyle='#2a1a1c';g.fillRect(172,250,10,420);g.fillRect(96,170,170,112);g.shadowColor='#ff3f86';g.shadowBlur=34;g.strokeStyle='#ff6fa8';g.lineWidth=7;g.strokeRect(106,180,150,92);g.fillStyle='#ffe9f3';g.font='italic 700 46px Georgia';g.textAlign='center';g.fillText('Motel',181,242);g.shadowBlur=0
 g.fillStyle='#b3162f';g.beginPath();g.roundRect(690,640,330,84,22);g.fill();g.fillStyle='#d8324a';g.beginPath();g.moveTo(748,642);g.lineTo(792,584);g.lineTo(930,584);g.lineTo(972,642);g.fill();g.fillStyle='#bcd9ea';g.beginPath();g.moveTo(766,640);g.lineTo(800,596);g.lineTo(852,596);g.lineTo(852,640);g.moveTo(864,640);g.lineTo(864,596);g.lineTo(922,596);g.lineTo(952,640);g.fill()
 for(const x of [762,948]){g.fillStyle='#161214';g.beginPath();g.arc(x,726,34,0,7);g.fill();g.fillStyle='#d9d4d0';g.beginPath();g.arc(x,726,15,0,7);g.fill()}
 g.shadowColor='#fff2b0';g.shadowBlur=40;g.fillStyle='#fffbe4';g.beginPath();g.arc(702,672,12,0,7);g.fill();return c}
$('arquivo').onchange=e=>{abrir(e.target.files[0]);e.target.value=''}
const foto=async f=>{try{return await createImageBitmap(f,{imageOrientation:'from-image'})}catch{const i=new Image();i.src=URL.createObjectURL(f);await i.decode();return i}}
let abertura=0,escolheu=false
async function abrir(f){
 if(!f||gravando)return;const vez=++abertura;escolheu=false;pronto=null;if(f.lastModified)$('dia').value=isoDia(new Date(f.lastModified));const n=f.name.replace(/\.[^.]+$/,'');aviso('Abrindo…')
 try{
  if(f.type.startsWith('video')||/\.(mp4|mov|webm|m4v)$/i.test(f.name)){
   vid.pause();URL.revokeObjectURL(vid.src);vid.src=URL.createObjectURL(f);vid.muted=true;vid.loop=true;arquivo=f
   await new Promise((ok,no)=>{vid.onloadeddata=ok;vid.onerror=()=>no();setTimeout(no,20000);vid.play().catch(()=>{})});if(vez!==abertura)return
   // mostra e toca já; a leitura das outras partes do vídeo segue por trás
   usar(vid,'video',n);recomendar(amostra(vid));vid.play().catch(()=>{});$('tocar').textContent='Pausar';laco();lerCores(vez)
  }else{vid.pause();const im=await foto(f);if(vez!==abertura)return;fonte?.close?.();usar(im,'foto',n);recomendar(amostra(fonte))}
  $('exemplo').hidden=true;aviso('')
 }catch{if(vez===abertura)aviso('Não consegui abrir esse arquivo neste aparelho. Tente JPG, PNG ou um MP4 comum (H.264).')}
}
async function lerCores(vez){
 const o=document.createElement('video'),D=vid.duration;if(!isFinite(D)||D<1)return
 o.muted=true;o.playsInline=true;o.preload='auto';o.src=vid.src;let px=[]
 try{for(const q of [.08,.3,.5,.7,.92]){await pular(o,q*D);if(vez!==abertura||gravando)return;if(o.readyState>1)px=px.concat(amostra(o))}if(px.length)recomendar(px,escolheu)}
 finally{o.removeAttribute('src');o.load()}
}
// O arquivo já convertido deixa de valer quando algo muda.
const mudou=()=>{if(pronto){pronto=null;$('salvar').textContent=tipo==='video'?'Salvar vídeo':'Salvar foto';aviso('')}}
const escolher=i=>{if(i!==est)mudou();est=i;[...$('estilos').children].forEach((x,k)=>x.setAttribute('aria-pressed',k===i));atualizar();if(i>1&&!ia&&!escolher.pediu){escolher.pediu=true;carregarIA().then(ok=>{if(ok&&!gravando)refazer()})}}
// Lê as cores do original (px: lista de [r,g,b]) e pontua os quatro estilos.
function analisar(px){
 let esc=0,cla=0,qte=0,fri=0,neon=0,neu=0
 for(const [r,g,b] of px){const y=.299*r+.587*g+.114*b,M=Math.max(r,g,b),k=M-Math.min(r,g,b);if(y<65)esc++;if(y>165)cla++;if(k>.55*M&&M>120)neon++
  if(k<.16*M+6)neu++;else if(r>=g&&r>b)qte++;else if(b>=r&&b>=g*.95)fri++}
 const n=px.length;[esc,cla,qte,fri,neon,neu]=[esc,cla,qte,fri,neon,neu].map(v=>v/n)
 const notas=[.25+.35*qte/(qte+fri+.05)+.75*qte+.35*(1-esc)-.6*esc,.05+1.1*esc+1.6*Math.min(neon,.35)-.3*cla,.15+.9*cla+.45*neu+.4*fri+.25*qte*(1-neon)-.5*esc,.1+.55*esc+fri+.3*neu*esc-.4*qte]
 // cinco cores principais (médias agrupadas)
 const o=[...px].sort((a,b)=>a[0]+a[1]+a[2]-b[0]-b[1]-b[2]);let c=[.1,.3,.5,.7,.9].map(q=>o[Math.floor(q*n)])
 for(let v=0;v<8;v++){const s=c.map(()=>[0,0,0,0]);for(const p of px){let m=0,d=1e9;c.forEach((q,i)=>{const e=(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2;if(e<d){d=e;m=i}});s[m][0]+=p[0];s[m][1]+=p[1];s[m][2]+=p[2];s[m][3]++}c=c.map((q,i)=>s[i][3]?s[i].slice(0,3).map(x=>x/s[i][3]):q)}
 const luz=esc>.45?'escura':cla>.4?'clara':'de luz média',tom=neon>.18?'fortes':qte>fri+.12&&qte>neu*.7?'quentes':fri>qte+.12&&fri>neu*.7?'frias':'neutras'
 return {i:notas.indexOf(Math.max(...notas)),notas,cores:c,frase:`Cena ${luz}, com cores ${tom}.`,f:{esc,cla,qte,fri,neon,neu}}
}
const mini=document.createElement('canvas'),mc=mini.getContext('2d',{willReadFrequently:true});mini.width=mini.height=48
const amostra=f=>{mc.drawImage(f,0,0,48,48);const d=mc.getImageData(0,0,48,48).data,l=[];for(let i=0;i<d.length;i+=4)l.push([d[i],d[i+1],d[i+2]]);return l}
let depois=0
function recomendar(px,manter){const z=focar(px);if(!manter||!recomendar.ok)semente=z;recomendar.ok=true;const a=analisar(px);$('melhor').textContent='Melhor: '+ESTILOS[a.i][1];$('motivo').textContent=a.frase
 $('cores').replaceChildren(...a.cores.map(c=>{const u=document.createElement('u');u.style.background=`rgb(${c.map(Math.round)})`;return u}))
 ;[...$('estilos').children].forEach((x,k)=>{x.querySelector('em')?.remove();if(k===a.i){const e=document.createElement('em');e.textContent='★ Melhor';x.append(e)}});escolher(manter?est:a.i);clearTimeout(depois);depois=setTimeout(()=>{if(!gravando){miniaturas();desenhar(tipo==='video'?vid.currentTime:1.2)}},80);return a}
const pular=(o,x)=>new Promise(r=>{const f=()=>{o.removeEventListener('seeked',f);r()};o.addEventListener('seeked',f);setTimeout(f,2500);o.currentTime=x})
$('estilos').innerHTML=ESTILOS.map((s,i)=>`<button data-i="${i}" aria-pressed="${!i}"><canvas width="240" height="240"></canvas><b>${s[1]}</b></button>`).join('')
function miniaturas(){const e=est,l=Math.min(w,hh);document.querySelectorAll('.estilos canvas').forEach((m,i)=>{est=i;desenhar(tipo==='video'?vid.currentTime:1.2);const g=m.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(cv,(w-l)/2,(hh-l)*.35,l,l,0,0,240,240)});est=e}
$('estilos').onclick=e=>{const b=e.target.closest('button');if(b&&!gravando){escolheu=true;escolher(+b.dataset.i)}}
for(const k of ['dragover','dragleave','drop'])addEventListener(k,e=>{e.preventDefault();document.querySelector('.tela').classList.toggle('solta',k==='dragover');if(k==='drop')abrir(e.dataTransfer?.files[0])})
addEventListener('paste',e=>{const f=e.clipboardData?.files[0];if(f)abrir(f)})
cv.addEventListener('webglcontextlost',()=>aviso('O aparelho ficou sem memória de vídeo. Recarregue a página e tente um arquivo menor.'))
const ver=v=>e=>{if(gravando)return;original=v;atualizar()};$('comparar').onpointerdown=ver(true);for(const k of ['onpointerup','onpointerleave','onpointercancel'])$('comparar')[k]=ver(false)
$('comparar').oncontextmenu=e=>e.preventDefault()
$('comparar').onkeydown=e=>{if(e.key===' ')ver(true)()};$('comparar').onkeyup=ver(false)
$('quadro').onclick=e=>{if(gravando)return;mudou();quatro=!quatro;e.target.setAttribute('aria-pressed',quatro);medir();miniaturas();desenhar(tipo==='video'?vid.currentTime:1.2)}
const refazer=()=>{mudou();miniaturas();desenhar(tipo==='video'?vid.currentTime:1.2)}
const isoDia=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-')
$('dia').value=isoDia(new Date())
$('data').onclick=()=>{if(gravando)return;const v=$('data').getAttribute('aria-pressed')!=='true';$('data').setAttribute('aria-pressed',v);$('linhaDia').hidden=!v;if(v)$('linhaDia').scrollIntoView({block:'center'});refazer();document.fonts.load('40px VT323').then(refazer).catch(()=>{})}
$('dia').onchange=()=>{if(!gravando)refazer()}
$('tocar').onclick=()=>{if(gravando)return;vid.paused?vid.play():vid.pause();$('tocar').textContent=vid.paused?'Tocar':'Pausar'}
// Dentro do claude.ai o download passa pelo aplicativo; em qualquer outro endereço é o download comum do navegador.
const noClaude=!!window.claude?.use;let baixar=null
if(noClaude)window.claude.use('downloads').then(d=>baixar=d).catch(()=>{})
// No aplicativo de Android, o arquivo vai em pedaços para a galeria (a página não consegue baixar sozinha).
const celular=window.Estudio80Android
async function salvarNaGaleria(nome,data){
 const id=celular.abrir(nome,data.type||'application/octet-stream');if(id<0){aviso('Não consegui criar o arquivo na galeria.');return}
 try{for(let i=0;i<data.size;i+=786432){const u=new Uint8Array(await data.slice(i,i+786432).arrayBuffer());let t='';for(let k=0;k<u.length;k+=32768)t+=String.fromCharCode(...u.subarray(k,k+32768));if(!celular.parte(id,btoa(t)))throw 0}
  if(!celular.fechar(id,true))throw 0;aviso('Salvo na galeria: '+nome);return true
 }catch{celular.fechar(id,false);aviso('Não consegui salvar. Veja se há espaço livre no celular.')}
}
function baixarDireto(nome,data){if(celular)return salvarNaGaleria(nome,data);const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=nome;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);aviso('Pronto: '+nome);return true}
async function entregar(filename,data){
 if(!noClaude)return baixarDireto(filename,data)
 if(!baixar){aviso('O download não está disponível aqui. Abra esta página no claude.ai com a sua conta.');return}
 try{await baixar.save({filename,data});aviso('Pronto: '+filename);return true}catch(e){aviso({declined:'Download cancelado. O arquivo continua aqui.',host_unavailable:'O aplicativo não consegue salvar arquivos. Abra esta página no Chrome, em claude.ai, e salve por lá.',too_large:'O arquivo passou do limite do aplicativo. Abra no Chrome ou use um vídeo mais curto.',rate_limited:'Espere alguns segundos e toque de novo.'}[e?.code]||'O arquivo não foi salvo. Tente de novo ou abra a página no Chrome.')}
}
$('salvar').onclick=async()=>{
 if(gravando){gravando.stop();return}
 if(pronto)return entregar(...pronto)
 const base=nome+'-'+ESTILOS[est][0]
 if(est>1&&!ia){aviso('Preparando o recorte…');$('salvar').disabled=true;await Promise.race([carregarIA(),new Promise(r=>setTimeout(r,20000))]);$('salvar').disabled=false;aviso('')}
 if(tipo==='foto'){medir(true);desenhar(1.2);return cv.toBlob(b=>{medir();desenhar(1.2);b?entregar(base+'.jpg',b):aviso('Faltou memória para salvar. Tente uma foto menor.')},'image/jpeg',.95)}
 // Caminho principal: converte quadro a quadro. Se o aparelho ou o formato não permitir, grava em tempo real.
 let dados=null
 try{dados=await Video80.preparar(arquivo)}catch(e){console.info('Conversão direta indisponível:',e.message)}
 if(dados&&await converter(dados,base))return
 gravar(base)
}
// Taxa pela resolução; dentro do claude.ai o arquivo precisa ficar abaixo de 200 MB.
const taxa=d=>{const b=Math.max(25e5,w*hh*5);return Math.round(noClaude&&d?Math.max(8e5,Math.min(b,18e7*8/d-2e5)):b)}
const manterTela=async()=>{try{return await navigator.wakeLock.request('screen')}catch{return null}}
const falta=x=>{const s=Math.max(1,Math.round(x));return s<60?`${s} s`:`${Math.floor(s/60)} min ${String(s%60).padStart(2,'0')} s`}
function ocupar(v,trava){celular?.tela(v);for(const k of ['arquivo','dia'])$(k).disabled=v;$('barra').hidden=!v;$('barra').value=0;if(v){original=false;$('salvar').textContent='Cancelar'}else{gravando=false;trava?.release().catch(()=>{});$('tocar').textContent='Tocar'}}
function terminar(nomeArq,blob){pronto=[nomeArq,blob];$('salvar').textContent='Baixar vídeo pronto';aviso(`Vídeo pronto (${Math.max(1,Math.round(blob.size/1e6))} MB). Toque em "Baixar vídeo pronto".`)}
async function converter(dados,base){
 let cancelar=false,ini=performance.now(),ult=0;gravando={stop(){cancelar=true}};vid.pause();const trava=await manterTela();ocupar(true);aviso('Convertendo o vídeo…')
 medir(true);const f0=fonte,r0=corte.r
 try{
  const blob=await Video80.converter(dados,{canvas:cv,bitrate:taxa(vid.duration),parar:()=>cancelar,
   pintar:(q,s)=>{const k=(q.displayWidth||q.width)/f0.videoWidth,l=(q.displayHeight||q.height)/f0.videoHeight;fonte=q;corte.r=[r0[0]*k,r0[1]*l,r0[2]*k,r0[3]*l];desenhar(s)},
   andamento:p=>{const a=performance.now();if(a-ult<400)return;ult=a;$('barra').value=p;aviso(`Convertendo: ${Math.floor(p*100)}%`+(p>.03?` · faltam ${falta((a-ini)/1000*(1-p)/p)}`:''))}})
  fonte=f0;medir();desenhar(vid.currentTime);ocupar(false,trava);terminar(base+'.mp4',blob);return true
 }catch(e){
  fonte=f0;medir();ocupar(false,trava);$('salvar').textContent='Salvar vídeo';desenhar(vid.currentTime)
  if(cancelar){aviso('Conversão cancelada.');return true}
  console.warn('Conversão direta falhou:',e);return false
 }
}
async function gravar(base){
 const mime=['video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4;codecs=avc1.42E01E,opus','video/mp4','video/webm;codecs=vp9,opus','video/webm'].find(m=>window.MediaRecorder?.isTypeSupported(m))
 if(!mime)return aviso('Este navegador não grava vídeo. Use o Chrome atualizado.')
 try{
  vid.pause();vid.loop=false;vid.currentTime=0;await new Promise(r=>{vid.onseeked=r;setTimeout(r,800)})
  if(!audio){const a=new AudioContext(),d=a.createMediaStreamDestination(),m=a.createMediaElementSource(vid);m.connect(d);m.connect(a.destination);audio={a,d}}
  await audio.a.resume();vid.muted=false;medir('leve');desenhar(0)
  const fl=new MediaStream([...cv.captureStream(30).getVideoTracks(),...audio.d.stream.getAudioTracks()]),partes=[]
  const rec=new MediaRecorder(fl,{mimeType:mime,videoBitsPerSecond:taxa(vid.duration)});let cancelado=true
  const trava=await manterTela(),sair=()=>{if(!gravando)return;if(document.hidden){rec.pause();vid.pause()}else{vid.play();rec.resume()}};document.addEventListener('visibilitychange',sair)
  rec.ondataavailable=e=>e.data.size&&partes.push(e.data)
  rec.onstop=()=>{ocupar(false,trava);document.removeEventListener('visibilitychange',sair);vid.pause();vid.muted=true;vid.loop=true;vid.onended=null;medir();desenhar(vid.currentTime)
   if(cancelado){$('salvar').textContent='Salvar vídeo';return aviso('Gravação cancelada.')}
   terminar(base+(mime.includes('mp4')?'.mp4':'.webm'),new Blob(partes,{type:mime.split(';')[0]}))}
  vid.onended=()=>{cancelado=false;setTimeout(()=>rec.stop(),120)}
  gravando=rec;ocupar(true);aviso('Este vídeo precisa ser gravado no tempo dele. Deixe a tela aberta.')
  rec.start(1000);await vid.play();laco()
  const pr=()=>{if(gravando){$('barra').value=vid.currentTime/vid.duration;requestAnimationFrame(pr)}};pr()
 }catch(e){ocupar(false);medir();vid.muted=true;$('salvar').textContent='Salvar vídeo';aviso('Não consegui gravar este vídeo neste navegador.')}
}
for(const i of ['estilos','arquivo','quadro','data','dia'])for(const k of ['click','input','change'])$(i).addEventListener(k,()=>{if(pronto){pronto=null;$('salvar').textContent=tipo==='video'?'Salvar vídeo':'Salvar foto';aviso('')}})
if(gl){usar(exemplo(),'foto','exemplo');recomendar(amostra(fonte))}
window.estudio80={carregarIA,recorte:()=>({ia:!!ia,gente,duvida,expo}),desenhar,escolher,analisar,amostra,usar,cv}
}
