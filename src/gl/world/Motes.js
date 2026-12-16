import * as THREE from 'three';
import { clamp, damp } from '../../core/math.js';

const CAPACITY = 2048;
const BURST_COUNT = 44;
const TILE = 64;
const DUST = new THREE.Color('#e0bd92');
const SNOW = new THREE.Color('#b8cadd');
const EMBER = new THREE.Color('#ffc078');
const MOON = new THREE.Color('#8da8d4');

function createAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = TILE * 8;
  const ctx = canvas.getContext('2d');
  const atlas = ctx.createImageData(canvas.width, canvas.height);
  for (let row = 0; row < 8; row++) {
    const blur = row / 7;
    for (let column = 0; column < 8; column++) {
      for (let y = 0; y < TILE; y++) {
        for (let x = 0; x < TILE; x++) {
          const px = (x + 0.5) / TILE * 2 - 1;
          const py = (y + 0.5) / TILE * 2 - 1;
          const angle = Math.atan2(py, px) + column;
          const radius = Math.hypot(px, py);
          const lobes = column < 3 ? 3 + column : column < 6 ? 6 : 2;
          const contour = 1 + (1 - blur) * (0.22 * Math.cos(angle * lobes) + 0.07 * Math.sin(angle * 9));
          const spread = (0.13 + column * 0.012) * (1 - blur) + 0.67 * blur;
          const core = Math.exp(-((radius / (spread * contour)) ** 2) * (1.1 + blur));
          const disk = clamp((spread * contour - radius) * 20 + 0.5);
          const density = (core * (1 - blur * 0.36) + disk * blur * 0.27) * clamp((0.96 - radius) * 8);
          const index = ((row * TILE + y) * canvas.width + column * TILE + x) * 4;
          atlas.data[index] = Math.round(clamp(px * 0.5 + 0.5) * 255);
          atlas.data[index + 1] = Math.round(clamp(-py * 0.5 + 0.5) * 255);
          atlas.data[index + 2] = Math.round(density * 255);
          atlas.data[index + 3] = 255;
        }
      }
    }
  }
  ctx.putImageData(atlas, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  return texture;
}

