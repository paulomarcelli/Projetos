import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export type Bandeja = ReturnType<typeof criarBandeja>;
export function criarBandeja(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-3.6, 3.6, 2.1, -2.1, 0.01, 50);
  camera.position.set(0, 2, 10);
  camera.lookAt(0, 0, 0);
  const sun = new T.DirectionalLight(0xffefd2, 2.6);
  sun.position.set(-3, 4, 6);
  scene.add(sun, new T.HemisphereLight(0xfff6e4, 0xd2bdb6, 1.7));
  const box = new RoundedBoxGeometry(1.14, 1.14, 1.14, 4, 0.12);
  const pip = new T.CircleGeometry(0.092, 20);
  const paints = [0xd41622, 0xffca08, 0x351c16].map((color) => new T.MeshStandardMaterial({ color, roughness: 0.36 }));
  const dice: T.Group[] = [];
  let frame = 0;
  function repetir() {
    cancelAnimationFrame(frame);
    const start = performance.now();
    function tick(now: number) {
      const seconds = (now - start) / 1000;
      let moving = false;
      dice.forEach((die, i) => {
        const p = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : Math.min(1, Math.max(0, seconds - i * 0.042));
        const k = (1 - p) ** 2,
          sign = i % 2 ? 1 : -1;
        const jump = Math.abs(Math.sin(p * Math.PI * 3)) * k;
        die.position.set(die.userData.x + sign * 0.36 * k, die.userData.y + 0.38 * jump, 2.4 * jump);
        die.rotation.set(k * 12.566, sign * k * 6.283, sign * (0.08 + k * 4));
        moving ||= p < 1;
      });
      renderer.render(scene, camera);
      if (moving) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }
  function mostrar(a: number[], d: number[]) {
    for (const die of dice) scene.remove(die);
    dice.length = 0;
    [a, d].forEach((row, r) =>
      row.forEach((v, i) => {
        const die = new T.Group();
        die.add(new T.Mesh(box, paints[r]));
        die.userData = { x: (i - (row.length - 1) / 2) * 1.94, y: r ? -0.94 : 0.94 };
        const b = v === 1 || v === 6 ? 2 : 1,
          c = [1, 2, 3].find((n) => n !== b && n !== v && 7 - n !== v)!;
        [v, 7 - v, b, 7 - b, c].forEach((n, j) => {
          function face(num: number, index: number) {
            const side = new T.Group();
            if (index < 4) side.rotation.y = [0, Math.PI, Math.PI / 2, -Math.PI / 2][index]!;
            else side.rotation.x = index === 4 ? Math.PI / 2 : -Math.PI / 2;
            for (const x of [-1, 0, 1])
              for (const y of [-1, 0, 1]) {
                if (
                  (x === 0 && y === 0 && num % 2) ||
                  (x * y === 1 && num >= 2) ||
                  (x * y === -1 && num >= 4) ||
                  (num === 6 && y === 0 && x)
                ) {
                  const dot = new T.Mesh(pip, paints[r ? 2 : 1]);
                  dot.position.set(x * 0.298, y * 0.298, 0.572);
                  side.add(dot);
                }
              }
            die.add(side);
          }
          face(n, j);
          if (j === 4) face(7 - n, 5);
        });
        scene.add(die);
        dice.push(die);
      }),
    );
    repetir();
  }
  return {
    mostrar,
    repetir,
    liberar() {
      cancelAnimationFrame(frame);
      box.dispose();
      pip.dispose();
      paints.forEach((m) => m.dispose());
      renderer.dispose();
    },
  };
}
