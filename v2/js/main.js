/*
 * Mundo de blocos: ponto de entrada.
 * Liga os dados, a interface (js/ui), o motor 3D (js/engine) e as ilhas (js/islands).
 * Se algo do mundo 3D falhar (sem WebGL, movimento reduzido, CDN fora do ar), a página
 * cai na lista de projetos, que é utilizável sozinha.
 */
import { ILHAS, PESSOA, LEGENDA, META } from './data/projetos.js';

const html = document.documentElement;
const canvas = document.getElementById('cena');

function temWebGL() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    // Libera o contexto de teste: o motor cria o dele (navegadores limitam contextos vivos).
    if (gl) { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
    return !!gl;
  } catch {
    return false;
  }
}

function limitar(v, a, b) {
  return Math.min(b, Math.max(a, v));
}

/** Rolagem (0..1) da página inteira: o motor mapeia isso para o caminho da câmera. */
function progressoDaRolagem() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  return max > 0 ? limitar(window.scrollY / max, 0, 1) : 0;
}

async function iniciar() {
  const { initUI } = await import('./ui/index.js');
  // Com a lista aberta a rolagem fica travada e o 3D não precisa gastar quadros.
  let mundo = null;
  const ui = initUI({
    ilhas: ILHAS,
    pessoa: PESSOA,
    legenda: LEGENDA,
    meta: META,
    abrirLista: () => mundo && mundo.pause(),
    fecharLista: () => mundo && mundo.resume(),
  });

  const usarLista = (motivo) => {
    if (motivo) console.info('[mundo] usando a lista de projetos:', motivo);
    html.classList.add('sem-mundo');
    ui.setModo('lista');
  };

  if (html.classList.contains('sem-mundo')) return usarLista('movimento reduzido');
  if (!canvas || !temWebGL()) return usarLista('sem WebGL');

  try {
    const [{ createWorld }, { ilhas }] = await Promise.all([
      import('./engine/index.js'),
      import('./islands/index.js'),
    ]);
    const mobile = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 760;
    const portrait = window.innerHeight > window.innerWidth;

    mundo = await createWorld({
      canvas,
      islands: ilhas,
      mobile,
      portrait,
      reducedMotion: false,
      onFocus: (id) => ui.mostrarCartao(id),
      onReady: () => html.classList.add('mundo-pronto'),
      onError: (e) => {
        console.error('[mundo] erro no motor', e);
        usarLista('erro no motor');
      },
    });

    let pendente = false;
    const aoRolar = () => {
      if (pendente) return;
      pendente = true;
      requestAnimationFrame(() => {
        pendente = false;
        mundo.setScroll(progressoDaRolagem());
      });
    };
    window.addEventListener('scroll', aoRolar, { passive: true });
    window.addEventListener('resize', () => {
      mundo.resize();
      aoRolar();
    });
    // Guarda a referência para depuração e para os testes de QA.
    window.__mundo = mundo;
    aoRolar();
  } catch (e) {
    console.error('[mundo] falha ao carregar o 3D', e);
    usarLista('falha ao carregar');
  }
}

iniciar();
