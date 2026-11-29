/* AES-python: ilhota menta com um cadeado e o bloco dourado. */
import { Cena, ilhaBase } from './helpers.js';

const palette = {
  menta: '#a9e0c6',
  menta2: '#8cccb0',
  menta3: '#6fb496',
  terra: '#5f9c82',
  aco: '#b9c3cf',
  aco2: '#8e99a8',
  corpo: '#e0b84a',
  corpo2: '#c79b34',
  buraco: '#15171c',
  azul: '#4b8bbe',
  ouro: '#e6b546',
};

function build({ mobile } = {}) {
  const c = new Cena();
  const T = ilhaBase(c, { raio: 5.5, prof: mobile ? 3 : 4, topo: 'menta', terra: 'menta2', pedra: 'menta3', pedra2: 'terra', seed: 72, irreg: 0.15, afina: 0.5 });
  const y0 = T + 1;
  // Corpo do cadeado 7x5x3, virado para +z
  c.caixa(-4, y0, -2, 2, y0 + 4, 0, 'corpo');
  c.caixa(-4, y0, 0, 2, y0, 0, 'corpo2');
  c.caixa(-4, y0 + 4, 0, 2, y0 + 4, 0, 'corpo2');
  // Arco (haste)
  c.coluna(-3, y0 + 5, y0 + 8, -1, 'aco');
  c.coluna(1, y0 + 5, y0 + 8, -1, 'aco');
  c.caixa(-3, y0 + 9, -1, 1, y0 + 9, -1, 'aco');
  c.set(-3, y0 + 8, -1, 'aco2'); c.set(1, y0 + 8, -1, 'aco2');
  // Fechadura
  for (const [x, y] of [[-1, 1], [-1, 2], [-2, 3], [-1, 3], [0, 3]]) c.set(x, y0 + y, 1, 'buraco');
  // Bits azuis no chão (chave)
  c.set(-4, y0, 3, 'azul'); c.set(-3, y0, 3, 'azul'); c.set(-2, y0, 4, 'azul');
  c.ouro(3, y0, 1);
  return c.finalizar();
}

export default {
  id: 'aes_python',
  anchor: [10, 3, -234],
  radius: 6,
  height: 14,
  palette,
  build,
  atmosphere: { sky: '#1c2038', fog: '#2a2f55', fogNear: 35, fogFar: 140, light: '#ffe3d1', ambient: '#7a7ba0' },
  camera: { offset: [19, 15, 25], look: [0, 7, 0] },
};
