/*
 * Empurrar/levantar blocos com mouse e toque.
 * - O raio do ponteiro acha o voxel mais próximo da câmera (varredura linear sobre as ilhas ativas).
 * - Blocos em volta do ponto ganham alvo de deslocamento com falloff suave; cada bloco segue o alvo
 *   por uma mola amortecida (aOff), então volta ao lugar sozinho.
 * - Toque curto (tap) = cutucada: impulso de velocidade.
 * - Ouvintes passivos na janela (a tela é coberta pelas seções de rolagem); nunca chama preventDefault.
 * Zero alocação por quadro: vetores e buffers pré-alocados.
 */
import { Vector3 } from 'three';

const IGNORAR = 'a,button,input,select,textarea,summary,[role="dialog"],#cartao,#dock,#lista-projetos,#legenda';

export function createPointerFX({ canvas, camera, data, off, vel, mobile, islands, onDirty, onSelect = null }) {
  const n = data.n;
  const R = mobile ? 5.0 : 4.2; // raio de influência (voxels)
  const PUSH = 1.5; // empurrão horizontal máximo
  const LIFT = 2.4; // elevação máxima
  const K = 55; // rigidez da mola
  const C = 7.5; // amortecimento (ligeiramente subamortecido: pequeno balanço)
  const pos = data.pos;

  const ptr = { active: false, x: 0, y: 0, type: 'mouse', downT: 0, downX: 0, downY: 0, tapPending: false, tx: 0, ty: 0 };
  const live = new Uint8Array(n); // ilha com energia (precisa simular)
  const act = new Uint8Array(n); // ilha elegível (montada e perto da câmera), definida pelo motor
  const sel = new Uint8Array(n); // ilha que um toque pode selecionar (montada, mesmo que longe do foco)
  const org = new Vector3();
  const dir = new Vector3();
  const hit = new Vector3();
  const ctr = new Vector3();
  let hitIsland = -1;
  let attached = false;

  // esfera envolvente de cada ilha (centro e raio) para rejeitar rápido
  const bc = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const a = islands[i].anchor;
    const h = islands[i].height || 8;
    bc[i * 4] = a[0];
    bc[i * 4 + 1] = a[1] + h * 0.5;
    bc[i * 4 + 2] = a[2];
    bc[i * 4 + 3] = Math.hypot(islands[i].radius || 8, h * 0.5) + 2;
  }

  function rayFrom(nx, ny) {
    org.copy(camera.position);
    dir.set(nx, ny, 0.5).unproject(camera).sub(org).normalize();
  }

  /** Acha o voxel mais próximo ao longo do raio, entre as ilhas ativas. Preenche hit/hitIsland. */
  function pick(mask = act) {
    hitIsland = -1;
    let bestT = 1e9;
    for (let i = 0; i < n; i++) {
      if (!mask[i]) continue;
      // distância do centro da esfera ao raio
      ctr.set(bc[i * 4] - org.x, bc[i * 4 + 1] - org.y, bc[i * 4 + 2] - org.z);
      const tc = ctr.dot(dir);
      if (tc < 0) continue;
      if (ctr.lengthSq() - tc * tc > bc[i * 4 + 3] * bc[i * 4 + 3]) continue;
      const s = data.islandStart[i];
      const e = s + data.islandCount[i];
      for (let k = s; k < e; k++) {
        const vx = pos[k * 3] + off[k * 3] - org.x;
        const vy = pos[k * 3 + 1] + off[k * 3 + 1] - org.y;
        const vz = pos[k * 3 + 2] + off[k * 3 + 2] - org.z;
        const t = vx * dir.x + vy * dir.y + vz * dir.z;
        if (t <= 0 || t >= bestT) continue;
        const perp = vx * vx + vy * vy + vz * vz - t * t;
        if (perp < 0.9) {
          bestT = t;
          hit.set(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
          hitIsland = i;
        }
      }
    }
    return hitIsland >= 0;
  }

  function aplicarImpulso(i) {
    const s = data.islandStart[i];
    const e = s + data.islandCount[i];
    const R2 = R * R;
    for (let k = s; k < e; k++) {
      const dx = pos[k * 3] - hit.x, dy = pos[k * 3 + 1] - hit.y, dz = pos[k * 3 + 2] - hit.z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= R2) continue;
      const d = Math.sqrt(d2);
      let w = 1 - d / R;
      w = w * w * (3 - 2 * w);
      const h = Math.max(0.4, Math.hypot(dx, dz));
      vel[k * 3] += (dx / h) * 7 * w;
      vel[k * 3 + 1] += 11 * w;
      vel[k * 3 + 2] += (dz / h) * 7 * w;
    }
    live[i] = 1;
  }

  /** Um passo da física. `ativas(i)` já vem em `act`. */
  function update(dt) {
    if (dt > 0.033) dt = 0.033;
    const querHover = ptr.active && ptr.type !== 'none';
    let temHit = false;
    if (querHover || ptr.tapPending) {
      rayFrom(querHover ? ptr.x : ptr.tx, querHover ? ptr.y : ptr.ty);
      temHit = pick();
      if (ptr.tapPending) {
        ptr.tapPending = false;
        if (temHit) aplicarImpulso(hitIsland);
        temHit = temHit && querHover;
        if (onSelect) {
          // Seleção: o toque cai em alguma ilha montada? Preserva o acerto usado pelo empurrão.
          const sh = hitIsland, hx = hit.x, hy = hit.y, hz = hit.z;
          rayFrom(ptr.tx, ptr.ty);
          if (pick(sel)) onSelect(hitIsland);
          hitIsland = sh;
          hit.set(hx, hy, hz);
        }
      }
    }
    for (let i = 0; i < n; i++) {
      const doHit = temHit && hitIsland === i;
      if (!live[i] && !doHit) continue;
      if (doHit) live[i] = 1;
      const s = data.islandStart[i];
      const e = s + data.islandCount[i];
      let energia = 0;
      for (let k = s; k < e; k++) {
        let tx = 0, ty = 0, tz = 0;
        if (doHit) {
          const dx = pos[k * 3] - hit.x, dy = pos[k * 3 + 1] - hit.y, dz = pos[k * 3 + 2] - hit.z;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 < R * R) {
            let w = 1 - Math.sqrt(d2) / R;
            w = w * w * (3 - 2 * w);
            const h = Math.max(0.4, Math.hypot(dx, dz));
            tx = (dx / h) * PUSH * w;
            ty = LIFT * w;
            tz = (dz / h) * PUSH * w;
          }
        }
        const j = k * 3;
        vel[j] += (K * (tx - off[j]) - C * vel[j]) * dt;
        vel[j + 1] += (K * (ty - off[j + 1]) - C * vel[j + 1]) * dt;
        vel[j + 2] += (K * (tz - off[j + 2]) - C * vel[j + 2]) * dt;
        off[j] += vel[j] * dt;
        off[j + 1] += vel[j + 1] * dt;
        off[j + 2] += vel[j + 2] * dt;
        energia += Math.abs(off[j]) + Math.abs(off[j + 1]) + Math.abs(off[j + 2]) + 0.2 * (Math.abs(vel[j]) + Math.abs(vel[j + 1]) + Math.abs(vel[j + 2]));
      }
      if (!doHit && energia < 0.0004 * (e - s) + 0.002) {
        // assentou: zera e faz um último envio
        for (let k = s * 3; k < e * 3; k++) {
          off[k] = 0;
          vel[k] = 0;
        }
        live[i] = 0;
      }
      onDirty(s, e - s);
    }
  }

  /** Zera todo deslocamento de uma ilha que desmontou (o shader já a esconde). */
  function reset(i) {
    if (!live[i]) return;
    const s = data.islandStart[i] * 3;
    const e = s + data.islandCount[i] * 3;
    for (let k = s; k < e; k++) {
      off[k] = 0;
      vel[k] = 0;
    }
    live[i] = 0;
    onDirty(data.islandStart[i], data.islandCount[i]);
  }

  // ---- entrada ----
  function ignorar(ev) {
    const t = ev.target;
    return !!(t && t.closest && t.closest(IGNORAR));
  }
  function coords(ev) {
    const r = canvas.getBoundingClientRect();
    return [((ev.clientX - r.left) / r.width) * 2 - 1, -(((ev.clientY - r.top) / r.height) * 2 - 1)];
  }
  function aoMover(ev) {
    if (ignorar(ev)) {
      ptr.active = false;
      return;
    }
    const [x, y] = coords(ev);
    ptr.x = x;
    ptr.y = y;
    ptr.type = ev.pointerType;
    // mouse: hover empurra. Toque: só enquanto o dedo está apoiado (o navegador cancela ao rolar).
    ptr.active = ev.pointerType === 'mouse' || ptr.down === true;
  }
  function aoBaixar(ev) {
    if (ignorar(ev)) return;
    ptr.down = true;
    ptr.type = ev.pointerType;
    ptr.downT = performance.now();
    ptr.downX = ev.clientX;
    ptr.downY = ev.clientY;
    const [x, y] = coords(ev);
    ptr.x = x;
    ptr.y = y;
  }
  function aoSubir(ev) {
    const curto = performance.now() - ptr.downT < 320;
    const perto = Math.hypot(ev.clientX - ptr.downX, ev.clientY - ptr.downY) < 12;
    if (ptr.down && curto && perto && !ignorar(ev)) {
      const [x, y] = coords(ev);
      ptr.tx = x;
      ptr.ty = y;
      ptr.tapPending = true;
    }
    ptr.down = false;
    if (ev.pointerType !== 'mouse') ptr.active = false;
  }
  function aoCancelar() {
    ptr.down = false;
    ptr.active = false;
  }
  function aoSair() {
    ptr.active = false;
  }

  function attach() {
    if (attached) return;
    attached = true;
    const o = { passive: true };
    window.addEventListener('pointermove', aoMover, o);
    window.addEventListener('pointerdown', aoBaixar, o);
    window.addEventListener('pointerup', aoSubir, o);
    window.addEventListener('pointercancel', aoCancelar, o);
    document.documentElement.addEventListener('pointerleave', aoSair, o);
    window.addEventListener('blur', aoSair, o);
  }
  function detach() {
    if (!attached) return;
    attached = false;
    window.removeEventListener('pointermove', aoMover);
    window.removeEventListener('pointerdown', aoBaixar);
    window.removeEventListener('pointerup', aoSubir);
    window.removeEventListener('pointercancel', aoCancelar);
    document.documentElement.removeEventListener('pointerleave', aoSair);
    window.removeEventListener('blur', aoSair);
    ptr.active = false;
  }

  return { attach, detach, update, reset, act, sel, live };
}
