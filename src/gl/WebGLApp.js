import * as THREE from 'three';
import { clamp, damp, lerp } from '../core/math.js';
import { DEFAULT_GRADE } from '../core/state.js';
import { SHOTS } from '../data/storyData.js';
import { createCameraRig } from './camera/CameraRig.js';
import { createEnvProbes } from './envProbes.js';
import { createPostprocessing } from './post/Postprocessing.js';
import { createEnvUniforms } from './shaders.js';
import { createDiorama } from './world/Diorama.js';
import { createMotes } from './world/Motes.js';
import { createTouchField } from './world/TouchField.js';

const MAX_PIXELS = 2560 * 1440;
const FOCUS_BIAS = { normal: 0, slip: 0.62, blurry: 0.28 };
const LIGHTS_OUT_GRADE = {
  envWarmth: 0.08,
  envNight: 1,
  bloomAmount: 0.05,
  haloStrength: 0.02,
  tintColorHex: '#a4b4d5',
  vignetteColorHex: '#090910',
  bgColorHex: '#0b0c13',
  borderColorHex: '#c2c5d6',
  tintOpacity: 0.18,
  saturation: 0.64,
  brightness: 0.56,
};

function invisibleAnchor() {
  return { x: 0, y: 0, visible: false };
}

export function createWebGLApp(canvas, store) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, store.rawWidth / Math.max(1, store.rawHeight), 0.1, 45);
  const anchor = new THREE.Vector3();
  const focusTarget = new THREE.Vector3();
  const focusOrigin = new THREE.Vector3();
  const drawingSize = new THREE.Vector2();
  const gradeColors = new Map();
  const pointer = { nx: 0, ny: 0, speed: 0, active: false };
  const motesState = {};
  let cameraRig = createCameraRig(camera);
  let renderer, probes, envUniforms, postprocessing, touchField, diorama, motes;
  let shot = SHOTS[0];
  let targetGrade;
  let memoryBias;
  let lightsOut = Boolean(store.lightsOut);
  let suspended = false;
  let forcedFirstFrame = true;
  let available = false;
  let time = 0;

  function setShot(nextShot, immediate = false) {
    shot = nextShot;
    memoryBias = undefined;
    targetGrade = { ...DEFAULT_GRADE, borderColorHex: store.borderColorHex, ...shot.grade };
    if (shot.id >= 1) {
      // Keep the depth of field on the sculpt as the authored framing moves closer.
      focusOrigin.fromArray(shot.camera.position);
      focusTarget.fromArray(shot.camera.target);
      targetGrade.bokehFocusDistance += focusOrigin.distanceTo(focusTarget) - DEFAULT_GRADE.bokehFocusDistance;
    }
    if (lightsOut) Object.assign(targetGrade, LIGHTS_OUT_GRADE);
    if (immediate) {
      gradeColors.clear();
      Object.assign(store.grade, targetGrade);
    }
    if (!available) return;
    cameraRig.setShot(shot.camera, shot.mobileCamera, immediate);
    if (immediate) cameraRig.update(0, store);
    diorama.setMotif(shot.motif, store.tradedCount);
    diorama.setMemoryFocusMode('normal');
  }

  function setMemoryFocusMode(mode) {
    memoryBias = FOCUS_BIAS[mode];
    diorama?.setMemoryFocusMode(mode);
  }

  function setPointer(nx, ny, speedPxPerSec = 0) {
    pointer.active = Number.isFinite(nx) && Number.isFinite(ny);
    pointer.nx = pointer.active ? clamp(nx, -1, 1) : 0;
    pointer.ny = pointer.active ? clamp(ny, -1, 1) : 0;
    pointer.speed = clamp(speedPxPerSec / 1000);
    cameraRig.setPointer(pointer.nx, pointer.ny);
  }

  function resize(cssWidth, cssHeight) {
    const width = Math.max(1, Math.floor(cssWidth));
    const height = Math.max(1, Math.floor(cssHeight));
    const maxSize = renderer?.capabilities.maxTextureSize ?? Infinity;
    const dpr = Math.min(globalThis.devicePixelRatio || 1, store.quality === 'low' ? 1 : 1.5,
      Math.sqrt(MAX_PIXELS / width / height), maxSize / width, maxSize / height);
    store.rawWidth = width;
    store.rawHeight = height;
    store.dpr = dpr;
    store.width = Math.max(1, Math.floor(width * dpr));
    store.height = Math.max(1, Math.floor(height * dpr));
    if (!available) return;
    renderer.setDrawingBufferSize(width, height, dpr);
    renderer.getDrawingBufferSize(drawingSize);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    cameraRig.frameShot();
    postprocessing.setSize(drawingSize.x, drawingSize.y);
    forcedFirstFrame = true;
  }

  function setQuality(quality) {
    store.quality = quality;
    postprocessing?.setQuality(quality);
    motes?.setQuality(quality);
    resize(store.rawWidth, store.rawHeight);
  }

  function update(dt) {
    if (!available || suspended || renderer.getContext().isContextLost()) return;
    time += dt;
    const grade = store.grade;
    const weight = damp(0, 1, 4, dt);
    for (const [key, value] of Object.entries(targetGrade)) {
      if (key.endsWith('Hex')) {
        if (!gradeColors.has(key)) {
          gradeColors.set(key, { current: new THREE.Color(grade[key] ?? value), target: new THREE.Color() });
        }
        const { current, target } = gradeColors.get(key);
        grade[key] = '#' + current.lerp(target.set(value), weight).getHexString();
      } else {
        const target = key === 'bokehBlurBias' ? memoryBias ?? value : value;
        grade[key] = damp(grade[key] ?? target, target, 4, dt);
      }
    }
    envUniforms.u_envWarmth.value = grade.envWarmth;
    envUniforms.u_envNightMix.value = grade.envNight;
    envUniforms.u_time.value = time;
    scene.background.set(grade.bgColorHex);
    cameraRig.update(dt, store);
    const portraitWeight = cameraRig.portraitWeight;
    let focusDistance = grade.bokehFocusDistance + store.cameraDollyZoomZOffset;
    if (portraitWeight > 0) {
      // Depth of field measures view-space depth, even when the subject sits above the aim point.
      focusTarget.fromArray(shot.mobileCamera.focus).applyMatrix4(camera.matrixWorldInverse);
      focusDistance = lerp(focusDistance, -focusTarget.z, portraitWeight);
    }
    touchField.update(dt, camera, pointer.nx, pointer.ny, pointer.speed, pointer.active && !store.reducedMotion);
    diorama.update(dt, time, pointer, store.reducedMotion);
    motesState.shotIndex = shot.id;
    motesState.motif = shot.motif;
    motesState.tradedCount = store.tradedCount;
    motesState.lightsOut = lightsOut;
    motesState.reducedMotion = store.reducedMotion;
    motesState.focusDistance = focusDistance;
    motesState.portraitWeight = portraitWeight;
    motes.update(dt, time, motesState);
    postprocessing.updateUniforms(store, time, focusDistance, portraitWeight);
    if (forcedFirstFrame || store.introRatio > 0.001) {
      postprocessing.render(scene, camera);
      forcedFirstFrame = false;
    }
  }

  function dispose() {
    available = false;
    motes?.dispose();
    diorama?.dispose();
    touchField?.dispose();
    postprocessing?.dispose();
    probes?.dispose();
    renderer?.dispose();
    motes = diorama = touchField = postprocessing = probes = renderer = undefined;
  }

  try {
    const context = canvas?.getContext('webgl2', {
      antialias: false, alpha: false, powerPreference: 'high-performance',
    });
    if (context) {
      renderer = new THREE.WebGLRenderer({
        canvas, context, antialias: false, alpha: false, powerPreference: 'high-performance',
      });
      scene.background = new THREE.Color();
      probes = createEnvProbes();
      envUniforms = createEnvUniforms(probes);
      postprocessing = createPostprocessing(renderer, probes.irisMask);
      touchField = createTouchField(renderer);
      diorama = createDiorama(scene, envUniforms, touchField, {
        maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
        onTextureReady: () => { forcedFirstFrame = true; },
      });
      motes = createMotes(scene);
      motesState.touchField = touchField;
      available = true;
      setShot(shot, true);
      setQuality(store.quality);
      update(0);
    }
  } catch (error) {
    dispose();
    console.warn('Returns could not initialize WebGL.', error);
  }

  return {
    isAvailable: () => available,
    setShot,
    setMemoryFocusMode,
    setPointer,
    setSuspended(value) {
      suspended = Boolean(value);
      if (!suspended) forcedFirstFrame = true;
    },
    setQuality,
    onRing() { diorama?.onRing(); },
    onEndCall() { diorama?.onEndCall(); },
    onTradeApproved(count, isFinal) { diorama?.onTradeApproved(count, isFinal, motes?.triggerBurst); },
    onTradeDenied() {
      diorama?.onTradeDenied();
      cameraRig.triggerDeniedRecoil();
    },
    onArmFinal() { diorama?.onArmFinal(); },
    onCameraClick(attempt) { diorama?.onCameraClick(attempt); },
    onLightsOff() {
      lightsOut = true;
      diorama?.onLightsOff();
      if (targetGrade) Object.assign(targetGrade, LIGHTS_OUT_GRADE);
    },
    getProjectedAnchor(anchorId) {
      if (!diorama?.getAnchorWorldPosition(anchorId, anchor)) return invisibleAnchor();
      anchor.project(camera);
      return {
        x: (0.5 * anchor.x + 0.5) * store.rawWidth,
        y: (0.5 - 0.5 * anchor.y) * store.rawHeight,
        visible: Math.abs(anchor.z) <= 1 && Math.abs(anchor.x) <= 1 && Math.abs(anchor.y) <= 1,
      };
    },
    restart(firstShot = SHOTS[0]) {
      lightsOut = false;
      time = 0;
      cameraRig = createCameraRig(camera);
      setPointer(null, null);
      diorama?.restart();
      motes?.reset();
      touchField?.reset();
      setShot(firstShot, true);
      forcedFirstFrame = true;
    },
    resize,
    update,
    dispose,
  };
}
