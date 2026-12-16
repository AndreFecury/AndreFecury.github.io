/* Torre do SIDIA: torre de pedra com topo dourado, janelas acesas, no crepúsculo. */
import { Cena, ilhaBase, hash, FLAG } from './helpers.js';

const palette = {
  musgo: '#4f6b45',
  terra: '#4a3a2c',
  pedra: '#6f7480',
  pedra2: '#5d626e',
  tijolo: '#8a8f9b',
  tijolo2: '#7a7f8b',
  escura: '#3d414c',
  porta: '#14100c',
  luz: '#ffd98a',
  tocha: '#ff9a3c',
  ouro: '#e6b546',
  ouro2: '#b88a3e',
  metal: '#c9ced6',
};

function build({ mobile } = {}) {
  const c = new Cena();
  const T = ilhaBase(c, {
    raio: 7, prof: mobile ? 3 : 4, topo: 'musgo', terra: 'terra', pedra: 'pedra', pedra2: 'pedra2', seed: 11,
  });
  const y0 = T + 1;
  const tij = (x, y, z) => (hash(x, z, 5, y) < 0.35 ? 'tijolo2' : 'tijolo');

  // Soco (plinto) 9x9 e escada na frente.
  c.caixa(-4, y0, -4, 4, y0 + 1, 4, 'escura');
  c.caixa(-1, y0, 5, 1, y0, 6, 'escura');
  c.caixa(-1, y0, 5, 1, y0, 5, 'escura');
  // Fuste inferior 7x7 (y0+2 .. y0+9)
  for (let y = y0 + 2; y <= y0 + 9; y++)
    for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) c.set(x, y, z, tij(x, y, z));
  // Fuste superior 5x5 (y0+10 .. y0+17)
  for (let y = y0 + 10; y <= y0 + 17; y++)
    for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) c.set(x, y, z, tij(x, y, z));
  // Faixa de transição
  c.caixa(-3, y0 + 18, -3, 3, y0 + 18, 3, 'escura');
  // Galeria 7x7 com ameias
  for (let x = -3; x <= 3; x++)
    for (let z = -3; z <= 3; z++) {
      const borda = Math.abs(x) === 3 || Math.abs(z) === 3;
      if (borda) {
        c.set(x, y0 + 19, z, 'tijolo');
        if ((x + z) % 2 === 0) c.set(x, y0 + 20, z, 'tijolo');
      }
    }
  c.caixa(-2, y0 + 19, -2, 2, y0 + 19, 2, 'escura');
  // Lanterna central da galeria (brilha)
  c.caixa(-1, y0 + 19, -1, 1, y0 + 20, 1, 'luz', FLAG.GLOW);
  // Telhado dourado em pirâmide (a ponta é o bloco dourado)
  c.caixa(-3, y0 + 21, -3, 3, y0 + 21, 3, 'ouro2');
  c.caixa(-2, y0 + 22, -2, 2, y0 + 22, 2, 'ouro');
  c.caixa(-1, y0 + 23, -1, 1, y0 + 23, 1, 'ouro', FLAG.GOLD);
  c.coluna(0, y0 + 24, y0 + 25, 0, 'ouro2');

  // Janelinhas acesas (frente +z e lado +x)
  const jan = (x, y, z) => c.set(x, y, z, 'luz', FLAG.GLOW);
  for (const x of [-1, 1]) { jan(x, y0 + 5, 3); jan(x, y0 + 6, 3); }
  for (const z of [-1, 1]) { jan(3, y0 + 5, z); jan(3, y0 + 6, z); }
  jan(0, y0 + 13, 2); jan(0, y0 + 14, 2);
  jan(2, y0 + 13, 0); jan(2, y0 + 14, 0);
  jan(0, y0 + 9, 3); jan(3, y0 + 9, 0);
  // Porta
  c.set(0, y0 + 2, 4, 'porta'); c.set(0, y0 + 3, 4, 'porta');
  c.set(0, y0, 4, 'escura');
  // Tochas nos cantos do soco
  for (const [x, z] of [[4, 4], [-4, 4], [4, -4]]) {
    c.set(x, y0 + 2, z, 'tocha', FLAG.GLOW);
  }
  // Contrafortes
  for (const [x, z] of [[4, 0], [0, -4], [-4, 0]]) c.caixa(x, y0 + 2, z, x, y0 + 3, z, 'escura');
  // Pedras soltas na grama
  if (!mobile) {
    for (const [x, z, h] of [[5, 3, 1], [-5, 4, 1], [3, -5, 1], [-5, -3, 2], [5, -2, 1]]) c.caixa(x, y0, z, x, y0 + h - 1, z, 'pedra');
  }
  return c.finalizar();
}

export default {
  id: 'sidia',
  anchor: [-4, 3, -300],
  radius: 7,
  height: 30,
  palette,
  build,
  atmosphere: { sky: '#0d1a2b', fog: '#14293d', fogNear: 45, fogFar: 175, light: '#ffd9a0', ambient: '#3b4f6b' },
  camera: { offset: [34, 34, 45], look: [0, 15, 0] },
};
