# Motor do mundo de blocos (`v2/js/engine`)

`createWorld({...})` em `index.js` segue o contrato (`stops`, `setScroll`, `resize`, `pause`, `resume`, `dispose`, `getFocusedId`).
Só usa o núcleo do `three`, importado como `'three'` (importmap). Há ainda um objeto `debug` (testes/QA, fora do contrato) e a opção extra `lockQuality` (congela o nível de qualidade em testes).

## Arquivos
- `index.js`: renderer, cena, laço de quadros, qualidade automática, pausa, perda de contexto, `resize`. Exporta também `PARAMS`.
- `voxels.js`: junta as ilhas e as pedras de passagem em arrays tipados (posição, cor, atraso, flags).
- `voxel-material.js`: `MeshLambertMaterial` + `onBeforeCompile` (montagem, empurrão, flags). Falha alto se um trecho do shader do three não for achado.
- `camera-path.js`: `CatmullRomCurve3` de câmera e de alvo, platô, ajuste ao retrato.
- `atmosphere.js`: interpola céu, neblina e luzes entre as ilhas vizinhas.
- `water.js`: plano de água do Encontro das Águas.
- `pointer-fx.js`: empurrar/levantar com mouse e toque (mola amortecida).
- `util.js`: hash determinístico, amortecimento crítico.

## Decisões
- **1 InstancedMesh** (todas as ilhas e pedras) + 1 plano de água = **2 chamadas de desenho**. Matriz só de translação, cor por instância (brilho variado por hash), `frustumCulled = false`.
- **Montagem no vértice**: cada voxel tem grupo (ilha ou trecho de pedra), atraso (altura + raio + ruído) e aleatório. O progresso de cada grupo é um `uniform float[32]`; o shader faz queda de cima com ease-out e escala com leve sobressalto (montar) ou queda com encolhimento (desmontar). Custo de CPU por quadro: 20 floats. Blocos ocultos saem do clip. Limite: 2n-1 grupos <= 32, ou seja, até 16 ilhas.
- **Empurrão**: só `aOff` (vec3 por instância) muda; só as faixas das ilhas em simulação são reenviadas (`addUpdateRange`). O raio do ponteiro acha o voxel mais próximo da câmera nas ilhas montadas e perto (varredura linear com esfera envolvente). Toque curto = impulso; no toque, arrastar só empurra enquanto o dedo está apoiado (o navegador cancela ao rolar).
- **Sem sombras** (decisão consciente, pelo custo em celular): o volume vem de luz direcional + hemisfério, brilho por voxel e borda escurecida no fragment shader.
- **Câmera**: pontos de controle só nas posições de foco => `stops[i].t = i/(n-1)` exato (verificado). Platô: 20% de cada ponta do trecho a câmera quase não anda. Foco com histerese (entra a 0,28 de parada, sai a 0,40).
- **Retrato** (razão de aspecto < 0,95): fov sobe de 30 até ~48, a câmera é afastada para o raio da ilha caber na largura (`radius * 1.3 / tanH`), mais alta e olhando um pouco abaixo da ilha (sobra espaço no rodapé para o cartão). A neblina é alargada na mesma proporção. Recalculado a cada `resize()`.
- **Pedras de passagem**: 5 a 8 blocos por trecho (1 voxel cada), em curva suave, y = âncora ou 1 abaixo, cinza-areia com ~30% de musgo; sem sobrepor voxels de ilha.
- **Atmosfera**: `atmosphere` pode ter `lightIntensity` e `ambientIntensity` opcionais (padrão 2.8 e 1.5).

## Ajustes rápidos
Constantes em `PARAMS` (`index.js`): `smoothTime` (inércia da rolagem), `assembleOn/Off` (distância, em paradas, para montar/desmontar), `assembleSeconds`/`disassembleSeconds`, `focusEnter/Leave`, `slowMs`/`slowFrames`, `qualityLevels` (multiplicador do dpr), `dprMax*`. Plateau: `PLATO` em `camera-path.js`. Margem de enquadramento em retrato: o `1.3` em `camera-path.js`. Raio/força do empurrão: `R`, `PUSH`, `LIFT`, `K`, `C` em `pointer-fx.js`. Cores da água: `water.js`.

## Requisitos para quem integra (C e líder)
- O canvas deve cobrir a tela (`position: fixed; inset: 0; width: 100%; height: 100%`). O motor mede o pai e, se ele for mais alto que ~1,5 tela (contêiner de rolagem), usa `innerWidth x innerHeight`; define `canvas.style` em px.
- Os ponteiros são ouvidos na `window` (as seções cobrem o canvas); eventos sobre `a, button, #cartao, #lista-projetos, #legenda` são ignorados. Para o toque não bloquear a rolagem, nada deve ter `touch-action: none`; o motor põe `pan-y` só no canvas (não adianta se o toque cai em outro elemento: use `touch-action: pan-y` no `#rolagem`/`.parada` no CSS).
- `build({mobile})` das ilhas recebe `mobile || portrait`. A versão leve é decidida na criação; girar o aparelho depois recalcula só a câmera.
- Não há mais nada a fazer em `main.js`: `createWorld` lança erro (após `onError`) se o WebGL falhar.

## Limitações conhecidas
- Se a direção (montar/desmontar) de uma ilha mudar no meio da transição, os blocos parcialmente montados "pulam" de posição (rolagem muito errática).
- Três r170 só tem WebGL2; aparelhos só com WebGL1 caem na lista via `onError`.

## Navegação e margens (v2.1)

- `createWorld({ onSelect(id, índice) })`: chamado quando um toque/clique curto (não arrasto) cai numa ilha montada.
- `mundo.setInsets({ top, bottom })`: informa quanto da tela a interface cobre (px CSS); a cena é deslocada para o centro da área livre. Em retrato o ajuste fixo antigo da câmera foi removido: quem decide é `setInsets`.
- O voo entre paradas é feito por `js/nav.js` (rolagem animada da página); o motor segue só a rolagem.
