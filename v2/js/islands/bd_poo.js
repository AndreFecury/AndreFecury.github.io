/* BD_POO: ilhota rosa com um cilindro de banco de dados e o bloco dourado. */
import { Cena, ilhaBase, FLAG } from './helpers.js';

const palette = {
  rosa: '#f0b4c6',
  rosa2: '#e29ab0',
  rosa3: '#c97c96',
  terra: '#b8738a',
  prata: '#d7dce4',
  prata2: '#aab2c0',
  azul: '#5e9cc4',
  led: '#7fe7ff',
  branco: '#f6f1f3',
  ouro: '#e6b546',
};

function build({ mobile } = {}) {
  const c = new Cena();
  const T = ilhaBase(c, { raio: 5.5, prof: mobile ? 3 : 4, topo: 'rosa', terra: 'rosa2', pedra: 'rosa3', pedra2: 'terra', seed: 71, irreg: 0.15, afina: 0.5 });
  const y0 = T + 1;
  // Cilindro de banco de dados: três discos prateados separados por faixas azuis
  const cx = -1, cz = -1;
  for (let i = 0; i < 3; i++) {
    const y = y0 + i * 3;
    c.cilindro(cx, y, y + 1, cz, 3, 'prata');
    c.disco(cx, y + 2, cz, 3, 'azul');
  }
  c.disco(cx, y0 + 9, cz, 3, 'prata');
  // LEDs na frente
  for (let i = 0; i < 3; i++) c.set(cx, y0 + i * 3 + 1, cz + 3, 'led', FLAG.GLOW);
  // Pequenos blocos (objetos) ao lado
  c.caixa(3, y0, -1, 3, y0, 0, 'branco');
  c.set(3, y0 + 1, -1, 'rosa3');
  c.ouro(2, y0, 2);
  return c.finalizar();
}

export default {
  id: 'bd_poo',
  anchor: [-8, 3, -222],
  radius: 6,
  height: 14,
  palette,
  build,
  atmosphere: { sky: '#1c2038', fog: '#2a2f55', fogNear: 35, fogFar: 140, light: '#ffe3d1', ambient: '#7a7ba0' },
  camera: { offset: [19, 15, 25], look: [0, 7, 0] },
};
