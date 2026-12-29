import { aguia, glifo } from './Heraldica';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { fragment, tintas } from './Mesa3D';
import type { PlayerColor } from '@war/shared';

export async function abrirPorto(el: HTMLCanvasElement, times: PlayerColor[], baixas: number[]) {
  const tex = new T.TextureLoader();
  const [porto, leao, kit] = await Promise.all([
    tex.loadAsync('/assets/porto.png'),
    tex.loadAsync('/assets/leao.png'),
    new GLTFLoader().loadAsync('/assets/nau.glb'),
  ]);
  if (!el.isConnected) return;
  const gl = el.getContext('webgl2', { antialias: true });
  gl?.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  const r = new T.WebGLRenderer({ canvas: el, antialias: true });
  r.setPixelRatio(Math.min(1.75, devicePixelRatio));
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-836, 836, 470.5, -470.5, 1, 6000);
  camera.position.set(0, 0, 2500);
  const hit = new T.Vector3(0, 0, -99),
    portos = Array.from({ length: 4 }, () => new T.Vector2(-999, -999));
  const mat = new T.ShaderMaterial({
    uniforms: { arte: { value: porto }, t: { value: 0 }, hit: { value: hit }, portos: { value: portos } },
    vertexShader:
      'varying vec2 coord;void main(){coord=vec2(uv.x,1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: fragment
      .replace(
        'vec2 b=p-portos[i];',
        `
 vec2 b=p-portos[i];b.x*=i==1?-1.:1.;
 b.y-=.132*b.x;float escala=portos[1].x<0.?1.:.67;
 b/=escala;
 float n=fract(sin(dot(floor(p*1.22),vec2(37.43,19.87)))*1551.);
 b.y+=3.*sin(p.x*.16+t*4.)+n*4.;
 float faixa=length(b*vec2(.006,.021));
 cor*=1.-.82*exp(-faixa*faixa);
 float wake=abs(b.y+onda.y*3.)+b.x*.14-25.;
 espuma+=exp(-abs(wake)*.16-abs(b.x)*.003)*(1.-smoothstep(80.,159.,b.x))*(.7+.43*sin(b.x*.4+onda.x*4.-t*4.));
 espuma+=exp(-abs(faixa-.98)*8.)*(.3+.5*n+.25*cos(onda.y*5.));
 b=vec2(999.);`,
      )
      .replace('age*69.', 'age*125.')
      .replace('p.y*.47', 'p.y*.27')
      .replace('.00083,.0013', '.00092,.00121'),
  });
  porto.flipY = false;
  leao.colorSpace = T.SRGBColorSpace;
  const fundo = new T.Mesh(new T.PlaneGeometry(1672, 941), mat);
  fundo.position.z = -600;
  scene.add(fundo);
  const sol = new T.DirectionalLight(0xffe3ad, 3.35);
  sol.position.set(3, 5, 5);
  const rim = new T.DirectionalLight(0xffd789, 3);
  rim.position.set(-2, 3, -4);
  scene.add(sol, rim, new T.HemisphereLight(0xfff9e8, 0x78b9e7, 1.55));
  const naus = times.map((cor, i) => {
    const corpo = kit.scene.getObjectByName('nau')!.clone();
    corpo.traverse((m) => {
      if (m instanceof T.Mesh) {
        m.material = m.material.clone();
        m.material.side = T.DoubleSide;
        if (m.material.name === 'equipe') m.material.color.set(tintas[cor]);
      }
    });
    const pano = new T.PlaneGeometry(0.68, 0.49, 32, 24);
    const tinta = new T.MeshStandardMaterial({
      map: leao,
      side: T.DoubleSide,
      roughness: 0.62,
      bumpMap: leao,
      bumpScale: 0.0018,
    });
    if (cor !== 'vermelho') {
      const c = document.createElement('canvas');
      c.width = c.height = 512;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = tintas[cor];
      ctx.fillRect(0, 0, 512, 512);
      ctx.fillStyle = ctx.strokeStyle = cor === 'amarelo' || cor === 'branco' ? '#6c320c' : '#ffe1a1';
      ctx.lineWidth = 6;
      ctx.strokeRect(12, 12, 488, 488);
      ctx.lineWidth = 2;
      ctx.strokeRect(26, 26, 460, 460);
      if (cor === 'verde') {
        ctx.scale(10, 10);
        ctx.fill(new Path2D(aguia));
      } else {
        ctx.font = 'bold 380px Georgia';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(glifo[cor], 256, 262);
      }
      tinta.map = new T.CanvasTexture(c);
      tinta.map.colorSpace = T.SRGBColorSpace;
      tinta.bumpMap = null;
    }
    const vela = new T.Mesh(pano, tinta);
    vela.position.set(-0.06, 0.615, 0.009);
    corpo.add(vela);
    const navio = new T.Group();
    navio.add(corpo);
    scene.add(navio);
    corpo.rotation.y = -0.48;
    navio.scale.setScalar(times.length === 1 ? 311 : 222);
    if (i === 1) navio.scale.x *= -1;
    return { navio, pano };
  });
  const flash = new T.PointLight(0xffad35, 0, 470);
  scene.add(flash);
  let frame = 0,
    tiro = false,
    inicio = performance.now(),
    w = 0;
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function tocar(e: PointerEvent) {
    const box = el.getBoundingClientRect();
    hit.set(
      ((e.clientX - box.left) / box.width) * 1672,
      ((e.clientY - box.top) / box.height) * 941,
      (performance.now() - inicio) / 1000,
    );
  }
  el.addEventListener('pointerdown', tocar);
  function desenhar(now: number) {
    const t = reduz ? 0 : (now - inicio) * 0.001;
    if (el.clientWidth !== w) {
      w = el.clientWidth;
      r.setSize(w, el.clientHeight, false);
    }
    mat.uniforms.t!.value = t;
    const duel = naus.length > 1,
      p = Math.min(1, t / 3.3),
      a = Math.sin(Math.PI * p) ** 2;
    naus.forEach(({ navio, pano }, i) => {
      const dir = i ? -1 : 1;
      const recuo = Math.max(0, t - 1.62);
      const dano = duel && baixas[i] ? Math.sin(Math.min(1, recuo * 1.4) * Math.PI) : 0;
      const x = duel ? 955 - dir * (306 - a * 134 + dano * 43) : 957 + Math.sin(t * 0.34) * 111;
      const y = (duel ? 420 : 465) + Math.sin(t * 1.53 + i) * 4;
      navio.position.set(x - 836, 470.5 - y, 0);
      navio.rotation.set(
        0.315 + 0.026 * Math.sin(t * 1.8 + i),
        0.07 * Math.sin(t * 0.65),
        0.025 * Math.sin(t * 2.2 + i) + dir * dano * 0.24,
      );
      portos[i]!.set(x - 24 * dir, y - 5);
      const pos = pano.attributes.position!;
      for (let j = 0; j < pos.count; j++) {
        const u = pos.getX(j),
          v = pos.getY(j),
          b = Math.cos(v * 6.39);
        pos.setZ(j, b * (0.147 + 0.015 * Math.cos(u * 28 + t * 3) + 0.024 * Math.sin(t * 2 + u * 5)));
      }
      pos.needsUpdate = true;
      pano.computeVertexNormals();
    });
    if (duel) {
      if (!tiro && p > 0.49) {
        hit.set(950, 430, t);
        tiro = true;
      }
      flash.position.set(948, 135, 100);
      flash.intensity = 170000 * Math.exp(-((p - 0.5) ** 2) * 1100);
    }
    r.render(scene, camera);
    if (!reduz) frame = requestAnimationFrame(desenhar);
  }
  desenhar(inicio);
  return () => {
    el.removeEventListener('pointerdown', tocar);
    cancelAnimationFrame(frame);
    scene.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.geometry.dispose();
        if (o.material.map && o.material.map !== leao) o.material.map.dispose();
        o.material.dispose();
      }
    });
    leao.dispose();
    porto.dispose();
    r.dispose();
  };
}
