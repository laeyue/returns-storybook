import * as THREE from 'three';
import { createRenderTarget, renderMaterial } from '../fboHelper.js';

const vertexShader = /* glsl */`
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 1.0);
}
`;
const luminance = 'float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }';
const highPass = /* glsl */`
varying vec2 vUv;
uniform sampler2D u_input;
uniform vec2 u_aspect;
uniform float u_threshold, u_haloStrength, u_haloWidth, u_haloRGBShift;
${luminance}
void main() {
  vec3 base = texture2D(u_input, vUv).rgb;
  vec3 bright = base * smoothstep(max(0.0, u_threshold - 0.16), u_threshold + 0.12, luma(base));
  vec2 ghostUv = 1.0 - vUv;
  vec2 split = (vUv - 0.5) * (2.0 * u_haloRGBShift);
  vec3 halo = vec3(texture2D(u_input, ghostUv + split).r,
                  texture2D(u_input, ghostUv).g,
                  texture2D(u_input, ghostUv - split).b);
  float haloMaskOuter = 0.5 * length(u_aspect);
  float haloMaskInner = haloMaskOuter - max(0.01, u_haloWidth);
  float edge = smoothstep(haloMaskInner, haloMaskOuter, length((vUv - 0.5) * u_aspect));
  gl_FragColor = vec4(bright + halo * edge * u_haloStrength, 1.0);
}
`;

const gaussian = /* glsl */`
varying vec2 vUv;
uniform sampler2D u_input;
uniform vec2 u_step;
void main() {
  vec3 sum = texture2D(u_input, vUv).rgb * 0.227027;
  sum += (texture2D(u_input, vUv + u_step * 1.384615).rgb
        + texture2D(u_input, vUv - u_step * 1.384615).rgb) * 0.316216;
  sum += (texture2D(u_input, vUv + u_step * 3.230769).rgb
        + texture2D(u_input, vUv - u_step * 3.230769).rgb) * 0.070270;
  gl_FragColor = vec4(sum, 1.0);
}
`;

const composite = /* glsl */`
varying vec2 vUv;
uniform sampler2D u_input, u_bloom0, u_bloom1, u_bloom2, u_bloom3, u_bloom4;
uniform float u_amount, u_radius, u_high;
${luminance}
void main() {
  vec4 base = texture2D(u_input, vUv);
  vec3 tight = texture2D(u_bloom0, vUv).rgb * 0.55 + texture2D(u_bloom1, vUv).rgb * 0.30
    + texture2D(u_bloom2, vUv).rgb * 0.15;
  vec3 wide = texture2D(u_bloom1, vUv).rgb * 0.15 + texture2D(u_bloom2, vUv).rgb * 0.24
    + texture2D(u_bloom3, vUv).rgb * (0.61 - 0.35 * u_high)
    + texture2D(u_bloom4, vUv).rgb * (0.35 * u_high);
  vec3 color = base.rgb + mix(tight, wide, clamp(u_radius, 0.0, 1.0))
    * u_amount * (1.0 - clamp(luma(base.rgb), 0.0, 1.0));
  float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  gl_FragColor = vec4(color + (noise - 0.5) / 255.0, base.a);
}
`;

export function createBloomPass(renderer) {
  const thresholdTarget = createRenderTarget(1, 1);
  const pyramid = Array.from({ length: 5 }, () => ({
    scratch: createRenderTarget(1, 1), result: createRenderTarget(1, 1),
  }));
  const uniforms = {
    u_aspect: { value: new THREE.Vector2(1, 1) },
    u_threshold: { value: 0.75 }, u_amount: { value: 0.25 }, u_radius: { value: 0.5 },
    u_haloStrength: { value: 0.12 }, u_haloWidth: { value: 0.2 }, u_haloRGBShift: { value: 0.002 },
  };
  const input = { value: null };
  const step = { value: new THREE.Vector2() };
  const high = { value: 1 };
  const bloom4 = { value: pyramid[4].result.texture };
  function material(fragmentShader, extra = {}) {
    return new THREE.ShaderMaterial({
      vertexShader, fragmentShader, uniforms: { ...uniforms, u_input: input, ...extra },
      depthTest: false, depthWrite: false, toneMapped: false,
    });
  }
  const thresholdMaterial = material(highPass);
  const blurMaterial = material(gaussian, { u_step: step });
  const compositeMaterial = material(composite, {
    u_high: high, u_bloom4: bloom4,
    ...Object.fromEntries(pyramid.slice(0, 4).map(({ result }, i) => [`u_bloom${i}`, { value: result.texture }])),
  });
  let levels = 5;

  return {
    uniforms,
    setSize(width, height) {
      pyramid.forEach(({ scratch, result }, i) => {
        const scale = 2 ** (i + 1);
        const w = Math.ceil(width / scale), h = Math.ceil(height / scale);
        scratch.setSize(w, h);
        result.setSize(w, h);
      });
      thresholdTarget.setSize(pyramid[0].result.width, pyramid[0].result.height);
    },
    setQuality(quality) {
      levels = quality === 'low' ? 4 : 5;
      high.value = levels === 5 ? 1 : 0;
      bloom4.value = pyramid[levels - 1].result.texture;
    },
    render(sceneTexture, output) {
      input.value = sceneTexture;
      renderMaterial(renderer, thresholdMaterial, thresholdTarget);
      let source = thresholdTarget;
      const radius = 0.65 + uniforms.u_radius.value * 0.7;
      for (let i = 0; i < levels; i++) {
        const { scratch, result } = pyramid[i];
        input.value = source.texture;
        step.value.set(radius / result.width, 0);
        renderMaterial(renderer, blurMaterial, scratch);
        input.value = scratch.texture;
        step.value.set(0, radius / result.height);
        renderMaterial(renderer, blurMaterial, result);
        source = result;
      }
      input.value = sceneTexture;
      renderMaterial(renderer, compositeMaterial, output);
    },
    dispose() {
      thresholdTarget.dispose();
      for (const { result, scratch } of pyramid) {
        result.dispose();
        scratch.dispose();
      }
      for (const pass of [thresholdMaterial, blurMaterial, compositeMaterial]) pass.dispose();
    },
  };
}
