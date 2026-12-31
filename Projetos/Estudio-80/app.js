{
const $=i=>document.getElementById(i),cv=$('c'),vid=$('v')
const ESTILOS=[['vhs','Fita VHS','Desbotado e quente'],['tubo','TV de tubo','Neon, preto fundo'],['polaroid','Polaroid','Inverno creme e rosa'],['noite','Noite azul','Flash e violeta'],['clipe','Videoclipe','Câmera de estúdio, lilás e oliva']]
const VS=`#version 300 es
in vec2 p;out vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`
// Brilho: separa as luzes e desfoca em 1/4 do tamanho.
const FB=`#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D T;uniform vec2 d;uniform float corte;
void main(){vec3 s=vec3(0.);float w=0.;for(int i=-8;i<=8;i+=2){float g=exp(-float(i*i)/28.);vec3 c=texture(T,uv+d*float(i)).rgb;if(corte>=0.)c=max(c-corte,0.)/(1.-corte);s+=c*g;w+=g;}o=vec4(s/w,1.);}`
// ---------- A época, antes da cor ----------
// Mudar só a cor deixa a foto moderna por baixo. Aqui a imagem é primeiro reduzida a 576 linhas e "regravada" no aparelho de cada estilo.
const CAB=`#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D T;uniform vec2 d;uniform int n;const vec3 Y=vec3(.299,.587,.114);
`
const F1=CAB+`void main(){vec3 s=vec3(0.);float k=1./float(n);for(int i=0;i<n;i++)for(int j=0;j<n;j++)s+=texture(T,uv+((vec2(i,j)+.5)*k-.5)*d).rgb;o=vec4(s*k*k,1.);}`
// Amplia uma imagem pequena sem mostrar quadradinhos (B-spline cúbica em 4 leituras).
const AMP=`vec4 amplia(sampler2D X,vec2 u,vec2 z,float l){vec2 p=u*z-.5,f=fract(p),a=f*f,b=a*f,w0=(1.-3.*f+3.*a-b)/6.,w1=(4.-6.*a+3.*b)/6.,w3=b/6.,w2=1.-w0-w1-w3,g0=w0+w1,g1=w2+w3;p=floor(p)+.5;
 vec2 h0=(p+w1/g0-1.)/z,h1=(p+w3/g1+1.)/z;return g0.y*(g0.x*textureLod(X,h0,l)+g1.x*textureLod(X,vec2(h1.x,h0.y),l))+g1.y*(g0.x*textureLod(X,vec2(h0.x,h1.y),l)+g1.x*textureLod(X,h1,l));}
`
const RUIDO=`
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y)-.5;}
`
// Medidas em pixels de 576 linhas: borrão da luz (x, y), borrão e atraso da cor, força e limites do contorno.
const SINAL=`#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D T;const vec3 Y=vec3(.299,.587,.114);
uniform vec2 R;uniform int E;uniform float t,sem;
${RUIDO}
float lu(vec2 u){return dot(texture(T,u).rgb,Y);}
void main(){
 float s=min(R.x,R.y)/576.,f=floor(t*30.);vec2 px=s/R,g=uv*R/s,u=uv;float lin=floor(g.y);
 vec2 bl=E==0?vec2(1.05,.45):E==1?vec2(1.1,.7):E==4?vec2(1.05,.6):vec2(1.15,.8);
 vec3 cr=E==0?vec3(2.2,3.,1.4):E==1?vec3(2.6,0.,1.):vec3(2.9,3.,1.),co=E==0?vec3(1.15,.12,.19):E==1?vec3(.40,.05,.16):vec3(.85,.11,.09);
 if(E==2){ // Polaroid: sem sinal de vídeo, só a lente e o corante que se espalha
  vec3 c=vec3(0.);float w=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){float v=exp(-float(i*i+j*j)*.72);c+=v*texture(T,u+vec2(i,j)*1.25*px).rgb;w+=v;}
  c/=w;vec3 l=(texture(T,u+vec2(3.2,1.1)*px).rgb+texture(T,u+vec2(-3.2,-1.1)*px).rgb+texture(T,u+vec2(1.1,-3.2)*px).rgb+texture(T,u+vec2(-1.1,3.2)*px).rgb)*.25;
  o=vec4(clamp(dot(c,Y)+mix(c-dot(c,Y),l-dot(l,Y),.6),0.,1.),1.);return;}
 if(E==0){
  u+=vec2(n(vec2(t*2.1,3.)),n(vec2(t*1.7,9.)))*1.6*px; // o filme balança na janela
  u.x+=((h(vec2(floor(lin*.5),f))-.5)*.5+n(vec2(g.y*.03,t*3.))*1.1)*px.x;
  float a=floor(t*1.7)+sem*91.,y0=fract(h(vec2(a,17.))+t*.11),on=step(.55,h(vec2(a,29.)));
  u.x+=on*3.6*px.x*exp(-pow((uv.y-y0)/.035,2.))*(.6+.8*n(vec2(g.y*.22,f)));
  u.x+=exp(-(1.-uv.y)/.016)*(5.+4.*n(vec2(t*2.,sem*9.)))*px.x; // a imagem entorta no alto da tela
  float cab=1.-smoothstep(.010,.020,uv.y);u.x+=cab*(9.+7.*n(vec2(lin*.9,f)))*px.x;}
 if(E==4)u.x+=(h(vec2(floor(lin*.5),f))-.5)*.22*px.x;
 float y=0.,w=0.,la=0.,wa=0.;vec3 q=vec3(0.);float wq=0.;
 for(int i=-3;i<=3;i++){float a=float(i),v=exp(-a*a/(2.*bl.x*bl.x)),lado=(i&1)==0?1.:-1.; // linhas de cima e de baixo alternadas: metade das leituras
  y+=v*lu(u+vec2(a,lado*bl.y)*px);w+=v;}
 for(int i=-4;i<=4;i++){float a=float(i)*1.25,z=exp(-a*a/9.);vec3 v=texture(T,u+vec2(a*1.8,0.)*px).rgb;la+=z*dot(v,Y);wa+=z;
  q+=z*texture(T,u+vec2(a*cr.x-cr.y,(i&1)==0?cr.z:-cr.z)*px).rgb;wq+=z;}
 y/=w;la/=wa;q/=wq;
 y+=clamp((y-la)*co.x,-co.y,co.z);                       // contorno aceso e escuro que o vídeo punha nas bordas
 if(E==0)y+=(lu(u-vec2(8.,0.)*px)-lu(u-vec2(13.,0.)*px))*.09; // eco da borda, um pouco à direita
 vec3 c=y+q-dot(q,Y);
 if(E==1||E==4){vec3 r=vec3(0.);for(int i=1;i<6;i++){float a=float(i);r+=max(texture(T,u-vec2(a*(E==1?6.5:4.5),0.)*px).rgb-.74,0.)*exp(-a*.55);}c+=r*(E==1?.40:.19)*(1.-y);} // luz forte deixa rastro para o lado
 if(E<2){ // vermelho e azul fora do lugar: na fita, sempre 1,1 px e 0,7 px; no tubo, só perto dos cantos
  vec2 z=(uv*2.-1.)*dot(uv*2.-1.,uv*2.-1.),r=E==0?vec2(1.1,0.):-z*.85,b=E==0?vec2(-.7,0.):z*.85;float m=lu(u);c.r+=lu(u+r*px)-m;c.b+=lu(u+b*px)-m;}
 o=vec4(clamp(c,0.,1.),1.);
}`
// Cor e desgaste da Fita VHS, da TV de tubo, da Polaroid e do Videoclipe. A Noite azul tem o próprio desenho, no bloco "noite".
const FS=`#version 300 es
precision highp float;in vec2 uv;out vec4 o;
uniform sampler2D T,B,D,G,S;uniform vec2 R,Q;uniform int E;uniform float t,forca,sem,gente,expo,ceu,linha;uniform vec2 foco;
const vec3 Y=vec3(.299,.587,.114);
#define C(r,g,b) (vec3(r,g,b)/255.)
${AMP}${RUIDO}vec3 rampa(float x,vec3 a,vec3 b,vec3 c,vec3 d,vec3 e,vec3 q){return x<q.x?mix(a,b,x/q.x):x<q.y?mix(b,c,(x-q.x)/(q.y-q.x)):x<q.z?mix(c,d,(x-q.y)/(q.z-q.y)):mix(d,e,clamp((x-q.z)/(1.-q.z),0.,1.));}
vec3 cor(vec3 c,vec3 l){
 float y=dot(c,Y);vec3 k=c-y;float m=(c.r-c.b)/(max(c.r,max(c.g,c.b))+.04);
 if(E==0)return rampa(pow(y,.92),C(48,37,41),C(94,75,70),C(142,124,126),C(186,173,173),C(226,221,214),vec3(.2,.46,.72))+k*vec3(.80,.74,.78);
 if(E==1){float z=clamp(pow(y,1.42)*1.18,0.,1.);k=mix(k,vec3(k.r*.86,k.g-.02*max(k.r,0.),k.b+.12*max(k.r,0.)),smoothstep(.25,.6,y)); // pele puxa para o rosa do fósforo, não para o laranja
  k*=(1.-.44*smoothstep(.38,.90,z))*mix(1.,(.13+(k.r-.13)*.62)/max(k.r,.13),step(.13,k.r)*smoothstep(.25,.55,y));
  return rampa(z,C(15,13,10),C(40,35,41),C(104,98,110),C(166,162,175),C(202,202,217),vec3(.09,.34,.7))+k*1.22*clamp(z/(y+.03),.25,1.);}
 if(E==4){ // câmera de vídeo de estúdio: cinza vira oliva na sombra e lilás na luz; a pele fica dourada
  float ly=dot(l,Y),dg=(c.r-c.g)/(max(c.r,c.g)+.04),rl=(l.r-l.g)/(max(l.r,l.g)+.04);dg-=rl;dg=rl+sign(dg)*max(abs(dg)-.06,0.);
  {vec3 kl=(l-ly)*clamp((y+.02)/(ly+.02),.5,1.8),dk=k-kl;k=kl+dk*smoothstep(.03,.10,length(dk));}
  float z=clamp((y-.045)/.93,0.,1.);z=mix(z,z*z*(3.-2.*z),.45);k*=smoothstep(.03,.24,y)*vec3(1.10,.78,.98)*(1.-.25*smoothstep(.6,.95,y));k.b*=k.b<0.?1.5:1.1;
  float mx=max(c.r,max(c.g,c.b))+.04,az=smoothstep(.0,.26,(c.b-c.r)/mx),fr=1.-smoothstep(.02,.20,(c.r-c.b)/mx);k*=mix(1.,.70,az);
  // o que já é verde ou amarelo na foto não ganha o oliva por cima: a folhagem dobrava de cor e perdia o azul
  float fo=smoothstep(.06,.24,(c.g-c.b)/mx)*(1.-smoothstep(.04,.14,dg));k*=mix(vec3(1.),vec3(.96,.96,.74),fo);
  vec3 a=rampa(z,mix(C(17,20,18),C(16,20,25),az),mix(C(84,91,62),C(76,88,98),az),mix(C(140,145,136),C(138,144,156),az),C(166,169,177),C(210,213,247),vec3(.33,.56,.67)),b=rampa(z,C(20,18,15),mix(C(112,84,48),C(98,88,90),fr),mix(C(158,138,122),C(152,143,147),fr),C(178,166,164),C(214,210,232),vec3(.33,.56,.67));
  // nos comerciais da época a pele nunca perde o azul: ele fica entre 18% e 80% do vermelho
  float rg=dg,pl=smoothstep(.06,.16,rg)*(1.-smoothstep(.44,.62,rg))*(1.-fr);vec3 v=mix(a,b,smoothstep(.015,.10,rg))+k;
  v.b=mix(v.b,max(v.b,.42*v.r-(.42*v.r-v.b)*.42),pl);v.g=mix(v.g,max(v.g,.66*v.r-(.66*v.r-v.g)*.60),pl);v.b=mix(v.b,max(v.b,.40*v.g-(.40*v.g-v.b)*.35),fo);
  return max(v,vec3(.02));}
 float z=pow(y,.80),s=smoothstep(.14,.36,m)*smoothstep(.12,.3,y);
  vec3 a=rampa(z,C(6,20,12),C(16,43,45),C(84,96,126),C(168,158,172),C(233,212,203),vec3(.2,.4,.6))+k*.6;
  a=mix(a,rampa(z,C(6,20,12),C(16,43,45),C(84,96,126),C(224,206,206),C(233,212,203),vec3(.2,.4,.8))+k*.6,step(.6,z)*.5);
  return mix(a,rampa(z,C(34,24,22),C(112,78,72),C(204,164,148),C(232,204,188),C(234,212,196),vec3(.3,.6,.85))+k*.38,s*.85);
}
// Recorte da pessoa: a máscara é pequena, então cada ponto da foto grande usa a relação local entre luz e recorte (filtro guiado).
float pessoa(vec2 u){vec4 g=texture(G,u);float m=g.r*dot(texture(T,u).rgb,Y)+g.g;return smoothstep(.34,.95,clamp(m,g.b-.35,g.b+.35));}
float sombraDe(vec2 u,float asp){float s=0.;for(int i=0;i<10;i++){float a=float(i)*2.4,r=.004+.0032*float(i);s+=texture(G,u+vec2(cos(a)/max(asp,1.),sin(a)*min(asp,1.))*r).b;}return s/10.;}
vec2 base(){return uv;}
void main(){
 vec2 uv=base();vec3 or=texture(T,uv).rgb;float vidro=1.;
 if(E==1){ // vidro curvo da TV: as bordas dobram e os cantos somem
  vec2 q=uv*2.-1.;q*=1.+q.yx*q.yx*vec2(.030,.042);uv=q*.5+.5;
  vec2 b=(abs(q)-1.)*R/min(R.x,R.y)+.09;vidro=1.-smoothstep(-.012,.004,length(max(b,0.))-.09);}
 vec2 px=1./R;float s=min(R.x,R.y)/576.,f=floor(t*30.);vec2 g=uv*R/s;vec3 c=or;float asp=R.x/R.y;vec2 df=(uv-foco)*(asp>1.?vec2(asp,1.):vec2(1.,1./asp));float perto=length(df),M=0.,sb=0.;
 if(E==2&&gente>0.){M=pessoa(uv);sb=sombraDe(uv+vec2(-.022/max(asp,1.),.030*min(asp,1.)),asp)*(1.-M);}
 c=max(amplia(S,uv,Q,0.).rgb,0.);
 c=pow(max(c,0.),vec3(expo));
 if(E==2){float y=dot(c,Y),v=mix(1.-smoothstep(.12,.62,perto),max(M,1.-smoothstep(.24,.70,perto)),gente);c*=mix(mix(.90,.62+.36*smoothstep(.30,.85,y),gente),mix(1.03,1.07,gente),v)*(1.-.30*smoothstep(.22,.60,y)*sb*gente);} // o flash alcança quem está perto; o meio-tom do fundo afunda e o céu claro fica
 if(E==4){vec2 q=uv-vec2(sem<.5?0.:1.,1.);c*=(1.-mix(.50,.07,ceu)*(1.-smoothstep(.0,.80,length(q*vec2(1.,1.2)))))*(1.+.10*(1.-uv.y));} // a luz do estúdio cai em um canto do alto
 c=clamp(c,0.,1.);vec3 lc=c;if(E==4){lc=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*.7854;lc+=texture(S,uv+vec2(cos(a),sin(a))*((i&1)==0?5.:9.)*s*px).rgb;}lc=pow(max(lc*.125,0.),vec3(expo));}
 c=cor(c,lc);
 if(E==0){float y=dot(c,Y);c=mix(c,y+(c-y)*.80,1.)+vec3(.012,-.004,.006);}
 {
  vec3 b=texture(B,uv).rgb*min(1.,1.5/expo-.5);
  vec3 tb=E==0?vec3(.34,.20,.13):E==1?vec3(.58,.38,.66):E==4?vec3(.24,.21,.28):vec3(.36,.24,.19);if(E==0||E==2)b*=1.-.55*smoothstep(.55,.95,dot(c,Y)); // no filme, a luz forte vaza alaranjada em volta
  c=1.-(1.-clamp(c,0.,1.))*(1.-clamp(b*tb,0.,.9));
  vec2 ps=vec2(f*17.3,f*9.7);float gr=n(g*1.05+ps)+.6*n(g*.45-ps);vec3 gc=vec3(n(g*.3+ps),n(g*.3+ps+40.),n(g*.3+ps+80.));
  if(E==0){float ru=n(vec2(g.x*.50,g.y)+ps)+.7*n(vec2(g.x*.22,g.y*.55)-ps);c+=ru*(.030-.014*dot(c,Y));
   c+=vec3(n(g*vec2(.10,.34)+ps),0.,n(g*vec2(.10,.34)-ps))*vec3(.040,0.,.046)*(1.-.5*dot(c,Y)); // chuvisco de cor, comprido como na fita
   c*=1.+.022*n(vec2(t*5.,1.));{float bx=min(uv.x,1.-uv.x)*R.x/s;c*=smoothstep(.5,4.5,bx+1.5*n(vec2(g.y*.3,f)));} // luz que oscila e lateral comida
   c+=(n(vec2(g.x*.018+f*3.1,g.y*.42+f*7.7))*vec3(.030,-.012,.026)+n(uv*1.7+sem*23.)*vec3(.030,.0,-.026)); // cor instável da fita
   float cb=1.-smoothstep(.010,.020,uv.y);c=mix(c,c*.72+.30*step(.62,h(vec2(floor(g.x/3.),floor(g.y)+f))),cb*.42);
   {float a=f*.37+sem*53.;if(h(vec2(a,3.))>.45){vec2 q=vec2(h(vec2(a,7.)),h(vec2(a,11.)));q.y=q.y<.5?q.y*.3:.7+q.y*.28;float dx=(uv.x-q.x)*R.x/s;c+=.5*step(abs(g.y-q.y*R.y/s),1.)*smoothstep(0.,3.,dx)*(1.-smoothstep(6.,26.,dx));}}}
  if(E==4)c+=gr*.013*(1.15-dot(c,Y))+vec3(n(g*vec2(.14,.5)+ps),0.,n(g*vec2(.14,.5)-ps))*.022;
  if(E==1){{float l=dot(c,Y);c*=1.-(.215*smoothstep(.03,.24,l)-.05*smoothstep(.5,.95,l))*cos(g.y*linha*6.2832/2.133);c*=1.+.045*sin(uv.y*7.+t*2.4);}c*=1.-.012*cos(g.x*linha*6.2832/4.114);c+=(gr*.050+gc*.014)*smoothstep(.02,.40,dot(c,Y));
   float y0=h(vec2(floor(f/5.),21.));if(h(vec2(floor(f/5.),5.))>.86)c+=.50*smoothstep(1.3,.3,abs(uv.y-y0)*R.y/s)*smoothstep(.02,.5,n(vec2(g.x*.022+f*5.3,y0*40.+f)))*(.6+.6*n(vec2(g.x*.35,f*3.)));
   vec2 q=uv-.5;c*=1.-smoothstep(.3,.85,length(q))*.40;
   c+=vec3(.030,.034,.045)*smoothstep(.55,.0,length((uv-vec2(.24,.90))*vec2(1.,1.9)));c*=vidro;}
  if(E==2){c=1.-(1.-c)*(1.-clamp((uv.y-.55)/.45,0.,1.)*vec3(.03,.06,.08));c+=clamp((.4-uv.y)/.4,0.,1.)*vec3(.016,.006,-.004);
   vec2 q=(uv-.5)*vec2(1.1,1.);c*=1.-smoothstep(.45,.85,length(q))*.16;c+=(gr*.6+n(g*.62+ps)*.9)*(.012+.030*4.*dot(c,Y)*(1.-dot(c,Y)));
   // química do filme: manchas largas, borda mais lavada de um lado e pontos de poeira, diferentes em cada arquivo
   vec2 z=uv*vec2(asp,1.)*1.5+sem*37.;float m1=n(z)+.5*n(z*2.3+5.),m2=n(z*.8+11.),livre=mix(.35+.65*smoothstep(.12,.42,perto),1.-.75*M,gente),y=dot(c,Y);
   c*=1.+m1*.19*livre;c+=m2*vec3(.075,.010,-.070)*livre*(.4+.6*y);
   float ld=sem<.5?uv.x:1.-uv.x,al=sem*2.-floor(sem*2.)<.5?uv.y:1.-uv.y,bo=exp(-ld*7.)*(.55+.9*n(vec2(uv.y*3.,sem*19.)))+.7*exp(-al*10.)*(.6+.8*n(vec2(uv.x*3.,sem*29.)));
   c=1.-(1.-clamp(c,0.,1.))*(1.-clamp(bo,0.,1.)*vec3(.27,.17,.09));
   c+=n(vec2(uv.y*9.+sem*13.,uv.x*.6+sem*5.))*vec3(-.030,.018,.026)*smoothstep(.35,.95,uv.y)*livre;{float ro=uv.x*9.+sem*77.;c*=1.+.022*n(vec2(ro,uv.y*.8))+.030*n(vec2(ro*3.7,uv.y*1.1))*smoothstep(.12,.42,n(vec2(ro*.6+4.,uv.y*.7)));} // rastro do rolo que espalha a química: leve e só em alguns trechos
   {vec2 dp=floor(g/83.);float dq=h(dp+sem*37.);if(dq>.90){vec2 dz=(dp+vec2(h(dp+sem+5.),h(dp+sem+6.)))*83.,dv=g-dz;float an=dq*61.;dv=vec2(cos(an)*dv.x+sin(an)*dv.y,cos(an)*dv.y-sin(an)*dv.x);c*=1.-.34*smoothstep(1.3,.4,length(dv*vec2(.24+.7*h(dp+9.),1.)))*smoothstep(.10,.2,perto);}}
   vec2 cp=floor(g/58.);float q1=h(cp+sem*71.);if(q1>.955){vec2 z1=(cp+vec2(h(cp+sem+1.),h(cp+sem+2.)))*58.;c+=.28*smoothstep(1.2,.3,length((g-z1)*vec2(1.,.55+q1*.4)))*smoothstep(.10,.2,perto);}}
 }
 vec4 dt=texture(D,uv);if(E==2)c=clamp(c,0.,1.)*(1.-dt.a)+dt.rgb;
 o=vec4(mix(or,clamp(c,0.,1.),forca),1.);
}`
const gl=cv.getContext('webgl2',{preserveDrawingBuffer:true,antialias:false})
// Estilos gravados em fita: data, hora e texto entram na imagem antes do efeito, e o relógio anda.
const emFita=()=>est<2||est===4
let P,PB,PR,PS,reduzida,epoca,epocaT='',lw=0,lh=0,tex,texD,texG,carimbo='',alvo=[],est=0,fonte=null,tipo='foto',nome='exemplo',w=0,hh=0,forma=0,lugar=null,centro=.5,original=false,gravando=false,previa=true,audio=null,pronto=null,arquivo=null
const aviso=t=>$('aviso').textContent=t
if(!gl)aviso('Este navegador não abriu o editor de imagem (WebGL 2). Tente no Chrome atualizado.')
function programa(fs){const p=gl.createProgram();for(const [k,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,fs]]){const x=gl.createShader(k);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));gl.attachShader(p,x)}
 gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n)}return {p,u}}
