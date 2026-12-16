import { Vector3 } from 'three';

const TABLE_MASK = 255;
const PHASES = [0.91, 43.27, 87.72, 129.38, 196.17, 239.63];
const noiseTable = new Float32Array(256);
let seed = 19213;
for (let i = 0; i < noiseTable.length; i++) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  noiseTable[i] = seed / 2147483648 - 1;
}

function noise(x) {
  const i = Math.floor(x);
  const t = x - i;
  const weight = t * t * (3 - 2 * t);
  const a = noiseTable[i & TABLE_MASK];
  return a + (noiseTable[(i + 1) & TABLE_MASK] - a) * weight;
}

function fractal(x) {
  return noise(x) * 0.5 + noise(x * 2 + 19.4) * 0.25 + noise(x * 4 + 67.1) * 0.125;
}

export function createBrownianMotion() {
  let time = 0;
  const position = new Vector3();
  const rotation = new Vector3();
  const pose = { position, rotation };

  return {
    update(dt, strength = 1, reducedMotion = false) {
      time += Math.max(0, dt);
      if (reducedMotion) {
        position.set(0, 0, 0);
        rotation.set(0, 0, 0);
        return pose;
      }
      const channel = (index) => fractal(time * 0.82 + PHASES[index]) * strength;
      position.set(channel(0) * 0.065, channel(1) * 0.075, channel(2) * 0.055);
      rotation.set(channel(3) * 0.019, channel(4) * 0.024, 0);
      return pose;
    },
  };
}
