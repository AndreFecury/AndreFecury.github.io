# Portfólio em mundo de blocos (página principal)

Versão 3D do portfólio de desenvolvedor Android e backend: ilhas de blocos (projetos, na ordem AquaAlerta, QR Acesso, BookMind AI, Servidor OTA, Picped, primeiros projetos e faculdade) e, no fim do caminho, a torre do estágio de QA, sobre o rio, percorridas pela rolagem.
HTML, CSS e JS puros, sem build. O three.js (0.170.0) vem do CDN jsDelivr, fixado por versão.

- `index.html` (raiz): página; traz a lista de projetos já em HTML (funciona sem JS).
- `js/data/projetos.js`: **fonte única** de textos e números (cada um vem do README do repositório).
- `js/engine/`: motor 3D (ver `js/engine/README.md`). `js/islands/`: as ilhas. `js/ui/`: legenda, cartões e lista.
- `tools/gerar-estatico.mjs`: após editar `projetos.js`, rode `node tools/gerar-estatico.mjs` para atualizar o HTML estático.
- `docs/qa/`: relatório de testes e capturas.

Sem WebGL ou com movimento reduzido, a página mostra só a lista de projetos.
Teste local: `python -m http.server 8000` na raiz do repositório e abra `/`.

A versão clássica do portfólio fica em `/classico/` (com `noindex`); `/v2/` apenas redireciona para `/`.
A imagem de compartilhamento é `img/og.jpg` (captura do próprio mundo).