export function createMotes(scene) {
  const atlas = createAtlas();
  const plane = new THREE.PlaneGeometry(1, 1);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setIndex(plane.index.clone());
  geometry.setAttribute('position', plane.attributes.position.clone());
  geometry.setAttribute('uv', plane.attributes.uv.clone());
  plane.dispose();

  const locations = new Float32Array(CAPACITY * 3);
  const seeds = new Float32Array(CAPACITY * 4);
  let seed = 982451653;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < CAPACITY; i++) {
    locations.set([(random() - 0.5) * 8.5, random() * 3.9 + 0.15, (random() - 0.5) * 7.8], i * 3);
    seeds.set([random(), random(), random(), i], i * 4);
  }
  geometry.setAttribute('a_origin', new THREE.InstancedBufferAttribute(locations, 3));
  geometry.setAttribute('a_seed', new THREE.InstancedBufferAttribute(seeds, 4));

  const neutral = new THREE.DataTexture(new Uint8Array([128, 128, 0, 255]), 1, 1);
  neutral.needsUpdate = true;
  const uniforms = {
    u_atlas: { value: atlas },
    u_touchTexture: { value: neutral },
    u_time: { value: 0 },
    u_focusDistance: { value: 5 },
    u_particleScale: { value: 1 },
    u_lightsOut: { value: 0 },
    u_embers: { value: 0 },
    u_count: { value: 380 },
    u_tradeLift: { value: 0 },
    u_burstAge: { value: 4 },
    u_burstPosition: { value: new THREE.Vector3() },
    u_burstColor: { value: EMBER.clone() },
    u_color: { value: DUST.clone() },
    u_snowColor: { value: SNOW },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneFactor,
    toneMapped: false,
    vertexShader: `
      attribute vec3 a_origin;
      attribute vec4 a_seed;
      uniform sampler2D u_touchTexture;
      uniform vec3 u_burstPosition;
      uniform float u_time, u_focusDistance, u_lightsOut, u_embers, u_count, u_tradeLift, u_burstAge;
      uniform float u_particleScale;
      varying vec2 v_uv1, v_uv2;
      varying float v_mix, v_alpha, v_snow, v_burst;

      vec2 atlasUv(float column, float row, vec2 interior) {
        return (vec2(column, 7.0 - row) + mix(vec2(0.025), vec2(0.975), interior)) / 8.0;
      }

      void main() {
        float t = u_time * mix(0.42, 0.14, u_lightsOut);
        float phase = a_seed.x * 6.2831853;
        vec3 p = a_origin;
        vec3 wave = sin(p.yzx * 1.43 + phase + t);
        vec3 fine = sin(p.zxy * 3.71 - t * 1.61 + phase);
        p += vec3(wave.z - fine.y * 0.33, wave.x - fine.z * 0.33, wave.y - fine.x * 0.33) * 0.24;
        v_snow = step(0.73, a_seed.y) * (1.0 - u_embers);
        p.y += sin(t * 1.6 + phase) * (u_embers * 0.36 - v_snow * 0.25);
        p.y += u_tradeLift * a_seed.y * 0.37;

        vec2 fieldUv = p.xz / 9.0 + 0.5;
        float center = texture2D(u_touchTexture, fieldUv).b;
        vec2 gradient = vec2(
          texture2D(u_touchTexture, fieldUv + vec2(0.012, 0.0)).b -
          texture2D(u_touchTexture, fieldUv - vec2(0.012, 0.0)).b,
          texture2D(u_touchTexture, fieldUv + vec2(0.0, 0.012)).b -
          texture2D(u_touchTexture, fieldUv - vec2(0.0, 0.012)).b);
        vec2 flow = texture2D(u_touchTexture, fieldUv).rg - vec2(128.0 / 255.0);
        p.xz += (flow * 0.27 - gradient * 0.65) * center * (1.0 - u_lightsOut);

        v_burst = float(a_seed.w < 44.0 && u_burstAge < 1.9);
        if (v_burst > 0.0) {
          vec3 velocity = vec3(cos(phase) * a_seed.y, 0.24 + a_seed.z * 0.69, sin(phase) * a_seed.y);
          p = u_burstPosition + velocity * (1.0 - exp(-u_burstAge * 2.0));
          p.y += u_burstAge * 0.36;
        }

        vec4 view = modelViewMatrix * vec4(p, 1.0);
        float row = clamp(abs(-view.z - u_focusDistance) * 1.65, 0.0, 7.0);
        float column = floor(a_seed.z * 8.0);
        v_uv1 = atlasUv(column, floor(row), uv);
        v_uv2 = atlasUv(column, min(7.0, floor(row) + 1.0), uv);
        v_mix = fract(row);
        float size = mix(0.027, 0.105, a_seed.x) * (1.0 + row * 0.28);
        view.xy += position.xy * size * u_particleScale;
        gl_Position = projectionMatrix * view;
        float population = 1.0 - smoothstep(max(0.0, u_count - 38.0), u_count, a_seed.w);
        v_alpha = population * mix(0.19, 0.11, u_lightsOut) * (0.43 + a_seed.y * 0.57);
        v_alpha *= smoothstep(1.8, 3.8, -view.z);
        if (v_burst > 0.0) v_alpha = 0.92 * (1.0 - smoothstep(0.12, 1.9, u_burstAge));
      }
    `,
    fragmentShader: `
      uniform sampler2D u_atlas;
      uniform vec3 u_color, u_snowColor, u_burstColor;
      varying vec2 v_uv1, v_uv2;
      varying float v_mix, v_alpha, v_snow, v_burst;

      void main() {
        vec3 shape = mix(texture2D(u_atlas, v_uv1).rgb, texture2D(u_atlas, v_uv2).rgb, v_mix);
        vec3 color = mix(mix(u_color, u_snowColor, v_snow), u_burstColor, v_burst);
        float glint = 1.0 + dot(shape.rg - 0.5, vec2(-0.23, 0.27));
        gl_FragColor = vec4(color * glint, shape.b * v_alpha);
      }
    `,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'Dust, snow and memory embers';
  mesh.frustumCulled = false;
  scene.add(mesh);
  let limit = 380;
  let previousCount = 0;
  let age = 4;
  let lift = 0;
  let clock = 0;

  function reset() {
    age = 4;
    lift = clock = previousCount = 0;
    uniforms.u_burstAge.value = age;
    uniforms.u_lightsOut.value = 0;
    uniforms.u_embers.value = 0;
    uniforms.u_count.value = limit;
    uniforms.u_color.value.copy(DUST);
    geometry.instanceCount = limit;
  }

  reset();
  return {
    mesh,
    setQuality(q) { limit = q === 'low' ? 180 : 380; },
    update(dt, time, stateInfo = {}) {
      const { shotIndex = 0, motif, tradedCount = 0, lightsOut = false, reducedMotion = false } = stateInfo;
      const finalExchange = motif === 'exchange5' || shotIndex === 7;
      const warmExchange = /^exchange[1-4]$/.test(motif ?? '') || (shotIndex >= 3 && shotIndex <= 6);
      const focus = stateInfo.focusDistance ?? stateInfo.bokehFocusDistance ?? stateInfo.grade?.bokehFocusDistance ?? 5;
      const target = lightsOut ? 35 : finalExchange ? 145 : motif === 'ending' || shotIndex === 8 ? 250 : limit;
      if (tradedCount > previousCount && warmExchange) lift = 1;
      previousCount = tradedCount;
      age += dt;
      clock += dt * (reducedMotion ? 0.08 : finalExchange ? 0.22 : 1);
      lift = damp(lift, 0, 1.45, dt);
      uniforms.u_time.value = clock;
      uniforms.u_focusDistance.value = focus;
      uniforms.u_particleScale.value = 1 - (stateInfo.portraitWeight ?? 0) * 0.25;
      uniforms.u_touchTexture.value = stateInfo.touchField?.texture ?? stateInfo.touchTexture?.value ?? stateInfo.touchTexture ?? neutral;
      uniforms.u_lightsOut.value = damp(uniforms.u_lightsOut.value, Number(lightsOut), 4, dt);
      uniforms.u_embers.value = damp(uniforms.u_embers.value, Number(warmExchange), 3, dt);
      uniforms.u_count.value = damp(uniforms.u_count.value, target, 4.5, dt);
      uniforms.u_tradeLift.value = lift;
      uniforms.u_burstAge.value = age;
      uniforms.u_color.value.lerp(lightsOut || finalExchange ? MOON : warmExchange ? EMBER : DUST, clamp(dt * 3));
      geometry.instanceCount = Math.max(age < 1.9 ? BURST_COUNT : 0,
        Math.min(limit, Math.round(uniforms.u_count.value)));
    },
    triggerBurst(worldPos, colorHex = '#ffc078') {
      uniforms.u_burstPosition.value.copy(worldPos);
      uniforms.u_burstColor.value.set(colorHex);
      age = 0;
    },
    reset,
    dispose() {
      mesh.removeFromParent();
      atlas.dispose();
      neutral.dispose();
      material.dispose();
      geometry.dispose();
    },
  };
}
