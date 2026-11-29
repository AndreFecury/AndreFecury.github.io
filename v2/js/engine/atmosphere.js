/* Atmosfera por bioma: converte `atmosphere` das ilhas e interpola entre as duas mais próximas. */
import { Color } from 'three';

const PADRAO = { sky: '#0b1a22', fog: '#0b1a22', fogNear: 40, fogFar: 160, light: '#ffe8c4', ambient: '#8aa4c0' };

export function parseAtmospheres(islands) {
  return islands.map((isl) => {
    const a = Object.assign({}, PADRAO, isl.atmosphere || {});
    return {
      sky: new Color(a.sky),
      fog: new Color(a.fog),
      light: new Color(a.light),
      ambient: new Color(a.ambient),
      fogNear: a.fogNear,
      fogFar: a.fogFar,
      lightI: a.lightIntensity ?? 2.8, // opcional (não está no contrato)
      ambientI: a.ambientIntensity ?? 1.5,
    };
  });
}

/**
 * Escreve na cena o estado interpolado. `uf` = coordenada de parada com platô (0..n-1),
 * `fogScale` = fator que alarga a neblina quando a câmera se afasta (retrato).
 */
export function applyAtmosphere(list, uf, fogScale, scene, dirLight, hemi) {
  const n = list.length;
  let i = Math.floor(uf);
  if (i > n - 2) i = Math.max(0, n - 2);
  const j = Math.min(i + 1, n - 1);
  let f = n > 1 ? uf - i : 0;
  f = f < 0 ? 0 : f > 1 ? 1 : f * f * (3 - 2 * f);
  const a = list[i];
  const b = list[j];
  scene.background.lerpColors(a.sky, b.sky, f);
  scene.fog.color.lerpColors(a.fog, b.fog, f);
  scene.fog.near = (a.fogNear + (b.fogNear - a.fogNear) * f) * fogScale;
  scene.fog.far = (a.fogFar + (b.fogFar - a.fogFar) * f) * fogScale;
  dirLight.color.lerpColors(a.light, b.light, f);
  dirLight.intensity = a.lightI + (b.lightI - a.lightI) * f;
  hemi.color.lerpColors(a.ambient, b.ambient, f);
  hemi.groundColor.copy(hemi.color).multiplyScalar(0.4);
  hemi.intensity = a.ambientI + (b.ambientI - a.ambientI) * f;
}