function textura(){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const [k,v] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t}
if(gl){P=programa(FS);PR=programa(F1);PS=programa(SINAL);PB=programa(FB);tex=textura();texD=textura();texG=textura();gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true)}
// Telas pequenas onde a imagem ganha a definição da época; só mudam quando o tamanho muda.
function telasDaEpoca(){const k=w+'x'+hh;if(k===epocaT)return;epocaT=k;for(const a of [reduzida,epoca])if(a){gl.deleteTexture(a.t);gl.deleteFramebuffer(a.f)}
 const z=Math.min(1,576/Math.min(w,hh),2048/Math.max(w,hh));lw=Math.max(1,Math.round(w*z));lh=Math.max(1,Math.round(hh*z))
 ;[reduzida,epoca]=[0,1].map(()=>{const t=textura(),f=gl.createFramebuffer();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB10_A2,lw,lh,0,gl.RGBA,gl.UNSIGNED_INT_2_10_10_10_REV,null);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return {t,f}});gl.activeTexture(gl.TEXTURE0)}
const corte=document.createElement('canvas'),cc=corte.getContext('2d')
// Ajusta o tamanho de trabalho. Em 4:3 corta o centro; em 9:16 segue quem aparece. Arrastar a imagem para os lados muda o corte (lugar, de 0 a 1). A prévia usa uma versão menor; "cheio" é o tamanho de salvar.
function medir(cheio=false){previa=!cheio
 const W=fonte.videoWidth||fonte.width,H=fonte.videoHeight||fonte.height;let cw=W,ch=H
 if(forma){if(W/H>forma)cw=H*forma;else ch=W/forma}
 const X=Math.min(W-cw,Math.max(0,(lugar??(forma<1?centro:.5))*W-cw/2))
 const lim=cheio!==true?(cheio==='leve'?1280:innerWidth<760?960:1280):tipo==='video'?(vid.duration>90?1280:1920):Math.min(4096,gl.getParameter(gl.MAX_TEXTURE_SIZE)),k=Math.min(1,lim/Math.max(cw,ch))
 w=Math.round(cw*k/2)*2;hh=Math.round(ch*k/2)*2;corte.width=w;corte.height=hh;corte.r=[X,(H-ch)/2,cw,ch];corte.todo=!forma&&Math.max(cw,ch)<=2.2*Math.max(w,hh);cv.width=w;cv.height=hh
 alvo.forEach(a=>{gl.deleteTexture(a.t);gl.deleteFramebuffer(a.f)})
 alvo=[0,1].map(()=>{const t=textura(),f=gl.createFramebuffer(),x=Math.max(1,w>>2),y=Math.max(1,hh>>2);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,x,y,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return {t,f,x,y}})
}
// Data, hora e texto: na VHS e na TV entram na imagem antes do efeito; na Polaroid e na Noite azul são gravados por cima, como nas câmeras de filme.
const MES=['JAN','FEV','MAR','ABR','MAI','JUN','JUL','AGO','SET','OUT','NOV','DEZ'],SEG={0:63,1:6,2:91,3:79,4:102,5:109,6:125,7:7,8:127,9:111}
const dcv=document.createElement('canvas'),dg=dcv.getContext('2d'),dois=n=>String(n).padStart(2,'0'),ligado=i=>$(i).getAttribute('aria-pressed')==='true'
let segundos=0
// O que vai escrito na imagem. O relógio anda com o vídeo na VHS e na TV, e a data vira junto à meia-noite.
function partes(tempo=0){
 const dia=ligado('data')&&/^\d{4}-\d\d-\d\d$/.test($('dia').value),hora=ligado('hora')&&/^\d\d:\d\d/.test($('relogio').value),texto=ligado('texto')?$('frase').value.trim():'';if(!dia&&!hora&&!texto)return null
 const [a,m,d]=(dia?$('dia').value:'2000-01-01').split('-').map(Number),[h,mi]=(hora?$('relogio').value:'00:00').split(':').map(Number),anda=hora&&tipo==='video'&&emFita(),q=new Date(2000,m-1,d,h,mi,hora?segundos+(anda?Math.floor(tempo+.001):0):0);q.setFullYear(a+q.getFullYear()-2000)
 return {dia:dia&&[q.getFullYear(),q.getMonth()+1,q.getDate()],hora:hora&&{h:q.getHours(),m:q.getMinutes(),s:anda?q.getSeconds():null},texto}
}
// Em 9:16, o alto e o pé da tela ficam embaixo dos botões dos stories: o que está escrito vai para dentro dessa área.
const margem=()=>{const m=Math.min(w,hh);return {m,alto:forma<1&&forma?hh*.135:m*.065,pe:forma<1&&forma?hh*.145:m*.07}}
// Texto com ▶ e ● desenhados, para saírem iguais em qualquer aparelho. A letra diminui se a frase não couber.
function frase(g,texto,tam,x,y,larg,cor,ponto,contorno,maquina){
 const P=texto.split(/([▶●])/).filter(Boolean),mede=()=>{g.font=maquina?`700 ${tam}px "Courier New",Courier,serif-monospace,monospace`:`${tam}px VT323,monospace`;return P.reduce((n,p)=>n+(/[▶●]/.test(p)?tam*.52:g.measureText(p).width),0)};g.textAlign='left';g.textBaseline='alphabetic';g.lineJoin='round';let l=mede();if(l>larg){tam*=larg/l;l=mede()}if(maquina)x-=l/2
 y+=tam*.62;for(const p of P){
  if(/[▶●]/.test(p)){const f=new Path2D();if(p==='▶'){f.moveTo(x+tam*.03,y-tam*.56);f.lineTo(x+tam*.47,y-tam*.28);f.lineTo(x+tam*.03,y);f.closePath()}else f.arc(x+tam*.26,y-tam*.28,tam*.23,0,7)
   if(contorno){g.strokeStyle=contorno;g.lineWidth=tam*.13;g.stroke(f)}g.fillStyle=p==='●'?ponto:cor;g.fill(f);x+=tam*.52
  }else{if(contorno){g.strokeStyle=contorno;g.lineWidth=tam*.13;g.strokeText(p,x,y)}g.fillStyle=cor;g.fillText(p,x,y);x+=g.measureText(p).width}}
}
function filmadora(tempo){
 const p=partes(tempo);if(!p)return;const {m,alto,pe}=margem(),t=m*.085,x=w-m*.06;let y=hh-pe
 const linha=s=>{cc.font=`${t}px VT323,monospace`;cc.textBaseline='alphabetic';cc.textAlign='right';cc.lineJoin='round';cc.strokeStyle='#000c';cc.lineWidth=t*.13;cc.strokeText(s,x,y);cc.fillStyle='#fff';cc.fillText(s,x,y);y-=t*.92}
 if(p.dia)linha(`${p.dia[2]} ${MES[p.dia[1]-1]} ${p.dia[0]}`)
 if(p.hora)linha(`${p.hora.h<12?'AM':'PM'} ${p.hora.h%12||12}:${dois(p.hora.m)}${p.hora.s===null?'':':'+dois(p.hora.s)}`)
 // no Videoclipe o texto vira legenda: máquina de escrever, no meio, embaixo
 if(p.texto&&est===4){const c=m*.058,b=(p.dia||p.hora?y-t*.1:hh-pe)-c*.62;for(const [d,cor] of [[c*.09,'#0b0d0b'],[0,'#d8cfc0']])frase(cc,p.texto,c,w/2+d,b+d,w*.86,cor,d?cor:'#ff4a3d',d?cor:null,true)}
 else if(p.texto)frase(cc,p.texto,t*1.1,m*.07,alto,w-m*.14,'#fff','#ff4a3d','#000c')
}
function filme(){
 const p=partes(),k=p?JSON.stringify(p)+w+'|'+hh+filme.letra:'';gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,texD)
 if(k===carimbo&&filme.ok)return;carimbo=k;filme.ok=true;dcv.width=p?w:1;dcv.height=p?hh:1
 if(p){const {m,alto,pe}=margem(),a=m*.05,l=a*.52,e=a*.13,inc=.1,txt=[p.dia&&`'${dois(p.dia[0]%100)} ${String(p.dia[1]).padStart(2)} ${String(p.dia[2]).padStart(2)}`,p.hora&&`${String(p.hora.h).padStart(2)}:${dois(p.hora.m)}`].filter(Boolean).join('  ')
  const tr=new Path2D(),anda=c=>c==="'"||c===':'?l*.5:c===' '?l*.75:l*1.45;let x=w-m*.065-[...txt].reduce((n,c)=>n+anda(c),0);const y=hh-pe
  const L=(x1,y1,x2,y2)=>{const q=(u,v)=>[x+u*l-(v-1)*a*inc,y-a+v*a];tr.moveTo(...q(x1,y1));tr.lineTo(...q(x2,y2))}
  for(const c of txt){if(c==="'")L(.2,.02,.05,.2);else if(c===':'){L(.12,.3,.12,.31);L(.12,.7,.12,.71)}else if(c!==' '){
   const b=SEG[c],g=.06;[[g,0,1-g,0],[1,g,1,.5-g],[1,.5+g,1,1-g],[g,1,1-g,1],[0,.5+g,0,1-g],[0,g,0,.5-g],[g,.5,1-g,.5]].forEach((q,i)=>{if(b>>i&1)L(...q)})}x+=anda(c)}
  dg.lineCap='round';dg.shadowColor='#ff4a00';dg.strokeStyle='#ff6a1e';dg.lineWidth=e;dg.shadowBlur=a*.35;dg.stroke(tr);dg.shadowBlur=a*.12;dg.strokeStyle='#ffab4d';dg.lineWidth=e*.55;dg.stroke(tr)
  if(p.texto){dg.shadowBlur=a*.35;frase(dg,p.texto,m*.08,m*.065,alto,w-m*.13,'#ff8a35','#ff5a1e');dg.shadowBlur=0}}
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,dcv);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
}
// Quando a foto ou o vídeo foi feito: lê a anotação da câmera (EXIF ou MP4). Sem ela, vale a data do arquivo.
async function quando(f,video){
 const le=async(a,b)=>new DataView(await f.slice(a,b).arrayBuffer()),nome=(v,i)=>String.fromCharCode(...[0,1,2,3].map(k=>v.getUint8(i+k)))
 if(video){for(let i=0,n=0;n<60&&i+16<=f.size;n++){const v=await le(i,i+16);let t=v.getUint32(0),c=8;if(t===1){t=Number(v.getBigUint64(8));c=16}if(t<8)return null
   if(nome(v,4)==='moov'){const q=await le(i+c,i+c+32);if(nome(q,4)!=='mvhd')return null;const s=(q.getUint8(8)?Number(q.getBigUint64(12)):q.getUint32(12))-2082844800;return s>0?new Date(s*1e3):null}i+=t}return null}
 const v=await le(0,HEIC(f)?3e7:262144),u=new Uint8Array(v.buffer);let i=-1;for(let k=0;k<u.length-14;k++)if(u[k]===69&&u[k+1]===120&&u[k+2]===105&&u[k+3]===102&&!u[k+4]&&!u[k+5]&&(u[k+6]===73&&u[k+7]===73||u[k+6]===77&&u[k+7]===77)){i=k+6;break}
 if(i<0)return null;const e=u[i]===73,a=k=>v.getUint16(i+k,e),b=k=>v.getUint32(i+k,e),acha=(d,tag)=>{for(let k=0,n=a(d);k<n;k++)if(a(d+2+k*12)===tag)return b(d+2+k*12+8)}
 const raiz=b(4),x=acha(raiz,0x8769),o=(x&&(acha(x,0x9003)||acha(x,0x9004)))||acha(raiz,0x132);if(!o)return null
 const m=/^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(String.fromCharCode(...u.subarray(i+o,i+o+19)));return m&&+m[1]&&+m[2]&&+m[3]?new Date(+m[1],m[2]-1,+m[3],+m[4],+m[5],+m[6]):null
}
function acertarData(d){$('dia').value=isoDia(d);$('relogio').value=dois(d.getHours())+':'+dois(d.getMinutes());segundos=d.getSeconds()}
// Onde o flash aponta: média dos tons de pele mais centrais (não reconhece ninguém); sem pele, fica perto do centro.
let semente=.31,foco=[.5,.45],expo=1,ceu=0
const ehPele=(r,g,b)=>{const k=r-b,q=r-g;return r>60&&q>.08*r&&q<.45*r&&g>b&&k>.14*r&&k<.68*r}
function focar(px){
 // Foto estourada escurece e foto muito escura abre um pouco, antes do efeito; no meio, nada muda.
 const md=px.reduce((s,[r,g,b])=>s+.299*r+.587*g+.114*b,0)/px.length/255;expo=md>.5?1+Math.min(.9,(md-.5)*3.2):md<.16?1-Math.min(.28,(.16-md)*2.6):1
 let X=0,Y=0,S=0;px.forEach(([r,g,b],i)=>{i%=2304;const x=(i%48+.5)/48,y=(Math.floor(i/48)+.5)/48,p=ehPele(r,g,b)?1:0,v=p*Math.exp(-((x-.5)**2+(y-.42)**2)/.17);X+=v*x;Y+=v*y;S+=v})
 const c=Math.min(1,S/(px.length*.03)),lim=(v,a,b)=>Math.min(b,Math.max(a,v));foco=S?[lim(.5+(X/S-.5)*1.15*c,.16,.84),lim(.45+(Y/S-.45)*c,.28,.62)]:[.5,.45]
 // céu no alto da imagem: azul, claro ou de pôr do sol, e liso
 let z=0,q=0;px.forEach(([r,g,b],i)=>{const k=i%2304;if(k>671||k%48>46)return;q++;const y=.299*r+.587*g+.114*b,d=([r,g,b])=>Math.abs(.299*r+.587*g+.114*b-y);if(d(px[i+1])+d(px[i+48])<30&&((b>r*1.05+3&&b>40)||y>170||(r>150&&r-b>55&&y>95)))z++});z=Math.min(1,Math.max(0,(z/q-.2)/.35));ceu=z*z*(3-2*z)
 let h=7;for(let i=0;i<px.length;i+=37)h=(h*31+px[i][0]+px[i][1]*3+px[i][2]*7)%99991;return h/99991}
