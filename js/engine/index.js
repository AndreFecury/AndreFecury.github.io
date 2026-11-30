/*
 * Motor do mundo de blocos. Ver README.md.
 * Um InstancedMesh para todos os voxels; montagem/desmontagem no vértice; câmera em CatmullRom.
 */
import {
  BoxGeometry,
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  InstancedBufferAttribute,
  InstancedMesh,
  PerspectiveCamera,
  Scene,
  StaticDrawUsage,
  DynamicDrawUsage,
  Vector3,
  WebGLRenderer,
} from 'three';
import { smoothDamp } from './util.js';
import { createCameraRig, remapPlato } from './camera-path.js';
import { parseAtmospheres, applyAtmosphere } from './atmosphere.js';
import { buildVoxelData } from './voxels.js';
import { createVoxelMaterial } from './voxel-material.js';
import { createWater } from './water.js';
import { createPointerFX } from './pointer-fx.js';

/** Parâmetros ajustáveis (ver README). */
export const PARAMS = {
  smoothTime: 0.3, // s: amortecimento da rolagem
  assembleOn: 1.15, // distância (em paradas) para começar a montar
  assembleOff: 1.6, // distância para começar a desmontar (histerese)
  assembleSeconds: 1.5,
  disassembleSeconds: 1.0,
  focusEnter: 0.28, // distância (em paradas) para entrar em foco
  focusLeave: 0.4, // distância para sair do foco
  slowMs: 24, // limite de quadro lento
  slowFrames: 20, // quadros lentos seguidos para baixar a qualidade
  qualityLevels: [1, 0.8, 0.65, 0.5], // multiplicador do dpr por nível
  dprMaxDesktop: 2,
  dprMaxMobile: 1.5,
};

