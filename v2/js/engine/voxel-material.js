/*
 * Material dos voxels: MeshLambertMaterial + onBeforeCompile.
 * - montagem/desmontagem no vértice (progresso por grupo em uniform; zero CPU por quadro)
 * - deslocamento do empurrão (aOff), onda da água, flags PULSE/GOLD/GLOW, borda escurecida
 */
import { MeshLambertMaterial } from 'three';
import { MAX_GROUPS } from './voxels.js';

export function trocar(src, alvo, novo) {
  if (!src.includes(alvo)) throw new Error('[motor] trecho do shader do three não encontrado: ' + alvo);
  return src.replace(alvo, novo);
}

export function createVoxelMaterial() {
  const uniforms = {
    uTime: { value: 0 },
    uProg: { value: new Float32Array(MAX_GROUPS) },
    uDir: { value: new Float32Array(MAX_GROUPS).fill(1) },
  };
  const mat = new MeshLambertMaterial({ color: 0xffffff });
  mat.customProgramCacheKey = () => 'mundo-voxel-v1';
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uniforms.uTime;
    sh.uniforms.uProg = uniforms.uProg;
    sh.uniforms.uDir = uniforms.uDir;

    sh.vertexShader = trocar(
      sh.vertexShader,
      '#include <common>',
      `#include <common>
attribute vec4 aInfo;
attribute vec3 aOff;
uniform float uTime;
uniform float uProg[${MAX_GROUPS}];
uniform float uDir[${MAX_GROUPS}];
varying float vFlag;
varying float vWave;
varying vec3 vLocal;`,
    );
    sh.vertexShader = trocar(
      sh.vertexShader,
      '#include <begin_vertex>',
      `#include <begin_vertex>
vLocal = position;
vFlag = aInfo.z;
int gi = int(aInfo.x + 0.5);
float gProg = uProg[gi];
float gDir = uDir[gi];
float q = clamp((gProg - aInfo.y * 0.62) / 0.38, 0.0, 1.0);
float sc;
float drop;
if (gDir > 0.0) {
  float x1 = q - 1.0;
  sc = q > 0.0 ? 1.0 + 2.70158 * x1 * x1 * x1 + 1.70158 * x1 * x1 : 0.0;
  float e1 = 1.0 - q;
  drop = e1 * e1 * e1 * (8.0 + 14.0 * aInfo.w);
} else {
  sc = q * q * (3.0 - 2.0 * q);
  float e2 = 1.0 - q;
  drop = -e2 * e2 * (5.0 + 9.0 * aInfo.w);
}
vWave = 0.0;
if ((int(aInfo.z + 0.5) & 4) != 0) {
  vec2 wp = instanceMatrix[3].xz;
  vWave = 0.5 * sin(wp.x * 0.6 + uTime * 1.6) + 0.5 * sin(wp.y * 0.5 - uTime * 1.2);
  transformed.y += vWave * 0.05 - 0.03;
}
transformed *= sc;
transformed += aOff;
transformed.y += drop;`,
    );
    sh.vertexShader = trocar(
      sh.vertexShader,
      '#include <project_vertex>',
      `#include <project_vertex>
if (sc <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);`,
    );

    sh.fragmentShader = trocar(
      sh.fragmentShader,
      '#include <common>',
      `#include <common>
uniform float uTime;
varying float vFlag;
varying float vWave;
varying vec3 vLocal;`,
    );
    sh.fragmentShader = trocar(
      sh.fragmentShader,
      '#include <color_fragment>',
      `#include <color_fragment>
int ifl = int(vFlag + 0.5);
vec3 axl = abs(vLocal);
float mxl = max(axl.x, max(axl.y, axl.z));
float mnl = min(axl.x, min(axl.y, axl.z));
float medl = axl.x + axl.y + axl.z - mxl - mnl;
diffuseColor.rgb *= 1.0 - 0.15 * smoothstep(0.40, 0.5, medl);
if ((ifl & 4) != 0) diffuseColor.rgb *= 1.10 + vWave * 0.10;
float pulso = 0.5 + 0.5 * sin(uTime * 3.2);
if ((ifl & 1) != 0) diffuseColor.rgb *= 1.0 + 0.4 * pulso;`,
    );
    sh.fragmentShader = trocar(
      sh.fragmentShader,
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
vec3 emi = vec3(0.0);
if ((ifl & 8) != 0) emi += diffuseColor.rgb * 0.9;
if ((ifl & 2) != 0) emi += diffuseColor.rgb * (0.32 + 0.12 * sin(uTime * 2.0));
if ((ifl & 1) != 0) emi += diffuseColor.rgb * (0.12 + 0.9 * pulso);
totalEmissiveRadiance += emi;`,
    );
  };
  return { material: mat, uniforms };
}
