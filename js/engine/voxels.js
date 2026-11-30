/*
 * Dados dos voxels: junta ilhas + pedras de passagem em arrays tipados planos.
 * Tudo é montado uma vez; depois só `aOff` (deslocamento do empurrão) muda, por faixas.
 */
import { Color } from 'three';
import { hash3, cellKey } from './util.js';

export const MAX_GROUPS = 32; // ilhas + trechos de pedra; precisa casar com o shader

const FLAG_ESPECIAL = 1 | 2 | 4 | 8; // PULSE | GOLD | WATER | GLOW (ver data/flags.js)

const _cor = new Color();
const cache = new Map();
const avisados = new Set();

function rgb(hex) {
  let c = cache.get(hex);
  if (!c) {
    _cor.set(hex); // converte sRGB -> linear (gerenciamento de cor do three)
    c = [_cor.r, _cor.g, _cor.b];
    cache.set(hex, c);
  }
  return c;
}

const PEDRAS = ['#b8b3a1', '#a9a493', '#c4bfae', '#b1ad9c'];
const MUSGO = '#7c8f5a';

/** Pedras de passagem: 5 a 8 blocos por trecho, em curva suave entre as bordas das ilhas. */
function gerarPedras(islands, occ) {
  const lista = []; // {x,y,z,hex,seg}
  for (let s = 0; s < islands.length - 1; s++) {
    const A = islands[s];
    const B = islands[s + 1];
    const ax = A.anchor[0], az = A.anchor[2], bx = B.anchor[0], bz = B.anchor[2];
    const dx = bx - ax, dz = bz - az;
    const len = Math.hypot(dx, dz) || 1;
    const ux = dx / len, uz = dz / len; // direção
    const px = -uz, pz = ux; // perpendicular
    const d0 = (A.radius || 6) + 1.5;
    const d1 = len - (B.radius || 6) - 1.5;
    const span = Math.max(3, d1 - d0);
    const mid = (d0 + d1) * 0.5;
    const k = Math.max(5, Math.min(8, Math.round(span / 2.6)));
    const amp = (hash3(s, 7, 3) < 0.5 ? -1 : 1) * (2 + hash3(s, 1, 9) * 2.5);
    const ay = A.anchor[1], by = B.anchor[1];
    for (let j = 0; j < k; j++) {
      const f = (j + 0.5) / k;
      const d = mid - span * 0.5 + span * f;
      const w = Math.sin(Math.PI * f) * amp + (hash3(s, j, 5) - 0.5) * 1.2;
      let x = Math.round(ax + ux * d + px * w);
      const z = Math.round(az + uz * d + pz * w);
      const y = Math.round(ay + (by - ay) * f) - (hash3(s, j, 11) < 0.4 ? 1 : 0);
      // evita sobrepor voxel de ilha ou outra pedra: tenta deslocar em x
      let ok = false;
      for (let t = 0; t < 4 && !ok; t++) {
        const xx = x + (t === 0 ? 0 : t === 1 ? 1 : t === 2 ? -1 : 2);
        if (!occ.has(cellKey(xx, y, z))) {
          x = xx;
          ok = true;
        }
      }
      if (!ok) continue;
      occ.add(cellKey(x, y, z));
      const musgo = hash3(x, y, z, 3) < 0.3;
      const hex = musgo ? MUSGO : PEDRAS[Math.floor(hash3(x, y, z, 4) * PEDRAS.length)];
      lista.push({ x, y, z, hex, seg: s });
    }
  }
  return lista;
}

export function buildVoxelData(islands, { mobile }) {
  const n = islands.length;
  if (2 * n - 1 > MAX_GROUPS) throw new Error('Ilhas demais para o motor (máx. 16).');
  const vox = islands.map((isl) => isl.build({ mobile }) || []);
  const occ = new Set();
  let total = 0;
  for (let i = 0; i < n; i++) {
    const [ax, ay, az] = islands[i].anchor;
    const v = vox[i];
    for (let k = 0; k < v.length; k++) occ.add(cellKey(ax + v[k][0], ay + v[k][1], az + v[k][2]));
    total += v.length;
  }
  const pedras = gerarPedras(islands, occ);
  total += pedras.length;

  const pos = new Float32Array(total * 3);
  const col = new Float32Array(total * 3);
  const info = new Float32Array(total * 4); // grupo, atraso, flags, aleatório
  const islandStart = new Int32Array(n);
  const islandCount = new Int32Array(n);
  let c = 0;

  for (let i = 0; i < n; i++) {
    const isl = islands[i];
    const [ax, ay, az] = isl.anchor;
    const pal = isl.palette || {};
    const h = Math.max(2, isl.height || 8);
    const r = Math.max(1, isl.radius || 8);
    const v = vox[i];
    islandStart[i] = c;
    islandCount[i] = v.length;
    for (let k = 0; k < v.length; k++, c++) {
      const [x, y, z, key, flags = 0] = v[k];
      let hex = pal[key];
      if (!hex) {
        const id = isl.id + ':' + key;
        if (!avisados.has(id)) {
          avisados.add(id);
          console.warn('[motor] chave de paleta ausente:', id);
        }
        hex = '#ff00ff';
      }
      const q = rgb(hex);
      const yn = Math.min(1, Math.max(0, y / (h - 1)));
      let m = 1;
      if (!(flags & FLAG_ESPECIAL)) m = (0.92 + 0.13 * hash3(x, y, z, 1)) * (0.86 + 0.14 * yn);
      pos[c * 3] = ax + x;
      pos[c * 3 + 1] = ay + y;
      pos[c * 3 + 2] = az + z;
      col[c * 3] = q[0] * m;
      col[c * 3 + 1] = q[1] * m;
      col[c * 3 + 2] = q[2] * m;
      const radial = Math.min(1, Math.hypot(x, z) / r);
      info[c * 4] = i;
      info[c * 4 + 1] = 0.5 * yn + 0.2 * radial + 0.3 * hash3(x, y, z, 2);
      info[c * 4 + 2] = flags;
      info[c * 4 + 3] = hash3(x, y, z, 6);
    }
  }
  for (let k = 0; k < pedras.length; k++, c++) {
    const p = pedras[k];
    const q = rgb(p.hex);
    const m = 0.94 + 0.1 * hash3(p.x, p.y, p.z, 1);
    pos[c * 3] = p.x;
    pos[c * 3 + 1] = p.y;
    pos[c * 3 + 2] = p.z;
    col[c * 3] = q[0] * m;
    col[c * 3 + 1] = q[1] * m;
    col[c * 3 + 2] = q[2] * m;
    info[c * 4] = n + p.seg;
    info[c * 4 + 1] = hash3(p.x, p.y, p.z, 2);
    info[c * 4 + 2] = 0;
    info[c * 4 + 3] = hash3(p.x, p.y, p.z, 6);
  }
  return { total, pos, col, info, islandStart, islandCount, stoneCount: pedras.length, n };
}
