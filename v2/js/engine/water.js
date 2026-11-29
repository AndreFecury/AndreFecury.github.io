/*
 * Água: um plano grande em y = 0 que acompanha o alvo da câmera, com ondulação leve no vértice
 * e duas tonalidades que se encontram (Rio Negro de um lado, Solimões do outro): o Encontro das Águas.
 * Tudo calculado em coordenadas de mundo, então o padrão não "escorrega" quando o plano se move.
 */
import { Color, Mesh, MeshLambertMaterial, PlaneGeometry } from 'three';
import { trocar } from './voxel-material.js';

export function createWater({ mobile }) {
  const seg = mobile ? 56 : 96;
  const geo = new PlaneGeometry(700, 700, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const uniforms = {
    uTime: { value: 0 },
    uNegro: { value: new Color('#0b1a22') },
    uPetrol: { value: new Color('#0f3b4a') },
    uSolim: { value: new Color('#8a6a43') },
    uCeu: { value: new Color('#0b1a22') }, // cor do céu/neblina atual: reflexo rasante
  };
  const mat = new MeshLambertMaterial({ color: 0xffffff });
  mat.customProgramCacheKey = () => 'mundo-agua-v1';
  mat.onBeforeCompile = (sh) => {
    for (const k in uniforms) sh.uniforms[k] = uniforms[k];
    sh.vertexShader = trocar(
      sh.vertexShader,
      '#include <common>',
      `#include <common>
uniform float uTime;
varying vec2 vWp;
varying float vH;`,
    );
    sh.vertexShader = trocar(
      sh.vertexShader,
      '#include <beginnormal_vertex>',
      `vec2 wp0 = position.xz + modelMatrix[3].xz;
float ph1 = wp0.x * 0.16 + uTime * 0.8;
float ph2 = wp0.y * 0.13 - uTime * 0.6 + wp0.x * 0.04;
float ph3 = (wp0.x + wp0.y) * 0.27 + uTime * 1.3;
float wh = 0.16 * sin(ph1) + 0.12 * sin(ph2) + 0.05 * sin(ph3);
float wdx = 0.16 * 0.16 * cos(ph1) + 0.12 * 0.04 * cos(ph2) + 0.05 * 0.27 * cos(ph3);
float wdz = 0.12 * 0.13 * cos(ph2) + 0.05 * 0.27 * cos(ph3);
vec3 objectNormal = normalize(vec3(-wdx, 1.0, -wdz));
vWp = wp0;
vH = wh;`,
    );
    sh.vertexShader = trocar(sh.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>
transformed.y += wh;`);

    sh.fragmentShader = trocar(
      sh.fragmentShader,
      '#include <common>',
      `#include <common>
uniform float uTime;
uniform vec3 uNegro;
uniform vec3 uPetrol;
uniform vec3 uSolim;
uniform vec3 uCeu;
varying vec2 vWp;
varying float vH;`,
    );
    sh.fragmentShader = trocar(
      sh.fragmentShader,
      '#include <color_fragment>',
      `#include <color_fragment>
float fronteira = 16.0 + sin(vWp.y * 0.045) * 16.0 + sin(vWp.y * 0.11 + 1.3) * 5.0 + sin(vWp.x * 0.05 + vWp.y * 0.03) * 3.0;
float dd = vWp.x - fronteira;
float turb = sin(vWp.y * 0.55 + uTime * 0.45) * 1.3 + sin(vWp.x * 0.8 - uTime * 0.3 + vWp.y * 0.2) * 0.9;
float mm = smoothstep(-3.5, 3.5, dd + turb);
vec3 negro = mix(uNegro, uPetrol, 0.30 + 0.45 * smoothstep(-0.2, 0.25, vH));
vec3 solim = uSolim * 0.62 * (0.85 + 0.45 * smoothstep(-0.25, 0.25, vH));
vec3 aguaCor = mix(negro, solim, mm);
float costura = exp(-dd * dd * 0.06);
float veio = 0.5 + 0.5 * sin(vWp.y * 1.6 + vWp.x * 0.7 + uTime * 1.1 + turb * 2.0);
aguaCor += vec3(0.55, 0.5, 0.42) * costura * veio * 0.10;
diffuseColor.rgb = aguaCor;`,
    );
    sh.fragmentShader = trocar(
      sh.fragmentShader,
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
float fres = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);
totalEmissiveRadiance += uCeu * fres * 0.9 + diffuseColor.rgb * 0.10;`,
    );
  };
  const mesh = new Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return { mesh, uniforms };
}
