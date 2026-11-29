/*
 * Utilitários determinísticos para desenhar ilhas de voxels.
 * Nada de Math.random: tudo vem de funções com semente.
 */
import { FLAG } from '../data/flags.js';

export { FLAG };

/** Gerador pseudoaleatório com semente (mulberry32). Devolve () => [0,1). */
export function rng(seed = 1) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Hash inteiro 2D/3D -> [0,1). */
export function hash(x, z, seed = 0, y = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(y | 0, 1274126177) ^ Math.imul(seed | 0, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

const suave = (t) => t * t * (3 - 2 * t);

/** Ruído de valor 2D suave em [0,1). Escala: 1 unidade de entrada = 1 célula. */
export function ruido2(x, z, seed = 0) {
  const x0 = Math.floor(x), z0 = Math.floor(z);
  const fx = suave(x - x0), fz = suave(z - z0);
  const a = hash(x0, z0, seed), b = hash(x0 + 1, z0, seed);
  const c = hash(x0, z0 + 1, seed), d = hash(x0 + 1, z0 + 1, seed);
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}

/** Distância de um ponto (px,pz) a um segmento (ax,az)-(bx,bz). */
export function distSeg(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz || 1;
  let t = ((px - ax) * dx + (pz - az) * dz) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

/** Distância a uma polilinha [[x,z],...]. */
export function distLinha(px, pz, pts) {
  let m = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    m = Math.min(m, distSeg(px, pz, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]));
  }
  return m;
}

const K = (x, y, z) => ((x + 512) * 1024 + (y + 512)) * 1024 + (z + 512);

/** Cena de voxels: um mapa posição -> [x,y,z,chave,flags]. O último a escrever vence. */
export class Cena {
  constructor() {
    this.m = new Map();
  }
  set(x, y, z, k, f = 0) {
    x |= 0; y |= 0; z |= 0;
    this.m.set(K(x, y, z), f ? [x, y, z, k, f] : [x, y, z, k]);
  }
  tem(x, y, z) {
    return this.m.has(K(x | 0, y | 0, z | 0));
  }
  pega(x, y, z) {
    return this.m.get(K(x | 0, y | 0, z | 0));
  }
  apaga(x, y, z) {
    this.m.delete(K(x | 0, y | 0, z | 0));
  }
  /** Caixa maciça (limites inclusivos, em qualquer ordem). */
  caixa(x0, y0, z0, x1, y1, z1, k, f = 0) {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++)
      for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++)
        for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) this.set(x, y, z, k, f);
  }
  /** Coluna vertical de y0 a y1 (inclusivo). */
  coluna(x, y0, y1, z, k, f = 0) {
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) this.set(x, y, z, k, f);
  }
  /** Disco horizontal de raio r em y. */
  disco(cx, y, cz, r, k, f = 0) {
    const R = Math.ceil(r);
    for (let x = -R; x <= R; x++)
      for (let z = -R; z <= R; z++) if (x * x + z * z <= r * r + 0.5) this.set(cx + x, y, cz + z, k, f);
  }
  /** Cilindro de y0 a y1. */
  cilindro(cx, y0, y1, cz, r, k, f = 0) {
    for (let y = y0; y <= y1; y++) this.disco(cx, y, cz, r, k, f);
  }
  /** Esfera; `fn(x,y,z)` opcional escolhe a chave por voxel. */
  esfera(cx, cy, cz, r, k, f = 0, fn = null) {
    const R = Math.ceil(r);
    for (let x = -R; x <= R; x++)
      for (let y = -R; y <= R; y++)
        for (let z = -R; z <= R; z++)
          if (x * x + y * y + z * z <= r * r + 0.5) {
            const kk = fn ? fn(cx + x, cy + y, cz + z) : k;
            this.set(cx + x, cy + y, cz + z, kk, f);
          }
  }
  /** Xadrez numa caixa: alterna k1/k2 por (x+y+z). */
  xadrez(x0, y0, z0, x1, y1, z1, k1, k2, f = 0) {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++)
      for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++)
        for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++)
          this.set(x, y, z, (x + y + z) & 1 ? k2 : k1, f);
  }
  /** Bloco dourado (a "prova"): cubo 2x2x2 com FLAG.GOLD, canto mínimo em (x,y,z). */
  ouro(x, y, z, k = 'ouro') {
    this.caixa(x, y, z, x + 1, y + 1, z + 1, k, FLAG.GOLD);
  }
  /**
   * Devolve a lista final, sem voxels totalmente cercados (faces ocultas),
   * ordenada por y, z, x (determinística).
   */
  finalizar() {
    const out = [];
    for (const v of this.m.values()) {
      const [x, y, z] = v;
      if (
        this.tem(x + 1, y, z) && this.tem(x - 1, y, z) &&
        this.tem(x, y + 1, z) && this.tem(x, y - 1, z) &&
        this.tem(x, y, z + 1) && this.tem(x, y, z - 1)
      ) continue;
      out.push(v);
    }
    out.sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[0] - b[0]);
    return out;
  }
}

/**
 * Corpo flutuante da ilha: disco que afina para baixo, com borda irregular.
 * Camadas: y = prof-1 topo, y = prof-2 terra, abaixo pedra (alterna pedra/pedra2).
 * Devolve o y do topo (onde se apoia o cenário: use topo+1).
 */
export function ilhaBase(cena, { raio, prof, topo, terra, pedra, pedra2 = pedra, seed = 1, irreg = 0.2, afina = 0.4 }) {
  const R = Math.ceil(raio * 1.25) + 1;
  for (let y = 0; y < prof; y++) {
    const f = (y + 1) / prof;
    const r = raio * (afina + (1 - afina) * Math.pow(f, 0.85));
    for (let x = -R; x <= R; x++)
      for (let z = -R; z <= R; z++) {
        const w = 1 - irreg / 2 + irreg * ruido2(x * 0.28 + 11, z * 0.28 + 5, seed + y * 3);
        if (Math.hypot(x, z) <= r * w) {
          let k;
          if (y === prof - 1) k = topo;
          else if (y === prof - 2) k = terra;
          else k = hash(x, z, seed, y) < 0.5 ? pedra : pedra2;
          cena.set(x, y, z, k);
        }
      }
  }
  return prof - 1;
}

/** Maior raio horizontal e altura (maior y + 1) de uma lista de voxels. */
export function medidas(voxels) {
  let r = 0, h = 0;
  for (const [x, y, z] of voxels) {
    r = Math.max(r, Math.hypot(x, z));
    h = Math.max(h, y + 1);
  }
  return { raio: r, altura: h };
}
