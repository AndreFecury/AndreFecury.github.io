/* Picped: mercado em laranja e areia, barracas listradas, caixotes e o bloco de preço dourado. */
import { Cena, ilhaBase, hash, FLAG } from './helpers.js';

const palette = {
  areia: '#d9c79c',
  areia2: '#c9b27c',
  piso1: '#e8d6a8',
  piso2: '#e3a15a',
  tijolo: '#a8552e',
  tijolo2: '#93472a',
  madeira: '#8a6a43',
  madeira2: '#6b4f31',
  laranja: '#ee8a2c',
  creme: '#f4ead2',
  vermelho: '#cf3b2c',
  verde: '#5aa24a',
  amarelo: '#f2c94c',
  roxo: '#8a4a8a',
  caixote: '#b5895a',
  saco: '#d8cdb0',
  metal: '#4a4f58',
  luz: '#ffd98a',
  folha: '#4f8a3a',
  tronco: '#6b4a2b',
  ouro: '#e6b546',
  branco: '#f4f1e8',
};

function build({ mobile } = {}) {
  const c = new Cena();
  const T = ilhaBase(c, {
    raio: 12, prof: mobile ? 3 : 5, topo: 'areia', terra: 'areia2', pedra: 'tijolo', pedra2: 'tijolo2', seed: 31,
  });
  const y0 = T + 1;
  // Praça em xadrez laranja/creme
  for (let x = -11; x <= 11; x++)
    for (let z = -11; z <= 11; z++)
      if (c.tem(x, T, z) && Math.hypot(x, z) < 9.6) c.set(x, T, z, (x + z) & 1 ? 'piso1' : 'piso2');

  const barraca = (cx, cz, a, b, bens) => {
    // postes: traseiros altos, dianteiros baixos
    for (const x of [cx - 2, cx + 2]) {
      c.coluna(x, y0, y0 + 3, cz - 1, 'madeira2');
      c.coluna(x, y0, y0 + 1, cz + 1, 'madeira2');
    }
    // toldo inclinado listrado
    const linhas = [[cz - 1, y0 + 4], [cz, y0 + 3], [cz + 1, y0 + 2], [cz + 2, y0 + 2]];
    for (const [z, y] of linhas) for (let x = cx - 2; x <= cx + 2; x++) c.set(x, y, z, x % 2 === 0 ? a : b);
    // balcão e mercadoria
    c.caixa(cx - 1, y0, cz + 1, cx + 1, y0, cz + 1, 'madeira');
    for (let i = -1; i <= 1; i++) c.set(cx + i, y0 + 1, cz + 1, bens[(i + 1) % bens.length]);
    // prateleira no fundo
    for (let i = -1; i <= 1; i++) c.set(cx + i, y0, cz - 1, 'caixote');
  };
  barraca(-5, -5, 'laranja', 'creme', ['vermelho', 'verde', 'amarelo']);
  barraca(3, -6, 'vermelho', 'creme', ['amarelo', 'laranja', 'verde']);
  barraca(-7, 3, 'verde', 'creme', ['laranja', 'roxo', 'amarelo']);
  if (!mobile) barraca(8, -2, 'amarelo', 'creme', ['vermelho', 'verde', 'laranja']);

  // Caixotes empilhados e sacos
  c.caixa(-1, y0, 2, 0, y0 + 1, 3, 'caixote');
  c.set(-1, y0 + 2, 2, 'caixote');
  c.set(1, y0, 3, 'saco'); c.set(2, y0, 3, 'saco'); c.set(1, y0 + 1, 3, 'saco');
  if (!mobile) {
    c.caixa(-10, y0, -1, -9, y0, 0, 'caixote');
    c.set(-9, y0 + 1, -1, 'caixote');
    c.set(6, y0, 2, 'saco'); c.set(7, y0, 2, 'saco');
  }

  // Placa de preço: tábua creme sobre dois postes, com o bloco dourado na frente
  for (const x of [2, 6]) c.coluna(x, y0, y0 + 3, 7, 'madeira2');
  c.caixa(2, y0 + 3, 7, 6, y0 + 7, 7, 'creme');
  c.caixa(2, y0 + 7, 7, 6, y0 + 7, 7, 'vermelho');
  c.caixa(2, y0 + 3, 7, 6, y0 + 3, 7, 'laranja');
  c.ouro(3, y0 + 4, 8);
  c.set(5, y0 + 4, 8, 'laranja'); c.set(5, y0 + 5, 8, 'laranja'); c.set(5, y0 + 6, 8, 'vermelho');

  // Postes de luz
  for (const [x, z] of [[-9, 7], [9, 5], [0, -8]]) {
    c.coluna(x, y0, y0 + 3, z, 'metal');
    c.set(x, y0 + 4, z, 'luz', FLAG.GLOW);
  }
  // Árvore pequena
  if (!mobile) {
    c.coluna(-9, y0, y0 + 2, -3, 'tronco');
    c.esfera(-9, y0 + 4, -3, 2, 'folha');
    c.set(-8, y0 + 5, -3, 'laranja'); c.set(-10, y0 + 4, -2, 'laranja'); c.set(-9, y0 + 3, -1, 'laranja');
  }
  return c.finalizar();
}

export default {
  id: 'picped',
  anchor: [-30, 3, -108],
  radius: 13,
  height: 13,
  palette,
  build,
  atmosphere: { sky: '#3a2230', fog: '#6b3d33', fogNear: 40, fogFar: 150, light: '#ffc88a', ambient: '#7a5a4a' },
  camera: { offset: [23, 21, 29], look: [0, 5, 0] },
};
