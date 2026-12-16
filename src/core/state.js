import { createSignal } from './events.js';

export const STATUS = Object.freeze({ PRELOAD: 0, INTRO: 1, STORY: 2, ENDING: 3, ABOUT: 4 });

export const DEFAULT_GRADE = Object.freeze({
  envWarmth: 0.45,
  envNight: 0.7,
  bloomAmount: 0.25,
  bloomThreshold: 0.75,
  bloomRadius: 0.5,
  haloStrength: 0.12,
  haloWidth: 0.2,
  haloRGBShift: 0.002,
  tintColorHex: '#f5d5b5',
  tintOpacity: 0.12,
  vignetteColorHex: '#16121a',
  vignetteFrom: 0.35,
  vignetteTo: 0.85,
  saturation: 1,
  contrast: 1,
  brightness: 1,
  bokehFocusDistance: 5,
  bokehFNumber: 4,
  bokehFocalLength: 35,
  bokehBlurBias: 0,
  bgColorHex: '#171518',
});

let status = STATUS.PRELOAD;

export const store = {
  get status() { return status; },
  set status(nextStatus) {
    if (status === nextStatus) return;
    const previousStatus = status;
    status = nextStatus;
    this.statusSignal.dispatch(nextStatus, previousStatus);
  },
  statusSignal: createSignal(),
  shotIndex: 0,
  tradedCount: 0,
  exchanges: [],
  transcript: [],
  callActive: false,
  callEnded: false,
  lightsOut: false,
  introRatio: 0,
  transitionOpacity: 0,
  borderSize: 15,
  borderNoiseSpeed: 0.12,
  borderColorHex: '#f5efe4',
  quality: 'high',
  audioEnabled: true,
  reducedMotion: globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
  rawWidth: globalThis.innerWidth ?? 1,
  rawHeight: globalThis.innerHeight ?? 1,
  width: globalThis.innerWidth ?? 1,
  height: globalThis.innerHeight ?? 1,
  dpr: globalThis.devicePixelRatio ?? 1,
  cameraDollyZoomFovOffset: 0,
  cameraDollyZoomZOffset: 0,
  lookStrength: 0,
  orbitDistance: 0,
  shakeStrength: 0,
  grade: { ...DEFAULT_GRADE },
  onShotBegin: createSignal(),
  onShotReady: createSignal(),
  onTradeApproved: createSignal(),
  onTradeDenied: createSignal(),
  onCameraClick: createSignal(),
  onRing: createSignal(),
  onEndCall: createSignal(),
  onArmFinal: createSignal(),
  onLightsOff: createSignal(),
  onRestart: createSignal(),
};
