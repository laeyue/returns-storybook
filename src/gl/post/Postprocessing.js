import * as THREE from 'three';
import { clamp, lerp } from '../../core/math.js';
import { createRenderTarget, disposeFboHelper, initFboHelper } from '../fboHelper.js';
import { createBokehPass } from './BokehPass.js';
import { createBloomPass } from './BloomPass.js';
import { createFinalPass } from './FinalPass.js';

export function createPostprocessing(renderer, irisMaskTexture) {
  initFboHelper(renderer);
  // Rendering color and depth single-sampled keeps the depth texture sampleable
  // in every quality mode. The app can supersample with a higher drawing-buffer DPR.
  const sceneRenderTarget = createRenderTarget(1, 1, { depth: true, samples: 0 });
  const fromRT = createRenderTarget(1, 1);
  const toRT = createRenderTarget(1, 1);
  const bokeh = createBokehPass(renderer);
  const bloom = createBloomPass(renderer);
  const final = createFinalPass(renderer, irisMaskTexture);
  const uniforms = {
    u_resolution: { value: new THREE.Vector2(1, 1) },
    u_texelSize: { value: new THREE.Vector2(1, 1) },
    u_aspect: { value: new THREE.Vector2(1, 1) },
    u_cameraNear: { value: 0.1 },
    u_cameraFar: { value: 100 },
  };
  bloom.uniforms.u_aspect.value = uniforms.u_aspect.value;
  final.uniforms.u_aspect.value = uniforms.u_aspect.value;
  bokeh.uniforms.u_texelSize.value = uniforms.u_texelSize.value;

  function setSize(w, h) {
    const width = Math.max(1, Math.floor(w));
    const height = Math.max(1, Math.floor(h));
    const shortest = Math.min(width, height);
    uniforms.u_resolution.value.set(width, height);
    uniforms.u_texelSize.value.set(1 / width, 1 / height);
    uniforms.u_aspect.value.set(width / shortest, height / shortest);
    sceneRenderTarget.setSize(width, height);
    fromRT.setSize(width, height);
    toRT.setSize(width, height);
    bokeh.setSize(width, height);
    bloom.setSize(width, height);
    final.setSize(width, height);
  }

  function setQuality(quality) {
    bokeh.setQuality(quality);
    bloom.setQuality(quality);
  }

  function updateUniforms(store, time, focusDistance, portraitWeight) {
    const { grade } = store;
    bokeh.uniforms.u_focusDistance.value = Math.max(0.01, focusDistance);
    bokeh.uniforms.u_fNumber.value = lerp(grade.bokehFNumber, 9, portraitWeight);
    bokeh.uniforms.u_focalLength.value = grade.bokehFocalLength;
    bokeh.uniforms.u_blurBias.value = grade.bokehBlurBias * (1 - portraitWeight);

    bloom.uniforms.u_amount.value = grade.bloomAmount;
    bloom.uniforms.u_threshold.value = grade.bloomThreshold;
    bloom.uniforms.u_radius.value = grade.bloomRadius;
    bloom.uniforms.u_haloStrength.value = grade.haloStrength;
    bloom.uniforms.u_haloWidth.value = grade.haloWidth;
    bloom.uniforms.u_haloRGBShift.value = grade.haloRGBShift;

    final.uniforms.u_time.value = time;
    final.uniforms.u_introRatio.value = clamp(store.introRatio);
    final.uniforms.u_transitionOpacity.value = clamp(store.transitionOpacity);
    final.uniforms.u_bgColor.value.set(grade.bgColorHex);
    final.uniforms.u_vignetteColor.value.set(grade.vignetteColorHex);
    final.uniforms.u_vignetteFrom.value = grade.vignetteFrom;
    final.uniforms.u_vignetteTo.value = grade.vignetteTo;
    final.uniforms.u_saturation.value = grade.saturation;
    final.uniforms.u_contrast.value = grade.contrast;
    final.uniforms.u_brightness.value = grade.brightness;
    final.uniforms.u_tint.value.set(grade.tintColorHex);
    final.uniforms.u_tintOpacity.value = grade.tintOpacity;
    final.uniforms.u_borderSize.value = store.borderSize * (1 - portraitWeight * 0.45);
    final.uniforms.u_borderNoiseSpeed.value = store.reducedMotion ? 0 : store.borderNoiseSpeed;
    final.uniforms.u_borderColor.value.set(grade.borderColorHex ?? store.borderColorHex);
  }

  function render(scene, camera) {
    uniforms.u_cameraNear.value = camera.near;
    uniforms.u_cameraFar.value = camera.far;
    const previousTarget = renderer.getRenderTarget();
    const face = renderer.getActiveCubeFace();
    const mip = renderer.getActiveMipmapLevel();
    const autoClear = renderer.autoClear;
    try {
      renderer.setRenderTarget(sceneRenderTarget);
      renderer.clear();
      renderer.autoClear = false;
      renderer.render(scene, camera);

      bokeh.render(sceneRenderTarget.texture, sceneRenderTarget.depthTexture, fromRT, camera.near, camera.far);
      bloom.render(fromRT.texture, toRT);
      final.render(toRT.texture);
    } finally {
      renderer.setRenderTarget(previousTarget, face, mip);
      renderer.autoClear = autoClear;
    }
  }

  function dispose() {
    bokeh.dispose();
    bloom.dispose();
    final.dispose();
    sceneRenderTarget.dispose();
    fromRT.dispose();
    toRT.dispose();
    disposeFboHelper();
  }

  const drawingBufferSize = renderer.getDrawingBufferSize(new THREE.Vector2());
  setSize(drawingBufferSize.x, drawingBufferSize.y);
  return { uniforms, setSize, setQuality, updateUniforms, render, dispose };
}
