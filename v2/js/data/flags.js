/*
 * Constantes compartilhadas entre as ilhas (quem desenha) e o motor (quem renderiza).
 * Cada voxel pode ter `flags` = soma destes valores (padrão 0).
 */
export const FLAG = Object.freeze({
  PULSE: 1, // pulsa (brilho que vai e volta): o marcador vermelho de alerta
  GOLD: 2, // bloco dourado: prova ou número, com brilho próprio
  WATER: 4, // água viva: ondula de leve e fica um pouco translúcida/clara
  GLOW: 8, // emite luz própria constante (janelas, lanternas, telas)
});
