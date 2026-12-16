import * as THREE from 'three';
import { renderMaterial, createRenderTarget, clearTarget } from '../fboHelper.js';

const SIZE = 256;
const SPAN = 9;
const NEUTRAL = new THREE.Color().setRGB(0.5, 0.5, 0);

export function createTouchField(renderer) {
  const options = { rgba: true, nearest: false, depth: false, samples: 0, float: false };
  let read = createRenderTarget(SIZE, SIZE, options);
  let write = createRenderTarget(SIZE, SIZE, options);
  const uniform = { value: read.texture };
  const raycaster = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.72);
  const hit = new THREE.Vector3();
  const ndc = new THREE.Vector2();
  const previous = new THREE.Vector2();
  let hasPrevious = false;

  const uniforms = {
    u_previous: { value: null },
    u_uv: { value: new THREE.Vector2() },
    u_direction: { value: new THREE.Vector2() },
    u_pressure: { value: 0 },
    u_decay: { value: 1 },
    u_frame: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    vertexShader: `
      varying vec2 v_uv;
      void main() {
        v_uv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D u_previous;
      uniform vec2 u_uv, u_direction;
      uniform float u_pressure, u_decay;
      uniform float u_frame;
      varying vec2 v_uv;
      void main() {
        const vec2 neutral = vec2(128.0 / 255.0);
        vec3 previous = texture2D(u_previous, v_uv).rgb;
        vec2 direction = (previous.rg - neutral) * u_decay;
        float pressure = previous.b * u_decay;
        float splat = (1.0 - smoothstep(0.0, 0.058, distance(v_uv, u_uv))) * u_pressure;
        vec3 field = vec3(neutral + mix(direction, 0.5 * u_direction, splat), max(pressure, splat));
        // Stochastic rounding prevents low RGBA8 values from getting stuck as they decay.
        vec3 jitter = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + u_frame * 1.739
          + vec3(0.0, 11.73, 31.41)) * 43758.5453);
        gl_FragColor = vec4(floor(field * 255.0 + jitter + 0.0001) / 255.0, 1.0);
      }
    `,
  });

  function reset() {
    clearTarget(renderer, read, NEUTRAL, 1);
    clearTarget(renderer, write, NEUTRAL, 1);
    uniform.value = read.texture;
    uniforms.u_frame.value = 0;
    hasPrevious = false;
  }

  function update(dt, camera, pointerNx, pointerNy, pointerSpeed, enabled = true) {
    uniforms.u_pressure.value = 0;
    if (enabled && camera && Number.isFinite(pointerNx) && Number.isFinite(pointerNy)) {
      ndc.set(pointerNx, pointerNy);
      camera.updateWorldMatrix(true, false);
      raycaster.setFromCamera(ndc, camera);
      if (raycaster.ray.intersectPlane(plane, hit) && Math.abs(hit.x) <= SPAN / 2 && Math.abs(hit.z) <= SPAN / 2) {
        const uv = uniforms.u_uv.value.set(hit.x / SPAN + 0.5, hit.z / SPAN + 0.5);
        if (hasPrevious) {
          const direction = uniforms.u_direction.value.subVectors(uv, previous);
          const magnitude = direction.length();
          if (magnitude > 0.00008) {
            direction.multiplyScalar(1 / magnitude);
            uniforms.u_pressure.value = Math.min(1, magnitude * 42 + (pointerSpeed || 0) * 0.3);
          }
        }
        previous.copy(uv);
        hasPrevious = true;
      } else {
        hasPrevious = false;
      }
    } else {
      hasPrevious = false;
    }

    uniforms.u_previous.value = read.texture;
    uniforms.u_frame.value = (uniforms.u_frame.value + 1) % 4096;
    uniforms.u_decay.value = Math.pow(0.965, dt * 60);
    renderMaterial(renderer, material, write);
    [read, write] = [write, read];
    uniform.value = read.texture;
  }

  reset();
  return {
    get texture() { return uniform.value; },
    uniform, update, reset,
    dispose() {
      material.dispose();
      read.dispose();
      write.dispose();
    },
  };
}
