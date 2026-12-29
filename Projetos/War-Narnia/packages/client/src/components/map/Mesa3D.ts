import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { PlayerColor } from '@war/shared';
import { pontos } from './cartografia';
import type { ViewBox } from './useZoomPan';

export const tintas: Record<PlayerColor, string> = {
  vermelho: '#b11937',
  verde: '#076451',
  azul: '#1764b6',
  amarelo: '#ffb300',
  preto: '#242330',
  branco: '#eee8dd',
};
export interface Quadro {
  pausa: boolean;
  vb: ViewBox;
  w: number;
  h: number;
  cores: PlayerColor[];
  origem: number;
  destino: number;
  seq: number;
  ativo: number;
  naval: boolean;
  perdas: number[];
}
export const fragment = `
varying vec2 coord;
uniform sampler2D arte;
uniform float t;
uniform vec3 hit;
uniform vec2 portos[4];
void main(){
 vec2 p=coord*vec2(1672.,941.);
 vec3 cor=texture2D(arte,coord).rgb;
 float mar=smoothstep(.08,.23,cor.b-cor.r)*smoothstep(.03,.15,cor.g-cor.r)*(1.-smoothstep(.68,.92,cor.r));
 if(mar>.01){
   float age=t-hit.z;
   vec2 rel=p-hit.xy;
   float d=length(rel)-age*69.;
   float frente=exp(-d*d*.0017-age*1.1);
   vec2 onda=vec2(sin(p.y*.47+t*2.1+p.x*.04+sin(p.x*.06+t*.7)+sin(p.y*.19+p.x*.1))+.5*cos(p.x*.3-t),cos(p.x*.19+t*1.4+p.y*.12+sin(p.y*.18-t)+sin(p.y*.04+p.x*.09)));
   onda+=normalize(rel+.001)*frente*6.*sin(.45*d);
   vec3 ref=texture2D(arte,coord+onda*vec2(.00083,.0013)).rgb;
   float foco=pow(max(0.,sin(p.x*.34+onda.x*2.+t)*cos(p.y*.8+onda.y)),14.);
   float espuma=frente*.26;
   for(int i=0;i<4;i++){
     vec2 b=p-portos[i];
     float v=abs(b.y)+b.x*.32-6.;
     espuma+=exp(-abs(v)*.47-abs(b.x)*.022)*(1.-smoothstep(1.,21.,b.x))*(.42+.24*sin(b.x*.56+t*4.+onda.x));
   }
   cor=mix(cor,ref+vec3(.99,.87,.65)*foco*.31+vec3(.8,1.,1.)*espuma,mar);
 }
 gl_FragColor=vec4(cor,1.);
}`;
export async function montar(canvas: HTMLCanvasElement, ler: () => Quadro) {
  const loader = new GLTFLoader();
  const [modelos, base, arte] = await Promise.all([
    loader.loadAsync('/assets/miniaturas.glb'),
    loader.loadAsync('/assets/relevo.glb'),
    new T.TextureLoader().loadAsync('/assets/mesa.png'),
  ]);
  if (!canvas.isConnected) return;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-836, 836, 470, -470, 1, 6000);

  camera.position.set(0, 1800, 2400);
  camera.lookAt(0, 0, 0);
  const hit = new T.Vector3(0, 0, -40),
    portos = [new T.Vector2(), new T.Vector2(), new T.Vector2(), new T.Vector2()];
  arte.flipY = false;
  const mat = new T.ShaderMaterial({
    uniforms: { arte: { value: arte }, t: { value: 0 }, hit: { value: hit }, portos: { value: portos } },
    vertexShader: 'varying vec2 coord;void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: fragment,
  });
  const terreno = base.scene.getObjectByName('Relevo') as T.Mesh;
  (terreno.material as T.Material).dispose();
  terreno.material = mat;
  scene.add(terreno);
  const light = new T.DirectionalLight(0xffe4bf, 3.3);
  light.position.set(-760, 910, 290);
  scene.add(light, new T.HemisphereLight(0xfffdf0, 0x89705e, 1.36));
  const sombra = new T.PlaneGeometry(1, 1);
  const sombraMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: 'varying vec2 a;void main(){a=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 a;void main(){gl_FragColor=vec4(.09,.035,.01,.64*(1.-smoothstep(.0,.51,length(a-.5))));}',
  });
  function lugar(o: T.Object3D, x: number, y: number, h = 0) {
    o.position.set(x - 836, h, (y - 470.5 + h * 0.8) / 0.6);
  }
  function peca(nome: string, x: number, y: number, tam: number, h = 0) {
    const obj = modelos.scene.getObjectByName(nome)!.clone();
    const cores: T.MeshStandardMaterial[] = [];
    obj.traverse((m) => {
      if (m instanceof T.Mesh && m.material.name === 'equipe') {
        m.material = m.material.clone();
        cores.push(m.material);
      }
    });
    obj.rotation.y = -0.34;
    obj.scale.setScalar(tam);
    lugar(obj, x, y, h);
    const shadow = new T.Mesh(sombra, sombraMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.set(tam * 1.41, tam * 1.05, 1);
    lugar(shadow, x + tam * 0.11, y + 2, h + 1);
    scene.add(obj, shadow);
    return { obj, cores, shadow };
  }
  peca('paravel', 971, 394, 107, 3);
  peca('gelo', 1033, 184, 91, 51);
  peca('telmar', 310, 237, 89, 6);
  peca('sul', 1068, 620, 100, 1);
  for (const [x, y] of [
    [540, 314],
    [612, 305],
    [398, 382],
    [1076, 266],
    [884, 362],
    [448, 425],
    [574, 244],
    [267, 231],
    [1163, 414],
    [1181, 333],
  ] as [number, number][]) {
    for (let i = 0; i < 4; i++)
      peca(i % 3 ? 'pinheiro' : 'arvore', x + 20 * Math.sin(4 * i), y + 10 * Math.cos(i * 2), 19 + 3 * i, 5);
  }
  for (let i = 0; i < 6; i++) peca('palmeira', 830 + Math.cos(i) * 63, 598 + Math.sin(i) * 23, 37);
  const soldados = pontos.map(([x, y], i) => peca('soldado', x, y, 44, i >= 7 && i < 14 ? 74 : 32));
  const barcos = [
    [197, 663],
    [1262, 238],
    [1311, 540],
    [1238, 672],
  ].map(([x, y]) => ({ ...peca('navio', x!, y!, 89, 2), x: x!, y: y! }));
  let last = -1,
    start = -50,
    frame = 0,
    w = 0,
    h = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function tocar(e: PointerEvent) {
    const r = canvas.getBoundingClientRect(),
      { vb } = ler();
    hit.set((e.clientX - r.left - vb.tx) / vb.s, (e.clientY - r.top - vb.ty) / vb.s, performance.now() / 1000);
  }
  const pai = canvas.parentElement!;
  pai.addEventListener('pointerdown', tocar);
  function tick(now: number) {
    const s = ler(),
      v = s.vb,
      t = now / 1000;
    if (s.pausa || !s.w || !s.h) {
      frame = requestAnimationFrame(tick);
      return;
    }
    if (s.w !== w || s.h !== h) {
      w = s.w;
      h = s.h;
      renderer.setSize(w, h, false);
    }
    camera.left = -v.tx / v.s - 836;
    camera.right = camera.left + w / v.s;
    camera.top = 470.5 + v.ty / v.s;
    camera.bottom = camera.top - h / v.s;
    camera.updateProjectionMatrix();
    if (s.seq !== last) {
      start = last === -1 ? -50 : t;
      last = s.seq;
    }
    const p = Math.min(1, (t - start) / 1.16),
      k = reduced.matches ? 0 : t;
    mat.uniforms.t!.value = k;
    // O ataque corre da posição de origem até o defensor e retorna à base.
    soldados.forEach(({ obj, cores, shadow }, i) => {
      const [x, y] = pontos[i]!,
        cor = s.cores[i];
      obj.visible = shadow.visible = !!cor;
      if (!cor) return;
      cores.forEach((m) => m.color.set(tintas[cor]));
      const ataque = s.origem === i,
        defesa = s.destino === i,
        alvo = pontos[ataque ? s.destino : s.origem];
      const a = !s.naval && alvo && (ataque || defesa) && !reduced.matches ? Math.sin(Math.PI * p) ** 2 : 0;
      const dx = alvo ? alvo[0] - x : 0,
        dy = alvo ? alvo[1] - y : 0;
      const desloc = a * (ataque ? 0.58 : -0.09);
      const altura = i >= 7 && i < 14 ? 74 : 32;
      lugar(obj, x + dx * desloc, y + dy * desloc, altura + a * 18);
      lugar(shadow, x + dx * desloc + 3, y + dy * desloc, altura - 1);
      obj.rotation.y = -0.28 + Math.sin(k * 1.4 + i) * 0.1 + a * Math.atan2(dx, dy);
      obj.rotation.x = a * (defesa ? -0.5 : 0.36);
      const perdeu = s.perdas[ataque ? 0 : 1];
      const queda = perdeu && p > 0.47 ? Math.sin((Math.PI * (p - 0.47)) / 0.53) : 0;
      obj.rotation.z = a * (0.13 * Math.sin(29 * p) + queda * (defesa ? 1.16 : -1.16));
      obj.scale.setScalar(49 + (s.ativo === i ? 10 : 0) + Math.sin(k * 2 + i) * 0.42);
    });
    barcos.forEach(({ obj, cores, x, y, shadow }, i) => {
      const u = x + 25 * Math.sin(k * 0.32 + i),
        v = y + 4 * Math.sin(k * 0.63 + i);
      portos[i]!.set(u, v);
      lugar(obj, u, v, 3 + Math.sin(k * 2 + i));
      lugar(shadow, u, v, 1);
      obj.rotation.set(0.07 * Math.sin(k * 1.75 + i), 0.36, 0.05 * Math.cos(k * 2.1 + i));
      cores.forEach((m) => m.color.set([0xae122a, 0x156bcc, 0x086443, 0xee9a00][i]!));
    });
    renderer.render(scene, camera);
    frame = requestAnimationFrame(tick);
  }
  tick(performance.now());
  return () => {
    cancelAnimationFrame(frame);
    pai.removeEventListener('pointerdown', tocar);
    scene.traverse((m) => {
      if (m instanceof T.Mesh) {
        m.geometry.dispose();
        m.material.dispose();
      }
    });
    arte.dispose();
    renderer.dispose();
  };
}
