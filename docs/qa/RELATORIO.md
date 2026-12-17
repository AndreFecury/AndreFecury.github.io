# Relatório de QA do mundo de blocos (v2)

> **Nota de caminhos:** este relatório foi escrito quando o mundo vivia em `/v2/`. Desde a mudança para a raiz, `v2/qa/` = `qa/`, `v2/index.html` = `index.html` e `v2/js`, `v2/css` = `js`, `css`. Veja o fim do arquivo para as verificações da mudança para a raiz.

Ambiente: Chrome headless no Windows, WebGL por software (SwiftShader), servidor local na porta 8104. **Nada disto roda em GPU nem em celular real**: os tempos de quadro e as notas de desempenho do modo 3D não representam um aparelho de verdade (ver "Não consegui verificar").

## Resultados

| # | Teste | Resultado |
|---|---|---|
| 1 | Lighthouse mobile, mundo 3D | Desempenho **66**, Acessibilidade **100**, Boas práticas **100**, SEO **100** |
| 1 | Lighthouse mobile, fallback (sem WebGL) | Desempenho **98**, Acessibilidade **100**, Boas práticas **100**, SEO **100** |
| 2 | prefers-reduced-motion (emulado antes de carregar) | `<html class="js sem-mundo">`, lista inline (`position: static`, papel `main`), 10 itens, rola, **0 contextos WebGL criados** (contador em `getContext`), botão "Ver lista" oculto. OK em 1440 e 375 |
| 3 | Sem WebGL (`--disable-webgl --disable-3d-apis`) | Classe `sem-mundo`, lista inline legível (fonte 16 px, sem rolagem horizontal em 375 e 1440). Tab/Shift+Tab percorrem os links na ordem do documento (Experiência, Projetos, Faculdade, Contato, repositórios...), foco visível (contorno dourado de 2 px), alvos de 44 px de altura. Único log: `info: [mundo] usando a lista de projetos: sem WebGL` |
| 4 | Toque (375x812, mobile, toque emulado) | Detalhes abaixo. **Defeito encontrado e corrigido** (gesto iniciado sobre o cartão não rolava a página) |
| 5 | Teclado no modo mundo | Ordem de Tab: link de pular, "?" da legenda, link do repositório do cartão (quando há), "Ver lista de projetos". Enter ou Espaço abre a lista; foco vai para "Fechar lista"; Tab fica preso dentro da lista (0 saídas em 30 Tabs); Esc fecha e devolve o foco ao botão; `aria-expanded` atualiza; o link de pular abre a lista. Tabular não rola a página nem muda a ilha em foco |
| 6 | Capturas JPEG (todas <= 75 KB, qualidade 70) | `v2/qa/`: `desktop-01-torre` ... `desktop-06-jogo` (torre, AquaAlerta, Picped, QR Acesso, Cubo, Jogo) e `desktop-07-lista`; o mesmo para `mobile-` |
| 7 | Console e rede | Detalhes abaixo |
| 8 | Idempotência de `gerar-estatico.mjs` | SHA-256 de `v2/index.html` (e de `_dev/simula.html`) idêntico antes e depois. **OK** |
| 9 | Texto x `projetos.js` | Lista renderizada: nome, linha, todos os `detalhes`, stack, número (valor e rótulo) e link do repositório das 10 ilhas, mais GitHub, LinkedIn e e-mail: **tudo presente, 0 divergências**. Cartões das 10 paradas (no mundo): nome, linha, stack, número e repositório batem; o cartão **não** mostra os `detalhes` (só a lista os mostra), por desenho |

### Lighthouse (JSON em `C:\Users\Fecur\.claude\jobs\0a37c84e\tmp\qa\`: `lh-mundo2.json`, `lh-fallback2.json`)
- Mundo 3D (66), reprovações: Total Blocking Time 2.400 ms (nota 0,05), Speed Index 5,1 s (0,62), First Contentful Paint 1,9 s (0,88). LCP 1,9 s, CLS 0. A causa é uma tarefa longa de ~2,3 s logo após o início, vinda da compilação dos shaders e do primeiro quadro em SwiftShader (montar todas as ilhas em JS leva só ~4 ms no mobile e ~18 ms no desktop, medido). **Este valor é do renderizador por software e não prova nada sobre um celular real**; só indica que o carregamento inicial do 3D é a parte mais pesada.
- Fallback (98): só FCP 1,8 a 1,9 s (0,88), provavelmente a folha de fontes do Google e o CSS bloqueando a renderização (não alterei).
- Rede no modo mundo: ~490 KiB, ~25 requisições (módulos ES encadeados: main, ui, motor, 10 ilhas, three.js do CDN com 208 KB). Sem bundle há uma cadeia de dependências; não mexi.