function focoTela(){const W=fonte.videoWidth||fonte.displayWidth||fonte.width,H=fonte.videoHeight||fonte.displayHeight||fonte.height,[x,y,a,b]=corte.r;return [(foco[0]*W-x)/a,1-(foco[1]*H-y)/b]}
// Recorte de pessoa, no próprio aparelho: separa quem aparece do fundo para o flash e a sombra. Não reconhece ninguém.
const LADO=256,gcv=document.createElement('canvas'),gg=gcv.getContext('2d',{willReadFrequently:true}),gm=new Float32Array(LADO*LADO),gt=new Float32Array(LADO*LADO*4),gl8=new Float32Array(LADO*LADO);gcv.width=gcv.height=LADO
let ia=null,iaVem=null,gente=0,duvida=0,marca='',ultimoT=-9,trocas=0
const carregarIA=()=>iaVem??=(async()=>{try{
 const u=n=>new URL('ia/'+n,document.baseURI).href,m=await import(u('visao.js'))
 ia=await m.ImageSegmenter.createFromOptions({wasmLoaderPath:u('vision_wasm_internal.js'),wasmBinaryPath:u('vision_wasm_internal.wasm')},{baseOptions:{modelAssetPath:u('selfie_segmenter.tflite'),delegate:'CPU'},runningMode:'IMAGE',outputConfidenceMasks:true,outputCategoryMask:false})
 return true}catch(e){console.info('Recorte de pessoa indisponível:',e?.message||e);return false}})()
