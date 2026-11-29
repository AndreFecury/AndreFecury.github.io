/*
 * Caminho da câmera: CatmullRomCurve3 com pontos de controle SÓ nas posições de foco.
 * getPoint(t) é uniforme por ponto de controle, então stops[i].t = i/(n-1) exatamente.
 * O platô (a câmera demora perto de cada ilha) é um remapeamento da entrada; não muda os stops.
 */
import { CatmullRomCurve3, Vector3 } from 'three';
import { clamp, smootherstep } from './util.js';

const DEG = Math.PI / 180;
export const FOV_BASE = 30;
const PLATO = 0.2; // fração de cada trecho em que a câmera fica (quase) parada em cada ponta

/** u em [0, n-1] -> u com platô perto de cada inteiro. */
export function remapPlato(u, n) {
  if (n < 2) return 0;
  let i = Math.floor(u);
  if (i > n - 2) i = n - 2;
  if (i < 0) i = 0;
  const f = u - i;
  const g = f <= PLATO ? 0 : f >= 1 - PLATO ? 1 : smootherstep((f - PLATO) / (1 - 2 * PLATO));
  return i + g;
}

export function createCameraRig(islands) {
  const n = islands.length;
  const eyes = islands.map(() => new Vector3());
  const tgts = islands.map(() => new Vector3());
  const fogScale = new Float32Array(n).fill(1);
  const curveE = n > 1 ? new CatmullRomCurve3(eyes, false, 'centripetal') : null;
  const curveT = n > 1 ? new CatmullRomCurve3(tgts, false, 'centripetal') : null;
  const _d = new Vector3();
  let fov = FOV_BASE;

  /** Recalcula as poses para a razão de aspecto atual (retrato afasta e levanta a câmera). */
  function layout(aspect) {
    const portraitK = clamp((0.95 - aspect) / 0.5, 0, 1);
    fov = FOV_BASE + portraitK * 18; // retrato: campo vertical maior, para a ilha caber na largura
    const tanH = Math.tan(fov * 0.5 * DEG) * aspect;
    for (let i = 0; i < n; i++) {
      const isl = islands[i];
      const [ax, ay, az] = isl.anchor;
      const cam = isl.camera || { offset: [20, 18, 24], look: [0, 5, 0] };
      tgts[i].set(ax + cam.look[0], ay + cam.look[1], az + cam.look[2]);
      _d.set(cam.offset[0] - cam.look[0], cam.offset[1] - cam.look[1], cam.offset[2] - cam.look[2]);
      const d0 = _d.length();
      _d.multiplyScalar(1 / d0);
      if (portraitK > 0) {
        _d.y += 0.3 * portraitK; // mais alta, olhando mais de cima
        _d.normalize();
      }
      const need = (Math.max(isl.radius || 8, (isl.height || 8) * 0.6) * 1.3) / tanH;
      // Folga extra em paisagem: a ilha inteira cabe, com espaço embaixo para o cartão.
      const dist = Math.max(d0, need) * (1 + 0.22 * (1 - portraitK));
      fogScale[i] = dist / d0;
      eyes[i].copy(tgts[i]).addScaledVector(_d, dist);
      // Paisagem: alvo um pouco mais baixo = ilha mais alta, sobra espaço para o cartão.
      // Em retrato quem decide é setInsets (margens reais da interface).
      tgts[i].y -= dist * 0.06 * (1 - portraitK);
    }
  }

  /** Posiciona câmera e alvo para a coordenada de parada com platô `uf` (0..n-1). */
  function pose(uf, outEye, outTgt) {
    if (n < 2) {
      outEye.copy(eyes[0]);
      outTgt.copy(tgts[0]);
      return;
    }
    const t = clamp(uf / (n - 1), 0, 1);
    curveE.getPoint(t, outEye);
    curveT.getPoint(t, outTgt);
  }

  function fogScaleAt(uf) {
    if (n < 2) return fogScale[0];
    let i = Math.floor(uf);
    if (i > n - 2) i = n - 2;
    if (i < 0) i = 0;
    const f = clamp(uf - i, 0, 1);
    return fogScale[i] + (fogScale[i + 1] - fogScale[i]) * f;
  }

  return { layout, pose, fogScaleAt, get fov() { return fov; } };
}
