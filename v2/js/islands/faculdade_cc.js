/* Faculdade (CC): ilhota pêssego com pilha de livros, capelo e o bloco dourado. */
import { Cena, ilhaBase } from './helpers.js';

const palette = {
  pessego: '#f6c4a0',
  pessego2: '#e8aa84',
  pessego3: '#cf8f68',
  terra: '#b87752',
  livro1: '#c8453c',
  livro2: '#3f78b5',
  livro3: '#4f9a62',
  papel: '#f4eddc',
  preto: '#14141a',
  ouro: '#e6b546',
  fio: '#e0b84a',
};

function build({ mobile } = {}) {
  const c = new Cena();
  const T = ilhaBase(c, { raio: 5.5, prof: mobile ? 3 : 4, topo: 'pessego', terra: 'pessego2', pedra: 'pessego3', pedra2: 'terra', seed: 74, irreg: 0.15, afina: 0.5 });
  const y0 = T + 1;
  // Pilha de três livros: miolo de papel, capa na frente (+z) e na lombada
  const livro = (x0, x1, y, k) => {
    c.caixa(x0, y, -3, x1, y + 1, 1, 'papel');
    c.caixa(x0, y, 1, x1, y + 1, 1, k);
    c.caixa(x0, y, -3, x1, y, -3, k);
    c.caixa(x0, y + 1, -3, x1, y + 1, -3, k);
  };
  livro(-4, 2, y0, 'livro1');
  livro(-3, 2, y0 + 2, 'livro2');
  livro(-3, 1, y0 + 4, 'livro3');
  // Capelo: base e prancha quadrada, com a borla dourada
  c.caixa(-2, y0 + 6, -2, 0, y0 + 6, 0, 'preto');
  c.caixa(-3, y0 + 7, -3, 1, y0 + 7, 1, 'preto');
  c.coluna(2, y0 + 5, y0 + 7, 1, 'fio');
  c.set(2, y0 + 7, 0, 'fio');
  c.ouro(3, y0, -1);
  return c.finalizar();
}

export default {
  id: 'faculdade_cc',
  anchor: [8, 3, -258],
  radius: 6,
  height: 12,
  palette,
  build,
  atmosphere: { sky: '#1c2038', fog: '#2a2f55', fogNear: 35, fogFar: 140, light: '#ffe3d1', ambient: '#7a7ba0' },
  camera: { offset: [19, 15, 25], look: [0, 7, 0] },
};
