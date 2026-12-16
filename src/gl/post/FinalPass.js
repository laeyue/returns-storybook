import * as THREE from 'three';
import { createRenderTarget, renderMaterial, renderMesh } from '../fboHelper.js';

const vertexShader = /* glsl */`
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 1.0);
}
`;

const blurShader = /* glsl */`
varying vec2 vUv;
uniform sampler2D u_input;
uniform vec2 u_step;
void main() {
  vec4 sum = texture2D(u_input, vUv) * 0.227027;
  for (int i = 1; i <= 4; ++i) {
    float distanceToCenter = float(i);
    float w = exp(-distanceToCenter * distanceToCenter / 8.0) * 0.227027;
    sum += (texture2D(u_input, vUv + u_step * distanceToCenter)
          + texture2D(u_input, vUv - u_step * distanceToCenter)) * w;
  }
  gl_FragColor = sum / 1.112227;
}
`;

const gradeShader = /* glsl */`
varying vec2 vUv;
uniform sampler2D u_input, u_irisMask;
uniform vec2 u_aspect;
uniform vec3 u_bgColor, u_vignetteColor, u_tint;
uniform float u_time, u_introRatio, u_transitionOpacity;
uniform float u_vignetteFrom, u_vignetteTo, u_saturation, u_contrast, u_brightness, u_tintOpacity;
vec3 screen(vec3 a, vec3 b) {
  return 1.0 - (1.0 - a) * (1.0 - b);
}
vec3 colorDodge(vec3 a, vec3 b) {
  return min(a / max(vec3(0.04), 1.0 - b), vec3(1.0));
}
void main() {
  vec2 centered = (vUv - 0.5) * 2.0 * u_aspect;
  float radius = length(centered);
  float corner = length(u_aspect);
  float angle = atan(centered.y, centered.x + 0.00001);
  float warpedAngle = angle + 0.045 * sin(3.0 * angle + radius * 2.0);
  float maskRadius = 0.93 * clamp(radius / corner, 0.0, 1.0);
  vec2 maskUV = 0.5 + 0.5 * maskRadius * vec2(cos(warpedAngle), sin(warpedAngle));
  vec3 mask = texture2D(u_irisMask, maskUV).rgb;
  float edgeDelta = (1.0 - mask.r) * 1.41421356 - maskRadius;
  float irisEdge = mix(-0.10, corner + 0.16, u_introRatio);
  float feather = 0.036 + 0.025 * sin(angle * 5.0 + 1.0) * sin(angle * 5.0 + 1.0);
  float edgePosition = radius + edgeDelta * corner;
  float iris = 1.0 - smoothstep(irisEdge - feather, irisEdge + feather, edgePosition);
  iris = mix(iris, 1.0, smoothstep(0.97, 1.0, u_introRatio));
  vec2 ripple = normalize(centered + vec2(0.00001)) * (mask.b - 0.5)
    * (1.0 - smoothstep(0.0, 0.15, abs(edgePosition - irisEdge))) * 0.009;
  vec3 col = texture2D(u_input, vUv + ripple / u_aspect).rgb;
  float gray = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(gray), col, u_saturation);
  col = max(vec3(0.0), (col - 0.18) * u_contrast + 0.18) * u_brightness;
  col = mix(col, screen(colorDodge(col, u_tint), u_tint), u_tintOpacity);
  float vignette = smoothstep(u_vignetteFrom, max(u_vignetteFrom + 0.001, u_vignetteTo), radius / corner);
  col = mix(col, u_vignetteColor, vignette * 0.78);
  gl_FragColor = vec4(mix(u_bgColor, col, u_transitionOpacity * iris), 1.0);
  #include <colorspace_fragment>
  vec2 grainPixel = gl_FragCoord.xy + vec2(17.0, 59.0) * floor(u_time * 24.0);
  float grain = fract(52.9829189 * fract(dot(grainPixel, vec2(0.06711056, 0.00583715))));
  gl_FragColor.rgb += (grain - 0.5) / 255.0;
}
`;

const borderVertex = /* glsl */`
attribute float a_edge;
uniform vec2 u_borderViewport;
uniform float u_borderSize, u_borderNoiseSpeed, u_time;

vec2 gradient(vec2 p) {
  float angle = fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453) * 6.2831853;
  return vec2(cos(angle), sin(angle));
}
float simplexCorner(vec2 p, vec2 cell) {
  float w = max(0.5 - dot(p, p), 0.0);
  return w * w * w * w * dot(gradient(cell), p);
}
float simplex(vec2 p) {
  vec2 cell = floor(p + (p.x + p.y) * 0.3660254);
  vec2 a = p - cell + (cell.x + cell.y) * 0.2113249;
  vec2 stepCell = a.x > a.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec2 b = a - stepCell + 0.2113249;
  vec2 c = a - 0.5773503;
  return 70.0 * (simplexCorner(a, cell) + simplexCorner(b, cell + stepCell) + simplexCorner(c, cell + 1.0));
}
void main() {
  float t = position.x;
  float phase = u_time * u_borderNoiseSpeed;
  float wobble = simplex(vec2(t * 9.0 + a_edge * 13.7, phase)) * 1.65;
  wobble += simplex(vec2(t * 25.0 + a_edge * 19.0, phase * 0.78)) * 0.65;
  bool horizontal = a_edge < 2.0;
  float direction = mod(a_edge, 2.0) * 2.0 - 1.0;
  float crossSize = horizontal ? u_borderViewport.y : u_borderViewport.x;
  float inset = max(0.0, u_borderSize + wobble);
  float crossPos = direction * (1.0 - 2.0 * position.y * inset / crossSize);
  float along = t * 2.0 - 1.0;
  gl_Position = vec4(horizontal ? vec2(along, crossPos) : vec2(crossPos, along), 0.0, 1.0);
}
`;

