/* Jogo de Terror 3D: noite roxa, névoa densa, casa de telhado vermelho, árvores secas. */
import { Cena, ilhaBase, hash, rng, FLAG } from './helpers.js';

const palette = {
  grama: '#4c3e70',
  grama2: '#423662',
  terra: '#35284d',
  pedra: '#5c4f7c',
  pedra2: '#4e4469',
  tabua: '#74607a',
  tabua2: '#604d66',
  telhado: '#c42a30',
  telhado2: '#8f1d24',
  porta: '#120c18',
  luz: '#ffcf5a',
  galho: '#3d2d48',
  lapide: '#9a92b4',
  cerca: '#6a5a6e',
  abobora: '#e8741a',
  lanterna: '#ff9a3c',
  ouro: '#e6b546',
  caminho: '#8a80a6',
};

function build({ mobile } = {}) {
  const c = new Cena();
  const T = ilhaBase(c, {
    raio: 12, prof: mobile ? 3 : 5, topo: 'grama', terra: 'terra', pedra: 'pedra', pedra2: 'pedra2', seed: 61,
  });
  const y0 = T + 1;
  for (let x = -14; x <= 14; x++)
    for (let z = -14; z <= 14; z++) if (c.tem(x, T, z) && hash(x, z, 8) < 0.35) c.set(x, T, z, 'grama2');
  // Caminho de pedra da porta até a beirada
  for (let z = 2; z <= 12; z++)
    for (const x of [0, 1]) if (c.tem(x, T, z) && (z + x) % 3 !== 0) c.set(x, T, z, 'caminho');

  // Casa: x -4..4, z -5..1; paredes y0..y0+3; telhado de duas águas, cumeeira ao longo de x
  const zc = -2;
  for (let y = y0; y <= y0 + 3; y++)
    for (let x = -4; x <= 4; x++)
      for (let z = -5; z <= 1; z++) {
        const borda = x === -4 || x === 4 || z === -5 || z === 1;
        if (borda) c.set(x, y, z, hash(x + z, y, 12) < 0.4 ? 'tabua2' : 'tabua');
      }
  for (let k = 0; k <= 4; k++)
    for (let x = -5; x <= 5; x++)
      for (let z = zc - (4 - k); z <= zc + (4 - k); z++) c.set(x, y0 + 4 + k, z, (x + k) % 3 === 0 ? 'telhado2' : 'telhado');
  // Empena (parte triangular das laterais) sobe como parede
  // Porta e janelas na frente (+z)
  c.set(0, y0, 1, 'porta'); c.set(0, y0 + 1, 1, 'porta'); c.set(0, y0 + 2, 1, 'porta');
  for (const x of [-3, -2, 2, 3]) for (const y of [y0 + 1, y0 + 2]) c.set(x, y, 1, 'luz', FLAG.GLOW);
  for (const z of [-4, -3]) for (const y of [y0 + 1, y0 + 2]) c.set(4, y, z, 'luz', FLAG.GLOW);
  // Degrau e chaminé
  c.caixa(-1, y0, 2, 1, y0, 2, 'pedra');
  c.coluna(3, y0 + 6, y0 + 9, -3, 'pedra');

  // Árvores secas
  const galho = (x, z, h) => {
    c.coluna(x, y0, y0 + h, z, 'galho');
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let i = 0; i < 3; i++) {
      const [dx, dz] = dirs[Math.floor(hash(x, z, 30 + i) * 4)];
      const y = y0 + h - 1 - i;
      c.set(x + dx, y, z + dz, 'galho');
      c.set(x + dx * 2, y + 1, z + dz * 2, 'galho');
      if (i === 0) c.set(x + dx * 2, y + 2, z + dz * 2, 'galho');
    }
    c.set(x, y0 + h + 1, z, 'galho');
  };
  const arv = mobile ? [[-8, -4, 6], [7, -7, 5], [-6, 7, 5]] : [[-8, -4, 7], [7, -7, 6], [-6, 7, 5], [-9, 2, 5], [8, 3, 6], [2, -9, 5]];
  for (const [x, z, h] of arv) if (c.tem(x, T, z)) galho(x, z, h);

  // Lápides
  const lap = mobile ? [[6, 6]] : [[5, 6], [8, 5], [4, 9]];
  for (const [x, z] of lap) {
    c.coluna(x, y0, y0 + 2, z, 'lapide');
    c.set(x - 1, y0 + 2, z, 'lapide'); c.set(x + 1, y0 + 2, z, 'lapide');
    c.set(x, y0 + 3, z, 'lapide');
  }
  // Cerca baixa à esquerda
  if (!mobile) {
    for (let x = -10; x <= -3; x++) {
      const z = 8;
      if (!c.tem(x, T, z)) continue;
      if ((x & 1) === 0) c.coluna(x, y0, y0 + 2, z, 'cerca');
      else c.set(x, y0 + 1, z, 'cerca');
    }
  }
  // Abóboras e lanterna
  c.caixa(-3, y0, 5, -2, y0, 5, 'abobora');
  c.set(-3, y0 + 1, 5, 'abobora');
  c.set(-2, y0 + 1, 5, 'lanterna', FLAG.GLOW);
  c.coluna(3, y0, y0 + 3, 4, 'cerca');
  c.set(3, y0 + 4, 4, 'lanterna', FLAG.GLOW);
  // Bloco dourado sobre pedra, bem à frente-direita
  c.caixa(9, y0, 8, 10, y0, 9, 'lapide');
  c.ouro(9, y0 + 1, 8);
  return c.finalizar();
}

export default {
  id: 'jogo',
  anchor: [30, 3, -180],
  radius: 14,
  height: 15,
  palette,
  build,
  atmosphere: { sky: '#170b28', fog: '#2a1a4a', fogNear: 12, fogFar: 78, light: '#b49cff', ambient: '#5a46a0' },
  camera: { offset: [23, 20, 29], look: [0, 5, 0] },
};