// Uma olhada da IA em um pedaço da imagem (x, y, largura e altura de 0 a 1), esticado ou na proporção certa.
function olhar(x,y,a,b,proporcao){
 const [X,Y,W,H]=corte.r,sw=W*a,sh=H*b,k=LADO/Math.max(sw,sh),dw=proporcao?sw*k:LADO,dh=proporcao?sh*k:LADO,ox=(LADO-dw)/2,oy=(LADO-dh)/2
 gg.fillStyle='#000';gg.fillRect(0,0,LADO,LADO);gg.drawImage(fonte,X+W*x,Y+H*y,sw,sh,ox,oy,dw,dh)
 const r=ia.segment(gcv),v=r.confidenceMasks[0].getAsFloat32Array(),inteiro=!proporcao&&a===1&&b===1,m=inteiro?v.slice():new Float32Array(LADO*LADO);r.close();let s=0,du=0,pele=0
 for(const q of v){s+=q>.5;du+=q>.15&&q<.85}
 if(tipo!=='video'){const d=gg.getImageData(0,0,LADO,LADO).data;for(let i=0;i<v.length;i++)if(v[i]>.5&&ehPele(d[i*4],d[i*4+1],d[i*4+2]))pele++}
 if(!inteiro)for(let j=0;j<LADO;j++){const fy=oy+((j+.5)/LADO-y)/b*dh-.5;if(fy<oy-.5||fy>oy+dh-.5)continue
  for(let i=0;i<LADO;i++){const fx=ox+((i+.5)/LADO-x)/a*dw-.5;if(fx<ox-.5||fx>ox+dw-.5)continue
   const x0=Math.min(254,Math.max(0,Math.floor(fx))),y0=Math.min(254,Math.max(0,Math.floor(fy))),p=Math.min(1,Math.max(0,fx-x0)),q=Math.min(1,Math.max(0,fy-y0)),o=y0*LADO+x0
   m[j*LADO+i]=(v[o]*(1-p)+v[o+1]*p)*(1-q)+(v[o+LADO]*(1-p)+v[o+LADO+1]*p)*q}}
 return {m,s,d:du/(s+1),pele:pele/(s+1)}
}
// Região onde a primeira olhada viu gente, com folga: serve para foto pequena no meio de uma captura de tela.
function ondeHaGente(m,corte=.4,minimo=200){const cx=new Uint32Array(LADO),cy=new Uint32Array(LADO);let n=0;m.forEach((v,i)=>{if(v>corte){n++;cx[i%LADO]++;cy[i/LADO|0]++}});if(n<minimo)return null
 const lim=c=>{let s=0,a=0,b=LADO-1;for(let i=0;i<LADO;i++){s+=c[i];if(s<n*.03)a=i+1;if(s<n*.97)b=i+1}const f=(b-a)*.2;return [Math.max(0,a-f)/LADO,Math.min(LADO,b+f)/LADO]},[x0,x1]=lim(cx),[y0,y1]=lim(cy);return [x0,y0,x1-x0,y1-y0]}
const contar=m=>{let n=0;for(const v of m)n+=v>.5;return n}
// Fecha o quadro aos poucos até a dúvida cair, sem aceitar um recorte que perca gente já encontrada.
function aproximar(r,ver){
 const visto=contar(r.m);let atual=r
 for(let v=0;v<3&&atual.d>.12;v++){let melhor=atual
  for(const c of [.4,.75]){const z=ondeHaGente(atual.m,c);if(!z||z[2]*z[3]>.9)continue
   for(const pr of [false,true]){const q=ver(z,pr);if(q&&q.d<melhor.d*.95&&contar(q.m)>=visto*.75)melhor=q}}
  if(melhor===atual)break;atual=melhor}
 return atual}
// Média em janela quadrada de raio r, em duas passadas, numa grade de lado n.
function media(e,r,n=LADO){const a=new Float32Array(n*n),o=new Float32Array(n*n),s=new Float64Array(n)
 for(let b=0;b<n*n;b+=n){let q=0,c=r+1;for(let i=0;i<=r;i++)q+=e[b+i];for(let i=0;i<n;i++){a[b+i]=q/c;if(i+r+1<n){q+=e[b+i+r+1];c++}if(i>=r){q-=e[b+i-r];c--}}}
 for(let j=0;j<=r;j++)for(let i=0,b=j*n;i<n;i++)s[i]+=a[b+i]
 for(let j=0,c=r+1;j<n;j++){const b=j*n;for(let i=0;i<n;i++)o[b+i]=s[i]/c;if(j+r+1<n){const q=b+(r+1)*n;for(let i=0;i<n;i++)s[i]+=a[q+i];c++}if(j>=r){const q=b-r*n;for(let i=0;i<n;i++)s[i]-=a[q+i];c--}}
 return o}
// Filtro guiado (He, Sun e Tang, 2010): a borda do recorte passa a seguir cabelo, pele e tecido da foto.
function guiar(m){const n=LADO*LADO,[X,Y,W,H]=corte.r;gg.drawImage(fonte,X,Y,W,H,0,0,LADO,LADO);const d=gg.getImageData(0,0,LADO,LADO).data,I=gl8,II=new Float32Array(n),IP=new Float32Array(n)
 for(let i=0;i<n;i++){const v=(.299*d[i*4]+.587*d[i*4+1]+.114*d[i*4+2])/255;I[i]=v;II[i]=v*v;IP[i]=v*m[i]}
 const r=5,mi=media(I,r),mp=media(m,r),ii=media(II,r),ip=media(IP,r),a=new Float32Array(n),b=new Float32Array(n)
 for(let i=0;i<n;i++){a[i]=(ip[i]-mi[i]*mp[i])/(ii[i]-mi[i]*mi[i]+.0025);b[i]=mp[i]-a[i]*mi[i]}
 const A=media(a,2),B=media(b,2);for(let i=0;i<n;i++){gt[i*4]=A[i];gt[i*4+1]=B[i];gt[i*4+2]=m[i]}}