### Toque (item 4)
- `Input.synthesizeScrollGesture` com toque **não rola nem a lista sem WebGL** neste Chrome (artefato da ferramenta), então usei toques manuais (`Input.dispatchTouchEvent`: touchStart, 15 touchMove, touchEnd).
- Gestos a partir do canvas: rolagem de 435 px por gesto, o foco passa por sidia, aqualerta, picped, qracesso, cubo, e o cartão troca de acordo (`getFocusedId()` e texto). O navegador assume o gesto (`pointercancel`), ou seja, o motor não bloqueia a rolagem. `touch-action` do canvas é `pan-y`.
- Toque curto no canvas (187, 250): deslocamento máximo dos blocos (`debug.maxOff`) 0,63 contra 0 sem toque: empurra blocos.
- Toque em "Ver lista de projetos": abre a lista, foco em "Fechar lista", `click` só no botão; toque em "Fechar lista" fecha e devolve o foco. Toque no link do cartão: `click` no link com o href certo e deslocamento 0 (o motor ignora a UI). Toque no "?" da legenda: `aria-expanded` vira `true`.
- Em 375 px o cartão ocupa ~280 a 365 px (35 a 45% da altura); na parada do AquaAlerta a parte de baixo da ilha (poste vermelho, bloco dourado) fica na borda do cartão, parcialmente atrás dele. Não alterei (enquadramento da câmera/UI).

### Console e rede (item 7)
- Mundo 3D, 1440x900 e 375x812: sem erros, sem avisos do app, nenhuma requisição falhou ou com status >= 400. Só aparecem 4 avisos `GL Driver Message ... GPU stall due to ReadPixels`, que **também saem de uma página WebGL trivial sem three.js** neste SwiftShader (confirmado), ou seja, não são da página. Com captura de tela durante o teste apareceu também `glBlitFramebuffer: Blit feedback loop` no desktop (vem da captura; não ocorre sem ela).
- Sem WebGL e movimento reduzido: só o `console.info` esperado. Nenhuma falha de rede.
- Cenário extra, CDN do three.js bloqueado: a requisição falha, `console.error '[mundo] falha ao carregar o 3D'`, a página cai na lista (`sem-mundo`) e fica utilizável. Fontes do Google bloqueadas: o mundo funciona com a fonte do sistema; só a requisição falha.
- O motor reduz a qualidade sozinho: em SwiftShader (~100 a 150 ms por quadro) o nível sobe para 3 e o dpr cai para 0,5 em poucos segundos. Prova de que o ajuste automático dispara; não diz nada sobre o desempenho em celular.

## Correções feitas
1. `v2/css/ui.css`, linha 133 (`.cartao`): `overscroll-behavior: contain` virou `overscroll-behavior: auto`. **Defeito:** num celular, um gesto de rolagem iniciado sobre o cartão (que cobre ~40% da tela) **não rolava a página**. Medido: gesto a y = 650 (sobre o cartão) scrollY 225 -> 225 antes; 225 -> 450 depois. Com a correção, 12 gestos alternando cartão e canvas avançam ~435 px cada, de sidia até cubo e além.
2. `v2/js/main.js`, `temWebGL()`: o contexto de teste agora é liberado com `WEBGL_lose_context.loseContext()`. Antes ele ficava vivo ao lado do contexto do motor (2 contextos WebGL por página; navegadores limitam os vivos). Re-testado: o mundo carrega e funciona.

Nada mais foi alterado. `projetos.js` não foi tocado; a conferência compara a página com o arquivo, não o arquivo com os READMEs.

## Observações sem correção
- Em quadros lentos a montagem dos blocos demora (a torre ainda estava vazia 9 s após carregar em 375 px no SwiftShader e completa aos 12 s; `mobile-01-torre.jpg` foi tirada aos 20 s). Em aparelho rápido deve ser imediata, mas não medi.
- O contorno de foco do link de pular e do botão "Ver lista" é areia (`#e9e2d3`), não dourado (o botão tem fundo dourado); o contraste é suficiente, só diverge do texto do contrato.
- Por teclado, a navegação entre ilhas é pelas teclas de rolagem do navegador ou pela lista; Tab não move a câmera.
- As capturas mobile foram tiradas antes da correção 1 (ela não muda o visual).

## Não consegui verificar
- 60 fps (ou qualquer taxa de quadros real) em celular, e GPU real: só SwiftShader.
- Leitores de tela (NVDA, VoiceOver, TalkBack): só checagens automáticas (Lighthouse 100) e de foco; o anúncio do cartão (`aria-live`) não foi ouvido.
- Safari/iOS, Firefox, Chrome Android reais; aparelhos só com WebGL1.
- Rede móvel lenta real (Lighthouse usa simulação) e consumo de bateria/temperatura.
- Gestos de toque reais com inércia (fling), pinça e vários dedos; a emulação de toque do Chrome é simples.
- Perda de contexto WebGL (`webglcontextlost`) e `visibilitychange` não foram provocados.
- Se os textos de `projetos.js` batem com os READMEs dos repositórios (trabalho do líder).

## Modo "Ver a arte" (cartão recolhível)

Capturas `arte-*.jpg` (torre, AquaAlerta e Picped, cartão expandido e recolhido, 1440x900 e 375x812). Medido em Chrome headless com SwiftShader:

