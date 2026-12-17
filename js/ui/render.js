/*
 * Renderização em texto (sem DOM): usada no navegador pelo initUI e também pelo
 * script de tools/gerar-estatico.mjs, que grava a mesma lista no index.html para
 * funcionar sem JavaScript. Todo texto vem de data/projetos.js.
 */
import { ICONES, ICONE_OURO } from './icones.js';

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Hash curto (FNV-1a) para saber se o HTML estático já é igual ao que seria gerado. */
export function hash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

const ROTULO_TIPO = { torre: 'Experiência', ilha: 'Projeto', equipe: 'Projeto em equipe', primeiro: 'Primeiro projeto', ilhota: 'Faculdade' };
export const rotuloTipo = (ilha) => ROTULO_TIPO[ilha.tipo] || 'Projeto';

export function htmlLegenda(legenda) {
  return legenda
    .map(
      (it) =>
        `<li class="leg-item"><span class="leg-ico" aria-hidden="true">${ICONES[it.chave] || ''}</span><span>${esc(it.texto)}</span></li>`
    )
    .join('');
}

export function htmlChips(stack) {
  return `<ul class="chips" aria-label="Tecnologias">${stack.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>`;
}

export function htmlNumero(numero) {
  if (!numero) return '';
  return `<p class="numero"><span class="numero__ico" aria-hidden="true">${ICONE_OURO}</span><span class="numero__txt"><span class="sr">Número verificável: </span><strong class="numero__valor">${esc(numero.valor)}</strong> <span class="numero__rotulo">${esc(numero.rotulo)}</span></span></p>`;
}

export function htmlRepo(ilha) {
  if (!ilha.repo) return '';
  return `<a class="link-repo" href="${esc(ilha.repo)}" target="_blank" rel="noopener noreferrer">Repositório no GitHub<span class="sr"> de ${esc(ilha.nome)} (abre em nova aba)</span><span aria-hidden="true"> ↗</span></a>`;
}

/** Detalhes do cartão (o que some no modo "Ver a arte"): descrição, tecnologias, número e repositório. */
export function htmlCartao(ilha) {
  return `<p class="cartao__linha">${esc(ilha.linha)}</p>${htmlChips(ilha.stack)}${htmlNumero(ilha.numero)}${htmlRepo(ilha)}`;
}

function htmlArtigo(ilha) {
  const detalhes = ilha.detalhes && ilha.detalhes.length
    ? `<ul class="detalhes">${ilha.detalhes.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>`
    : '';
  return `<article class="item" id="item-${esc(ilha.id)}"><h3 class="item__nome">${esc(ilha.nome)}</h3><p class="item__linha">${esc(ilha.linha)}</p>${detalhes}${htmlChips(ilha.stack)}${htmlNumero(ilha.numero)}${htmlRepo(ilha)}</article>`;
}

/** Conteúdo da lista (dentro do papel do diálogo ou inline no fallback). */
export function htmlLista({ ilhas, pessoa, arquipelago }) {
  const torre = ilhas.filter((i) => i.tipo === 'torre');
  const projetos = ilhas.filter((i) => i.tipo === 'ilha');
  const equipe = ilhas.filter((i) => i.tipo === 'equipe');
  const faculdade = ilhas.filter((i) => i.tipo === 'primeiro' || i.tipo === 'ilhota');
  const nomeArq = arquipelago && arquipelago.nome ? arquipelago.nome : 'Faculdade';
  const email = esc(pessoa.email);
  const sec = (id, titulo, lista) => `<section class="lista__sec" aria-labelledby="${id}"><h2 class="lista__h2" id="${id}">${titulo}</h2>${lista.map(htmlArtigo).join('')}</section>`;
  return `<header class="lista__cab"><h1 class="lista__titulo" id="lista-titulo" tabindex="-1">${esc(pessoa.nome)}</h1><p class="lista__sub">${esc(pessoa.titulo)}</p><p class="lista__resumo">${esc(pessoa.resumo)}</p><p class="lista__local">${esc(pessoa.local)}</p><nav class="lista__nav" aria-label="Seções da lista"><ul><li><a href="#lista-projetos-h">Projetos</a></li><li><a href="#lista-equipe">Em equipe</a></li><li><a href="#lista-faculdade">Primeiros projetos e ${esc(nomeArq.toLowerCase())}</a></li><li><a href="#lista-experiencia">Experiência</a></li><li><a href="#lista-contato">Contato</a></li></ul></nav></header>`
    + sec('lista-projetos-h', 'Projetos em destaque', projetos)
    + sec('lista-equipe', 'Projetos em equipe', equipe)
    + sec('lista-faculdade', `Primeiros projetos e ${esc(nomeArq.toLowerCase())}`, faculdade)
    + sec('lista-experiencia', 'Experiência', torre)
    + `<section class="lista__sec" aria-labelledby="lista-contato"><h2 class="lista__h2" id="lista-contato">Contato</h2><ul class="contato"><li><a href="${esc(pessoa.github)}" target="_blank" rel="noopener noreferrer">GitHub<span class="sr"> (abre em nova aba)</span></a></li><li><a href="${esc(pessoa.linkedin)}" target="_blank" rel="noopener noreferrer">LinkedIn<span class="sr"> (abre em nova aba)</span></a></li><li><a href="mailto:${email}">${email}</a></li></ul></section>`;
}