let modo=false
// Recorte da Polaroid. O da Noite azul, mais detalhado, está no bloco "noite".
function recortar(tempo){
 if(!ia||est!==2)return
 const video=tipo==='video',k=trocas+'|'+corte.r.map(Math.round)+'|'+(video?tempo:'');if(k===marca)return
 const seguido=video&&tempo>=ultimoT&&tempo-ultimoT<.25;if(seguido&&!gravando&&tempo-ultimoT<.06)return // na prévia, um quadro sim, outro não
 marca=k;ultimoT=tempo;gg.imageSmoothingQuality='low'
 try{let r=olhar(0,0,1,1,seguido&&modo),s=0
  if(!seguido){modo=false;if(r.d>.2){const p=olhar(0,0,1,1,true);if(p.d<r.d){r=p;modo=true}
   if(!video&&r.d>.2)r=aproximar(r,(z,pr)=>olhar(...z,pr))}}
  const m=r.m;for(let i=0;i<gm.length;i++){gm[i]=seguido?gm[i]*.35+m[i]*.65:m[i];s+=gm[i]>.5}
  duvida=r.d // recorte incerto (cena tremida, gente cortada): volta ao flash redondo
  const q=Math.min(1,Math.max(0,(s/gm.length-.012)/.02))*Math.min(1,Math.max(0,(.34-duvida)/.12));gente=seguido?gente*.8+q*.2:q
  guiar(gm)
  gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,texG);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,LADO,LADO,0,gl.RGBA,gl.FLOAT,gt)
 }catch(e){console.info('Recorte falhou:',e?.message||e);ia=null;gente=0}
}
// ---------- Noite azul ----------
// Tem desenho e recorte próprios: a imagem passa por 576 linhas (a definição do vídeo e das câmeras da época), a luz é lida
// em volta de cada ponto e o recorte segue a cor da foto. Os outros quatro efeitos não usam nada daqui.
const noite=(()=>{
// 1) reduz (F1, em cima)  2) suaviza: a foto nítida some um pouco dentro da desfocada, como no filme
const F2=CAB+`vec3 p(float x,float y){return texture(T,uv+vec2(x,y)*d).rgb;}
void main(){vec3 v=p(0.,0.),c=v+(p(1.7,0.)+p(-1.7,0.)+p(0.,1.7)+p(0.,-1.7))*.62+(p(1.7,1.7)+p(-1.7,1.7)+p(1.7,-1.7)+p(-1.7,-1.7))*.384;o=vec4(mix(v,c/5.016,.90),1.);}`
// 3) leitura de tons em 1/4 do tamanho: quanto é quente (pele, cabelo), se puxa para o creme, e a luz média de perto e de longe.
const F3=CAB+AMP+`void main(){vec2 z=1./d;vec3 c=amplia(T,uv,z/4.,2.).rgb;float a=fract(dot(floor(gl_FragCoord.xy),vec2(.7548,.5698)))-.5;
 o=vec4((c.r-c.b)/(max(c.r,max(c.g,c.b))+.04)*.5+.5,(c.r-c.g)/max(c.r-c.b,.02),sqrt(dot(amplia(T,uv,z/8.,3.).rgb,Y)),sqrt(dot(amplia(T,uv,z/32.,5.).rgb,Y)))+a/255.;}`
const FN=`#version 300 es
precision highp float;in vec2 uv;out vec4 o;
uniform sampler2D T,B,D,G,H,L,K,V,N,W,U;uniform vec2 R,Q;uniform float t,fino,forca,sem,gente,expo,fundo,flash,redonda;uniform vec2 foco;
const vec3 Y=vec3(.299,.587,.114);
#define C(r,g,b) (vec3(r,g,b)/255.)
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
// N guarda números sorteados: uma leitura dá quatro ruídos suaves de uma vez
vec4 n4(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture(N,(i+f+.5)/256.)-.5;}
float n(vec2 p){return n4(p).r;}
vec3 rampa(float x,vec3 a,vec3 b,vec3 c,vec3 d,vec3 e,vec3 q){return x<q.x?mix(a,b,x/q.x):x<q.y?mix(b,c,(x-q.x)/(q.y-q.x)):x<q.z?mix(c,d,(x-q.y)/(q.z-q.y)):mix(d,e,clamp((x-q.z)/(1.-q.z),0.,1.));}
${AMP}// Recorte da pessoa: a máscara é pequena, então cada ponto da foto grande usa a relação local entre cor e recorte (filtro guiado).
// Onde a cor não separa a pessoa do fundo (pele na frente de madeira), vale o contorno da IA.
float pessoa(vec2 u,vec4 q,vec3 c){vec4 g=amplia(G,u,vec2(textureSize(G,0)),0.);return smoothstep(.05,.95,mix(q.r,clamp(dot(g.rgb,c)+g.a,q.r-.40,q.r+.40),q.b));}
vec4 sorte(vec2 i){return texelFetch(N,ivec2(mod(i,256.)),0);}
float floco(vec2 p,float cel,float chance,float r0,float r1){vec2 i=floor(p/cel);vec4 a=sorte(i);if(a.x>chance)return 0.;vec4 b=sorte(i.yx+97.);vec2 v=p-(i+.2+.6*a.yz)*cel;float g=a.w*6.28,r=mix(r0,r1,b.x*b.y);v=vec2(cos(g)*v.x+sin(g)*v.y,(cos(g)*v.y-sin(g)*v.x)*(1.+.9*b.z));return (.35+.65*b.w)*smoothstep(r,r*.3,length(v));}
void main(){
 vec3 or=texture(T,uv).rgb;float s=min(R.x,R.y)/576.,f=floor(t*30.),asp=R.x/R.y,M=0.,sb=0.,larga=0.,be=0.,mi=0.;vec2 g=uv*R/s,df=(uv-foco)*(asp>1.?vec2(asp,1.):vec2(1.,1./asp));vec4 pe=vec4(0.);vec3 op=or;
 if(gente>0.){vec4 q=texture(H,uv);vec2 z=.25/vec2(textureSize(H,0));op=(texture(K,uv+z).rgb+texture(K,uv-z).rgb+texture(K,uv+vec2(z.x,-z.y)).rgb+texture(K,uv+vec2(-z.x,z.y)).rgb)*.25;M=pessoa(uv,q,op)*gente;larga=q.g;sb=texture(H,uv+vec2(-.022/max(asp,1.),.030*min(asp,1.))).a*(1.-M)*gente;pe=texture(V,uv);
  // "op" é a cor lida na definição do recorte: o grão do couro ou da lã não abre furos na borda
  // beirada: "a" diz quanto do ponto é cor do fundo ao lado (0 = pessoa, 1 = fundo). Onde há mistura, vale a cor da pessoa
  vec4 fu=texture(U,uv);vec3 v=fu.rgb-pe.rgb,w=op-pe.rgb;float dd=dot(v,v),a=dot(w,v)/max(dd,.001);be=pe.a*gente*(1.-smoothstep(.62,.86,larga));
  mi=pe.a*fu.a*gente*(1.-smoothstep(.80,.97,q.r))*smoothstep(.015,.06,dd)*(1.-smoothstep(.10,.22,length(w-a*v)));
  M*=1.-mi*smoothstep(.45,.85,a);mi*=smoothstep(.08,.32,a);} // quase só fundo: vira noite, sem deixar aro em volta do cabelo
 vec3 c=amplia(L,uv,Q,0.).rgb;vec4 to=texture(W,uv);float l3=to.b*to.b,l5=to.a*to.a;
 c+=clamp(dot(c,Y)-l3,-.02,.13)*.58; // foco suave: o lado claro das bordas acende
 if(fino>0.)c+=(or-texture(K,uv).rgb)*.10; // volta um pouco do detalhe fino da foto
 c=mix(c,clamp(c,min(op,pe.rgb)-.03,max(op,pe.rgb)+.03),be*M);c=mix(c,pe.rgb,mi*M); // na beirada, o desfoque não traz a cor do fundo para dentro da pessoa
 c=pow(max(c,0.),vec3(expo));
 // tom quente (pele, cabelo) lido em volta, para não manchar; na borda, só do lado da pessoa
 float m0=(c.r-c.b)/(max(c.r,max(c.g,c.b))+.04),m=mix(m0,to.r*2.-1.,.6);
 if(gente>0.){float mp=(pe.r-pe.b)/(max(pe.r,max(pe.g,pe.b))+.04),bo=pe.a*gente*M*smoothstep(.84,.58,larga);m=mix(m,m0,be*M);m=max(mix(m,m0,bo),mix(m,mix(m0,mp,.75),bo));m=mix(m,mp,max(.22*pe.a*gente,mi)*M);}m-=.10*(1.-smoothstep(.15,.42,to.g));
 // flash da câmera: só quem aparece recebe luz; o resto vira noite
 float redondo=exp(-pow(length(df*vec2(1.,.72))/.56,2.))*(1.+.10*n(uv*3.)),y=dot(c,Y),P=mix(redondo*redonda,M,gente),yf=y;vec3 k=c-y;
 // fundo: a luz é lida em relação à média do próprio fundo; o escuro fica marrom, o resto azul
 float q=yf/max(fundo,.20)*(1.-.34*sb)*(1.+.40*larga*larga)+.55*smoothstep(.22,.07,fundo);
 vec3 F=rampa(clamp(q/2.6,0.,1.),C(53,45,42),C(54,53,88),C(61,72,146),C(86,102,182),C(134,146,204),vec3(.12,.38,.66))+k*.10;
 // pessoa: a luz geral é contida e as dobras aparecem; na beirada vale a cor dela, não a mistura com o fundo
 if(gente>0.){c=mix(c,pow(max(pe.rgb,0.),vec3(expo)),.85*pe.a*gente*(1.-smoothstep(.35,.98,M)));}
 float fl=mix(mix(1.,flash,.35),flash,smoothstep(.10,.30,m)*smoothstep(.015,.10,dot(c,Y)));c*=pow(max(dot(c,Y),.03),fl-1.);y=dot(c,Y);k=c-y;
 float b3=pow(max(l3,.02),expo*fl),b5=pow(max(l5,.02),expo*fl),sp=smoothstep(.12,mix(.46,.30,gente),m)*smoothstep(.10,.28,y);
 float base=mix(b3,b5,.5),alto=base<.45?base:.45+(base-.45)*mix(.44,.62,sp),d=clamp(y/base,.55,1.35),v=alto*pow(d,mix(1.,mix(1.5+1.6*smoothstep(.5,.8,base),1.38,sp),smoothstep(.06,.30,base)));
 v=clamp(v*(.90+.16*redondo)*(1.-.06*sp),0.,1.);float z=pow(v,.85)*1.12;
 vec3 A=mix(rampa(clamp(z,0.,1.),C(49,43,43),C(76,71,86),C(150,152,207),C(186,200,232),C(211,246,245),vec3(.22,.5,.78))+k*.45,
  rampa(clamp(z,0.,1.),C(44,36,32),C(98,80,64),C(164,140,116),C(212,192,166),C(240,234,220),vec3(.3,.62,.86))+k*mix(.50,.24,smoothstep(.35,.75,z)),sp*.92);
 c=mix(F,A,P);
 vec3 b=texture(B,uv).rgb*min(1.,1.5/expo-.5)*mix(1.,.25+.75*larga,gente)*(1.-.6*P);
 c=1.-(1.-clamp(c,0.,1.))*(1.-clamp(b*vec3(.30,.38,.47),0.,.9));
 vec2 ps=256.*vec2(h(vec2(f,3.)),h(vec2(f,8.)));float gm=n(g*.62+ps)+.7*n(g*.30-ps);
 { // reflexo magenta embaixo
  float v=exp(-pow((uv.y+.02)/.11,2.))*(.55+.45*cos(uv.x*3.4+.5*sin(t*.7)));c=1.-(1.-c)*(1.-v*vec3(.36,.08,.34)*(.72+.1*sin(t*1.3)));c+=gm*(.018+.03*exp(-uv.y*6.))*vec3(1.1,.8,1.1);
  // neve caindo na frente do flash: poeira fina e flocos maiores, fora de foco
  vec2 q=g+vec2(7.*sin(t*.6+g.y*.012),t*38.)+sem*400.,q2=g+vec2(11.*sin(t*.5+1.),t*64.)+sem*900.;
  float ne=.34*floco(q,17.,.44,.5,1.4)+.62*floco(q+91.,44.,.50,.9,3.0)+.72*floco(q2,104.,.46,2.,5.4);c+=vec3(.80,.86,1.)*ne*(1.-.75*P)*smoothstep(.05,.2,length(df));
 }
 vec4 dt=texture(D,uv);c=clamp(c,0.,1.)*(1.-dt.a)+dt.rgb;
 o=vec4(mix(or,clamp(c,0.,1.),forca),1.);
}`
const FINO=512,gm=new Float32Array(LADO*LADO)
let PF,PN,lw=0,lh=0,fita=null,nitida,tom,tam='',texG,texH,texV,texU,texN
let gente=0,redonda=.9,duvida=0,fundo=.4,corpo=.45,marca='',feito=-1,ultimoT=-9
function iniciar(){
 PF=[F1,F2,F3].map(programa);PN=programa(FN);for(const p of [...PF,PN]){gl.useProgram(p.p);'TBDGHLKVNWU'.split('').forEach((k,i)=>p.u[k]&&gl.uniform1i(p.u[k],i))}
 gl.activeTexture(gl.TEXTURE8);texN=textura();const v=new Uint8Array(262144);let q=20031980;for(let i=0;i<v.length;i++){q=Math.imul(q^q>>>15,0x2c1b3c6d)+i|0;v[i]=(q^q>>>13)>>>9}
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.REPEAT);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,v);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);[texG,texH,texV,texU]=[1,2,3,4].map(textura)}
// Telas de trabalho, refeitas quando o tamanho da imagem muda.
function telas(){
 const k=w+'x'+hh;if(k===tam)return;tam=k;for(const a of [fita,nitida,tom])if(a){gl.deleteTexture(a.t);gl.deleteFramebuffer(a.f)}
 const z=Math.min(576/Math.min(w,hh),2048/Math.max(w,hh)),tela=(x,y,dentro,tipo,mapa)=>{const t=textura(),f=gl.createFramebuffer();gl.texImage2D(gl.TEXTURE_2D,0,dentro,x,y,0,gl.RGBA,tipo,null);if(mapa){gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D)}gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return {t,f,x,y}}
 lw=Math.max(1,Math.round(w*z));lh=Math.max(1,Math.round(hh*z));nitida=tela(lw,lh,gl.RGB10_A2,gl.UNSIGNED_INT_2_10_10_10_REV);fita=tela(lw,lh,gl.RGB10_A2,gl.UNSIGNED_INT_2_10_10_10_REV,true);tom=tela(Math.max(1,lw>>2),Math.max(1,lh>>2),gl.RGBA,gl.UNSIGNED_BYTE)}
// Se a pessoa encosta na beira da região olhada, a região abre daquele lado: nenhum recorte pode terminar reto no meio da foto.
function olharInteiro([x,y,a,b],pr){let r;for(let v=0;v<5;v++){r=olhar(x,y,a,b,pr);const n=LADO-1,x0=x*LADO+1|0,x1=Math.min(n,(x+a)*LADO-2|0),y0=y*LADO+1|0,y1=Math.min(n,(y+b)*LADO-2|0),c=[0,0,0,0]
  for(let i=y0;i<=y1;i++){c[0]+=r.m[i*LADO+x0]>.5;c[2]+=r.m[i*LADO+x1]>.5}for(let i=x0;i<=x1;i++){c[1]+=r.m[y0*LADO+i]>.5;c[3]+=r.m[y1*LADO+i]>.5}
  const [e,t,d,f]=[c[0]>2&&x>0,c[1]>2&&y>0,c[2]>2&&x+a<.999,c[3]>2&&y+b<.999];if(r.inteiro=!(e||t||d||f))break
  const X=Math.min(1,x+a*(d?1.35:1)),Y=Math.min(1,y+b*(f?1.35:1));if(e)x=Math.max(0,x-a*.35);if(t)y=Math.max(0,y-b*.35);a=X-x;b=Y-y}
 return r}
// Gente pequena na paisagem: a IA olha janelas que têm tom de pele, das maiores às menores. Só vale recorte seguro e com
// pele dentro: árvore, pedra e montanha às vezes parecem gente para a IA, mas falham em um dos dois.
function procurar(){
 const [X,Y,W,H]=corte.r,n=64,mn=Math.min(W,H),vale=r=>r.d<.25&&r.pele>.09&&r.s>450;gg.drawImage(fonte,X,Y,W,H,0,0,n,n);const d=gg.getImageData(0,0,n,n).data
 for(const e of [1,.6,.36]){const l=mn*e,nx=Math.max(1,Math.ceil(W/l*1.6-.6)),ny=Math.max(1,Math.ceil(H/l*1.6-.6)),L=[];if(e===1&&nx*ny===1)continue
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const x=nx>1?(1-l/W)*i/(nx-1):(1-l/W)/2,y=ny>1?(1-l/H)*j/(ny-1):(1-l/H)/2;let p=0
   for(let v=Math.ceil(y*n);v<(y+l/H)*n&&v<n;v++)for(let u=Math.ceil(x*n);u<(x+l/W)*n&&u<n;u++){const o=(v*n+u)*4;p+=ehPele(d[o],d[o+1],d[o+2])}
   if(p>1)L.push([x,y,p])}
  let x0=1,y0=1,x1=0,y1=0;for(const [x,y] of L.sort((a,b)=>b[2]-a[2]).slice(0,10)){const r=olhar(x,y,l/W,l/H);if(!vale(r))continue;const z=ondeHaGente(r.m,.5,20);if(z){x0=Math.min(x0,z[0]);y0=Math.min(y0,z[1]);x1=Math.max(x1,z[0]+z[2]);y1=Math.max(y1,z[1]+z[3])}}
  if(x1<=x0)continue
  // a região achada, com folga, em uma olhada só: assim nenhum recorte termina reto na beira de uma janela
  const fx=Math.max(.02,(x1-x0)*.18),fy=Math.max(.02,(y1-y0)*.14),q=[Math.max(0,x0-fx),Math.max(0,y0-fy)];q.push(Math.min(1,x1+fx)-q[0],Math.min(1,y1+fy)-q[1])
  const r=[false,true].map(p=>olharInteiro(q,p)).filter(r=>r.inteiro&&vale(r)).sort((a,b)=>a.d-b.d)[0];if(r){r.achado=true;return r}}
 return null}
