export const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

export const lerp = (a, b, ratio) => a + (b - a) * ratio;

export const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * Math.max(0, dt)));

export function fit(value, inMin, inMax, outMin, outMax, easeFn = (ratio) => ratio) {
  const ratio = inMin === inMax ? 0 : clamp((value - inMin) / (inMax - inMin));
  return lerp(outMin, outMax, easeFn(ratio));
}

export function smoothstep(min, max, value) {
  const ratio = min === max ? Number(value >= min) : clamp((value - min) / (max - min));
  return ratio * ratio * (3 - 2 * ratio);
}

export const easeInSine = (ratio) => 1 - Math.cos(ratio * Math.PI / 2);
export const easeOutCubic = (ratio) => 1 - (1 - ratio) ** 3;
export const easeInOutSine = (ratio) => (1 - Math.cos(Math.PI * ratio)) / 2;