- Barra recolhida: 54 px de altura (375 e 1440 px de largura); expandida: 245 a 364 px.
- Escolha global: recolhida, continua recolhida ao rolar de ilha em ilha e ao recarregar (`sessionStorage`); só muda ao clicar de novo.
- Tab expandido: pular, "?", "Ver a arte", link do repositório, "Ver lista de projetos". Recolhido: o link do repositório sai da ordem (detalhes com `inert` e `visibility: hidden`).
- Botão 91x44 px (expandido) e 148x44 px (recolhido); `aria-expanded` e `aria-controls` conferidos.
- Toque: gesto que começa sobre a barra (nome ou botão) rola a página (0 → 295 → 605 px). "Ver lista de projetos" abre e fecha com a barra recolhida.
- AquaAlerta recolhida: poste vermelho e bloco dourado inteiros na tela, bem acima da barra.
- Texto da lista (nome, linha, detalhes, stack, número) sem divergências com `projetos.js`; console sem erros.
- Não medido: leitor de tela anunciando a troca do rótulo do botão; Safari/iOS; celular real.

## Navegação sem arrastar (dock, setas, toque na ilha)

Capturas `nav-*.jpg` (dock com o cartão expandido e recolhido, 375x812 e 1440x900). Medido em Chrome headless com SwiftShader (não é celular real):

- Dock: "Anterior" e "Próxima" (64x48 px no celular), um ponto por parada com o atual destacado (`aria-current`), nome da ilha e "n de 10". Anterior some (desativado) na torre e Próxima na última ilha.
- Pilha de baixo no celular (375x812): cartão, dock (54 px) e botão da lista (44 px), sem sobreposição entre si nem com a legenda. Cartão recolhido: 54 px. No desktop (1440x900): cartão à esquerda, dock no meio e botão da lista à direita, na mesma faixa.
- A ilha continua inteira à vista: o motor recebe as margens reais da interface (`setInsets`) e centraliza a cena na área livre; vale para o celular (coluna única).
- Voo: rolagem animada de 600 a 900 ms com easeInOutCubic; sem animação com movimento reduzido (aí a página cai na lista). Voo de 0 a 9: o dock e o cartão mudaram 1 vez cada, a rolagem foi monótona e terminou exatamente na parada; um gesto de toque interrompe o voo e o dock volta a refletir a posição real.
- Toque (emulação 375x812): Próxima, Anterior, ponto 6 e ilha (Picped, vista ao fundo com o cartão recolhido) levam à parada certa; toque em área vazia não navega; arrastar começando sobre a ilha só rola a página (1083 → 978 px).
- Teclado: setas ←/→ e PageUp/PageDown trocam de parada; com a lista aberta não fazem nada. Ordem de Tab: pular, "?", botão do cartão, link do repositório (se houver), Anterior, ponto atual, Próxima, "Ver lista de projetos" (só o ponto atual entra no Tab).
- Anúncio `aria-live="polite"` com "Ilha, n de 10" (com 350 ms de atraso, para rolagens rápidas anunciarem só onde parou). O `aria-live` do cartão foi removido para não falar duas vezes.
- Sem WebGL ou com movimento reduzido: dock oculto, lista inalterada. Console sem erros; um único contexto WebGL.
- Não medido: leitor de tela, Safari/iOS, celular real (toque com inércia e fling), clique do mouse numa ilha no desktop (só o toque foi exercitado). Os pontos do dock têm cerca de 17x30 px no celular (abaixo de 44 px; Anterior e Próxima têm 44 px ou mais).

## Mudança: mundo de blocos como página principal

Capturas `home-*.jpg` (mundo em `/`), `classico-*.jpg` (`/classico/`), `404-*.jpg`, `home-semwebgl-1440.jpg` e `home-movimento-reduzido-375.jpg` (1440x900 e 375x812, JPEG com até 75 KB). Medido em Chrome headless com SwiftShader, servidor local (`python -m http.server`; para o 404 usei um servidor que serve `404.html` com status 404, como o GitHub Pages):

- `/`: carrega o mundo (`mundo-pronto`), sem erros de console e sem requisição falha (35 requisições); cartão da torre, dock (Próxima leva à AquaAlerta) e "Ver lista de projetos" funcionam; a lista traz "Ver versão clássica do site" apontando para `classico/`.
- `/classico/`: DOM do `<body>` renderizado idêntico ao do site anterior (hash igual, 1440 e 375 px), mesmas 16 requisições, sem erros; capturas iguais salvo a posição das partículas do canvas. Diferenças só em metadados: `noindex`, canonical e og:url próprios, favicon `../favicon.svg`, og:image `/classico/assets/img/og.png`.
- `/v2/` e `/v2`: redirecionam para `/` (meta refresh) e declaram canonical `/`.
- `/nao-existe` e `/classico/nada`: página 404 com "Voltar ao início" apontando para `/`.
- Sem WebGL e com movimento reduzido: `sem-mundo`, lista inline com 10 itens, sem rolagem horizontal, dock e botão da lista ocultos.
- `tools/gerar-estatico.mjs` é idempotente.
- Não verificado: o comportamento real do GitHub Pages (cache, propagação do redirecionamento, 404 em produção), a imagem de compartilhamento em cada rede social, e a indexação dos buscadores.
