/* questionario-c: ilhota lavanda com um terminal e o bloco dourado. */
import { Cena, ilhaBase, FLAG } from './helpers.js';

const palette = {
  lav: '#c9bdf0',
  lav2: '#b0a2e0',
  lav3: '#9484c8',
  terra: '#7d6db3',
  tela: '#0f1318',
  moldura: '#6b7280',
  moldura2: '#4b5260',
  verde: '#5fe08a',
  branco: '#eceaf4',
  ouro: '#e6b546',
};

function build({ mobile } = {}) {
  const c = new Cena();
  const T = ilhaBase(c, { raio: 5.5, prof: mobile ? 3 : 4, topo: 'lav', terra: 'lav2', pedra: 'lav3', pedra2: 'terra', seed: 73, irreg: 0.15, afina: 0.5 });
  const y0 = T + 1;
  // Monitor/terminal 9x6 virado para +z
  c.caixa(-4, y0 + 2, -2, 4, y0 + 7, -2, 'moldura');
  c.caixa(-3, y0 + 3, -1, 3, y0 + 6, -1, 'tela');
  c.caixa(-4, y0 + 2, -1, 4, y0 + 2, -1, 'moldura');
  c.caixa(-4, y0 + 7, -1, 4, y0 + 7, -1, 'moldura');
  c.caixa(-4, y0 + 3, -1, -4, y0 + 6, -1, 'moldura');
  c.caixa(4, y0 + 3, -1, 4, y0 + 6, -1, 'moldura');
  c.caixa(-1, y0, -2, 1, y0 + 1, -2, 'moldura2');
  c.caixa(-2, y0, -3, 2, y0, -1, 'moldura2');
  // Texto: prompt ">" e traços em verde, e cursor
  const g = (x, y) => c.set(x, y0 + y, -1, 'verde', FLAG.GLOW);
  g(-3, 6); g(-2, 5); g(-3, 4);
  g(-1, 5); g(0, 5);
  g(-3, 3); g(-2, 3); g(1, 3); g(2, 3);
  g(2, 5); g(3, 6);
  // Teclado
  c.caixa(-3, y0, 1, 1, y0, 2, 'moldura2');
  for (const x of [-3, -1, 1]) c.set(x, y0, 2, 'branco');
  c.ouro(3, y0, 1);
  return c.finalizar();
}

export default {
  id: 'questionario_c',
  anchor: [-6, 3, -246],
  radius: 6,
  height: 12,
  palette,
  build,
  atmosphere: { sky: '#1c2038', fog: '#2a2f55', fogNear: 35, fogFar: 140, light: '#ffe3d1', ambient: '#7a7ba0' },
  camera: { offset: [19, 15, 25], look: [0, 7, 0] },
};
