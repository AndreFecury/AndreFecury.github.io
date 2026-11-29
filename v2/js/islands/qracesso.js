/* QR Acesso: cinza tecnológico, catraca de blocos e um tile de QR em pé. */
import { Cena, ilhaBase, hash, rng, FLAG } from './helpers.js';

const palette = {
  cinza1: '#8b919a',
  cinza2: '#7a808a',
  cinza3: '#5c626c',
  chumbo: '#3a3f48',
  metal: '#aeb4be',
  metal2: '#6e7480',
  amarelo: '#e8b93a',
  preto: '#0c0e12',
  branco: '#f2f2ee',
  led: '#5fd6e8',
  verde: '#4fe08a',
  vermelho: '#e0453c',
  ouro: '#e6b546',
};

function build({ mobile } = {}) {
  const c = new Cena();
  const T = ilhaBase(c, {
    raio: 11, prof: mobile ? 3 : 5, topo: 'cinza1', terra: 'cinza3', pedra: 'chumbo', pedra2: 'cinza3', seed: 41, irreg: 0.12,
  });
  const y0 = T + 1;
  // Piso em xadrez e borda metálica
  for (let x = -12; x <= 12; x++)
    for (let z = -12; z <= 12; z++)
      if (c.tem(x, T, z)) {
        const d = Math.hypot(x, z);
        c.set(x, T, z, d > 9.4 ? 'metal2' : (x + z) & 1 ? 'cinza1' : 'cinza2');
      }
  // Trilha luminosa do QR até a catraca (tracejada)
  for (let z = -3; z <= 2; z++) if (z % 2 === 0) c.set(0, T, z, 'led', FLAG.GLOW);
  for (let z = 5; z <= 9; z += 2) c.set(0, T, z, 'verde', FLAG.GLOW);

  // Tile de QR: borda branca de 1 + 7x7 módulos; finders 3x3 nos cantos
  const qx = 0, qz = -6, qy = y0 + 3;
  const r = rng(404);
  const modulos = [];
  for (let i = 0; i < 7; i++) {
    modulos.push([]);
    for (let j = 0; j < 7; j++) modulos[i].push(r() < 0.5);
  }
  const finder = (i, j) => (i < 3 && j < 3) || (i > 3 && j < 3) || (i < 3 && j > 3);
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 9; j++) {
      const x = qx - 4 + i, y = qy + 8 - j;
      let k = 'branco';
      if (i >= 1 && i <= 7 && j >= 1 && j <= 7) {
        const a = i - 1, b = j - 1;
        if (finder(a, b)) {
          const ex = a % 4 === 1 && (b % 4 === 1);
          k = (a < 3 ? a : a - 4) === 1 && (b < 3 ? b : b - 4) === 1 ? 'branco' : 'preto';
          if (ex) k = 'branco';
        } else k = modulos[a][b] ? 'preto' : 'branco';
      }
      c.set(x, y, qz, k);
    }
  // moldura de LED (brilho sutil) ao redor e apoio traseiro
  for (let i = -1; i <= 9; i++) {
    for (const j of [-1, 9]) c.set(qx - 4 + i, qy + 8 - j, qz, 'led', FLAG.GLOW);
    for (const jj of [-1, 9]) c.set(qx - 4 + jj, qy + 8 - i, qz, 'led', FLAG.GLOW);
  }
  c.caixa(-5, y0, qz - 2, 5, y0 + 1, qz, 'chumbo');
  c.caixa(-5, y0 + 2, qz, 5, y0 + 2, qz, 'metal2');
  c.caixa(-1, y0 + 2, qz - 1, 1, y0 + 12, qz - 1, 'metal2');

  // Catraca: dois pilares laterais, cubo central e três braços
  const zc = 3;
  for (const sx of [-3, 2]) {
    c.caixa(sx, y0, zc - 1, sx + 1, y0 + 2, zc + 1, 'metal2');
    c.caixa(sx, y0 + 3, zc - 1, sx + 1, y0 + 3, zc + 1, 'metal');
  }
  c.set(2, y0 + 4, zc, 'verde', FLAG.GLOW);
  c.set(-3, y0 + 4, zc, 'vermelho', FLAG.GLOW);
  c.coluna(0, y0, y0 + 2, zc, 'metal');
  c.set(0, y0 + 3, zc, 'amarelo');
  for (const [dx, dz] of [[-1, 0], [1, 0], [0, 1], [0, 2]]) c.set(dx, y0 + 3, zc + dz, 'amarelo');
  // Muretas laterais
  if (!mobile) {
    for (const x of [-9, -8, -7, -6, -5, 5, 6, 7, 8, 9]) {
      if (c.tem(x, T, zc)) { c.set(x, y0, zc, 'cinza3'); c.set(x, y0 + 1, zc, 'metal2'); }
    }
  } else {
    for (const x of [-6, -5, 5, 6]) { c.set(x, y0, zc, 'cinza3'); c.set(x, y0 + 1, zc, 'metal2'); }
  }
  // Painéis/servidores ao fundo
  if (!mobile) {
    for (const x of [-9, 8]) {
      c.caixa(x, y0, -4, x + 1, y0 + 4, -3, 'chumbo');
      for (let y = y0 + 1; y <= y0 + 4; y += 2) c.set(x + 1, y, -2, hash(x, y, 2) < 0.5 ? 'verde' : 'led', FLAG.GLOW);
    }
  }
  // Pedestal com o bloco dourado
  c.caixa(6, y0, 6, 7, y0, 7, 'metal');
  c.ouro(6, y0 + 1, 6);
  return c.finalizar();
}

export default {
  id: 'qracesso',
  anchor: [-30, 3, -108],
  radius: 11,
  height: 18,
  palette,
  build,
  atmosphere: { sky: '#0f1a24', fog: '#1b2a38', fogNear: 40, fogFar: 150, light: '#bcd8ff', ambient: '#52667a' },
  camera: { offset: [22, 21, 28], look: [0, 8, -1] },
};
