import * as THREE from 'three';
import { createRenderTarget, renderMaterial } from '../fboHelper.js';

const vertexShader = /* glsl */`
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 1.0);
}
`;

const cocEncoding = /* glsl */`
float decodeCoC(float encoded) {
  float signedRoot = encoded * 2.0 - 1.0;
  return sign(signedRoot) * signedRoot * signedRoot;
}
float encodeCoC(float coc) {
  return 0.5 + 0.5 * sign(coc) * sqrt(abs(coc));
}
`;

const prefilter = /* glsl */`
varying vec2 vUv;
uniform sampler2D u_sceneTexture;
uniform sampler2D u_sceneDepthTexture;
uniform vec2 u_texelSize;
uniform float u_cameraNear, u_cameraFar;
uniform float u_focusDistance, u_fNumber, u_focalLength, u_blurBias, u_maxCoC;
${cocEncoding}
float circleOfConfusion(vec2 uv) {
  float depth = texture2D(u_sceneDepthTexture, uv).r;
  float z = u_cameraNear * u_cameraFar / max(mix(u_cameraFar, u_cameraNear, depth), 0.00001);
  float f = u_focalLength * 0.001;
  float focus = max(u_focusDistance, f + 0.001);
  float aperture = f * f / (max(u_fNumber, 0.1) * (focus - f));
  float coc = aperture * (z - focus) / (max(z, 0.001) * 0.024);
  coc /= u_texelSize.y * u_maxCoC;
  // Bias adds a minimum blur on either side of the plane of focus.
  return clamp((coc < -0.001 ? -1.0 : 1.0) * (abs(coc) + u_blurBias), -1.0, 1.0);
}
void main() {
  vec3 sum = vec3(0.0);
  float weight = 0.0;
  float nearest = 0.0;
  float farthest = 0.0;
  for (int y = 0; y < 2; ++y) {
    for (int x = 0; x < 2; ++x) {
      vec2 tap = vUv + (vec2(float(x), float(y)) - 0.5) * u_texelSize;
      float coc = circleOfConfusion(tap);
      float w = 1.0 / (1.0 + 2.0 * abs(coc));
      sum += texture2D(u_sceneTexture, tap).rgb * w;
      weight += w;
      nearest = min(nearest, coc);
      farthest = max(farthest, coc);
    }
  }
  float coc = abs(nearest) >= farthest * 0.5 ? nearest : farthest;
  float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  gl_FragColor = vec4(sum / weight, encodeCoC(coc) + (noise - 0.5) / 255.0);
}
`;

function gatherShader(count) {
  // Fermat spiral disk, with a center tap supplied by the loop below.
  const disk = Array.from({ length: count - 1 }, (_, i) => {
    const angle = i * Math.PI * (3 - Math.sqrt(5));
    const r = Math.sqrt((i + 0.5) / (count - 1));
    return `vec2(${(Math.cos(angle) * r).toFixed(6)}, ${(Math.sin(angle) * r).toFixed(6)})`;
  });
  return /* glsl */`
    varying vec2 vUv;
    uniform sampler2D u_prefilter;
    uniform vec2 u_texelSize;
    uniform float u_maxCoC;
    ${cocEncoding}
    const int TAP_COUNT = ${count};
    const vec2 disk[TAP_COUNT] = vec2[TAP_COUNT](vec2(0.0), ${disk.join(', ')});
    void main() {
      float center = decodeCoC(texture2D(u_prefilter, vUv).a);
      vec3 nearColor = vec3(0.0), farColor = vec3(0.0);
      float nearWeight = 0.0, farWeight = 0.0;
      float feather = 1.5 / u_maxCoC;
      for (int i = 0; i < TAP_COUNT; ++i) {
        vec2 offset = disk[i];
        vec4 tap = texture2D(u_prefilter, vUv + offset * u_texelSize * u_maxCoC);
        float coc = decodeCoC(tap.a);
        float distanceToCenter = length(offset);
        float farCoC = min(max(center, 0.0), max(coc, 0.0));
        float fw = clamp((farCoC - distanceToCenter + feather) / feather, 0.0, 1.0);
        fw *= step(0.001, coc);
        float nw = clamp((-coc - distanceToCenter + feather) / feather, 0.0, 1.0);
        nw *= smoothstep(0.12 * feather, feather, -coc);
        farColor += tap.rgb * fw;
        nearColor += tap.rgb * nw;
        farWeight += fw;
        nearWeight += nw;
      }
      farColor /= max(farWeight, 0.001);
      nearColor /= max(nearWeight, 0.001);
      float farAlpha = smoothstep(0.15 * feather, feather, center) * step(0.001, farWeight);
      float nearAlpha = max(smoothstep(0.15 * feather, feather, -center),
        clamp(nearWeight * 3.14159 / float(TAP_COUNT), 0.0, 1.0));
      vec3 bokeh = mix(farColor * farAlpha, nearColor, nearAlpha);
      gl_FragColor = vec4(bokeh, 1.0 - (1.0 - farAlpha) * (1.0 - nearAlpha));
    }
  `;
}

