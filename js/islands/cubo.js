/* Cubo Mágico 3D: cubo 3x3x3 (cores de Rubik, vãos pretos) sobre grama clara. */
import { Cena, ilhaBase, hash, rng, FLAG } from './helpers.js';

const palette = {
  gramac: '#9ccf6a',
  gramac2: '#8bc25c',
  terra: '#a9825a',
  pedra: '#c9c3b4',
  pedra2: '#b4ae9f',
  pedrac: '#e0dccf',
  branco: '#f2f2ee',
  amarelo: '#f5c400',
  vermelho: '#c8201e',
  laranja: '#f07a1a',
  azul: '#1556b8',
  verde: '#1a9a48',
  preto: '#0a0a0c',
  flor1: '#f58fb5',
  flor2: '#fff2a8',
  ouro: '#e6b546',
};

const CORES = ['branco', 'amarelo', 'vermelho', 'laranja', 'azul', 'verde'];

function build({ mobile } = {}) {
  const c = new Cena();
  const T = ilhaBase(c, {
    raio: 10, prof: mobile ? 3 : 5, topo: 'gramac', terra: 'terra', pedra: 'pedra', pedra2: 'pedra2', seed: 51,
  });
  const y0 = T + 1;
  for (let x = -12; x <= 12; x++)
    for (let z = -12; z <= 12; z++) if (c.tem(x, T, z) && hash(x, z, 6) < 0.3) c.set(x, T, z, 'gramac2');

  // Pedestal redondo de pedra clara
  c.disco(0, y0, 0, 7, 'pedrac');
  const base = y0 + 1;
  // Cubo 11x11x11: cubies de 3 com vãos de 1 (índices 3 e 7)
  const N = 11, vao = (i) => i === 3 || i === 7;
  const cor = (face, u, v) => {
    // adesivo = cubie (u,v) dentro da face; mistura determinística (cubo embaralhado)
    const cu = u < 3 ? 0 : u < 7 ? 1 : 2, cv = v < 3 ? 0 : v < 7 ? 1 : 2;
    return CORES[Math.floor(hash(cu * 3 + cv, face, 7) * 6)];
  };
  // Mantém o centro de cada face na cor padrão (como um cubo real): topo branco, frente verde...
  const centro = ['branco', 'amarelo', 'verde', 'azul', 'vermelho', 'laranja']; // +y, -y, +z, -z, +x, -x
  const cc = (face, u, v) => (u >= 4 && u <= 6 && v >= 4 && v <= 6 ? centro[face] : cor(face, u, v));
  for (let x = 0; x < N; x++)
    for (let y = 0; y < N; y++)
      for (let z = 0; z < N; z++) {
        const sup = x === 0 || x === N - 1 || y === 0 || y === N - 1 || z === 0 || z === N - 1;
        if (!sup) continue;
        let k;
        // prioridade: topo, frente (+z), direita (+x), depois as demais
        if (y === N - 1) k = vao(x) || vao(z) ? 'preto' : cc(0, x, z);
        else if (z === N - 1) k = vao(x) || vao(y) ? 'preto' : cc(2, x, y);
        else if (x === N - 1) k = vao(z) || vao(y) ? 'preto' : cc(4, z, y);
        else if (x === 0) k = vao(z) || vao(y) ? 'preto' : cc(5, z, y);
        else if (z === 0) k = vao(x) || vao(y) ? 'preto' : cc(3, x, y);
        else k = vao(x) || vao(z) ? 'preto' : cc(1, x, z);
        c.set(x - 5, base + y, z - 5, k);
      }

  // Cubinhos soltos e flores na grama
  const r = rng(91);
  const pontos = mobile ? 6 : 14;
  for (let i = 0, n = 0; n < pontos && i < 200; i++) {
    const x = Math.round((r() * 2 - 1) * 9), z = Math.round((r() * 2 - 1) * 9);
    if (!c.tem(x, T, z) || Math.hypot(x, z) < 7.8 || c.tem(x, y0, z)) continue;
    n++;
    if (n % 3 === 0) c.set(x, y0, z, CORES[n % 6]);
    else c.set(x, y0, z, n % 2 ? 'flor1' : 'flor2');
  }
  // Bloco dourado em pedestal, na frente
  c.caixa(7, y0, 6, 8, y0, 7, 'pedrac');
  c.ouro(7, y0 + 1, 6);
  return c.finalizar();
}

export default {
  id: 'cubo',
  anchor: [-2, 3, -144],
  radius: 11,
  height: 17,
  palette,
  build,
  atmosphere: { sky: '#16303d', fog: '#2d5566', fogNear: 40, fogFar: 150, light: '#ffffff', ambient: '#78909c' },
  camera: { offset: [23, 21, 29], look: [0, 8, 0] },
};