const ler=(v,n,x,y)=>{const a=Math.min(n-1.001,Math.max(0,x)),b=Math.min(n-1.001,Math.max(0,y)),i=a|0,j=b|0,p=a-i,q=b-j,o=j*n+i;return (v[o]*(1-p)+v[o+1]*p)*(1-q)+(v[o+n]*(1-p)+v[o+n+1]*p)*q}
// Na foto, a IA olha de novo alguns pedaços ampliados da pessoa. Só vale o pedaço que concorda com a visão geral, e ele muda apenas a borda.
function refinar(m){
 const N=FINO,g=new Float32Array(N*N),k=LADO/N;for(let j=0;j<N;j++)for(let i=0;i<N;i++)g[j*N+i]=ler(m,LADO,(i+.5)*k-.5,(j+.5)*k-.5)
 const z=ondeHaGente(m,.5);if(!z)return g
 const [X,Y,W,H]=corte.r,dentro=media(media(g,10,N),10,N),x0=z[0]*W,y0=z[1]*H,bw=z[2]*W,bh=z[3]*H,lado=Math.min(W,H,Math.max(bw,bh*.55)),L=[]
 for(const e of [1,.62]){const l=lado*e,nx=Math.max(1,Math.ceil(bw/l*1.7-.7)),ny=Math.max(1,Math.ceil(bh/l*1.7-.7));for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const x=Math.min(W-l,Math.max(0,nx>1?x0+(bw-l)*i/(nx-1):x0+(bw-l)/2)),y=Math.min(H-l,Math.max(0,ny>1?y0+(bh-l)*j/(ny-1):y0+(bh-l)/2));let b=0
  for(let v=2;v<62;v++)for(let u=2;u<62;u++){const d=dentro[Math.min(N-1,((y+l*v/64)/H*N)|0)*N+Math.min(N-1,((x+l*u/64)/W*N)|0)];b+=d>.05&&d<.95}
  if(b>150)L.push([x,y,l,b*(y<y0+bh*.45?1.6:1)])}}
 const soma=new Float32Array(N*N),peso=new Float32Array(N*N),cobre=new Float32Array(N*N);let aceitos=0
 for(const [x,y,l] of L.sort((a,b)=>b[3]-a[3]).slice(0,12)){
  gg.drawImage(fonte,X+x,Y+y,l,l,0,0,LADO,LADO);const r=ia.segment(gcv),v=r.confidenceMasks[0].getAsFloat32Array().slice();r.close()
  const i0=Math.max(0,Math.ceil(x/W*N)),i1=Math.min(N,Math.floor((x+l)/W*N)),j0=Math.max(0,Math.ceil(y/H*N)),j1=Math.min(N,Math.floor((y+l)/H*N)),V=new Float32Array((i1-i0)*(j1-j0));let ruim=0,gente=1
  for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){const a=ler(v,LADO,(((i+.5)/N*W-x)/l)*LADO-.5,(((j+.5)/N*H-y)/l)*LADO-.5),d=dentro[j*N+i];V[(j-j0)*(i1-i0)+i-i0]=a;gente+=d>.5;ruim+=(d>.97&&a<.5)||(d<.03&&a>.5)}
  if(ruim/gente>.05)continue;aceitos++
  for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){const u=(i+.5)/N*W-x,q=(j+.5)/N*H-y,c=Math.min(x>1?u/(l*.16):1,x+l<W-1?(l-u)/(l*.16):1,y>1?q/(l*.16):1,y+l<H-1?(l-q)/(l*.16):1,1);if(c<=0)continue
   const o=j*N+i,w=c/l**.4;soma[o]+=w*V[(j-j0)*(i1-i0)+i-i0];peso[o]+=w;cobre[o]=Math.max(cobre[o],c)}}
 for(let i=0;i<N*N;i++)if(peso[i]){const d=dentro[i],b=Math.min(1,Math.max(0,Math.min(d-.01,.99-d)/.03));const c=cobre[i]*b;g[i]=g[i]*(1-c)+soma[i]/peso[i]*c}
 refinar.pedacos=aceitos+'/'+L.length;return g}
// Filtro guiado (He, Sun e Tang, 2010): a borda do recorte passa a seguir cabelo, pele e tecido da foto.
// Na foto a guia é a cor (loiro contra neve azul tem quase a mesma luz); no vídeo, só a luz, que é mais rápida.
let gt,gh,gfv=null
function guiar(m,N,colorida,novo){const n=N*N,[X,Y,W,H]=corte.r,V=()=>new Float32Array(n);let cx=gg;if(N!==LADO){gfv??=document.createElement('canvas');gfv.width=gfv.height=N;cx=gfv.getContext('2d',{willReadFrequently:true});cx.imageSmoothingQuality='medium'}
 cx.drawImage(fonte,X,Y,W,H,0,0,N,N);const d=cx.getImageData(0,0,N,N).data;if(!gt||gt.length!==n*4){gt=new Float32Array(n*4);gh=new Float32Array(n*4)}
 if(novo)m=cores(d,m,N,colorida)
 let q=0,z=0,qp=0,zp=0;const I=colorida?[V(),V(),V()]:[V()]
 for(let i=0;i<n;i++){const r=d[i*4]/255,g=d[i*4+1]/255,b=d[i*4+2]/255,v=.299*r+.587*g+.114*b;if(colorida){I[0][i]=r;I[1][i]=g;I[2][i]=b}else I[0][i]=v;if(m[i]<.3){q+=v;z++}else if(m[i]>.8){qp+=v;zp++}}
 guiar.pessoa=zp?qp/zp:.45
 const r=colorida?6:5,e=colorida?.0012:.0025,M=x=>media(x,r,N),vezes=(x,y)=>{const o=V();for(let i=0;i<n;i++)o[i]=x[i]*y[i];return M(o)},mi=I.map(M),mp=M(m),ip=I.map(x=>vezes(x,m)),b=V(),a=I.map(V)
 let separa=null;const ps=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)}
 if(colorida){separa=V();const mm=vezes(m,m),[R,G,B]=I,[mr,mg,mb]=mi,rr=vezes(R,R),rg=vezes(R,G),rb=vezes(R,B),g2=vezes(G,G),gb=vezes(G,B),bb=vezes(B,B)
  for(let i=0;i<n;i++){const x=mr[i],y=mg[i],w=mb[i],p=mp[i],A=rr[i]-x*x+e,C=rg[i]-x*y,D=rb[i]-x*w,E=g2[i]-y*y+e,F=gb[i]-y*w,K=bb[i]-w*w+e,u=ip[0][i]-x*p,v=ip[1][i]-y*p,t=ip[2][i]-w*p
   const c0=E*K-F*F,c1=D*F-C*K,c2=C*F-D*E,dt=A*c0+C*c1+D*c2
   const ar=(c0*u+c1*v+c2*t)/dt,ag=(c1*u+(A*K-D*D)*v+(C*D-A*F)*t)/dt,ab=(c2*u+(C*D-A*F)*v+(A*E-C*C)*t)/dt;a[0][i]=ar;a[1][i]=ag;a[2][i]=ab;b[i]=p-ar*x-ag*y-ab*w;const vm=mm[i]-p*p;separa[i]=vm<.01?1:ps(.30,.62,(ar*u+ag*v+ab*t)/vm)}separa=media(separa,2,N)
 }else{const x=mi[0],ii=vezes(I[0],I[0]);for(let i=0;i<n;i++){const k=(ip[0][i]-x[i]*mp[i])/(ii[i]-x[i]*x[i]+e);a[0][i]=k;b[i]=mp[i]-k*x[i]}}
 const A=a.map(x=>media(x,2,N)),Bm=media(b,2,N),l=Math.round(N*.035),L=media(media(m,l,N),l,N),rs=N>LADO?2:1,S=media(media(m,rs,N),rs,N),so=Math.round(N*.014),O=media(media(m,so,N),so,N),k=[.299,.587,.114];if(separa){const z=media(media(m,4,N),4,N);for(let i=0;i<n;i++)S[i]=S[i]*separa[i]+ps(.10,.88,z[i])*(1-separa[i])}
 for(let i=0;i<n;i++){for(let c=0;c<3;c++)gt[i*4+c]=colorida?A[c][i]:A[0][i]*k[c];gt[i*4+3]=Bm[i];gh[i*4]=S[i];gh[i*4+1]=L[i];gh[i*4+2]=separa?separa[i]:1;gh[i*4+3]=O[i]}
 return z?q/z:.4}
// Cor média da pessoa e do fundo em volta de cada ponto, numa grade pequena. Com "limpar", o que está na borda e tem
// a cor do fundo ao lado (neve entre os fios de cabelo, por exemplo) sai da máscara.
const MINI=128,gp=new Float32Array(MINI*MINI*4),gu=new Float32Array(MINI*MINI*4)
function cores(d,m,N,limpar){const n=MINI,k=N/n,A=()=>new Float32Array(n*n),c=[A(),A(),A(),A()],g=A();for(let j=0;j<n;j++)for(let i=0;i<n;i++){const o=j*n+i;let M=0;for(let b=0;b<k;b++)for(let a=0;a<k;a++){const p=(j*k+b)*N+i*k+a;M+=m[p];for(let x=0;x<3;x++)c[x][o]+=d[p*4+x]}g[o]=M/k/k;for(let x=0;x<3;x++){c[x][o]/=255*k*k;c[3][o]+=c[x][o]**2}}
 const l=media(g,2,n),largo2=(x,r)=>media(media(x,r,n),r,n),lado=w=>{const f=x=>{const p=largo2(x,2),q=largo2(x,6),z=largo2(x,14);return p.map((v,i)=>v+.05*q[i]+.002*z[i])},u=f(w);return [c.map(x=>f(x.map((v,i)=>v*w[i])).map((v,i)=>v/(u[i]+1e-6))),u]}
 const [pe,up]=lado(l.map(v=>Math.max(0,(v-.95)/.05)));for(let i=0;i<n*n;i++){for(let x=0;x<3;x++)gp[i*4+x]=pe[x][i];gp[i*4+3]=Math.min(1,up[i]/.004)}
 if(!limpar){gu.fill(0);return m}
 const [fu,uf]=lado(l.map(v=>Math.max(0,(.06-v)/.06)));for(let i=0;i<n*n;i++){for(let x=0;x<3;x++)gu[i*4+x]=fu[x][i];gu[i*4+3]=Math.min(1,uf[i]/.004)}
 const largo=largo2(g,4),ps=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)}
 const V=()=>new Float32Array(N*N),fe=V(),al=V(),igual=V(),o=m.slice(),vf=A().map((_,i)=>Math.sqrt(Math.max(0,fu[3][i]-fu[0][i]**2-fu[1][i]**2-fu[2][i]**2)))
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const p=j*N+i,u=(i+.5)/k-.5,v=(j+.5)/k-.5,q=ler(largo,n,u,v);if(q>.985||q<.05)continue
  const perto=ps(.0004,.004,ler(up,n,u,v))*ps(.0004,.004,ler(uf,n,u,v));if(!perto)continue
  let dd=0,dc=0,cc=0;for(let x=0;x<3;x++){const f=ler(fu[x],n,u,v),e=ler(pe[x],n,u,v)-f,w=d[p*4+x]/255-f;dd+=e*e;dc+=e*w;cc+=w*w}
  const a=dc/Math.max(dd,1e-3),fora=Math.sqrt(Math.max(0,cc-a*a*dd)),r=perto*ps(.05,.16,q),dv=ler(vf,n,u,v),liso=(1-ps(.05,.12,dv))*ps(.10+dv,.20+2*dv,Math.sqrt(cc)) // fundo liso: o que destoa dele é da pessoa
  const f1=r*ps(.02,.08,dd)*Math.max(1-ps(.82,.94,q),(1-ps(.90,.985,q))*(1-ps(.92,.995,m[p])))*(1-ps(.07,.18,fora));fe[p]=Math.max(f1,liso*r);al[p]=Math.max(ps(.20,.62,a)*(f1>0?1:0),liso);igual[p]=ps(.10,.20,dd)*(1-ps(.04,.08,Math.sqrt(cc)))}
 // só volta o que é fino, como fio de cabelo; uma área larga da mesma cor ao lado (poste, parede) continua fundo
 const extra=media(media(al.map((v,i)=>fe[i]*v*(m[i]<.3?1:0)),5,N),5,N),mu=V()
 for(let i=0;i<N*N;i++){const e=al[i]-m[i];mu[i]=fe[i]*e*(e<0?1:.85*(1-ps(.12,.28,extra[i])))}
 const sv=media(mu,1,N);for(let i=0;i<N*N;i++)o[i]=Math.min(1,Math.max(0,m[i]+sv[i]*.6+mu[i]*.4))
 // só sai da pessoa o que se liga ao lado de fora: um ponto da cor da parede cercado de cabelo, como na risca, continua sendo cabelo
 const fora=V(),fila=[],entra=i=>{if(!fora[i]&&o[i]<.6){fora[i]=1;fila.push(i)}};for(let i=0;i<N*N;i++)if(m[i]<.5)entra(i)
 while(fila.length){const i=fila.pop(),x=i%N;if(x)entra(i-1);if(x<N-1)entra(i+1);if(i>=N)entra(i-N);if(i<N*N-N)entra(i+N)}
 const viz=media(fora,2,N);for(let i=0;i<N*N;i++)if(!fora[i]&&m[i]>o[i])o[i]+=(m[i]-o[i])*(1-Math.min(1,viz[i]*4))*(1-igual[i])
 // falha curta no meio do corpo: há gente dos dois lados na mesma linha e a cor não é a do fundo, ou ela está toda cercada
 const F=Math.round(N*.055),fe2=V();for(let j=F;j<N-F;j++)for(let i=F;i<N-F;i++){const p=j*N+i;if(o[p]>.8||largo[(j/k|0)*n+(i/k|0)]<.2)continue
  const cor=fe[p]*al[p];let perto=0,curto=0;for(const D of [1,N,N+1,N-1]){let a=0,b=0;for(let s=1;s<F&&!(a&&b);s++){if(!a&&o[p+s*D]>.8)a=s;if(!b&&o[p-s*D]>.8)b=s;if((a||s)+(b||s)>F)break}if(a&&b){perto++;curto+=a+b<F*.55}}
  fe2[p]=curto===4?1:perto?ps(.35,.7,cor):0}
 const fx=media(fe2,1,N);for(let i=0;i<N*N;i++)o[i]=Math.max(o[i],Math.min(1,fx[i]*1.15))
 return o}
