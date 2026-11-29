/* Ícones pequenos em SVG inline (decorativos: sempre dentro de aria-hidden). Cores vêm do CSS (classes .i-*). */
const svg = (corpo) =>
  `<svg viewBox="0 0 24 24" width="22" height="22" focusable="false" aria-hidden="true">${corpo}</svg>`;

export const ICONE_OURO = svg(
  '<polygon class="i-ouro-t" points="12,2.5 21,7.5 12,12.5 3,7.5"/><polygon class="i-ouro-l" points="3,7.5 12,12.5 12,22 3,17"/><polygon class="i-ouro-r" points="21,7.5 12,12.5 12,22 21,17"/>'
);

export const ICONES = {
  torre: svg(
    '<rect class="i-pedra-l" x="7" y="7" width="10" height="15"/><rect class="i-pedra-r" x="13" y="7" width="4" height="15"/><rect class="i-ouro-t" x="6" y="3" width="12" height="4"/><rect class="i-janela" x="10.5" y="11" width="3" height="3"/>'
  ),
  ilha: svg(
    '<polygon class="i-grama" points="12,4 22,9.5 12,15 2,9.5"/><polygon class="i-terra-l" points="2,9.5 12,15 12,21 2,15.5"/><polygon class="i-terra-r" points="22,9.5 12,15 12,21 22,15.5"/>'
  ),
  ponte: svg(
    '<polygon class="i-pedra-t" points="6,3 11,5.5 6,8 1,5.5"/><polygon class="i-pedra-t" points="13,9 19,12 13,15 7,12"/><polygon class="i-pedra-t" points="19,16 23,18 19,20 15,18"/>'
  ),
  ouro: ICONE_OURO,
  agua: svg(
    '<path class="i-agua" d="M2 8c3-3 5 3 8 0s5 3 8 0 3 1 4 0" /><path class="i-agua" d="M2 14c3-3 5 3 8 0s5 3 8 0 3 1 4 0"/><path class="i-agua i-agua-2" d="M2 20c3-3 5 3 8 0s5 3 8 0 3 1 4 0"/>'
  ),
};