const cleanup = /* glsl */`
varying vec2 vUv;
uniform sampler2D u_bokeh;
uniform vec2 u_halfTexel;
void main() {
  vec4 sum = vec4(0.0);
  for (int y = -1; y <= 1; ++y) {
    for (int x = -1; x <= 1; ++x) {
      vec2 offset = vec2(float(x), float(y));
      float w = (2.0 - abs(offset.x)) * (2.0 - abs(offset.y));
      sum += texture2D(u_bokeh, vUv + offset * u_halfTexel) * w;
    }
  }
  gl_FragColor = sum / 16.0;
}
`;

const composite = /* glsl */`
varying vec2 vUv;
uniform sampler2D u_sceneTexture;
uniform sampler2D u_bokeh;
void main() {
  vec4 bokeh = texture2D(u_bokeh, vUv);
  vec4 sharp = texture2D(u_sceneTexture, vUv);
  gl_FragColor = vec4(sharp.rgb * (1.0 - bokeh.a) + bokeh.rgb, sharp.a);
}
`;

export function createBokehPass(renderer) {
  const prefilterTarget = createRenderTarget(1, 1, { nearest: true });
  const gatherTarget = createRenderTarget(1, 1);
  const cleanTarget = createRenderTarget(1, 1);
  const targets = [prefilterTarget, gatherTarget, cleanTarget];
  const uniforms = {
    u_sceneTexture: { value: null }, u_sceneDepthTexture: { value: null },
    u_texelSize: { value: new THREE.Vector2(1, 1) },
    u_halfTexel: { value: new THREE.Vector2(1, 1) },
    u_cameraNear: { value: 0.1 }, u_cameraFar: { value: 100 },
    u_focusDistance: { value: 5 }, u_fNumber: { value: 4 },
    u_focalLength: { value: 35 }, u_blurBias: { value: 0 }, u_maxCoC: { value: 13 },
  };
  function material(fragmentShader, extra = {}) {
    return new THREE.ShaderMaterial({
      vertexShader, fragmentShader, uniforms: { ...uniforms, ...extra },
      depthTest: false, depthWrite: false, toneMapped: false,
    });
  }
  const prefilterMaterial = material(prefilter);
  const gatherInputs = { u_prefilter: { value: prefilterTarget.texture } };
  const gatherHigh = material(gatherShader(22), gatherInputs);
  const gatherLow = material(gatherShader(16), gatherInputs);
  const cleanupMaterial = material(cleanup, { u_bokeh: { value: gatherTarget.texture } });
  const compositeMaterial = material(composite, { u_bokeh: { value: cleanTarget.texture } });
  let gather = gatherHigh;

  return {
    uniforms,
    setSize(width, height) {
      const halfWidth = Math.ceil(width / 2), halfHeight = Math.ceil(height / 2);
      for (const target of targets) target.setSize(halfWidth, halfHeight);
      uniforms.u_texelSize.value.set(1 / width, 1 / height);
      uniforms.u_halfTexel.value.set(1 / halfWidth, 1 / halfHeight);
    },
    setQuality(quality) {
      gather = quality === 'low' ? gatherLow : gatherHigh;
      uniforms.u_maxCoC.value = quality === 'low' ? 10 : 13;
    },
    render(sceneTexture, depthTexture, output, cameraNear, cameraFar) {
      uniforms.u_sceneTexture.value = sceneTexture;
      uniforms.u_sceneDepthTexture.value = depthTexture;
      uniforms.u_cameraNear.value = cameraNear;
      uniforms.u_cameraFar.value = cameraFar;
      renderMaterial(renderer, prefilterMaterial, prefilterTarget);
      renderMaterial(renderer, gather, gatherTarget);
      renderMaterial(renderer, cleanupMaterial, cleanTarget);
      renderMaterial(renderer, compositeMaterial, output);
    },
    dispose() {
      for (const target of targets) target.dispose();
      for (const pass of [prefilterMaterial, gatherHigh, gatherLow, cleanupMaterial, compositeMaterial]) pass.dispose();
    },
  };
}