export async function createWorld({
  canvas,
  islands,
  mobile = false,
  portrait = false,
  reducedMotion = false,
  onFocus = () => {},
  onSelect = () => {}, // toque/clique em uma ilha montada: (id, índice)
  onReady = () => {},
  onError = () => {},
  lockQuality = null, // extra (não está no contrato): congela o nível de qualidade (testes)
}) {
  const falhar = (e) => {
    try {
      onError(e);
    } catch {
      /* ignora erro do chamador */
    }
  };
  if (!canvas || !islands || !islands.length) {
    const e = new Error('createWorld: canvas e islands são obrigatórios');
    falhar(e);
    throw e;
  }

  const n = islands.length;
  const leve = mobile || portrait; // versão leve das ilhas
  const dprMax = leve ? PARAMS.dprMaxMobile : PARAMS.dprMaxDesktop;

  // ---- renderer ----
  let renderer;
  try {
    renderer = new WebGLRenderer({
      canvas,
      antialias: !leve,
      alpha: false,
      powerPreference: 'high-performance',
      stencil: false,
    });
  } catch (e) {
    falhar(e);
    throw e;
  }
  renderer.shadowMap.enabled = false; // sem sombras: o custo não compensa (ver README)
  renderer.debug.onShaderError = (gl, prog, vs, fs) => {
    falhar(new Error('Falha ao compilar shader do mundo'));
    void gl; void prog; void vs; void fs;
  };

  // ---- cena ----
  const scene = new Scene();
  scene.background = new Color('#0b1a22');
  scene.fog = new Fog('#0b1a22', 40, 160);
  const camera = new PerspectiveCamera(30, 1, 1, 700);
  const dirLight = new DirectionalLight('#ffffff', 2.8);
  dirLight.position.set(0.55, 1, 0.8);
  const hemi = new HemisphereLight('#8aa4c0', '#202830', 1.5);
  scene.add(dirLight, hemi);

  const atm = parseAtmospheres(islands);
  const rig = createCameraRig(islands);

  // ---- voxels ----
  const data = buildVoxelData(islands, { mobile: leve });
  const geo = new BoxGeometry(1, 1, 1);
  const aInfo = new InstancedBufferAttribute(data.info, 4);
  aInfo.setUsage(StaticDrawUsage);
  const off = new Float32Array(data.total * 3);
  const vel = new Float32Array(data.total * 3);
  const aOff = new InstancedBufferAttribute(off, 3);
  aOff.setUsage(DynamicDrawUsage);
  geo.setAttribute('aInfo', aInfo);
  geo.setAttribute('aOff', aOff);
  const { material, uniforms } = createVoxelMaterial();
  const mesh = new InstancedMesh(geo, material, Math.max(1, data.total));
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(StaticDrawUsage);
  {
    const m = mesh.instanceMatrix.array; // matriz só com translação (identidade + posição)
    for (let i = 0; i < data.total; i++) {
      const o = i * 16;
      m[o] = 1; m[o + 5] = 1; m[o + 10] = 1; m[o + 15] = 1;
      m[o + 12] = data.pos[i * 3];
      m[o + 13] = data.pos[i * 3 + 1];
      m[o + 14] = data.pos[i * 3 + 2];
    }
    mesh.instanceColor = new InstancedBufferAttribute(data.col, 3);
    mesh.instanceColor.setUsage(StaticDrawUsage);
  }
  scene.add(mesh);

  const water = createWater({ mobile: leve });
  scene.add(water.mesh);

  // ---- estado ----
  const stops = islands.map((isl, i) => ({ id: isl.id, t: n > 1 ? i / (n - 1) : 0 }));
  const sc = { v: 0, vel: 0 }; // rolagem suavizada (0..1)
  let scTarget = 0;
  let primeiroScroll = true;
  let focused = -1;
  const assembled = new Uint8Array(n);
  const prog = new Float32Array(n);
  const _eye = new Vector3();
  const _tgt = new Vector3();
  let quality = 0;
  let slowCount = 0;
  let emaMs = 16;
  let frames = 0;
  let paused = false;
  let hidden = typeof document !== 'undefined' && document.hidden;
  let onScreen = true;
  let ctxLost = false;
  let disposed = false;
  let raf = 0;
  let last = 0;
  let tempo = 0;
  let pronto = false;
  let cssW = 1;
  let cssH = 1;
  const dirtyRanges = []; // [start,count] pré-alocado em pares
  let nDirty = 0;
  const marcarSujo = (start, count) => {
    for (let k = 0; k < nDirty; k++) if (dirtyRanges[k * 2] === start) return;
    dirtyRanges[nDirty * 2] = start;
    dirtyRanges[nDirty * 2 + 1] = count;
    nDirty++;
  };

  // ---- empurrar/levantar ----
  const fx = reducedMotion
    ? null
    : createPointerFX({
        canvas, camera, data, off, vel, mobile, islands, onDirty: marcarSujo,
        onSelect: (i) => {
          try {
            onSelect(islands[i].id, i);
          } catch (e) {
            console.error(e);
          }
        },
      });
  canvas.style.touchAction = 'pan-y'; // (só vale se o toque cair no canvas; ver README)
  if (fx) fx.attach();

  // ---- tamanho ----
  function medir() {
    const p = canvas.parentElement;
    let w = p ? p.clientWidth : 0;
    let h = p ? p.clientHeight : 0;
    const iw = window.innerWidth;
    const ih = window.innerHeight;
    // o pai pode ser o contêiner alto de rolagem: se não cabe numa tela, usa a janela
    if (!(w > 0 && h > 0) || h > ih * 1.5 || h < ih * 0.4 || w > iw * 1.2 || w < iw * 0.4) {
      w = iw;
      h = ih;
    }
    return [Math.max(1, w), Math.max(1, h)];
  }
  function resize() {
    if (disposed) return;
    const [w, h] = medir();
    cssW = w;
    cssH = h;
    const dpr = Math.max(0.5, Math.min(window.devicePixelRatio || 1, dprMax) * PARAMS.qualityLevels[quality]);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, true);
    const aspect = w / h;
    rig.layout(aspect);
    camera.fov = rig.fov;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    aplicarInsets();
  }

  // Margens cobertas pela interface (px CSS): a cena é deslocada para ficar no centro da área livre.
  const insets = { top: 0, bottom: 0 };
  function aplicarInsets() {
    const s = Math.round((insets.bottom - insets.top) / 2);
    if (s === 0 || !(cssH > 0)) camera.clearViewOffset();
    else camera.setViewOffset(cssW, cssH, 0, s, cssW, cssH);
    camera.updateProjectionMatrix();
  }

  // ---- loop ----
  function passo(dt, snap) {
    uniforms.uTime.value = tempo;
    const smooth = reducedMotion ? 0.06 : PARAMS.smoothTime;
    if (snap) {
      sc.v = scTarget;
      sc.vel = 0;
    } else {
      smoothDamp(sc, scTarget, smooth, dt);
    }
    if (sc.v < 0) sc.v = 0;
    else if (sc.v > 1) sc.v = 1;
    const u = n > 1 ? sc.v * (n - 1) : 0;
    const uf = remapPlato(u, n);

    // foco com histerese
    let k = Math.round(u);
    const dk = Math.abs(u - k);
    let novo = focused;
    if (focused >= 0 && Math.abs(u - focused) < PARAMS.focusLeave) novo = focused;
    else if (dk < PARAMS.focusEnter) novo = k;
    else novo = -1;
    if (novo !== focused) {
      focused = novo;
      try {
        onFocus(focused >= 0 ? islands[focused].id : null, { index: focused, t: focused >= 0 ? stops[focused].t : n > 1 ? u / (n - 1) : 0 });
      } catch (e) {
        console.error(e);
      }
    }

    // câmera
    rig.pose(uf, _eye, _tgt);
    camera.position.copy(_eye);
    camera.lookAt(_tgt);
    camera.updateMatrixWorld();

    // atmosfera e luz
    applyAtmosphere(atm, uf, rig.fogScaleAt(uf), scene, dirLight, hemi);
    water.uniforms.uCeu.value.copy(scene.fog.color);
    water.uniforms.uTime.value = tempo;
    water.mesh.position.x = _tgt.x;
    water.mesh.position.z = _tgt.z;

    // montagem: progresso por ilha, em linha reta; o ease fica por bloco no shader
    const durUp = reducedMotion ? 0.4 : PARAMS.assembleSeconds;
    const durDown = reducedMotion ? 0.3 : PARAMS.disassembleSeconds;
    const P = uniforms.uProg.value;
    const D = uniforms.uDir.value;
    for (let i = 0; i < n; i++) {
      const d = Math.abs(u - i);
      if (d < PARAMS.assembleOn) assembled[i] = 1;
      else if (d > PARAMS.assembleOff) assembled[i] = 0;
      if (snap) prog[i] = assembled[i];
      else if (assembled[i]) prog[i] = Math.min(1, prog[i] + dt / durUp);
      else prog[i] = Math.max(0, prog[i] - dt / durDown);
      P[i] = prog[i];
      D[i] = assembled[i] ? 1 : -1;
      if (fx) {
        fx.act[i] = prog[i] > 0.9 && d < 0.8 ? 1 : 0;
        fx.sel[i] = prog[i] > 0.6 ? 1 : 0;
        if (prog[i] === 0) fx.reset(i);
      }
    }
    for (let s = 0; s < n - 1; s++) {
      P[n + s] = Math.max(prog[s], prog[s + 1]);
      D[n + s] = assembled[s] || assembled[s + 1] ? 1 : -1;
    }

    // física do ponteiro
    if (fx) {
      nDirty = 0;
      fx.update(dt);
      if (nDirty > 0) {
        aOff.clearUpdateRanges();
        for (let r = 0; r < nDirty; r++) aOff.addUpdateRange(dirtyRanges[r * 2] * 3, dirtyRanges[r * 2 + 1] * 3);
        aOff.needsUpdate = true;
      }
    }
  }

  function aplicarQualidade(q) {
    if (q === quality) return;
    quality = q;
    resize();
  }

  function quadro(now) {
    if (disposed) return;
    raf = requestAnimationFrame(quadro);
    const bruto = last ? now - last : 16;
    last = now;
    const dt = Math.min(0.05, Math.max(0.001, bruto / 1000));
    tempo += dt;
    try {
      passo(dt, false);
      renderer.render(scene, camera);
    } catch (e) {
      falhar(e);
      parar();
      return;
    }
    frames++;
    // qualidade automática: ignora os primeiros quadros (compilação de shader) e voltas de pausa
    if (frames > 40 && lockQuality == null) {
      emaMs = emaMs * 0.9 + bruto * 0.1;
      if (bruto > PARAMS.slowMs) slowCount++;
      else slowCount = Math.max(0, slowCount - 2);
      if (slowCount >= PARAMS.slowFrames && quality < PARAMS.qualityLevels.length - 1) {
        slowCount = 0;
        aplicarQualidade(quality + 1);
      }
    } else if (frames > 40) {
      emaMs = emaMs * 0.9 + bruto * 0.1;
    }
    if (!pronto) {
      pronto = true;
      try {
        onReady();
      } catch (e) {
        console.error(e);
      }
    }
  }

  function deveRodar() {
    return !paused && !hidden && onScreen && !ctxLost && !disposed;
  }
  function iniciar() {
    if (raf || !deveRodar()) return;
    last = 0;
    frames = Math.min(frames, 20); // reaquece antes de medir de novo
    slowCount = 0;
    raf = requestAnimationFrame(quadro);
  }
  function parar() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }
  const sincronizar = () => (deveRodar() ? iniciar() : parar());

  // ---- eventos de ambiente ----
  const aoVisibilidade = () => {
    hidden = document.hidden;
    sincronizar();
  };
  document.addEventListener('visibilitychange', aoVisibilidade);
  let io = null;
  if (typeof IntersectionObserver !== 'undefined') {
    io = new IntersectionObserver((es) => {
      onScreen = es[es.length - 1].isIntersecting;
      sincronizar();
    });
    io.observe(canvas);
  }
  const aoPerder = (ev) => {
    ev.preventDefault(); // permite a restauração
    ctxLost = true;
    parar();
  };
  const aoRestaurar = () => {
    ctxLost = false;
    resize();
    sincronizar();
  };
  canvas.addEventListener('webglcontextlost', aoPerder);
  canvas.addEventListener('webglcontextrestored', aoRestaurar);
  let rzRaf = 0;
  const aoRedimensionar = () => {
    if (rzRaf) return;
    rzRaf = requestAnimationFrame(() => {
      rzRaf = 0;
      resize();
    });
  };
  window.addEventListener('resize', aoRedimensionar);

  // ---- partida ----
  if (lockQuality != null) quality = Math.max(0, Math.min(PARAMS.qualityLevels.length - 1, lockQuality | 0));
  resize();
  passo(0.016, true); // estado inicial coerente (nada montado ainda: o primeiro quadro já anima)
  for (let i = 0; i < n; i++) {
    prog[i] = 0; // começa tudo desmontado: a chegada monta as ilhas próximas
    uniforms.uProg.value[i] = 0;
  }
  uniforms.uProg.value.fill(0);
  iniciar();

  return {
    stops,
    /** Diz ao motor quanto da tela a interface cobre (topo/base, em px CSS); a cena centraliza no que sobra. */
    setInsets({ top = 0, bottom = 0 } = {}) {
      const t = Math.max(0, +top || 0), b = Math.max(0, +bottom || 0);
      if (t === insets.top && b === insets.bottom) return;
      insets.top = t;
      insets.bottom = b;
      aplicarInsets();
    },
    setScroll(t) {
      scTarget = Math.min(1, Math.max(0, +t || 0));
      if (primeiroScroll) {
        primeiroScroll = false;
        sc.v = scTarget;
        sc.vel = 0;
      }
    },
    resize,
    pause() {
      paused = true;
      sincronizar();
    },
    resume() {
      paused = false;
      sincronizar();
    },
    dispose() {
      if (disposed) return;
      parar();
      disposed = true;
      if (fx) fx.detach();
      document.removeEventListener('visibilitychange', aoVisibilidade);
      window.removeEventListener('resize', aoRedimensionar);
      canvas.removeEventListener('webglcontextlost', aoPerder);
      canvas.removeEventListener('webglcontextrestored', aoRestaurar);
      if (io) io.disconnect();
      if (rzRaf) cancelAnimationFrame(rzRaf);
      geo.dispose();
      material.dispose();
      water.mesh.geometry.dispose();
      water.mesh.material.dispose();
      mesh.dispose();
      renderer.dispose();
    },
    getFocusedId() {
      return focused >= 0 ? islands[focused].id : null;
    },
    /** Só para testes/QA: não faz parte do contrato. */
    debug: {
      settle() {
        passo(0.016, true);
      },
      renderOnce() {
        passo(0.016, false);
        renderer.render(scene, camera);
      },
      frames: () => frames,
      /** Posição (px CSS) do centro da ilha i na tela, para testes de toque. */
      screenOf(i) {
        camera.updateMatrixWorld();
        const [x, y, z] = islands[i].anchor;
        const v = new _tgt.constructor(x, y + (islands[i].height || 8) * 0.5, z).project(camera);
        return [Math.round(((v.x + 1) / 2) * cssW), Math.round(((1 - v.y) / 2) * cssH)];
      },
      camPos: () => [camera.position.x, camera.position.y, camera.position.z],
      maxOff() {
        let m = 0;
        for (let i = 0; i < off.length; i++) m = Math.max(m, Math.abs(off[i]));
        return m;
      },
      stats() {
        return {
          instancias: data.total,
          pedras: data.stoneCount,
          porIlha: Array.from(data.islandCount),
          chamadas: renderer.info.render.calls,
          triangulos: renderer.info.render.triangles,
          geometrias: renderer.info.memory.geometries,
          qualidade: quality,
          dpr: renderer.getPixelRatio(),
          msQuadro: emaMs,
          cssW,
          cssH,
          fov: camera.fov,
        };
      },
    },
  };
}
