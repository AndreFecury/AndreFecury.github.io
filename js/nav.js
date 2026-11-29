/*
 * Navegação entre paradas (ilhas) sem precisar arrastar.
 * O "voo" é uma rolagem animada da própria página até a parada: o motor já converte rolagem em
 * câmera, então rolagem, câmera e dock ficam sempre sincronizados. Enquanto o voo roda, a flag
 * `voando` impede o dock de reagir às rolagens intermediárias (sem laço entre os dois).
 */
const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
const suave = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // easeInOutCubic

export function criarNavegacao({ n, aoIndice = () => {}, aoVoo = () => {} }) {
  const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)');
  let indice = 0;
  let alvo = null; // índice de destino enquanto voa
  let raf = 0;

  const maxRolagem = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const yDe = (i) => (n > 1 ? Math.round((i / (n - 1)) * maxRolagem()) : 0);
  /** Posição fracionária (0..n-1) segundo a rolagem atual. */
  const posicao = () => {
    const m = maxRolagem();
    return n > 1 && m > 0 ? limitar(window.scrollY / m, 0, 1) * (n - 1) : 0;
  };

  function mudou(i) {
    if (i === indice) return;
    indice = i;
    aoIndice(i);
  }

  function cancelar(ressincronizar = true) {
    if (!raf && alvo === null) return;
    cancelAnimationFrame(raf);
    raf = 0;
    alvo = null;
    aoVoo(false, null);
    // Interrompido no meio do caminho: o dock volta a refletir a posição real da página.
    if (ressincronizar) mudou(limitar(Math.round(posicao()), 0, n - 1));
  }

  function irPara(i) {
    i = limitar(Math.round(i), 0, n - 1);
    cancelar(false);
    const y1 = yDe(i);
    mudou(i);
    const y0 = window.scrollY;
    if (reduzido.matches || Math.abs(y1 - y0) < 2) {
      window.scrollTo({ top: y1, behavior: 'instant' });
      return;
    }
    alvo = i;
    aoVoo(true, i);
    const dist = Math.abs(i - posicao());
    const dur = 600 + 300 * limitar(dist / 4, 0, 1); // 600 a 900 ms
    const t0 = performance.now();
    const quadro = (agora) => {
      const t = limitar((agora - t0) / dur, 0, 1);
      window.scrollTo({ top: Math.round(y0 + (y1 - y0) * suave(t)), behavior: 'instant' });
      if (t < 1) {
        raf = requestAnimationFrame(quadro);
        return;
      }
      raf = 0;
      alvo = null;
      window.scrollTo({ top: yDe(i), behavior: 'instant' });
      aoVoo(false, i);
    };
    raf = requestAnimationFrame(quadro);
  }

  /** Base para "próxima/anterior": o destino do voo em andamento, ou a posição atual. */
  function proximo() {
    if (alvo !== null) return irPara(alvo + 1);
    const p = posicao();
    irPara(Math.floor(p + 0.02) + 1);
  }
  function anterior() {
    if (alvo !== null) return irPara(alvo - 1);
    const p = posicao();
    irPara(Math.ceil(p - 0.02) - 1);
  }

  /** Chamado a cada rolagem do usuário: atualiza o índice (ignorado durante o voo). */
  function sincronizar() {
    if (alvo !== null) return;
    mudou(limitar(Math.round(posicao()), 0, n - 1));
  }

  // Qualquer gesto do usuário interrompe o voo e devolve o controle da rolagem.
  for (const ev of ['wheel', 'touchstart', 'pointerdown']) window.addEventListener(ev, () => cancelar(), { passive: true });

  return {
    irPara,
    proximo,
    anterior,
    sincronizar,
    cancelar,
    get indice() {
      return indice;
    },
    get voando() {
      return alvo !== null;
    },
  };
}
