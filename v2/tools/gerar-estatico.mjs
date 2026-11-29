// Grava no index.html (entre marcadores) a mesma lista e a mesma legenda que o JS gera,
// para a página funcionar sem JavaScript. Uso: node v2/tools/gerar-estatico.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const dados = await import(pathToFileURL(join(raiz, 'js/data/projetos.js')).href);
const r = await import(pathToFileURL(join(raiz, 'js/ui/render.js')).href);

const legenda = r.htmlLegenda(dados.LEGENDA);
const lista = r.htmlLista({ ilhas: dados.ILHAS, pessoa: dados.PESSOA, arquipelago: dados.ARQUIPELAGO });

const arq = join(raiz, 'index.html');
let h = readFileSync(arq, 'utf8');
function troca(nome, conteudo) {
  const re = new RegExp(`<!-- ESTATICO:${nome} -->[^]*?<!-- /ESTATICO:${nome} -->`);
  if (!re.test(h)) throw new Error('marcador ausente: ' + nome);
  h = h.replace(re, () => `<!-- ESTATICO:${nome} -->\n${conteudo}\n<!-- /ESTATICO:${nome} -->`);
}
troca('legenda', legenda);
troca('lista', lista);
// o hash vai nos contêineres para o JS pular a reescrita quando nada mudou
h = h.replace(/<ul id="legenda-lista"([^>]*?)( data-hash="[^"]*")?>/, `<ul id="legenda-lista"$1 data-hash="${r.hash(legenda)}">`);
h = h.replace(/<div id="lista-conteudo"( data-hash="[^"]*")?>/, `<div id="lista-conteudo" data-hash="${r.hash(lista)}">`);
writeFileSync(arq, h);

console.log('ok', legenda.length, lista.length);
