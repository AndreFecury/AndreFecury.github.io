/* AquaAlerta: floresta e rio, piscina azul, régua do nível, marcador de alerta vermelho (PULSE). */
import { Cena, ilhaBase, hash, rng, distLinha, FLAG } from './helpers.js';

const palette = {
  grama: '#5f9a4e',
  grama2: '#4f8a44',
  barro: '#8a6a43',
  barro2: '#7a5c3a',
  areia: '#c9b27c',
  pedra: '#6f7a78',
  pedra2: '#5c6866',
  agua: '#3f86c4',
  agua2: '#2f6fb0',
  tronco: '#6b4a2b',
  folha: '#2f7d3a',
  folha2: '#3f9a46',
  folha3: '#256a34',
  madeira: '#8a6a43',
  vermelho: '#e0312c',
  branco: '#f1eee4',
  azul: '#5e9cc4',
  musgo: '#6f8a5a',
  ouro: '#e6b546',
  flor: '#f3d27a',
};

function build({ mobile } = {}) {
  const c = new Cena();
  const prof = mobile ? 3 : 5;
  const T = ilhaBase(c, { raio: 12, prof, topo: 'grama', terra: 'barro', pedra: 'pedra', pedra2: 'pedra2', seed: 21 });
  const y0 = T + 1;
  // Grama com leve variação
  for (let x = -14; x <= 14; x++)
    for (let z = -14; z <= 14; z++) if (c.tem(x, T, z) && hash(x, z, 3) < 0.3) c.set(x, T, z, 'grama2');

  // Rio (do fundo à esquerda até a piscina na frente à direita)
  const rio = [[-14, -11], [-8, -6], [-2, -1], [3, 3]];
  const piscina = [4, 5, 4.2];
  const doRio = (x, z) => {
    const d = distLinha(x, z, rio);
    const larg = 1.3 + 0.12 * (x + 14);
    return { d, larg };
  };
  const agua = [];
  for (let x = -14; x <= 14; x++)
    for (let z = -14; z <= 14; z++) {
      if (!c.tem(x, T, z)) continue;
      const { d, larg } = doRio(x, z);
      const dp = Math.hypot(x - piscina[0], z - piscina[1]);
      if (d <= larg || dp <= piscina[2]) {
        agua.push([x, z]);
      } else if (d <= larg + 1.2 || dp <= piscina[2] + 1.2) {
        c.set(x, T, z, hash(x, z, 9) < 0.5 ? 'barro' : 'areia');
      }
    }
  for (const [x, z] of agua) {
    c.set(x, T, z, 'agua', FLAG.WATER);
    c.set(x, T - 1, z, 'barro2');
    // cachoeira onde o rio sai da borda
    const borda = !c.tem(x + 1, T, z) || !c.tem(x - 1, T, z) || !c.tem(x, T, z + 1) || !c.tem(x, T, z - 1);
    if (borda) for (let y = T - 1; y >= T - 3 && y >= 1; y--) c.set(x, y, z, 'agua2', FLAG.WATER);
  }

  const livre = (x, z, folga = 3) => {
    if (!c.tem(x, T, z)) return false;
    const { d, larg } = doRio(x, z);
    return d > larg + folga && Math.hypot(x - piscina[0], z - piscina[1]) > piscina[2] + folga;
  };

  // Árvores
  const r = rng(77);
  const alvo = mobile ? 7 : 14;
  const arvores = [];
  const copa = (cx, cy, cz, rad) =>
    c.esfera(cx, cy, cz, rad, 'folha', 0, (x, y, z) => {
      const h = hash(x, z, 4, y);
      return h < 0.3 ? 'folha2' : h < 0.45 ? 'folha3' : 'folha';
    });
  // grande árvore ao fundo (silhueta)
  c.coluna(-6, y0, y0 + 5, -6, 'tronco');
  c.coluna(-5, y0, y0 + 2, -6, 'tronco');
  copa(-6, y0 + 7, -6, 3.2);
  arvores.push([-6, -6]);
  let tent = 0;
  while (arvores.length < alvo && tent++ < 400) {
    const x = Math.round((r() * 2 - 1) * 10), z = Math.round((r() * 2 - 1) * 10);
    if (!livre(x, z, 2.5)) continue;
    if (arvores.some(([a, b]) => Math.hypot(a - x, b - z) < 3.6)) continue;
    // mantém a frente-direita (piscina, marcador, régua) livre
    if (x > 3 && z > -1) continue;
    if (Math.hypot(x + 4, z - 8) < 3) continue;
    arvores.push([x, z]);
    const h = 3 + Math.floor(r() * 2);
    c.coluna(x, y0, y0 + h - 1, z, 'tronco');
    copa(x, y0 + h + 1, z, 2 + (r() < 0.35 ? 0.6 : 0));
  }

  // Marcador de alerta vermelho (PULSE) em um poste, na margem direita
  c.coluna(9, y0, y0 + 4, 3, 'madeira');
  for (let x = 8; x <= 10; x++) for (let y = y0 + 5; y <= y0 + 9; y++) c.set(x, y, 3, 'vermelho', FLAG.PULSE);
  for (const y of [y0 + 7, y0 + 8, y0 + 9]) c.set(9, y, 4, 'branco');
  c.set(9, y0 + 5, 4, 'branco');
  // Régua do nível do rio (listras azul e branco) na margem da piscina
  for (let i = 0; i < 4; i++) c.set(0, y0 + i, 9, i % 2 ? 'branco' : 'azul');
  c.set(1, y0, 9, 'madeira');
  // Plinto de pedra com o bloco dourado
  c.caixa(-5, y0, 8, -3, y0, 10, 'musgo');
  c.ouro(-5, y0 + 1, 8);
  // Flores e pedras na margem
  if (!mobile) {
    for (let i = 0; i < 18; i++) {
      const x = Math.round((r() * 2 - 1) * 10), z = Math.round((r() * 2 - 1) * 10);
      if (livre(x, z, 1.2) && !c.tem(x, y0, z)) c.set(x, y0, z, i % 3 ? 'flor' : 'branco');
    }
    for (const [x, z] of [[1, -4], [-1, 4], [7, 8]]) if (c.tem(x, T, z) && !c.tem(x, y0, z) && c.pega(x, T, z)[3] !== 'agua') c.set(x, y0, z, 'pedra');
  }
  return c.finalizar();
}

export default {
  id: 'aqualerta',
  anchor: [26, 3, -34],
  radius: 13,
  height: 16,
  palette,
  build,
  atmosphere: { sky: '#0f2f3a', fog: '#1a4a52', fogNear: 40, fogFar: 150, light: '#fff0cf', ambient: '#5a7a80' },
  camera: { offset: [23, 21, 29], look: [0, 6, 0] },
};
