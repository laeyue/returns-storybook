import * as THREE from 'three';
import digicam from '../../assets/models/digicam.glb';
import { buildGlbGroup } from './glb.js';
import { clamp, damp, smoothstep } from '../../core/math.js';
import { createStorybookMaterial } from '../shaders.js';

export function createCameraProp(envUniforms, textureLib, rest, hero = new THREE.Vector3(0.72, 1.00, -0.84)) {
  const textures = textureLib?.textures ?? {};
  const resources = new Set();
  function material(color, options = {}) {
    const result = createStorybookMaterial(envUniforms, { color, ...options });
    resources.add(result);
    return result;
  }
  const champagne = material('#e5c399', {
    map: textures.brushedChampagne, bumpMap: textures.brushedMetalBump,
    bumpScale: 0.008, glazeStrength: 0.35, roughnessContrast: 0.35, specStrength: 0.65,
  });
  const silver = material('#c4c7cd', {
    map: textures.brushedChampagne, bumpMap: textures.brushedMetalBump,
    bumpScale: 0.007, glazeStrength: 0.45, specStrength: 0.85,
  });
  const knurled = material('#c6c9cb', {
    map: textures.knurledMetal, bumpMap: textures.knurledMetalBump,
    bumpScale: 0.006, glazeStrength: 0.45, specStrength: 0.85,
  });
  const leather = {
    map: textures.pebbledLeather, bumpMap: textures.pebbledLeatherBump,
    bumpScale: 0.009, glazeStrength: 0.18,
  };
  const rubber = material('#302b31', { ...leather, specStrength: 0.11 });
  const glass = material('#253542', {
    map: textures.opticalGlass, glazeStrength: 0.6, specStrength: 1.4,
  });
  const reflection = material('#526c79', { map: textures.opticalGlass, glazeStrength: 0.6, specStrength: 1.25 });
  const led = material('#000000', { emissive: '#ff3830', emissiveIntensity: 0 });
  const flash = material('#e6d5b3', {
    map: textures.flashDiffuser, bumpMap: textures.flashDiffuserBump,
    bumpScale: 0.005, glazeStrength: 0.4, specStrength: 0.5,
  });

  const finishes = {
    body: champagne, grip: rubber, top_dials: knurled, power_button: knurled,
    lens_mount: silver, lens_sleeve: rubber, lens_inner: knurled, lens_glass: reflection,
    flash_lens: flash, lcd_screen: glass, led_bulb: led,
  };
  const { group, parts } = buildGlbGroup(digicam, (name) => finishes[name], resources);
  group.name = 'Champagne digicam';
  const { power_button: power, lens_sleeve: sleeve, lens_inner: lens, lens_glass: optic } = parts;
  const powerBounds = new THREE.Box3().setFromObject(power);
  const powerAnchor = new THREE.Object3D();
  powerBounds.getCenter(powerAnchor.position);
  powerAnchor.position.y = powerBounds.max.y;
  power.worldToLocal(powerAnchor.position);
  power.add(powerAnchor);
  const powerHome = power.position.y;
  const sleeveHome = sleeve.position.z;
  const lensHome = lens.position.z;
  const opticHome = optic.position.z;

  let heroTarget = 0;
  let heroRatio = 0;
  let clickAge = Infinity;
  let firstAttempt = false;

  function update(dt, time, pointer, reducedMotion) {
    heroRatio = dt === 0 ? heroTarget : damp(heroRatio, heroTarget, 6, dt);
    const ratio = smoothstep(0, 1, heroRatio);
    clickAge += dt;
    const press = smoothstep(0, 0.045, clickAge) * (1 - smoothstep(0.12, 0.20, clickAge));
    const extend = firstAttempt ? smoothstep(0.05, 0.18, clickAge) * (1 - smoothstep(0.28, 0.57, clickAge)) : 0;
    const stutter = reducedMotion || clickAge > 0.6 ? 0 : Math.sin(clickAge * 104) * extend * 0.006;
    const shudder = !firstAttempt && !reducedMotion && clickAge < 0.25
      ? Math.sin(clickAge * 91) * (1 - clickAge / 0.25) * 0.012 : 0;
    power.position.y = powerHome - 0.006 * press;
    sleeve.position.z = sleeveHome + extend * 0.016;
    const telescope = extend * 0.030 + stutter;
    lens.position.z = lensHome + telescope;
    optic.position.z = opticHome + telescope;
    led.userData.uniforms.u_emissiveIntensity.value = firstAttempt && clickAge < 0.18 ? 3.2 : 0;
    const pointerX = reducedMotion ? 0 : pointer?.nx ?? 0;
    const pointerY = reducedMotion ? 0 : pointer?.ny ?? 0;
    // Raise the camera above the drawer rim before moving across it.
    group.position.lerpVectors(rest, hero, smoothstep(0.16, 1, ratio));
    group.position.y = rest.y + (hero.y - rest.y) * ratio + 0.15 * Math.sin(Math.PI * ratio);
    group.scale.setScalar(1 + 0.32 * ratio);
    group.rotation.set(ratio * (-0.12 + pointerY * 0.09), -0.06 + ratio * (0.12 + pointerX * 0.15), shudder);
  }

  update(0, 0);
  return {
    group,
    setHeroRatio(ratio) { heroTarget = clamp(ratio); },
    triggerClick(attempt) {
      firstAttempt = attempt === 1;
      clickAge = 0;
      update(0.000001, 0);
    },
    getPowerButtonWorldPos(outVec) { return powerAnchor.getWorldPosition(outVec); },
    reset() {
      heroTarget = 0;
      clickAge = Infinity;
      firstAttempt = false;
      update(0, 0);
    },
    update,
    dispose() {
      group.removeFromParent();
      for (const resource of resources) resource.dispose();
    },
  };
}
