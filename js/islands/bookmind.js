/* BookMind AI: um livro aberto sobre um atril, linhas de texto com um trecho destacado e faíscas de "ideia". */
import { Cena, ilhaBase, hash, FLAG } from './helpers.js';

const palette = {
  roxo1: '#5a3f9a',
  roxo2: '#4a3380',
  roxo3: '#33265c',
  noite: '#1c1736',
  capa: '#7a5bc7',
  capa2: '#5f46a3',
  papel: '#fff6d5',
  papel2: '#f1e4b8',
  tinta: '#2a2347',
  destaque: '#f7c873',
  faisca: '#ffe9a8',
  ciano: '#7fe0e6',
  madeira: '#8a5a3a',
  madeira2: '#6b4429',
  ouro: '#e6b546',
};

function build({ mobile } = {}) {
  const c = new Cena();
  const T = ilhaBase(c, {
    raio: 11, prof: mobile ? 3 : 5, topo: 'roxo1', terra: 'roxo2', pedra: 'roxo3', pedra2: 'noite', seed: 77, irreg: 0.14,
  });
  const y0 = T + 1;

  // Piso: faixas de "estante" em xadrez suave
  for (let x = -12; x <= 12; x++)
    for (let z = -12; z <= 12; z++)
      if (c.tem(x, T, z)) c.set(x, T, z, (x + z) & 1 ? 'roxo1' : 'roxo2');

  // Atril de madeira: base larga, haste e apoio inclinado (em degraus)
  c.caixa(-3, y0, -2, 3, y0, 2, 'madeira2');
  c.caixa(-1, y0 + 1, -1, 1, y0 + 4, 1, 'madeira');
  // Livro aberto de frente para cima: capa embaixo, páginas mais grossas nas bordas e vale na lombada
  const yb = y0 + 5;
  c.caixa(-10, yb, -6, 10, yb, 6, 'capa2');
  c.caixa(-10, yb, -6, 10, yb, -6, 'capa');
  c.caixa(-10, yb, 6, 10, yb, 6, 'capa');
  c.caixa(0, yb, -6, 0, yb + 1, 6, 'capa');
  const alto = (d) => yb + 1 + (d >= 6 ? 2 : d >= 3 ? 1 : 0); // altura do topo da página a d blocos da lombada
  for (const lado of [-1, 1]) {
    for (let d = 1; d <= 9; d++) {
      const x = lado * d;
      const topo = alto(d);
      for (let y = yb + 1; y <= topo; y++) {
        // a lateral da pilha mostra folhas (alterna claro/escuro); o miolo é papel liso
        const borda = d === 9 || (Math.abs(x) >= 1 && y < topo && d >= 8);
        c.caixa(x, y, -5, x, y, 5, borda && (y & 1) ? 'papel2' : 'papel');
      }
    }
  }
  // Linhas de texto (tinta) em cada página, sobre a superfície
  for (let z = -4; z <= 4; z += 2) {
    for (const lado of [-1, 1]) {
      const fim = 7 + (hash(z, lado, 3) < 0.4 ? 1 : 0);
      const ini = 2;
      for (let d = ini; d <= fim; d++) if (!(lado === 1 && z === 1 && d >= 3 && d <= 8)) c.set(lado * d, alto(d), z, 'tinta');
    }
  }
  // Trecho "selecionado" (destaque dourado) em uma linha da página direita
  for (let d = 3; d <= 8; d++) c.set(d, alto(d), 1, 'destaque', FLAG.GLOW);

  // Faíscas de ideia subindo do trecho destacado
  const faiscas = [[3, 4, 1], [5, 7, -1], [4, 10, 2], [6, 13, 0], [2, 15, -2]];
  faiscas.forEach(([x, dy, z], i) => c.set(x, yb + 3 + dy, z, i % 2 ? 'faisca' : 'ciano', FLAG.GLOW));
  c.set(4, yb + 3 + 17, 0, 'faisca', FLAG.PULSE);

  // Pilhas de livros ao lado
  const pilha = (x, z, cores) => cores.forEach((k, i) => c.caixa(x, y0 + i, z, x + 3, y0 + i, z + 2, k));
  pilha(-9, 4, ['capa', 'capa2', 'destaque', 'capa']);
  if (!mobile) {
    pilha(6, -9, ['capa2', 'capa', 'roxo3']);
    pilha(-10, -6, ['destaque', 'capa2']);
    // Lanterna de leitura
    c.caixa(9, y0, 6, 9, y0 + 6, 6, 'madeira2');
    c.caixa(8, y0 + 7, 5, 10, y0 + 7, 7, 'faisca', FLAG.GLOW);
  }
  // Pedestal com o bloco dourado
  c.caixa(7, y0, 6, 8, y0, 7, 'madeira');
  c.ouro(7, y0 + 1, 6);
  return c.finalizar();
}

export default {
  id: 'bookmind',
  anchor: [-4, 3, -72],
  radius: 11,
  height: 30,
  palette,
  build,
  atmosphere: { sky: '#161029', fog: '#251a45', fogNear: 40, fogFar: 150, light: '#e6d2ff', ambient: '#54447c' },
  camera: { offset: [22, 22, 28], look: [0, 10, 0] },
};
