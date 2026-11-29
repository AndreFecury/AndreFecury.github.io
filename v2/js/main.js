/*
 * Mundo de blocos: ponto de entrada.
 * Liga os dados, a interface (js/ui), o motor 3D (js/engine) e as ilhas (js/islands).
 * Se algo do mundo 3D falhar (sem WebGL, movimento reduzido, CDN fora do ar), a página
 * cai na lista de projetos, que é utilizável sozinha.
 */
import { ILHAS, PESSOA, LEGENDA, META } from './data/projetos.js';
import { criarNavegacao } from './nav.js';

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
  let nav = null;
  const ui = initUI({
    irPara: (i) => {
      if (!nav) return;
      if (i === 'proximo') nav.proximo();
      else if (i === 'anterior') nav.anterior();
      else nav.irPara(i);
    },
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

    // Depois de um voo, o cartão só troca quando a câmera chega ao destino (sem piscar as ilhas do caminho).
    let esperando = null;
    let tEspera = 0;
    const limparEspera = () => {
      esperando = null;
      clearTimeout(tEspera);
    };
    nav = criarNavegacao({
      n: ILHAS.length,
      aoIndice: (i) => ui.setParada(i),
      aoVoo: (voando, i) => {
        if (voando) {
          esperando = ILHAS[i].id;
          clearTimeout(tEspera);
          tEspera = setTimeout(limparEspera, 3000);
        } else if (i === null) {
          limparEspera(); // interrompido pelo usuário
        }
      },
    });

    mundo = await createWorld({
      canvas,
      islands: ilhas,
      mobile,
      portrait,
      reducedMotion: false,
      onFocus: (id) => {
        if (esperando) {
          if (id !== esperando) return;
          limparEspera();
        }
        ui.mostrarCartao(id);
      },
      onSelect: (id, i) => {
        if (i !== nav.indice) nav.irPara(i); // toque na ilha: voa até ela
      },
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
        nav.sincronizar(); // ignorado durante um voo
      });
    };
    window.addEventListener('scroll', aoRolar, { passive: true });
    window.addEventListener('resize', () => {
      mundo.resize();
      aoRolar();
    });
    // Setas e PageUp/PageDown trocam de parada (fora de campos de formulário e com a lista fechada).
    window.addEventListener('keydown', (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (html.classList.contains('lista-aberta') || html.classList.contains('sem-mundo')) return;
      const t = e.target;
      if (t && t.closest && t.closest('input, select, textarea, [contenteditable=""], [contenteditable="true"]')) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') nav.proximo();
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') nav.anterior();
      else return;
      e.preventDefault();
    });

    // A cena se centraliza na área que a interface deixa livre (só no layout de celular, em coluna).
    const celular = window.matchMedia('(max-width: 759px)');
    const cartaoEl = document.getElementById('cartao');
    const barraTopo = () => {
      const l = document.getElementById('legenda');
      return l ? Math.round(l.getBoundingClientRect().height) : 0;
    };
    const ajustarMargens = () => {
      if (!celular.matches || !cartaoEl) return mundo.setInsets({ top: 0, bottom: 0 });
      const topo = cartaoEl.getBoundingClientRect().top;
      mundo.setInsets({ top: Math.min(barraTopo(), 90), bottom: Math.max(0, window.innerHeight - topo) });
    };
    if ('ResizeObserver' in window && cartaoEl) new ResizeObserver(ajustarMargens).observe(cartaoEl);
    celular.addEventListener('change', ajustarMargens);
    window.addEventListener('resize', ajustarMargens);
    ajustarMargens();

    // Guarda a referência para depuração e para os testes de QA.
    window.__mundo = mundo;
    aoRolar();
  } catch (e) {
    console.error('[mundo] falha ao carregar o 3D', e);
    usarLista('falha ao carregar');
  }
}

iniciar();
