import { Vector3 } from 'three';
import { clamp, damp, lerp, smoothstep } from '../../core/math.js';
import { createBrownianMotion } from './BrownianMotion.js';

const DEG_TO_RAD = Math.PI / 180;
const RECOIL_DURATION = 0.35;

export function createCameraRig(camera) {
  const brownian = createBrownianMotion();
  const basePosition = camera.position.clone();
  const baseTarget = camera.getWorldDirection(new Vector3()).add(basePosition);
  const shotPosition = basePosition.clone();
  const shotTarget = baseTarget.clone();
  const portraitPosition = new Vector3();
  const portraitTarget = new Vector3();
  let desktopPose, portraitPose;
  let portraitWeight = 0;
  let baseFov = camera.fov;
  let shotFov = camera.fov;
  let orbitDistance = 0;
  let lookStrength = 0;
  let shakeStrength = 0;
  let activeOrbitDistance = 0;
  let activeLookStrength = 0;
  let activeShakeStrength = 0;
  let pointerX = 0, pointerY = 0;
  let lookX = 0, lookY = 0;
  let dollyFovOffset = 0;
  let recoilAge = RECOIL_DURATION;

  function frameShot() {
    portraitWeight = portraitPose ? smoothstep(1.15, 0.72, camera.aspect) : 0;
    shotPosition.fromArray(desktopPose.position);
    shotTarget.fromArray(desktopPose.target);
    shotFov = desktopPose.fov;
    if (portraitWeight === 0) return;
    shotPosition.lerp(portraitPosition.fromArray(portraitPose.position), portraitWeight);
    shotTarget.lerp(portraitTarget.fromArray(portraitPose.target), portraitWeight);
    shotFov = lerp(shotFov, portraitPose.fov, portraitWeight);
  }

  return {
    get portraitWeight() { return portraitWeight; },
    frameShot,

    setShot(shotCamera, mobileCamera, immediate = false) {
      desktopPose = shotCamera;
      portraitPose = mobileCamera;
      frameShot();
      orbitDistance = shotCamera.orbitDistance ?? 0;
      lookStrength = shotCamera.lookStrength ?? 0;
      shakeStrength = shotCamera.shakeStrength ?? 0;
      if (immediate) {
        basePosition.copy(shotPosition);
        baseTarget.copy(shotTarget);
        baseFov = shotFov;
        activeOrbitDistance = orbitDistance;
        activeLookStrength = lookStrength;
        activeShakeStrength = shakeStrength;
      }
      dollyFovOffset = immediate ? 0 : 13;
    },

    triggerDeniedRecoil() {
      recoilAge = 0;
    },

    setPointer(nx, ny) {
      pointerX = clamp(nx, -1, 1);
      pointerY = clamp(ny, -1, 1);
    },

    update(dt, store) {
      const reduced = store.reducedMotion;
      const poseWeight = reduced ? 1 : damp(0, 1, 8, dt);
      basePosition.lerp(shotPosition, poseWeight);
      baseTarget.lerp(shotTarget, poseWeight);
      baseFov += (shotFov - baseFov) * poseWeight;
      activeOrbitDistance = damp(activeOrbitDistance, orbitDistance, 8, dt);
      activeLookStrength = damp(activeLookStrength, lookStrength, 8, dt);
      activeShakeStrength = damp(activeShakeStrength, shakeStrength, 8, dt);
      dollyFovOffset = reduced ? 0 : damp(dollyFovOffset, 0, 2, dt);
      if (dollyFovOffset < 0.03) dollyFovOffset = 0;

      camera.position.copy(basePosition);
      camera.lookAt(baseTarget);
      const fov = baseFov + dollyFovOffset;
      const distance = basePosition.distanceTo(baseTarget);
      const zOffset = distance * (Math.tan(baseFov * DEG_TO_RAD / 2) / Math.tan(fov * DEG_TO_RAD / 2) - 1);
      camera.translateZ(zOffset);
      if (camera.fov !== fov) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
      store.cameraDollyZoomFovOffset = dollyFovOffset;
      store.cameraDollyZoomZOffset = zOffset;

      const motionScale = lerp(1, 0.4, portraitWeight);
      const maxLookRad = activeLookStrength * 0.14 * motionScale;
      lookX = reduced ? 0 : damp(lookX, pointerX * maxLookRad, 5, dt);
      lookY = reduced ? 0 : damp(lookY, pointerY * maxLookRad, 5, dt);
      const orbitPivot = Math.max(1.2, activeOrbitDistance * 6.5);
      camera.translateZ(-orbitPivot);
      camera.rotateY(lookX);
      camera.rotateX(lookY);
      camera.translateZ(orbitPivot);

      const motion = brownian.update(dt, Math.max(0.18, activeShakeStrength * 3.5) * motionScale, reduced);
      camera.translateX(motion.position.x);
      camera.translateY(motion.position.y);
      camera.translateZ(motion.position.z);
      camera.rotateX(motion.rotation.x);
      camera.rotateY(motion.rotation.y);

      recoilAge = reduced ? RECOIL_DURATION : Math.min(RECOIL_DURATION, recoilAge + dt);
      if (recoilAge < RECOIL_DURATION) {
        const phase = recoilAge / RECOIL_DURATION;
        const recoil = 0.06 * (1 - phase) ** 2 * Math.sin(phase * Math.PI * 5);
        camera.translateX(recoil * 0.65);
        camera.translateZ(recoil);
        camera.rotateY(recoil * 0.25);
      }
      camera.updateMatrixWorld();
    },
  };
}