function createBorderGeometry() {
  const segments = 320;
  const vertices = [];
  const indices = [];
  for (let i = 0; i <= segments; i++) {
    vertices.push(i / segments, 0, 0, i / segments, 1, 0);
    if (i === segments) continue;
    const a = i * 2;
    indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
  }
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('a_edge', new THREE.InstancedBufferAttribute(new Float32Array([0, 1, 2, 3]), 1));
  geometry.setIndex(indices);
  geometry.instanceCount = 4;
  return geometry;
}

export function createFinalPass(renderer, irisMaskTexture) {
  const blurA = createRenderTarget(1, 1);
  const blurB = createRenderTarget(1, 1);
  const uniforms = {
    u_aspect: { value: new THREE.Vector2(1, 1) },
    u_irisMask: { value: irisMaskTexture },
    u_time: { value: 0 }, u_introRatio: { value: 0 }, u_transitionOpacity: { value: 0 },
    u_bgColor: { value: new THREE.Color('#171518') },
    u_vignetteColor: { value: new THREE.Color('#16121a') },
    u_tint: { value: new THREE.Color('#f5d5b5') },
    u_vignetteFrom: { value: 0.35 }, u_vignetteTo: { value: 0.85 },
    u_saturation: { value: 1 }, u_contrast: { value: 1 }, u_brightness: { value: 1 },
    u_tintOpacity: { value: 0.12 },
    u_borderViewport: { value: new THREE.Vector2(1, 1) },
    u_borderSize: { value: 15 }, u_borderNoiseSpeed: { value: 0.12 },
    u_borderColor: { value: new THREE.Color('#f5efe4') },
  };
  const input = { value: null };
  const step = { value: new THREE.Vector2() };
  const passOptions = { depthTest: false, depthWrite: false, toneMapped: false };
  const blur = new THREE.ShaderMaterial({
    ...passOptions, vertexShader, fragmentShader: blurShader, uniforms: { u_input: input, u_step: step },
  });
  const grade = new THREE.ShaderMaterial({
    ...passOptions, vertexShader, fragmentShader: gradeShader, uniforms: { ...uniforms, u_input: input },
  });
  const borderMaterial = new THREE.ShaderMaterial({
    ...passOptions, side: THREE.DoubleSide, vertexShader: borderVertex, uniforms,
    fragmentShader: /* glsl */`
      uniform vec3 u_borderColor;
      void main() {
        gl_FragColor = vec4(u_borderColor, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  const border = new THREE.Mesh(createBorderGeometry(), borderMaterial);
  border.frustumCulled = false;

  return {
    uniforms,
    setSize(width, height) {
      const w = Math.ceil(width / 2), h = Math.ceil(height / 2);
      blurA.setSize(w, h);
      blurB.setSize(w, h);
      renderer.getSize(uniforms.u_borderViewport.value);
      uniforms.u_borderViewport.value.max(new THREE.Vector2(1, 1));
    },
    render(sceneTexture, output = null) {
      const blurRatio = 1 - uniforms.u_transitionOpacity.value;
      input.value = sceneTexture;
      if (blurRatio > 0.002) {
        const radius = blurRatio * 5;
        // Rotate the separable axes to spread the blur evenly as its radius grows.
        for (let i = 0; i < 3; i++) {
          const angle = i * Math.PI / 6;
          const spread = radius * (0.55 + 0.35 * i);
          step.value.set(Math.cos(angle) * spread / blurA.width, Math.sin(angle) * spread / blurA.height);
          renderMaterial(renderer, blur, blurA);
          input.value = blurA.texture;
          step.value.set(-Math.sin(angle) * spread / blurA.width, Math.cos(angle) * spread / blurA.height);
          renderMaterial(renderer, blur, blurB);
          input.value = blurB.texture;
        }
      }
      renderMaterial(renderer, grade, output);
      if (uniforms.u_borderSize.value > 0) renderMesh(renderer, border, output);
    },
    dispose() {
      blurA.dispose();
      blurB.dispose();
      blur.dispose();
      grade.dispose();
      border.geometry.dispose();
      borderMaterial.dispose();
    },
  };
}