let modo=false,vezes=0,vista=null
// Corte de cena: compara uma miniatura do quadro com a do anterior. Sem isso, o recorte da cena passada aparece por alguns quadros.
function cortou(){const n=32,v=cortou.t??=document.createElement('canvas');v.width=v.height=n;const x=cortou.x??=v.getContext('2d',{willReadFrequently:true}),[X,Y,W,H]=corte.r;x.drawImage(fonte,X,Y,W,H,0,0,n,n);const d=x.getImageData(0,0,n,n).data,a=new Float32Array(n*n);let s=0;for(let i=0;i<a.length;i++){a[i]=(d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11)/255;if(vista)s+=Math.abs(a[i]-vista[i])}
 vista=a;return s/a.length}
function recortar(tempo){
 if(!ia)return
 if(trocas!==feito){feito=trocas;gente=0;ultimoT=-9} // arquivo novo começa do zero
 const video=tipo==='video',k=trocas+'|'+corte.r.map(Math.round)+'|'+(video?tempo:'');if(k===marca)return
 let seguido=video&&tempo>=ultimoT&&tempo-ultimoT<.25;if(seguido&&!gravando&&tempo-ultimoT<.06)return // na prévia, um quadro sim, outro não
 if(video&&cortou()>.11)seguido=false
 marca=k;ultimoT=tempo;gg.imageSmoothingQuality='medium'
 try{let r=olhar(0,0,1,1,seguido&&modo),s=0
  if(!seguido){modo=false;if(r.d>.2){const p=olhar(0,0,1,1,true);if(p.d<r.d){r=p;modo=true}}
   if(!video&&(r.d>.2||r.s<800)){const a=r.s<800?r:aproximar(r,(z,pr)=>{const q=olharInteiro(z,pr);return q.inteiro&&q});r=a.d<=.2&&a.s>=800&&a.pele>.05?a:procurar()||(a.pele>.05?a:{...a,d:1})}}
  const m=r.m;for(let i=0;i<gm.length;i++){gm[i]=seguido?gm[i]*.35+m[i]*.65:m[i];s+=gm[i]>.5}
  duvida=r.d // recorte incerto (cena tremida, gente cortada): volta ao flash redondo
  const ha=r.achado?1:Math.min(1,Math.max(0,(s/gm.length-.012)/.02)),q=ha*Math.min(1,Math.max(0,(.34-duvida)/.12)),rd=.30+.60*ha;redonda=seguido?redonda*.8+rd*.2:rd;gente=seguido?gente*.8+q*.2:q
  const N=video?LADO:FINO,claro=guiar(video?gm:refinar(gm),N,!video,!video||vezes++%4===0);fundo=seguido?fundo*.9+claro*.1:claro;corpo=seguido?corpo*.9+guiar.pessoa*.1:guiar.pessoa // médias de luz do fundo e da pessoa: a noite e o flash são medidos a partir delas
  gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,texG);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,N,N,0,gl.RGBA,gl.FLOAT,gt)
  gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,texV);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,MINI,MINI,0,gl.RGBA,gl.FLOAT,gp)
  gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_2D,texU);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,MINI,MINI,0,gl.RGBA,gl.FLOAT,gu)
  gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,texH);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,N,N,0,gl.RGBA,gl.FLOAT,gh)
 }catch(e){console.info('Recorte falhou:',e?.message||e);ia=null;gente=0}
}
// A imagem original já está na placa de vídeo e o brilho já foi calculado (veja "desenhar").
function pintar(tempo,forca){
 if(!PN)iniciar();gl.activeTexture(gl.TEXTURE0);telas()
 const razao=w/lw;let de=tex;const passo=(p,a)=>{gl.useProgram(p.p);gl.bindFramebuffer(gl.FRAMEBUFFER,a.f);gl.viewport(0,0,a.x,a.y);gl.bindTexture(gl.TEXTURE_2D,de);gl.uniform2f(p.u.d,1/lw,1/lh);if(p.u.n)gl.uniform1i(p.u.n,Math.min(4,Math.max(1,Math.ceil(razao*.75))));gl.drawArrays(gl.TRIANGLES,0,3);de=a.t}
 passo(PF[0],nitida);passo(PF[1],fita);gl.bindTexture(gl.TEXTURE_2D,de);gl.generateMipmap(gl.TEXTURE_2D);passo(PF[2],tom)
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,hh);gl.useProgram(PN.p)
 for(const [i,t] of [[1,alvo[1].t],[3,texG],[4,texH],[5,fita.t],[6,nitida.t],[7,texV],[8,texN],[9,tom.t],[10,texU],[0,tex]]){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)}
 const u=PN.u,foi=ia?gente:0,lp=Math.min(.9,Math.max(.05,corpo**expo)),flash=Math.min(1.08,Math.max(.55,Math.log(.47)/Math.log(lp))) // pessoa escura ganha mais luz, pessoa clara um pouco menos
 for(const [k,v] of Object.entries({t:tempo,forca,sem:semente,expo,fundo:Math.max(.02,fundo)**expo,gente:foi,redonda:ia?redonda:.9,flash:1+(flash-1)*foi,fino:razao>1.1?1:0}))gl.uniform1f(u[k],v)
 gl.uniform2f(u.R,w,hh);gl.uniform2f(u.Q,lw,lh);gl.uniform2f(u.foco,...focoTela());gl.drawArrays(gl.TRIANGLES,0,3)
}
return {recortar:t=>{if(!PN)iniciar();recortar(t)},pintar,estado:()=>({ia:!!ia,gente,duvida,expo,pedacos:refinar.pedacos})}
})()
// Linhas da TV: nunca mais finas que 2,4 pontos de quem está vendo, senão viram ondas falsas. Só pesa em imagem pequena e na prévia, que o navegador encolhe.
const linhaDaTela=s=>Math.min(1,s*(previa&&cv.clientWidth?cv.clientWidth*devicePixelRatio/w:1)/1.125)
function desenhar(tempo=0,forca=original?0:1){
 if(!gl||!fonte)return
 // vídeo sem corte nem data vai direto para a placa de vídeo, sem passar por outro canvas
 const data=emFita()&&!original&&partes(tempo),direto=tipo==='video'&&corte.todo&&!data
 if(!direto)cc.drawImage(fonte,...corte.r,0,0,w,hh)
 if(!original)(est===3?noite.recortar:recortar)(tempo)
 if(data)filmadora(tempo)
 else if(!emFita())filme()
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,direto?fonte:corte)
 const s=Math.min(w,hh)/576
 gl.useProgram(PB.p);gl.uniform1i(PB.u.T,0)
 for(let i=0;i<4;i++){const a=alvo[i%2],r=(i<2?1.1:2.6)*s;gl.bindFramebuffer(gl.FRAMEBUFFER,a.f);gl.viewport(0,0,a.x,a.y);gl.bindTexture(gl.TEXTURE_2D,i?alvo[1-i%2].t:tex);gl.uniform2f(PB.u.d,i%2?0:r/w,i%2?r/hh:0);gl.uniform1f(PB.u.corte,i?-1:est===1?.45:.6);gl.drawArrays(gl.TRIANGLES,0,3)}
 if(est===3)return noite.pintar(tempo,forca)
 telasDaEpoca()
 for(const [p,de,a] of [[PR,tex,reduzida],[PS,reduzida.t,epoca]]){gl.useProgram(p.p);gl.bindFramebuffer(gl.FRAMEBUFFER,a.f);gl.viewport(0,0,lw,lh);gl.bindTexture(gl.TEXTURE_2D,de);gl.uniform1i(p.u.T,0)
  if(p===PR){gl.uniform2f(p.u.d,1/lw,1/lh);gl.uniform1i(p.u.n,Math.min(6,Math.max(1,Math.ceil(w/lw*.75))))}else{gl.uniform2f(p.u.R,lw,lh);gl.uniform1i(p.u.E,est);gl.uniform1f(p.u.t,tempo);gl.uniform1f(p.u.sem,semente)}gl.drawArrays(gl.TRIANGLES,0,3)}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,hh);gl.useProgram(P.p)
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,alvo[1].t);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex)
 gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,epoca.t);const u=P.u;gl.uniform1i(u.S,4);gl.uniform2f(u.Q,lw,lh);gl.uniform1i(u.T,0);gl.uniform1i(u.B,1);gl.uniform1i(u.D,2);gl.uniform2f(u.R,w,hh);gl.uniform1i(u.E,est);gl.uniform1f(u.t,tempo);gl.uniform1f(u.forca,forca);gl.uniform1f(u.sem,semente);gl.uniform2f(u.foco,...focoTela());gl.uniform1f(u.expo,expo);gl.uniform1f(u.ceu,ceu);gl.uniform1f(u.linha,linhaDaTela(s));gl.uniform1f(u.gente,ia?gente:0);gl.uniform1i(u.G,3);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,texG);gl.activeTexture(gl.TEXTURE0)
 gl.drawArrays(gl.TRIANGLES,0,3)
}
const atualizar=()=>{if(tipo==='foto'||vid.paused)desenhar(tipo==='video'?vid.currentTime:1.2)}
let encaixe=0;new ResizeObserver(()=>{if(est===1&&!gravando){cancelAnimationFrame(encaixe);encaixe=requestAnimationFrame(atualizar)}}).observe(cv)
// Um único ciclo de desenho por vez: cada chamada nova encerra a anterior, e ele para quando o vídeo pausa.
let volta=0
function laco(v=++volta){if(v!==volta||tipo!=='video'||vid.paused)return;desenhar(vid.currentTime);vid.requestVideoFrameCallback?vid.requestVideoFrameCallback(()=>laco(v)):requestAnimationFrame(()=>laco(v))}
vid.addEventListener('play',()=>laco())
function usar(f,t,n){trocas++;lugar=null;gente=0;fonte=f;tipo=t;nome=n;medir();$('salvar').textContent=t==='video'?'Salvar vídeo':'Salvar foto';$('tocar').hidden=t!=='video';atualizar()}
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
// HEIC e HEIF são o padrão de muitos celulares, e quase nenhum navegador abre. No app Android, quem converte é o próprio celular.
const HEIC=f=>/hei[cf]/i.test(f.type)||/\.hei[cf]s?$/i.test(f.name)
const peloCelular=async()=>{const r=await fetch('foto-escolhida?'+abertura);if(!r.ok)throw Error('o celular não converteu');return createImageBitmap(await r.blob())}
const foto=async f=>{
 const app=!!window.Estudio80Android,antes=app&&(HEIC(f)||f.size>12e6)
 if(antes)try{return await peloCelular()}catch{}
 try{return await createImageBitmap(f,{imageOrientation:'from-image'})}catch{}
 const i=new Image(),u=URL.createObjectURL(f);i.src=u
 try{await i.decode();return i}catch(e){URL.revokeObjectURL(u);if(app&&!antes)return peloCelular();throw e}
}
let abertura=0,escolheu=false
async function abrir(f){
 if(!f||gravando)return;const vez=++abertura;escolheu=false;pronto=null;const n=f.name.replace(/\.[^.]+$/,'');aviso('Abrindo…')
 const video=f.type.startsWith('video')||/\.(mp4|mov|webm|m4v)$/i.test(f.name),feito=await quando(f,video).catch(()=>null)||(f.lastModified?new Date(f.lastModified):null);if(vez!==abertura)return;if(feito)acertarData(feito)
 try{
  if(video){
   vid.pause();URL.revokeObjectURL(vid.src);vid.src=URL.createObjectURL(f);vid.muted=true;vid.loop=true;arquivo=f
   await new Promise((ok,no)=>{vid.onloadeddata=ok;vid.onerror=()=>no();setTimeout(no,20000);vid.play().catch(()=>{})});if(vez!==abertura)return
   // mostra e toca já; a leitura das outras partes do vídeo segue por trás
   usar(vid,'video',n);recomendar(amostra(vid));vid.play().catch(()=>{});$('tocar').textContent='Pausar';laco();lerCores(vez)
  }else{vid.pause();const im=await foto(f);if(vez!==abertura)return;fonte?.close?.();usar(im,'foto',n);recomendar(amostra(fonte))}
  $('exemplo').hidden=true;aviso('')
 }catch{if(vez===abertura)aviso(HEIC(f)&&!window.Estudio80Android?'Essa foto está em HEIC, e este navegador não abre esse formato. Abra pelo aplicativo Android ou salve uma cópia em JPG.':'Não consegui abrir esse arquivo neste aparelho. Tente JPG, PNG ou um MP4 comum (H.264).')}
}
async function lerCores(vez){
 const o=document.createElement('video'),D=vid.duration;if(!isFinite(D)||D<1)return
 o.muted=true;o.playsInline=true;o.preload='auto';o.src=vid.src;let px=[]
 try{for(const q of [.08,.3,.5,.7,.92]){await pular(o,q*D);if(vez!==abertura||gravando)return;if(o.readyState>1)px=px.concat(amostra(o))}if(px.length)recomendar(px,escolheu)}
 finally{o.removeAttribute('src');o.load()}
}
// O arquivo já convertido deixa de valer quando algo muda.
const mudou=()=>{if(pronto){pronto=null;$('salvar').textContent=tipo==='video'?'Salvar vídeo':'Salvar foto';aviso('')}}
const escolher=i=>{if(i!==est)mudou();est=i;[...$('estilos').children].forEach((x,k)=>x.setAttribute('aria-pressed',k===i));{const c=$('estilos'),b=c.children[i];if(c.scrollWidth>c.clientWidth)c.scrollTo({left:b.offsetLeft-(c.clientWidth-b.offsetWidth)/2,behavior:'smooth'})}atualizar();if(!emFita()&&!ia&&!escolher.pediu){escolher.pediu=true;carregarIA().then(ok=>{if(ok&&!gravando)refazer()})}}
// Lê as cores do original (px: lista de [r,g,b]) e pontua os cinco estilos.
function analisar(px){
 let esc=0,cla=0,qte=0,fri=0,neon=0,neu=0,pele=0
 for(const [r,g,b] of px){const y=.299*r+.587*g+.114*b,M=Math.max(r,g,b),k=M-Math.min(r,g,b);if(y<65)esc++;if(y>165)cla++;if(k>.55*M&&M>120)neon++;if(ehPele(r,g,b))pele++
  if(k<.16*M+6)neu++;else if(r>=g&&r>b)qte++;else if(b>=r&&b>=g*.95)fri++}
 const n=px.length;[esc,cla,qte,fri,neon,neu]=[esc,cla,qte,fri,neon,neu].map(v=>v/n)
 const notas=[.25+.35*qte/(qte+fri+.05)+.75*qte+.35*(1-esc)-.6*esc,.05+1.1*esc+1.6*Math.min(neon,.35)-.3*cla,.15+.9*cla+.45*neu+.4*fri+.25*qte*(1-neon)-.5*esc,.1+.55*esc+fri+.3*neu*esc-.4*qte,pele/n>.06&&neu>.35?.25+.6*neu+.8*Math.min(pele/n,.25)-.6*esc-.6*cla:0]
 // cinco cores principais (médias agrupadas)
 const o=[...px].sort((a,b)=>a[0]+a[1]+a[2]-b[0]-b[1]-b[2]);let c=[.1,.3,.5,.7,.9].map(q=>o[Math.floor(q*n)])
 for(let v=0;v<8;v++){const s=c.map(()=>[0,0,0,0]);for(const p of px){let m=0,d=1e9;c.forEach((q,i)=>{const e=(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2;if(e<d){d=e;m=i}});s[m][0]+=p[0];s[m][1]+=p[1];s[m][2]+=p[2];s[m][3]++}c=c.map((q,i)=>s[i][3]?s[i].slice(0,3).map(x=>x/s[i][3]):q)}
 const luz=esc>.45?'escura':cla>.4?'clara':'de luz média',tom=neon>.18?'fortes':qte>fri+.12&&qte>neu*.7?'quentes':fri>qte+.12&&fri>neu*.7?'frias':'neutras'
 return {i:notas.indexOf(Math.max(...notas)),notas,cores:c,frase:`Cena ${luz}, com cores ${tom}.`,f:{esc,cla,qte,fri,neon,neu}}
}
const mini=document.createElement('canvas'),mc=mini.getContext('2d',{willReadFrequently:true});mini.width=mini.height=48
const amostra=f=>{mc.drawImage(f,0,0,48,48);const d=mc.getImageData(0,0,48,48).data,l=[];for(let i=0;i<d.length;i+=4)l.push([d[i],d[i+1],d[i+2]]);return l}
let depois=0
function recomendar(px,manter){const z=focar(px);if(!manter){centro=foco[0];if(forma&&lugar===null)medir()}if(!manter||!recomendar.ok)semente=z;recomendar.ok=true;const a=analisar(px);$('melhor').textContent='Melhor: '+ESTILOS[a.i][1];$('motivo').textContent=a.frase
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
const cortar=(i,f)=>{$(i).onclick=()=>{if(gravando)return;forma=forma===f?0:f;lugar=null;$('quadro').setAttribute('aria-pressed',forma===4/3);$('vertical').setAttribute('aria-pressed',forma===9/16);medir();cv.classList.toggle('arrasta',corte.r[2]<(fonte.videoWidth||fonte.width)-2);refazer()}};cortar('quadro',4/3);cortar('vertical',9/16)
// Arrastar para os lados escolhe a parte da imagem que fica no corte. Enquanto arrasta, mostra o original, que é mais leve.
let puxa=null
cv.onpointerdown=e=>{const W=fonte?.videoWidth||fonte?.width;if(gravando||!forma||W-corte.r[2]<2)return;puxa={x:e.clientX,c:(corte.r[0]+corte.r[2]/2)/W,k:corte.r[2]/W/cv.clientWidth,W};cv.setPointerCapture(e.pointerId)}
cv.onpointermove=e=>{if(!puxa)return;const d=e.clientX-puxa.x;if(!original&&Math.abs(d)<4)return;const {W}=puxa,l=corte.r[2]/2/W;original=true;lugar=Math.min(1-l,Math.max(l,puxa.c-d*puxa.k));corte.r[0]=lugar*W-corte.r[2]/2;atualizar()}
for(const k of ['onpointerup','onpointercancel'])cv[k]=()=>{if(!puxa)return;puxa=null;if(original){original=false;refazer()}}
const refazer=()=>{mudou();miniaturas();desenhar(tipo==='video'?vid.currentTime:1.2)}
const isoDia=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-')
acertarData(new Date())
const marcarFrase=()=>document.querySelectorAll('[data-frase]').forEach(b=>b.classList.toggle('usa',b.dataset.frase===$('frase').value.trim()))
const letra=()=>(marcarFrase(),document.fonts.load('40px VT323',$('frase').value+'0').then(()=>{filme.letra=(filme.letra||0)+1;if(!gravando)refazer()}).catch(()=>{}))
for(const [b,l] of [['data','linhaDia'],['hora','linhaHora'],['texto','linhaTexto']])$(b).onclick=()=>{if(gravando)return;const v=!ligado(b);$(b).setAttribute('aria-pressed',v);$(l).hidden=!v;if(b==='texto'){document.querySelector('.osd').hidden=v;if(v&&!$('frase').value)$('frase').value='PLAY ▶'}if(v)$(l).scrollIntoView({block:'nearest'});refazer();letra()}
$('dia').onchange=()=>{if(!gravando)refazer()}
$('relogio').onchange=()=>{segundos=0;if(!gravando)refazer()}
let digita=0
$('frase').oninput=()=>{mudou();clearTimeout(digita);digita=setTimeout(()=>{if(!gravando)letra()},250)}
for(const b of document.querySelectorAll('[data-frase]'))b.onclick=()=>{if(gravando)return;$('frase').value=b.dataset.frase;letra()}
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
 if(!emFita()&&!ia){aviso('Preparando o recorte…');$('salvar').disabled=true;await Promise.race([carregarIA(),new Promise(r=>setTimeout(r,20000))]);$('salvar').disabled=false;aviso('')}
 if(tipo==='foto'){medir(true);desenhar(1.2);return cv.toBlob(b=>{medir();desenhar(1.2);b?entregar(base+'.jpg',b):aviso('Faltou memória para salvar. Tente uma foto menor.')},'image/jpeg',.95)}
 // Caminho principal: converte quadro a quadro. Se o aparelho ou o formato não permitir, grava em tempo real.
 let dados=null
 try{dados=await Video80.preparar(arquivo)}catch(e){console.info('Conversão direta indisponível:',e.message)}
 if(dados&&await converter(dados,base))return
 gravar(base)
}
// Taxa pela resolução e, na Noite azul de até 90 s, também pelo arquivo de origem: a neve fina precisa de mais dados.
// Dentro do claude.ai o arquivo precisa ficar abaixo de 200 MB.
const taxa=d=>{const p=w*hh,b=Math.max(25e5,p*5,est===3&&d<=90&&arquivo?Math.min(arquivo.size*8/d,p*9):0);return Math.round(noClaude&&d?Math.max(8e5,Math.min(b,18e7*8/d-2e5)):b)}
const manterTela=async()=>{try{return await navigator.wakeLock.request('screen')}catch{return null}}
const falta=x=>{const s=Math.max(1,Math.round(x));return s<60?`${s} s`:`${Math.floor(s/60)} min ${String(s%60).padStart(2,'0')} s`}
function ocupar(v,trava){celular?.tela(v);for(const k of ['arquivo','dia','relogio','frase'])$(k).disabled=v;$('barra').hidden=!v;$('barra').value=0;if(v){original=false;$('salvar').textContent='Cancelar'}else{gravando=false;trava?.release().catch(()=>{});$('tocar').textContent='Tocar'}}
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
for(const i of ['estilos','arquivo','quadro','vertical','data','dia','hora','relogio','texto','linhaTexto'])for(const k of ['click','input','change'])$(i).addEventListener(k,()=>{if(pronto){pronto=null;$('salvar').textContent=tipo==='video'?'Salvar vídeo':'Salvar foto';aviso('')}})
if(gl){usar(exemplo(),'foto','exemplo');recomendar(amostra(fonte))}
window.estudio80={carregarIA,recorte:()=>est===3?noite.estado():{ia:!!ia,gente,duvida,expo},desenhar,escolher,analisar,amostra,usar,cv}
}
