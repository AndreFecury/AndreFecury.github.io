/* Utilitários pequenos e sem alocação: hash determinístico, easing, amortecimento. */

/** Hash inteiro determinístico -> [0,1). Sem Math.random em lugar nenhum do motor. */
export function hash3(x, y, z, seed = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483629) ^ Math.imul(seed | 0, 40503);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, f) => a + (b - a) * f;
export const smoothstep = (f) => f * f * (3 - 2 * f);
export const smootherstep = (f) => f * f * f * (f * (f * 6 - 15) + 10);

/** Amortecimento crítico (SmoothDamp). `st` é um objeto {v, vel} reaproveitado. */
export function smoothDamp(st, target, smoothTime, dt) {
  const omega = 2 / Math.max(0.0001, smoothTime);
  const x = omega * dt;
  const e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = st.v - target;
  const temp = (st.vel + omega * change) * dt;
  st.vel = (st.vel - omega * temp) * e;
  st.v = target + (change + temp) * e;
}

/** Chave numérica de célula para deduplicar voxels no mundo (coordenadas inteiras). */
export function cellKey(x, y, z) {
  return ((x + 2048) * 8192 + (z + 4096)) * 64 + (y + 16);
}
