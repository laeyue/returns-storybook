import * as THREE from 'three';

let geometry, camera, quadScene, triangle, copyMaterial, clearMaterial;

export function initFboHelper(renderer) {
  if (geometry) return;
  geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1,-1,0, 4,-1,0, -1,4,0], 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0,0, 2.5,0, 0,2.5], 2));
  camera = new THREE.Camera();
  quadScene = new THREE.Scene();
  const vertexShader = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position, 1.0); }';
  copyMaterial = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader: 'uniform sampler2D u_texture; varying vec2 vUv; void main(){ gl_FragColor = texture2D(u_texture, vUv); }',
    uniforms: { u_texture: { value: null } },
    depthTest: false, depthWrite: false, toneMapped: false,
  });
  clearMaterial = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader: 'void main(){ gl_FragColor = vec4(0.0); }',
    depthTest: false, depthWrite: false, toneMapped: false,
  });
  triangle = new THREE.Mesh(geometry, copyMaterial);
  triangle.frustumCulled = false;
  quadScene.add(triangle);
}

export function createRenderTarget(width, height, options = {}) {
  const { rgba = true, nearest = false, depth = false, samples = 0, float = false } = options;
  const filter = nearest ? THREE.NearestFilter : THREE.LinearFilter;
  const target = new THREE.WebGLRenderTarget(width, height, {
    format: rgba ? THREE.RGBAFormat : THREE.RedFormat,
    type: float ? THREE.HalfFloatType : THREE.UnsignedByteType,
    wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping,
    minFilter: filter, magFilter: filter, colorSpace: THREE.NoColorSpace,
    depthBuffer: depth, stencilBuffer: false, samples,
  });
  if (depth) target.depthTexture = new THREE.DepthTexture(width, height, THREE.UnsignedIntType);
  return target;
}

function withTarget(renderer, target, draw) {
  const previousTarget = renderer.getRenderTarget();
  const face = renderer.getActiveCubeFace();
  const mip = renderer.getActiveMipmapLevel();
  const autoClear = renderer.autoClear;
  try {
    renderer.autoClear = false;
    renderer.setRenderTarget(target);
    draw();
  } finally {
    renderer.setRenderTarget(previousTarget, face, mip);
    renderer.autoClear = autoClear;
  }
}

export function renderMaterial(renderer, material, target = null) {
  initFboHelper(renderer);
  triangle.material = material;
  try {
    withTarget(renderer, target, () => renderer.render(quadScene, camera));
  } finally {
    triangle.material = copyMaterial;
  }
}

export function renderMesh(renderer, mesh, target = null) {
  initFboHelper(renderer);
  // A standalone mesh can serve directly as the render root, preserving its parent.
  if (mesh.parent) mesh.updateWorldMatrix(true, true);
  withTarget(renderer, target, () => renderer.render(mesh, camera));
}

export function clearTarget(renderer, target, colorHex = 0x000000, alpha = 0) {
  const previousColor = renderer.getClearColor(new THREE.Color());
  const previousAlpha = renderer.getClearAlpha();
  try {
    renderer.setClearColor(colorHex, alpha);
    withTarget(renderer, target, () => renderer.clear());
  } finally {
    renderer.setClearColor(previousColor, previousAlpha);
  }
}

export function disposeFboHelper() {
  geometry?.dispose();
  copyMaterial?.dispose();
  clearMaterial?.dispose();
  geometry = camera = quadScene = triangle = copyMaterial = clearMaterial = null;
}
