/*
 * Interface do mundo de blocos: legenda, cartão da ilha em foco, estrutura de rolagem
 * e a lista de projetos (diálogo no modo "mundo", conteúdo inline no modo "lista").
 * Todo texto vem de js/data/projetos.js (via parâmetros e render.js).
 */
import { ARQUIPELAGO } from '../data/projetos.js';
import { htmlLegenda, htmlCartao, htmlLista, hash, rotuloTipo } from './render.js';

const FOCAVEIS =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function initUI({ ilhas, pessoa, legenda, meta, abrirLista: aoAbrir, fecharLista: aoFechar, irPara: aoIr } = {}) {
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

  /* ---- Cartão da ilha em foco ----
   * Estrutura fixa (o botão mantém o foco ao trocar de ilha): cabeçalho com tipo, nome e o
   * botão "Ver a arte"; abaixo, os detalhes, que recolhem. A escolha vale para todas as ilhas
   * e fica na sessão. */
  const CHAVE_ARTE = 'mundo-arte-recolhido';
  let recolhido = false;
  try {
    recolhido = sessionStorage.getItem(CHAVE_ARTE) === '1';
  } catch {}

  let elTipo = null, elNome = null, elDetalhe = null, elCorpo = null, btnArte = null;
  if (cartao) {
    cartao.innerHTML =
      '<div class="cartao__cab"><div class="cartao__tit"><p class="cartao__tipo"></p><h2 class="cartao__nome"></h2></div>' +
      '<button type="button" class="cartao__btn" aria-controls="cartao-detalhe" aria-expanded="true">Ver a arte</button></div>' +
      '<div class="cartao__detalhe" id="cartao-detalhe"><div class="cartao__corpo"></div></div>';
    elTipo = cartao.querySelector('.cartao__tipo');
    elNome = cartao.querySelector('.cartao__nome');
    elDetalhe = cartao.querySelector('.cartao__detalhe');
    elCorpo = cartao.querySelector('.cartao__corpo');
    btnArte = cartao.querySelector('.cartao__btn');
  }

  function aplicarArte() {
    if (!cartao) return;
    cartao.classList.toggle('cartao--recolhido', recolhido);
    // inert tira os detalhes (inclusive o link do repositório) da ordem de Tab na hora.
    elDetalhe.inert = recolhido;
    btnArte.setAttribute('aria-expanded', String(!recolhido));
    btnArte.textContent = recolhido ? 'Mostrar descrição' : 'Ver a arte';
  }
  if (btnArte) {
    btnArte.addEventListener('click', () => {
      recolhido = !recolhido;
      try {
        sessionStorage.setItem(CHAVE_ARTE, recolhido ? '1' : '0');
      } catch {}
      aplicarArte();
    });
    aplicarArte();
  }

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
      elTipo.textContent = rotuloTipo(ilha);
      elNome.textContent = ilha.nome;
      elCorpo.innerHTML = htmlCartao(ilha);
      cartao.setAttribute('aria-label', `${ilha.nome}: detalhes`);
      idAtual = ilha.id;
    }
    cartao.classList.add('visivel');
  }

  /* ---- Dock: anterior / próxima, um ponto por parada, nome da ilha atual ---- */
  const dockEl = $('dock');
  const btnAnt = $('dock-ant');
  const btnProx = $('dock-prox');
  const elPontos = $('dock-pontos');
  const elDockNome = $('dock-nome');
  const elAnuncio = $('dock-anuncio');
  const pontos = [];
  let dockAtual = -1;
  let tAnuncio = 0;
  if (dockEl && elPontos) {
    ilhas.forEach((ilha, i) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'dock__ponto';
      b.setAttribute('aria-label', `${i + 1} de ${ilhas.length}: ${ilha.nome}`);
      b.setAttribute('aria-current', 'false');
      b.tabIndex = -1; // só o ponto atual entra na ordem de Tab (as demais paradas: Anterior/Próxima, setas, toque)
      b.title = ilha.nome;
      b.addEventListener('click', () => typeof aoIr === 'function' && aoIr(i));
      li.appendChild(b);
      elPontos.appendChild(li);
      pontos.push(b);
    });
    btnAnt.addEventListener('click', () => typeof aoIr === 'function' && aoIr('anterior'));
    btnProx.addEventListener('click', () => typeof aoIr === 'function' && aoIr('proximo'));
  }
  /** Atualiza o dock (só escreve no DOM quando a parada muda). */
  function setParada(i) {
    if (!dockEl || i === dockAtual || !ilhas[i]) return;
    if (dockAtual >= 0) {
      pontos[dockAtual].setAttribute('aria-current', 'false');
      pontos[dockAtual].tabIndex = -1;
    }
    dockAtual = i;
    pontos[i].setAttribute('aria-current', 'true');
    pontos[i].tabIndex = 0;
    const nome = ilhas[i].nome;
    elDockNome.textContent = `${nome} · ${i + 1} de ${ilhas.length}`;
    for (const [btn, off, outro] of [[btnAnt, i === 0, btnProx], [btnProx, i === ilhas.length - 1, btnAnt]]) {
      // Se o botão focado ficar desativado (chegou a uma ponta), o foco passa ao botão oposto.
      if (off && document.activeElement === btn) outro.focus({ preventScroll: true });
      btn.disabled = off;
    }
    // Anúncio com atraso curto: rolando rápido, só a parada onde o usuário parou é falada.
    clearTimeout(tAnuncio);
    tAnuncio = setTimeout(() => {
      elAnuncio.textContent = `${nome}, ${i + 1} de ${ilhas.length}`;
    }, 350);
  }
  setParada(0);

  /* ---- Lista: diálogo (mundo) ou inline (lista) ---- */
  const bloqueaveis = () =>
    ['mundo', 'legenda', 'cartao', 'dock', 'btn-lista'].map($).concat([...document.querySelectorAll('.pular')]).filter(Boolean);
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

  return { mostrarCartao, setParada, setModo, abrirLista, fecharLista };
}
