/*
 * Interface do mundo de blocos: legenda, cartão da ilha em foco, estrutura de rolagem
 * e a lista de projetos (diálogo no modo "mundo", conteúdo inline no modo "lista").
 * Todo texto vem de js/data/projetos.js (via parâmetros e render.js).
 */
import { ARQUIPELAGO } from '../data/projetos.js';
import { htmlLegenda, htmlCartao, htmlLista, hash } from './render.js';

const FOCAVEIS =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function initUI({ ilhas, pessoa, legenda, meta, abrirLista: aoAbrir, fecharLista: aoFechar } = {}) {
  const html = document.documentElement;
  const $ = (id) => document.getElementById(id);
  const cartao = $('cartao');
  const lista = $('lista-projetos');
  const conteudo = $('lista-conteudo');
  const btnLista = $('btn-lista');
  const btnFechar = $('lista-fechar');
  const legendaEl = $('legenda');
  const btnLegenda = $('btn-legenda');
  const legendaItens = $('legenda-lista');
  const rolagem = $('rolagem');

  if (meta && meta.titulo && document.title !== meta.titulo) document.title = meta.titulo;

  /* ---- Conteúdo: só reescreve se difere do HTML estático gravado no arquivo ---- */
  function preencher(el, texto) {
    if (!el) return;
    const h = hash(texto);
    if (el.dataset.hash !== h) {
      el.innerHTML = texto;
      el.dataset.hash = h;
    }
  }
  preencher(legendaItens, htmlLegenda(legenda || []));
  preencher(conteudo, htmlLista({ ilhas, pessoa, arquipelago: ARQUIPELAGO }));

  /* ---- Estrutura de rolagem: uma parada por ilha, mesma altura ---- */
  if (rolagem) {
    rolagem.textContent = '';
    for (const ilha of ilhas) {
      const s = document.createElement('section');
      s.className = 'parada';
      s.dataset.ilha = ilha.id;
      s.setAttribute('aria-labelledby', `parada-${ilha.id}`);
      const h = document.createElement('h2');
      h.className = 'sr';
      h.id = `parada-${ilha.id}`;
      h.textContent = ilha.nome;
      s.appendChild(h);
      rolagem.appendChild(s);
    }
  }

  /* ---- Legenda recolhível ---- */
  const larga = window.matchMedia('(min-width: 760px)');
  function legendaAbrir(abrir) {
    btnLegenda.setAttribute('aria-expanded', String(abrir));
    legendaEl.classList.toggle('legenda--aberta', abrir);
  }
  if (btnLegenda && legendaEl) {
    legendaAbrir(larga.matches);
    btnLegenda.addEventListener('click', () => legendaAbrir(btnLegenda.getAttribute('aria-expanded') !== 'true'));
    legendaEl.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !larga.matches && btnLegenda.getAttribute('aria-expanded') === 'true') {
        legendaAbrir(false);
        btnLegenda.focus();
      }
    });
    larga.addEventListener('change', (e) => legendaAbrir(e.matches));
  }

  /* ---- Cartão da ilha em foco ---- */
  let idAtual = null;
  function mostrarCartao(id) {
    if (!cartao) return;
    const ilha = id ? ilhas.find((i) => i.id === id) : null;
    if (!ilha) {
      idAtual = null;
      cartao.classList.remove('visivel');
      return;
    }
    if (ilha.id !== idAtual) {
      cartao.innerHTML = htmlCartao(ilha);
      cartao.setAttribute('aria-label', `${ilha.nome}: detalhes`);
      idAtual = ilha.id;
    }
    cartao.classList.add('visivel');
  }

  /* ---- Lista: diálogo (mundo) ou inline (lista) ---- */
  const bloqueaveis = () =>
    ['mundo', 'legenda', 'cartao', 'btn-lista'].map($).concat([...document.querySelectorAll('.pular')]).filter(Boolean);
  let aberta = false;
  let ultimoFoco = null;

  function modoLista() {
    return html.classList.contains('sem-mundo');
  }

  function ajustarPapel() {
    if (!lista) return;
    if (modoLista()) {
      lista.setAttribute('role', 'main');
      lista.removeAttribute('aria-modal');
      lista.removeAttribute('aria-labelledby');
    } else {
      lista.setAttribute('role', 'dialog');
      lista.setAttribute('aria-modal', 'true');
      lista.setAttribute('aria-labelledby', 'lista-titulo');
    }
  }

  function abrirLista() {
    if (aberta || modoLista() || !lista) return;
    aberta = true;
    ultimoFoco = document.activeElement instanceof HTMLElement ? document.activeElement : btnLista;
    lista.classList.add('aberta');
    html.classList.add('lista-aberta');
    bloqueaveis().forEach((el) => (el.inert = true));
    if (btnLista) btnLista.setAttribute('aria-expanded', 'true');
    lista.scrollTop = 0;
    (btnFechar || lista).focus({ preventScroll: true });
    if (typeof aoAbrir === 'function') aoAbrir();
  }

  function fecharLista() {
    if (!aberta) return;
    aberta = false;
    lista.classList.remove('aberta');
    html.classList.remove('lista-aberta');
    bloqueaveis().forEach((el) => (el.inert = false));
    if (btnLista) btnLista.setAttribute('aria-expanded', 'false');
    const alvo = btnLista && btnLista.isConnected ? btnLista : ultimoFoco;
    if (alvo) alvo.focus({ preventScroll: true });
    if (typeof aoFechar === 'function') aoFechar();
  }

  if (btnLista) btnLista.addEventListener('click', abrirLista);
  if (btnFechar) btnFechar.addEventListener('click', fecharLista);
  // Fora do "papel" (área escura ao redor): fecha com clique do mouse.
  if (lista) {
    lista.addEventListener('click', (e) => {
      if (aberta && e.target === lista) fecharLista();
    });
    // Âncoras internas da lista: rolam o diálogo sem mexer no hash da página.
    lista.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('.lista__nav a');
      if (!a || modoLista()) return;
      e.preventDefault();
      const alvo = lista.querySelector(a.getAttribute('href'));
      if (alvo) alvo.scrollIntoView({ block: 'start' });
    });
  }
  // Skip link: no modo mundo, a lista é um diálogo, então ele a abre.
  document.querySelectorAll('.pular').forEach((a) =>
    a.addEventListener('click', (e) => {
      if (!modoLista()) {
        e.preventDefault();
        abrirLista();
      }
    })
  );

  document.addEventListener('keydown', (e) => {
    if (!aberta) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      fecharLista();
      return;
    }
    if (e.key !== 'Tab') return;
    const itens = [...lista.querySelectorAll(FOCAVEIS)].filter((el) => el.offsetParent !== null);
    if (!itens.length) return;
    const primeiro = itens[0];
    const ultimo = itens[itens.length - 1];
    const ativo = document.activeElement;
    if (e.shiftKey && (ativo === primeiro || !lista.contains(ativo))) {
      e.preventDefault();
      ultimo.focus();
    } else if (!e.shiftKey && (ativo === ultimo || !lista.contains(ativo))) {
      e.preventDefault();
      primeiro.focus();
    }
  });

  function setModo(modo) {
    if (modo === 'lista') {
      if (aberta) fecharLista();
      html.classList.add('sem-mundo');
      if (cartao) cartao.classList.remove('visivel');
    } else {
      html.classList.remove('sem-mundo');
    }
    ajustarPapel();
  }

  ajustarPapel();
  html.dataset.ui = 'pronta';

  return { mostrarCartao, setModo, abrirLista, fecharLista };
}
