/* Servidor OTA: um rack de servidor soltando "pacotes" que andam por uma barra de rollout feita de blocos
   (trechos verdes, um trecho vermelho acima do limite) até três aparelhos; o último está pausado. */
import { Cena, ilhaBase, hash, FLAG } from './helpers.js';

const palette = {
  verde1: '#2f8f83',
  verde2: '#256f66',
  verde3: '#1b4d49',
  noite: '#12202a',
  metal: '#c8e6e0',
  metal2: '#8fb7b1',
  rack: '#2b5a55',
  rack2: '#1f423f',
  led: '#7be0a0',
  ambar: '#f7c873',
  vermelho: '#e0675a',
  tela: '#12202a',
  branco: '#fff6d5',
  madeira: '#8a5a3a',
  ouro: '#e6b546',
};

function build({ mobile } = {}) {
  const c = new Cena();
  const T = ilhaBase(c, {
    raio: 11, prof: mobile ? 3 : 5, topo: 'verde1', terra: 'verde2', pedra: 'verde3', pedra2: 'noite', seed: 93, irreg: 0.13,
  });
  const y0 = T + 1;

  // Piso em xadrez suave
  for (let x = -12; x <= 12; x++)
    for (let z = -12; z <= 12; z++)
      if (c.tem(x, T, z)) c.set(x, T, z, (x + z) & 1 ? 'verde1' : 'verde2');

  // Rack: três unidades empilhadas com LEDs (uma âmbar) e base
  c.caixa(-9, y0, -3, -4, y0, 2, 'rack2');
  for (let i = 0; i < 3; i++) {
    const y = y0 + 1 + i * 3;
    c.caixa(-9, y, -3, -4, y + 2, 2, 'rack');
    c.caixa(-9, y, -3, -4, y, -3, 'metal2');
    // frente voltada para +x: LEDs na face
    c.set(-3, y + 1, -2, i === 1 ? 'ambar' : 'led', FLAG.GLOW);
    c.set(-3, y + 1, -1, 'led', FLAG.GLOW);
    c.caixa(-3, y + 1, 0, -3, y + 1, 1, 'metal2');
  }
  c.caixa(-8, y0 + 10, -2, -5, y0 + 10, 1, 'metal2');

  // Pacotes em trânsito: blocos âmbar sobre o chão, em direção à barra
  for (const x of [-1, 1, 3]) c.set(x, y0, -1, 'ambar', FLAG.GLOW);

  // Barra de rollout: cinco trechos de 2 blocos; 3 verdes, 1 vermelho (acima do limite), 1 vazio
  const z0 = 4;
  c.caixa(-9, y0, z0 - 1, 9, y0, z0 + 3, 'metal2');
  const trechos = ['led', 'led', 'led', 'vermelho', 'rack'];
  trechos.forEach((k, i) => {
    const x = -8 + i * 4;
    c.caixa(x, y0 + 1, z0, x + 2, y0 + 1, z0 + 2, k, k === 'rack' ? 0 : FLAG.GLOW);
  });
  // marcador do limite sobre o trecho vermelho
  c.caixa(5, y0 + 2, z0 + 1, 5, y0 + 4, z0 + 1, 'ambar');
  c.caixa(4, y0 + 4, z0 + 1, 6, y0 + 4, z0 + 1, 'ambar');

  // Três aparelhos em pé ao fundo da direita: tela escura; dois com "ok" verde, o último com pausa vermelha
  const aparelho = (x, z, tipo) => {
    c.caixa(x, y0, z, x + 3, y0 + 6, z, 'metal');
    c.caixa(x + 1, y0 + 1, z, x + 2, y0 + 5, z, 'tela');
    if (tipo === 'ok') {
      c.set(x + 1, y0 + 3, z, 'led', FLAG.GLOW);
      c.set(x + 2, y0 + 4, z, 'led', FLAG.GLOW);
    } else {
      c.set(x + 1, y0 + 2, z, 'vermelho', FLAG.GLOW);
      c.set(x + 1, y0 + 3, z, 'vermelho', FLAG.GLOW);
      c.set(x + 2, y0 + 2, z, 'vermelho', FLAG.GLOW);
      c.set(x + 2, y0 + 3, z, 'vermelho', FLAG.GLOW);
    }
  };
  aparelho(0, -8, 'ok');
  aparelho(4, -8, 'ok');
  aparelho(8, -8, 'pausa');

  // Faísca de "pausa automática" acima do aparelho pausado
  c.set(9, y0 + 9, -8, 'ambar', FLAG.PULSE);

  // Detalhe: cabos no chão do rack à barra
  for (let x = -3; x <= 4; x++) if (hash(x, 1, 5) < 0.7) c.set(x, T, 2, 'metal2');

  // Pedestal com o bloco dourado (número dos testes)
  c.caixa(-4, y0, -9, -3, y0, -8, 'madeira');
  c.ouro(-4, y0 + 1, -9);
  return c.finalizar();
}

export default {
  id: 'ota',
  anchor: [20, 3, -90],
  radius: 11,
  height: 26,
  palette,
  build,
  atmosphere: { sky: '#0f1c24', fog: '#1d3a3a', fogNear: 40, fogFar: 150, light: '#d9fff4', ambient: '#3e6e68' },
  camera: { offset: [22, 22, 28], look: [0, 8, 0] },
};
