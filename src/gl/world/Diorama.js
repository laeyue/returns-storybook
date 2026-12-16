import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp, damp, lerp, smoothstep } from '../../core/math.js';
import { createStorybookMaterial } from '../shaders.js';
import { createCameraProp } from './CameraProp.js';
import { createTextureLibrary } from './textures.js';
import { buildGlbGroup } from './glb.js';
import smartphoneModel from '../../assets/models/smartphone.glb';
import laptopModel from '../../assets/models/laptop.glb';
import collegeBooksModel from '../../assets/models/college_books.glb';
import headphonesModel from '../../assets/models/headphones.glb';
import chairModel from '../../assets/models/chair.glb';
import deskLamp from '../../assets/models/desk_lamp.glb';
import deskProps from '../../assets/models/desk_props.glb';
import voxelIsland from '../../assets/models/voxel_island.glb';
import cocoaMug from '../../assets/models/cocoa_mug.glb';
import paperLantern from '../../assets/models/paper_lantern.glb';
import christmasTree from '../../assets/models/christmas_tree.glb';
import portraitFrame from '../../assets/models/portrait_frame.glb';
import dormFurniture from '../../assets/models/dorm_desk_bed.glb';
import wallDecor from '../../assets/models/wall_decor.glb';
import windowCasing from '../../assets/models/window_casing.glb';

const WARM_LIGHT = new THREE.Color('#ffc078');
const COLD_LIGHT = new THREE.Color('#648ace');
const SAGE_LIGHT = new THREE.Color('#a7c4a0');
const DENIED = new THREE.Color('#d77757');
const KEEPSAKE_X = [-0.763, -0.382, 0, 0.382, 0.763];
const PHOTO_CENTER_Y = -0.111;
const PHOTO_CENTER_Z = 0.047;
const cableHeight = (x) => 2.28 - 0.12 * (1 - (x / 1.24) ** 2);

const MEMORY_PRINT = /* glsl */ `
  uniform int u_memory;

  float oval(vec2 p, vec2 center, vec2 radius, float softness) {
    return 1.0 - smoothstep(1.0 - softness, 1.0, length((p - center) / radius));
  }

  float printRect(vec2 p, vec2 center, vec2 halfSize, float radius) {
    vec2 q = abs(p - center) - halfSize + radius;
    float edge = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
    return 1.0 - smoothstep(-0.012, 0.007, edge);
  }

  vec3 memoryPrint(vec2 p) {
    vec3 ink;
    if (u_memory == 0) {
      ink = mix(vec3(0.57, 0.37, 0.35), vec3(0.28, 0.24, 0.32), p.y);
      float halo = oval(p, vec2(0.52, 0.67), vec2(0.31, 0.33), 1.0);
      ink = mix(ink, vec3(0.98, 0.65, 0.36), halo * 0.65);
      ink *= mix(0.72, 1.0, smoothstep(0.19, 0.23, p.y));
      ink = mix(ink, vec3(0.27, 0.17, 0.19), printRect(p, vec2(0.51, 0.31), vec2(0.26, 0.115), 0.028));
      ink = mix(ink, vec3(0.76, 0.52, 0.43), oval(p, vec2(0.51, 0.414), vec2(0.26, 0.047), 0.23));
      ink = mix(ink, vec3(0.85, 0.68, 0.49), printRect(p, vec2(0.52, 0.51), vec2(0.018, 0.092), 0.006));
      ink = mix(ink, vec3(1.0, 0.83, 0.54), oval(p, vec2(0.525, 0.659), vec2(0.037, 0.062), 0.36));
    } else if (u_memory == 1) {
      ink = mix(vec3(0.91, 0.67, 0.39), vec3(0.57, 0.37, 0.41), p.y);
      ink = mix(ink, vec3(0.99, 0.83, 0.57), oval(p, vec2(0.73, 0.60), vec2(0.125), 0.14));
      float ridge = 0.27 + 0.10 * sin(p.x * 5.0 + 1.0) + 0.027 * sin(p.x * 17.0);
      ink = mix(vec3(0.36, 0.35, 0.33), ink, smoothstep(ridge - 0.018, ridge + 0.018, p.y));
      float ground = 0.17 + 0.06 * cos(p.x * 5.0 - 1.0);
      float crowd = 1.0 - smoothstep(ground - 0.012, ground + 0.012, p.y);
      for (int j = 0; j < 4; ++j) {
        float x = 0.24 + 0.157 * float(j);
        float y = 0.42 + 0.045 * sin(float(j) * 2.2);
        crowd = max(crowd, oval(p, vec2(x, y), vec2(0.041, 0.048), 0.25));
        crowd = max(crowd, oval(p, vec2(x, y - 0.14), vec2(0.066, 0.121), 0.19));
      }
      ink = mix(ink, vec3(0.25, 0.23, 0.24), crowd);
    } else if (u_memory == 2) {
      ink = mix(vec3(0.91, 0.59, 0.43), vec3(0.79, 0.49, 0.51), p.y);
      ink = mix(ink, vec3(1.0, 0.87, 0.63), oval(p, vec2(0.59, 0.59), vec2(0.16), 0.11));
      float wave = sin(p.x * 16.0 + p.y * 13.0) * 0.009;
      vec3 sea = mix(vec3(0.25, 0.43, 0.46), vec3(0.58, 0.65, 0.61), p.y * 2.0);
      sea += 0.042 * sin((p.y + wave) * 115.0);
      sea += vec3(0.15, 0.095, 0.035) * oval(p, vec2(0.59, 0.44), vec2(0.25, 0.27), 0.9);
      ink = mix(sea, ink, smoothstep(0.431, 0.45, p.y + wave * 0.3));
    } else if (u_memory == 3) {
      ink = mix(vec3(0.29, 0.33, 0.45), vec3(0.17, 0.20, 0.34), p.y);
      for (int j = 0; j < 11; ++j) {
        float k = float(j);
        vec2 star = vec2(0.08 + 0.84 * fract(k * 0.618 + 0.22), 0.57 + 0.34 * fract(k * 0.437 + 0.12));
        ink = mix(ink, vec3(0.78, 0.79, 0.75), oval(p, star, vec2(0.017), 0.65) * 0.76);
      }
      ink = mix(ink, vec3(0.13, 0.16, 0.24), printRect(p, vec2(0.50, 0.29), vec2(0.33, 0.19), 0.037));
      ink = mix(ink, vec3(0.60, 0.70, 0.56), printRect(p, vec2(0.50, 0.30), vec2(0.29, 0.144), 0.027));
      ink = mix(ink, vec3(0.40, 0.53, 0.49), printRect(p, vec2(0.38, 0.30), vec2(0.134, 0.105), 0.019));
      ink *= mix(0.65, 1.0, smoothstep(0.085, 0.115, p.y));
    } else {
      ink = mix(vec3(0.64, 0.45, 0.46), vec3(0.27, 0.32, 0.47), p.y);
      float moon = oval(p, vec2(0.69, 0.72), vec2(0.126), 0.15)
        * (1.0 - oval(p, vec2(0.738, 0.767), vec2(0.114), 0.17));
      ink = mix(ink, vec3(0.88, 0.83, 0.68), moon);
      for (int j = 0; j < 9; ++j) {
        float k = float(j);
        vec2 light = vec2(0.1 + k * 0.1, 0.19 + 0.11 * fract(k * 0.411));
        ink = mix(ink, vec3(0.93, 0.68, 0.41), oval(p, light, vec2(0.024, 0.016), 0.67));
      }
      float frame = max(printRect(p, vec2(0.45, 0.5), vec2(0.022, 0.50), 0.005),
        printRect(p, vec2(0.5, 0.37), vec2(0.50, 0.026), 0.005));
      frame = max(frame, 1.0 - printRect(p, vec2(0.5), vec2(0.446, 0.445), 0.035));
      ink = mix(ink, vec3(0.22, 0.20, 0.26), frame);
    }
    float falloff = smoothstep(0.20, 0.71, length(p - 0.5));
    return pow(ink * (1.0 - 0.23 * falloff), vec3(2.2));
  }
`;
const STAGE_X = 0.94;
const STAGE_Z = -1.42;
const TAU = Math.PI * 2;

export function createDiorama(scene, envUniforms, touchField, options = {}) {
  const textureLib = createTextureLibrary({
    maxAnisotropy: options.maxAnisotropy,
    onReady: options.onTextureReady,
  });
  const { textures } = textureLib;
  const group = new THREE.Group();
  group.name = 'Christmas Eve dorm and memories';
  scene.add(group);

  const resources = new Set();
  const clock = { value: 0 };
  const pointerUv = { value: new THREE.Vector2() };
  const motion = { value: 1 };
  const touchWeight = { value: touchField?.uniform ? 1 : 0 };
  const touchUniform = touchField?.uniform ?? { value: null };

  function paint(color, options = {}) {
    const material = createStorybookMaterial(envUniforms, { color, specStrength: 0.35, ...options });
    resources.add(material);
    material.userData.baseOpacity = options.opacity ?? 1;
    material.userData.alwaysTransparent = options.transparent ?? false;
    return material;
  }

  function mount(parent, bytes, finishes, position = [0, 0, 0], rotation = 0) {
    const { group: sculpt, parts } = buildGlbGroup(bytes, (name, materialName) => {
      const finish = finishes[name];
      return typeof finish === 'function' ? finish(materialName) : finish;
    }, resources);
    sculpt.position.fromArray(position);
    sculpt.rotation.y = rotation;
    parent.add(sculpt);
    return parts;
  }

  function surfaceY(part, x, z) {
    part.updateWorldMatrix(true, true);
    const probe = new THREE.Raycaster(new THREE.Vector3(x, 3, z), new THREE.Vector3(0, -1, 0));
    const [hit] = probe.intersectObject(part, true);
    if (!hit) throw new Error('No supporting surface on ' + part.name);
    return hit.point.y;
  }

  function mesh(parent, geometry, material, x, y, z) {
    resources.add(geometry);
    const object = new THREE.Mesh(geometry, material);
    object.position.set(x, y, z);
    parent.add(object);
    return object;
  }

  function box(parent, material, x, y, z, w, h, d, radius = 0.023) {
    return mesh(parent, new RoundedBoxGeometry(w, h, d, 2, radius), material, x, y, z);
  }

  function cylinder(parent, material, x, y, z, top, bottom, height, sides = 32) {
    return mesh(parent, new THREE.CylinderGeometry(top, bottom, height, sides), material, x, y, z);
  }

  function bulb(parent, material, x, y, z, radius) {
    return mesh(parent, new THREE.SphereGeometry(radius, 15, 10), material, x, y, z);
  }

  function tube(parent, material, points, radius, segments = 32) {
    const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
    return mesh(parent, new THREE.TubeGeometry(curve, segments, radius, 7), material, 0, 0, 0);
  }

  function makeGroup(parent, x = 0, y = 0, z = 0) {
    const child = new THREE.Group();
    child.position.set(x, y, z);
    parent.add(child);
    return child;
  }

  function setOpacity(material, ratio) {
    const transparent = material.userData.alwaysTransparent || ratio < 0.997;
    material.userData.uniforms.u_opacity.value = material.userData.baseOpacity * ratio;
    material.transparent = transparent;
    material.depthWrite = !transparent;
  }

  function uniformsOf(material) {
    return material.userData.uniforms;
  }

  function animateVertex(material, deform) {
    Object.assign(material.uniforms, { u_worldClock: clock, u_pointerNdc: pointerUv,
      u_motion: motion, u_touchWeight: touchWeight, u_touchTexture: touchUniform });
    material.vertexShader = `
      uniform float u_worldClock, u_motion, u_touchWeight;
      uniform vec2 u_pointerNdc;
      uniform sampler2D u_touchTexture;
    ${material.vertexShader.replace('vec4 local = vec4(position, 1.0);', `
      vec4 local = vec4(position, 1.0);
      vec2 fieldUv = (modelMatrix * local).xz / 9.0 + 0.5;
      vec3 touch = texture2D(u_touchTexture, fieldUv).rgb;
      float pressure = touch.b * u_touchWeight;
      ${deform}
    `)}`;
  }

  const wood = { map: textures.woodPlanks, bumpFromMap: true, bumpScale: 0.016 };
  const fabric = { map: textures.cozyFabric, bumpFromMap: true, bumpScale: 0.012 };
  const linen = { map: textures.linen, bumpMap: textures.linenBump, bumpScale: 0.013 };
  const plaster = { map: textures.plaster, bumpMap: textures.plasterBump, bumpScale: 0.025 };
  const kraft = { map: textures.kraftPaper, bumpMap: textures.kraftBump, bumpScale: 0.014 };
  const stoneware = { map: textures.ceramicClay, bumpFromMap: true, bumpScale: 0.012, glazeStrength: 0.29 };
  const brass = { map: textures.brushedBrass, bumpMap: textures.brushedBrassBump, bumpScale: 0.008, glazeStrength: 0.45 };
  const leather = { map: textures.pebbledLeather, bumpMap: textures.pebbledLeatherBump, bumpScale: 0.008, glazeStrength: 0.18 };
  const needles = { map: textures.pineFoliage, bumpFromMap: true, bumpScale: 0.022, uvRepeat: [3, 1.5] };
  const aluminum = { map: textures.brushedChampagne, bumpMap: textures.brushedMetalBump,
    bumpScale: 0.004, glazeStrength: 0.42, specStrength: 0.84 };
  const haloMap = textures.radialSoft;
  const haloPaint = paint('#d59655', { emissive: '#d08b45', emissiveIntensity: 0.53,
    map: haloMap, opacity: 0.65, transparent: true });
  const shadowPaint = paint('#211a26', { map: textures.radialSoft, opacity: 0.64, specStrength: 0, transparent: true });

  function shadow(x, y, z, w, d, material = shadowPaint, parent = group) {
    const quad = mesh(parent, new THREE.PlaneGeometry(w, d), material, x, y, z);
    quad.rotation.x = -Math.PI / 2;
    return quad;
  }

  shadow(0, 0.02, -0.2, 12.6, 10.3, paint('#413642', { map: textures.radialFloor, transparent: true }));
  shadow(0, 0.025, -0.27, 4.9, 3.6);
  const base = paint('#62545d', { ...plaster, uvRepeat: [3, 2] });
  const timber = paint('#d4ae8e', { ...wood, uvRepeat: [1.4, 0.65], bounceColor: '#ae7056', bounceStrength: 0.3 });
  const darkWood = paint('#98796e', { ...wood, uvRepeat: [0.75, 0.52], uvOffset: [0.19, 0.41] });
  const mattress = paint('#e3d3c3', { ...linen, uvRepeat: [2.9, 3.1] });
  const pillow = paint('#e5d2bf', { ...linen, uvRepeat: [1.8, 0.95], uvOffset: [0.13, 0.23] });
  const bronze = paint('#b39776', { ...brass, specStrength: 0.95 });
  const dark = paint('#3b323e', leather);
  const mutedPlaid = paint('#b49a97', { ...fabric, uvRepeat: [2.4, 1.5] });
  const quilt = paint('#7c8d9c', { ...fabric, uvRepeat: [1.6, 1.3] });
  const seam = paint('#bcacb8', { ...linen, uvRepeat: [2, 0.65] });

  const room = makeGroup(group);
  box(room, base, 0, -0.064, -0.56, 4.3, 0.17, 3.42, 0.085);
  box(room, darkWood, 0, 0.023, -0.56, 4.27, 0.054, 3.41, 0.025);
  for (let i = 0; i < 9; i++) {
    const plank = paint(i % 2 ? '#c4a48e' : '#d4af91', {
      ...wood, uvRepeat: [1.45 + (i % 3) * 0.12, 0.095],
      uvOffset: [(i * 0.381966) % 1, ((i * 3) % 8) / 8 + 0.015],
    });
    const geometry = new RoundedBoxGeometry(0.453, 0.026, 3.32, 2, 0.011);
    const uv = geometry.attributes.uv;
    // The photo's grain runs along U. Align it with the long axis of each board.
    for (let vertex = 0; vertex < uv.count; vertex++) {
      uv.setXY(vertex, uv.getY(vertex), uv.getX(vertex));
    }
    mesh(room, geometry, plank, (i - 4) * 0.466, 0.048, -0.565);
  }
  shadow(-1.15, 0.065, -1.10, 2.14, 2.03);
  shadow(0.90, 0.066, -1.45, 2.18, 1.25);
  box(room, mutedPlaid, -0.18, 0.071, 0.34, 2.06, 0.019, 1.12, 0.009);
  for (let i = 0; i < 9; i++) {
    box(room, seam, -1.09 + i * 0.228, 0.077, 0.34, 0.019, 0.012, 1.11, 0.004);
  }
  const furniture = mount(room, dormFurniture, {
    desk_top: timber, desk_legs: darkWood, desk_drawer_box: darkWood, desk_drawer_tray: timber,
    desk_handle: bronze, bed_frame: darkWood, bed_mattress: mattress, bed_quilt: quilt, bed_pillow: pillow, nightstand: darkWood,
  });
  mount(room, chairModel, {
    chair_wood: darkWood, sweater: paint('#89978a', { ...fabric, uvRepeat: [2.4, 1.5] }),
  }, [0.34, 0.061, -0.56], 2.68);
  mount(room, deskProps, {
    carton_body: paint('#ddba89', kraft), carton_interior: paint('#694632', kraft),
    chopsticks: timber, desk_mug: paint('#7e9886', { ...stoneware, glazeStrength: 0.42 }),
  }, [1.66, 0.72, -1.45], -1.5);

  const pane = paint('#b5c0e2', {
    map: textures.frostedGlass, bumpMap: textures.frostedGlassBump, bumpScale: 0.006,
    emissive: '#657da9', emissiveIntensity: 0.58, emissiveFromMap: true, glazeStrength: 0.22,
    uvRepeat: [1.8, 1],
  });
  const window = makeGroup(room, 0, 0, -2.14);
  mount(window, windowCasing, {
    wall_back: paint('#9f908f', { ...plaster, uvRepeat: [2.4, 1.1] }),
    wall_left: paint('#9a8b8c', { ...plaster, uvRepeat: [2.2, 1.1] }), wall_shelf: timber,
    window_frame: paint('#ddd0c4', { ...plaster, uvRepeat: [1.4, 0.8] }),
    window_sill: timber, curtain_rod: bronze,
  });
  box(window, pane, 0, 1.52, -0.02, 2.30, 1.34, 0.018, 0.005);

  const curtain = paint('#c2b1b9', { ...linen, uvRepeat: [1.2, 2.6], opacity: 0.58, transparent: true, doubleSide: true });
  animateVertex(curtain, `
    float hanging = 1.0 - uv.y;
    float pleat = sin(uv.x * 44.0 + modelMatrix[3].x * 6.0);
    local.z += (0.052 * pleat + u_motion * (sin(u_worldClock * 1.55 + uv.x * 5.0) * 0.062
      + pressure * 0.2 + u_pointerNdc.x * 0.014)) * hanging;
    local.x += u_motion * hanging * hanging * sin(u_worldClock * 1.1 + uv.x * 8.0) * 0.046;
  `);
  for (const x of [-1.07, 1.07]) {
    const drape = mesh(window, new THREE.PlaneGeometry(0.57, 1.46, 24, 16), curtain, x, 1.60, 0.183);
    drape.renderOrder = 2;
  }

  const fairy = [];
  const cable = [];
  for (let i = 0; i < 14; i++) {
    const x = lerp(-1.24, 1.24, i / 13);
    const y = cableHeight(x);
    cable.push([x, y, 0.27]);
    cylinder(window, dark, x, y - 0.019, 0.28, 0.025, 0.023, 0.028, 12);
    const glow = paint('#514536', { emissive: WARM_LIGHT, emissiveIntensity: 2.5 });
    bulb(window, glow, x, y - 0.043, 0.281, 0.019);
    fairy.push(glow);
  }
  tube(window, dark, cable, 0.009, 52);

  const lampGlow = paint('#d6a97e', { ...linen, emissive: '#ffc27f', emissiveIntensity: 1.05, emissiveFromMap: true,
    opacity: 0.93, transparent: true, doubleSide: true });
  const lampBulb = paint('#f4d6a9', { emissive: '#ffc078', emissiveIntensity: 1.35 });
  const lamp = mount(room, deskLamp, {
    lamp_base: bronze, lamp_stem: darkWood, lamp_shade: lampGlow, lamp_bulb: lampBulb, lamp_chain: bronze,
  }, [-0.47, 0.680, -1.71]);
  const lampAnchor = makeGroup(lamp.lamp_chain, 0.034, 0.198, 0.023);

  function display(color, intensity, declarations, emission) {
    const material = paint(color, { map: textures.opticalGlass, glazeStrength: 0.24,
      emissiveIntensity: intensity });
    Object.assign(material.uniforms, {
      u_worldClock: clock, u_screenMin: { value: new THREE.Vector2() },
      u_screenSize: { value: new THREE.Vector2() },
    });
    material.vertexShader = 'varying vec3 v_screenLocal;\n' +
      material.vertexShader.replace('v_localY = position.y;', 'v_localY = position.y; v_screenLocal = position;');
    material.fragmentShader = `
      varying vec3 v_screenLocal;
      uniform vec2 u_screenMin, u_screenSize;
      uniform float u_worldClock;
      ${declarations}
      float displayRect(vec2 p, vec2 low, vec2 high) {
        vec2 ramp = smoothstep(low, low + vec2(0.012), p) *
          (1.0 - smoothstep(high - vec2(0.012), high, p));
        return ramp.x * ramp.y;
      }
      ${material.fragmentShader.replace('col += u_emissive * u_emissiveIntensity;', emission)}
    `;
    return material;
  }

  function mapDisplay(part, material, axis, horizontal = 'x') {
    const bounds = new THREE.Box3();
    // The print and display coordinates are independent of the sculpt UV charts.
    for (const mesh of part.children) {
      if (mesh.material !== material) continue;
      mesh.geometry.computeBoundingBox();
      bounds.union(mesh.geometry.boundingBox);
    }
    material.uniforms.u_screenMin.value.set(bounds.min[horizontal], bounds.min[axis]);
    material.uniforms.u_screenSize.value.set(bounds.max[horizontal] - bounds.min[horizontal],
      bounds.max[axis] - bounds.min[axis]);
  }

  function print(artwork) {
    const material = paint('#ffffff', { ...kraft, specStrength: 0.05, glazeStrength: 0 });
    Object.assign(material.uniforms, {
      u_screenMin: { value: new THREE.Vector2() },
      u_screenSize: { value: new THREE.Vector2() },
    });
    material.vertexShader = 'varying vec2 v_printLocal;\n' +
      material.vertexShader.replace('v_localY = position.y;', 'v_localY = position.y; v_printLocal = position.zy;');
    material.fragmentShader = `
      varying vec2 v_printLocal;
      uniform vec2 u_screenMin, u_screenSize;
      float edge(float distance) {
        float width = max(fwidth(distance), 0.001);
        return smoothstep(-width, width, distance);
      }
      ${material.fragmentShader.replace('vec3 albedo = paint.rgb;', `
        vec2 p = (v_printLocal - u_screenMin) / u_screenSize;
        vec3 cream = vec3(0.86, 0.73, 0.55);
        ${artwork}
        vec2 margin = min(p, 1.0 - p);
        float ink = edge(min(margin.x - 0.063, margin.y - 0.055));
        vec3 albedo = paint.rgb * mix(cream, art, ink);
      `)}
    `;
    return material;
  }

  const twilight = print(`
    vec3 art = mix(vec3(0.51, 0.29, 0.31), vec3(0.12, 0.12, 0.23), smoothstep(0.23, 0.86, p.y));
    vec2 moon = (p - vec2(0.64, 0.72)) * vec2(0.66, 1.0);
    float crescent = edge(0.076 - length(moon)) * edge(length(moon - vec2(-0.038, 0.025)) - 0.069);
    art = mix(art, cream, crescent);
    float archX = (p.x - 0.38) / 0.22;
    float arch = 0.30 + 0.20 * sqrt(max(0.0, 1.0 - archX * archX));
    art = mix(art, vec3(0.31, 0.23, 0.34), edge(arch - p.y) * edge(0.22 - abs(p.x - 0.38)));
    art = mix(art, vec3(0.71, 0.50, 0.38), edge(0.302 + 0.035 * sin(p.x * 5.1) - p.y));
    art = mix(art, vec3(0.22, 0.22, 0.31), edge(0.22 + 0.06 * sin(p.x * 6.0 + 0.9) - p.y));
  `);
  const landscape = print(`
    vec3 art = mix(vec3(0.74, 0.43, 0.32), vec3(0.55, 0.28, 0.23), p.y);
    vec2 sun = (p - vec2(0.31, 0.69)) * vec2(1.6, 1.0);
    art = mix(art, cream, edge(0.12 - length(sun)));
    art = mix(art, vec3(0.50, 0.55, 0.45), edge(0.51 + 0.09 * sin(p.x * 7.0 + 0.5) - p.y));
    art = mix(art, vec3(0.32, 0.45, 0.40), edge(0.35 + 0.10 * sin(p.x * 6.3 + 2.7) - p.y));
    art = mix(art, vec3(0.19, 0.33, 0.31), edge(0.21 + 0.10 * sin(p.x * 5.9 - 0.6) - p.y));
  `);
  const miniPrint = print(`
    vec3 art = cream;
    float stripe = edge(0.04 - abs(p.y - 0.24)) + edge(0.022 - abs(p.y - 0.35));
    art = mix(art, vec3(0.34, 0.47, 0.38), stripe * edge(0.35 - abs(p.x - 0.5)));
    vec2 disc = (p - vec2(0.51, 0.64)) * vec2(0.85, 1.0);
    art = mix(art, vec3(0.67, 0.36, 0.27), edge(0.19 - length(disc)));
  `);
  const creamPaper = paint('#e9d6b6', kraft);
  const tape = paint('#ccad79', kraft);
  const posterWood = paint('#73564a', wood);
  const notes = {
    'Ivory postcard': creamPaper, 'Brass pin': bronze,
    'Sage memo': paint('#9fa783', kraft), 'Apricot sticky note': paint('#c79073', kraft),
    'Dusty blue ticket': paint('#8794a4', kraft),
  };
  const shelfBooks = {
    'Sage cover': paint('#829375', fabric), 'Cream pages': creamPaper,
    'Terracotta cover': paint('#a86c58', fabric), 'Navy cover': paint('#505d74', fabric),
  };
  const soil = paint('#554035', kraft);
  const leaves = paint('#6f8e68', needles);
  const decor = mount(room, wallDecor, {
    poster_tall_frame: posterWood, poster_wide_frame: posterWood, pinboard_frame: posterWood,
    poster_tall_art: twilight, poster_wide_art: landscape,
    mini_poster: (name) => ({ 'Warm mini poster': miniPrint, 'Masking tape': tape })[name],
    pinboard_cork: paint('#b48863', kraft), pinboard_notes: (name) => notes[name],
    shelf_books: (name) => shelfBooks[name], shelf_planter: paint('#d8cab6', stoneware),
    shelf_foliage: (name) => name === 'Potting soil' ? soil : leaves,
  });
  mapDisplay(decor.poster_tall_art, twilight, 'y', 'z');
  mapDisplay(decor.poster_wide_art, landscape, 'y', 'z');
  mapDisplay(decor.mini_poster, miniPrint, 'y', 'z');

  const phoneX = -1.36, phoneZ = -0.68;
  const phoneBaseY = surfaceY(furniture.bed_quilt, phoneX, phoneZ);
  const phoneRotation = 0.34;
  const smartphone = makeGroup(room, phoneX, phoneBaseY, phoneZ);
  smartphone.rotation.y = phoneRotation;
  const phoneMode = { value: 0 };
  const ringPulse = { value: 0 };
  const screen = display('#22283b', 0.9, 'uniform float u_phoneMode, u_ringPulse;', `
    vec2 p = (v_screenLocal.xz - u_screenMin) / u_screenSize;
    float scroll = fract(p.y + 0.17 * u_worldClock);
    float post = displayRect(vec2(p.x, fract(scroll * 3.0)), vec2(0.12, 0.12), vec2(0.88, 0.59));
    float line = displayRect(vec2(p.x, fract(scroll * 21.0)), vec2(0.15, 0.65), vec2(0.76, 0.91));
    vec3 feed = vec3(0.10, 0.23, 0.42) * (0.25 + post * 0.95 + line * 0.40);

    float card = displayRect(p, vec2(0.09, 0.19), vec2(0.91, 0.79));
    float header = displayRect(p, vec2(0.19, 0.29), vec2(0.71, 0.34));
    float copy = displayRect(vec2(p.x, fract(p.y * 19.0)), vec2(0.19, 0.45), vec2(0.8, 0.69));
    copy *= step(0.51, p.y) * step(p.y, 0.66);
    float button = displayRect(p, vec2(0.27, 0.69), vec2(0.74, 0.74));
    vec3 ad = vec3(0.16, 0.073, 0.026) + vec3(0.92, 0.67, 0.40) * card *
      (0.93 + 0.07 * sin(u_worldClock * 3.0) - 0.49 * header - 0.34 * copy - 0.32 * button);

    vec2 q = (p - vec2(0.50, 0.43)) * vec2(1.0, 1.9);
    float radius = length(q);
    float halo = 1.0 - smoothstep(0.015, 0.043,
      abs(radius - (0.24 + 0.025 * sin(u_worldClock * 6.0) + 0.048 * u_ringPulse)));
    float trace = 1.0 - smoothstep(0.014, 0.032,
      abs(q.y - 0.075 * sin(q.x * 50.0 - u_worldClock * 7.0) * (1.0 - abs(q.x) * 3.3)));
    trace *= 1.0 - smoothstep(0.13, 0.19, abs(q.x));
    float dots = 1.0 - smoothstep(0.037, 0.055,
      length(vec2(fract((p.x - 0.05) * 4.0) - 0.5, (p.y - 0.80) * 7.6)));
    dots *= step(0.15, p.x) * step(p.x, 0.90);
    float timer = displayRect(p, vec2(0.36, 0.64), vec2(0.64, 0.665));
    vec3 call = vec3(0.085, 0.13, 0.09) + vec3(0.68, 0.72, 0.39) *
      (halo * (0.65 + 0.35 * u_ringPulse) + trace * 0.83 + dots * 0.49 + timer * 0.40);
    vec3 light = mix(feed, ad, min(u_phoneMode, 1.0));
    col += mix(light, call, max(u_phoneMode - 1.0, 0.0)) * u_emissiveIntensity;
  `);
  Object.assign(screen.uniforms, { u_phoneMode: phoneMode, u_ringPulse: ringPulse });
  const phoneEdge = paint('#d4c4b4', aluminum);
  const phoneParts = mount(smartphone, smartphoneModel, {
    phone_body: paint('#434958', leather), phone_buttons: phoneEdge, phone_frame_rim: phoneEdge,
    phone_bezel_detail: paint('#31343c', { ...aluminum, glazeStrength: 0.23 }), phone_screen: screen,
  });
  mapDisplay(phoneParts.phone_screen, screen, 'z');
  const dialAnchor = makeGroup(smartphone, 0, 0.042, 0);

  const laptopScreen = display('#2a3042', 0.42, '', `
    vec2 p = (v_screenLocal.xy - u_screenMin) / u_screenSize;
    float sheet = displayRect(p, vec2(0.18, 0.09), vec2(0.94, 0.83));
    float header = displayRect(p, vec2(0.06, 0.85), vec2(0.94, 0.94));
    vec2 row = vec2(p.x, fract(p.y * 18.0));
    float lines = displayRect(row, vec2(0.25, 0.33), vec2(0.87 - 0.28 * fract(floor(p.y * 18.0) * 0.618), 0.56));
    col += u_emissiveIntensity * (vec3(0.12, 0.19, 0.31) +
      sheet * vec3(0.53, 0.47, 0.37) * (1.0 - 0.67 * lines) + header * vec3(0.16, 0.26, 0.29));
  `);
  const laptopMetal = paint('#bac2ca', aluminum);
  const laptopCharcoal = paint('#44454c', { ...leather, glazeStrength: 0.08 });
  const laptop = mount(room, laptopModel, {
    laptop_base: laptopMetal, laptop_lid: laptopMetal, laptop_keys: laptopCharcoal,
    laptop_hinge: laptopCharcoal, laptop_screen: laptopScreen,
  }, [0.20, 0.72, -1.56], 0.32);
  mapDisplay(laptop.laptop_screen, laptopScreen, 'y');

  const notebookPaper = paint('#ead9b7', kraft);
  const notebookSage = paint('#acb280', fabric);
  const wire = paint('#c6bdac', aluminum);
  const marker = paint('#e2a540', { ...leather, glazeStrength: 0.30 });
  const stationery = {
    'Ochre pencil': paint('#e1ae55', wood), 'Brick pencil': paint('#b8644d', wood),
    'Ink blue fineliner': paint('#526d94', leather), 'Maple ruler': paint('#cfaa77', wood),
  };
  mount(room, collegeBooksModel, {
    book_bottom_cover: paint('#536e90', linen), book_top_cover: paint('#a25952', linen),
    book_pages: notebookPaper, notebook_cover: (name) => name === 'Notebook paper' ? notebookPaper : notebookSage,
    notebook_spiral: (name) => name === 'Marigold marker' ? marker : wire,
    pen_cup: paint('#d0b28e', stoneware), stationery_tools: (name) => stationery[name],
  }, [1.60, 0.72, -1.18], -0.28);

  mount(room, headphonesModel, {
    hp_headband: paint('#78869a', leather), hp_cups: paint('#bec0ba', stoneware),
    hp_yokes: wire, hp_cushions: paint('#4f5059', leather),
  }, [0.44, 0.72, -1.16], -0.35);

  const slat = new RoundedBoxGeometry(0.027, 0.070, 0.010, 2, 0.003);
  const slatVertices = slat.attributes.position;
  for (let i = 0; i < slatVertices.count; i++) {
    const along = slatVertices.getY(i) / 0.070 + 0.5;
    slatVertices.setX(i, slatVertices.getX(i) * lerp(0.63, 1, along));
    slatVertices.setZ(i, slatVertices.getZ(i) + 0.013 * Math.max(0, 1 - 2 * along));
  }
  slat.computeVertexNormals();
  const keepsakes = KEEPSAKE_X.map((x, index) => {
    const y = cableHeight(x);
    const z = 0.272;
    const pin = makeGroup(window, x, y, z);
    pin.name = `Clothespin ${index + 1}`;
    // The upper jaws reach the wire and the lower jaws hold the card ahead of the bulbs.
    mesh(pin, slat, timber, 0, 0.003, 0.005).rotation.x = -0.92;
    mesh(pin, slat, timber, 0, 0.004, 0.025).rotation.x = -0.85;
    cylinder(pin, bronze, 0, 0.008, 0.014, 0.008, 0.008, 0.030, 12).rotation.z = Math.PI / 2;

    const holder = makeGroup(window, x, y, z);
    holder.name = `Polaroid ${index + 1}`;
    const card = paint('#f0e4d2', { ...kraft, specStrength: 0.06 });
    const film = paint('#ffffff', { map: textures.filmGrain, specStrength: 0.02 });
    film.uniforms.u_memory = { value: index };
    film.fragmentShader = MEMORY_PRINT + film.fragmentShader.replace('vec3 albedo = paint.rgb;', `
      vec3 albedo = memoryPrint(v_uv) * mix(0.76, 1.07, storybookLuminance(paint.rgb));
      paint.a *= printRect(v_uv, vec2(0.5), vec2(0.5), 0.035);
    `);
    // The print stays transparent at its rounded corners, including at full opacity.
    film.userData.alwaysTransparent = true;
    box(holder, card, 0, PHOTO_CENTER_Y, PHOTO_CENTER_Z, 0.184, 0.222, 0.008, 0.004);
    mesh(holder, new THREE.PlaneGeometry(0.156, 0.158), film, 0, PHOTO_CENTER_Y + 0.017, PHOTO_CENTER_Z + 0.0046);
    return { holder, materials: [card, film], x, y, z, age: Infinity };
  });

  const vignettes = {};
  function vignette(name, height = 0.72) {
    const object = makeGroup(group, STAGE_X, height, STAGE_Z);
    const entry = { object, height, amount: 0, materials: [] };
    vignettes[name] = entry;
    return entry;
  }

  const rings = Array.from({ length: 3 }, () => {
    const mat = paint('#c0876a', { emissive: '#eab680', emissiveIntensity: 1.05, transparent: true, opacity: 0.67 });
    const ring = mesh(group, new THREE.TorusGeometry(1, 0.012, 8, 80), mat, phoneX, phoneBaseY + 0.03, phoneZ);
    ring.rotation.x = Math.PI / 2;
    ring.visible = false;
    return ring;
  });

  const island = vignette('exchange1', 0.78);
  const voxel = { bumpFromMap: true, bumpScale: 0.009 };
  mount(island.object, voxelIsland, {
    island_stone: paint('#7b8798', stoneware),
    island_dirt: paint('#ae795c', { ...voxel, map: textures.voxelClay }),
    island_grass: paint('#a0b775', { ...voxel, map: textures.voxelGrass }),
    island_wood: paint('#d4ae8e', wood),
    island_foliage: paint('#679061', needles),
    island_lanterns: paint('#edb874', {
      ...voxel, map: textures.voxelLantern, emissive: '#ffc478', emissiveIntensity: 1.8, emissiveFromMap: true,
    }),
  });

  const scent = vignette('exchange2');
  const cocoa = paint('#4b271c', { ...stoneware, glazeStrength: 0.38 });
  const marshmallow = paint('#fcf1da', { ...linen, specStrength: 0.12 });
  mount(scent.object, cocoaMug, {
    mug_coaster: paint('#72564a', wood),
    mug_body: paint('#e5d3bc', { ...stoneware, glazeStrength: 0.32 }),
    mug_rim: paint('#4e7a6d', { ...stoneware, glazeStrength: 0.42 }),
    mug_cocoa: (name) => name === 'Vanilla marshmallows' ? marshmallow : cocoa,
    mug_spoon: paint('#a76b4a', wood),
  });
  for (let i = 0; i < 5; i++) {
    const ribbon = paint('#d89b6b', { emissive: '#e29855', emissiveIntensity: 0.75,
      transparent: true, opacity: 0.43, doubleSide: true });
    ribbon.uniforms.u_ribbonPhase = { value: i * TAU / 5 };
    animateVertex(ribbon, `
      float t = uv.y;
      float a = u_ribbonPhase + t * 6.9 + sin(u_worldClock * 1.32 + t * 3.0) * 0.48 * u_motion;
      float r = 0.035 + 0.22 * t;
      local.x = cos(a) * r + position.x * sin(a) + u_motion * (u_pointerNdc.x * 0.10 + pressure * 0.23) * t;
      local.z = sin(a) * r - position.x * cos(a) + u_motion * u_pointerNdc.y * 0.082 * t;
      local.y = t * (0.54 + 0.1 * sin(u_ribbonPhase)) + 0.035 * sin(a) * t;
    `);
    ribbon.vertexShader = 'uniform float u_ribbonPhase;\n' + ribbon.vertexShader;
    ribbon.fragmentShader = ribbon.fragmentShader.replace('paint.a);',
      'paint.a * sin(v_uv.y * 3.14159) * (1.0 - smoothstep(0.0, 0.5, abs(v_uv.x - 0.5))));');
    const ribbonMesh = mesh(scent.object, new THREE.PlaneGeometry(0.054, 0.65, 5, 34), ribbon, 0, 0.220, 0);
    ribbonMesh.frustumCulled = false;
  }

  const memory = vignette('exchange3');
  mount(memory.object, paperLantern, {
    lantern_frame: paint('#4d3529', wood), lantern_brass: paint('#b39776', brass),
    lantern_paper: paint('#f2c991', { ...linen, emissive: '#ffb662', emissiveIntensity: 0.85,
      doubleSide: true, transparent: true, opacity: 0.94, emissiveFromMap: true }),
  });
  mesh(memory.object, new THREE.PlaneGeometry(0.96, 0.96), haloPaint, 0, 0.26, -0.22);
  const pieces = Array.from({ length: 16 }, (_, i) => {
    const paper = paint(i % 2 ? '#e5bf9b' : '#b89187', { ...kraft, emissive: '#bc7952', emissiveIntensity: 0.38,
      doubleSide: true });
    const piece = mesh(memory.object, new THREE.PlaneGeometry(0.041 + i % 3 * 0.018, 0.071 + i % 4 * 0.011),
      paper, 0, 0, 0);
    return { piece, angle: i * 2.39996, radius: 0.25 + 0.036 * (i % 6), height: 0.18 + i % 7 * 0.059 };
  });

  const christmas = vignette('exchange4');
  const ornament = paint('#bf8a51', { ...brass, emissive: WARM_LIGHT, emissiveIntensity: 1.3 });
  const ornamentCooling = { value: 0 };
  Object.assign(ornament.uniforms, { u_ornamentCooling: ornamentCooling, u_worldClock: clock, u_motion: motion });
  ornament.fragmentShader = `
    uniform float u_ornamentCooling, u_worldClock, u_motion;
    ${ornament.fragmentShader.replace('col += u_emissive * u_emissiveIntensity;', `
      float ruby = step(0.5, fract(v_localY * 5.25 + 0.20));
      vec3 warm = u_emissive * mix(vec3(1.0), vec3(0.9, 0.28, 0.24), ruby);
      vec3 tint = mix(warm, vec3(0.39, 0.55, 0.35), u_ornamentCooling);
      float twinkle = 1.0 + 0.17 * u_motion * sin(u_worldClock * 3.1 + v_localY * 33.0);
      col += tint * u_emissiveIntensity * twinkle * (1.0 - u_ornamentCooling * 0.76);
    `)}
  `;
  mount(christmas.object, christmasTree, {
    tree_pot: paint('#b8634a', { ...stoneware, glazeStrength: 0.3 }), tree_trunk: paint('#94715a', wood),
    tree_foliage_a: paint('#527662', needles), tree_foliage_b: paint('#6e9377', needles),
    tree_star: paint('#e1ba6c', { ...brass, emissive: '#ffd275', emissiveIntensity: 1.15 }),
    tree_ornaments: ornament,
    gift_a_box: paint('#bf766a', { map: textures.giftWrapA, bumpFromMap: true, bumpScale: 0.012 }),
    gift_a_ribbon: paint('#dfb576', brass),
    gift_b_box: paint('#b0c3a7', { map: textures.giftWrapB, bumpFromMap: true, bumpScale: 0.012 }),
    gift_b_ribbon: paint('#bd805d', linen),
  });
  const voices = Array.from({ length: 4 }, (_, i) => {
    const mat = paint('#343d39', { emissive: SAGE_LIGHT, emissiveIntensity: 0, transparent: true });
    const orb = bulb(group, mat, STAGE_X + (i - 1.5) * 0.265, 1.28, STAGE_Z + 0.05, 0.052);
    const glow = paint('#232b26', { map: haloMap, emissive: SAGE_LIGHT, emissiveIntensity: 0, transparent: true });
    const veil = mesh(orb, new THREE.PlaneGeometry(0.28, 0.28), glow, 0, 0, 0);
    orb.visible = false;
    return { orb, mat, glow, veil };
  });

  const final = vignette('exchange5');
  const portraitWood = paint('#695147', wood);
  mount(final.object, portraitFrame, {
    frame_wood: portraitWood, frame_easel: portraitWood, frame_brass: paint('#b39776', brass),
    frame_mat: paint('#efe3d3', kraft),
    frame_photo: paint('#a68ca2', { map: textures.filmGrain, emissive: '#b295b0', emissiveIntensity: 0.22 }),
  });

  for (const entry of Object.values(vignettes)) {
    const materials = new Set();
    entry.object.traverse((object) => { if (object.isMesh) materials.add(object.material); });
    entry.materials = [...materials];
    entry.object.visible = false;
  }

  const drawerCenter = new THREE.Vector3(1.50, surfaceY(furniture.desk_drawer_tray, 1.50, -0.84), -0.84);
  const cameraProp = createCameraProp(envUniforms, textureLib, drawerCenter);
  group.add(cameraProp.group);
  const scratch = new THREE.Vector3();
  let motif, tradedCount, armed, callActive, callEnded, lightsOut, ringStarted, denialAge, voiceAge;
  let memoryMode, slip, roomLight, warmth, localTimeScale;

  function setMotif(nextMotif, count = tradedCount) {
    if (motif !== nextMotif) {
      if (nextMotif !== 'exchange5') armed = false;
      if (nextMotif !== 'exchange3') memoryMode = 'normal';
    }
    motif = nextMotif;
    tradedCount = Math.max(tradedCount, clamp(count, 0, 5));
    cameraProp.setHeroRatio(motif === 'ending' ? 1 : 0);
  }

  function onTradeApproved(count, isFinal = count === 5, onBurst) {
    if (count < 1 || count > keepsakes.length) return;
    tradedCount = Math.max(tradedCount, count);
    const keepsake = keepsakes[count - 1];
    keepsake.age = 0;
    if (count === 4) voiceAge = 0;
    if (isFinal) armed = true;
    if (typeof onBurst === 'function') {
      scratch.set(0, PHOTO_CENTER_Y, PHOTO_CENTER_Z + 0.0046);
      onBurst(keepsake.holder.localToWorld(scratch), '#ffc079');
    }
  }

  function getAnchorWorldPosition(anchorId, outVec) {
    switch (anchorId) {
      case 'dial-phone': return dialAnchor.getWorldPosition(outVec);
      case 'press-camera': return cameraProp.getPowerButtonWorldPos(outVec);
      case 'flip-lamp': return lampAnchor.getWorldPosition(outVec);
      default: return null;
    }
  }

  function update(dt, time, pointer, reducedMotion) {
    const lite = reducedMotion ? 0.13 : 1;
    motion.value = lite;
    pointerUv.value.set((pointer?.nx ?? 0) * lite, (pointer?.ny ?? 0) * lite);
    localTimeScale = damp(localTimeScale, armed ? 0.14 : 1, 4.1, dt);
    clock.value += dt * localTimeScale * lite;
    const local = clock.value;
    const active = motif;
    denialAge += dt;
    const ringAge = (performance.now() - ringStarted) / 1000;
    voiceAge += dt;
    roomLight = damp(roomLight, lightsOut ? 0 : 1, 4.2, dt);
    warmth = damp(warmth, tradedCount / 5, 2.5, dt);
    slip = damp(slip, memoryMode === 'slip' ? 1 : 0, memoryMode === 'slip' ? 4.8 : 3.1, dt);
    const recoil = denialAge < 0.54 ? Math.sin(denialAge * 36) * (1 - denialAge / 0.54) : 0;
    const deniedPulse = denialAge < 0.54 ? Math.sin(Math.PI * denialAge / 0.54) * 0.26 : 0;

    for (const [name, entry] of Object.entries(vignettes)) {
      entry.amount = damp(entry.amount, Number(name === active), 5.2, dt);
      const amount = smoothstep(0, 1, entry.amount);
      entry.object.visible = amount > 0.002;
      if (!entry.object.visible) continue;
      const floats = name === 'exchange1';
      entry.object.position.set(STAGE_X + (name === active ? recoil * 0.028 * lite : 0),
        entry.height - (1 - amount) * 0.061 + (floats ? Math.sin(local * 1.9) * 0.038 * lite : 0), STAGE_Z);
      if (floats) entry.object.scale.setScalar(0.4 + 0.6 * amount);
      entry.object.rotation.y = Math.sin(local * 0.64) * 0.091 * lite;
      entry.object.rotation.z = name === active ? recoil * 0.036 * lite : 0;
      for (const mat of entry.materials) {
        setOpacity(mat, amount);
        if (!mat.userData.originalEmission) {
          mat.userData.originalEmission = uniformsOf(mat).u_emissive.value.clone();
          mat.userData.originalIntensity = uniformsOf(mat).u_emissiveIntensity.value;
        }
        const uniforms = uniformsOf(mat);
        const pulse = name === active ? deniedPulse : 0;
        uniforms.u_emissive.value.copy(mat.userData.originalEmission).lerp(DENIED, pulse);
        uniforms.u_emissiveIntensity.value = mat.userData.originalIntensity * (1 - pulse) + 3.5 * pulse;
      }
    }
    const secondBurst = ringAge >= 1.84;
    const burstAge = ringAge - (secondBurst ? 1.84 : 0.035);
    const burstLength = secondBurst ? 1.06 : 1.065;
    const ringing = !callEnded && burstAge >= 0 && burstAge < burstLength;
    const buzz = ringing ? lite * smoothstep(0, 0.045, burstAge) *
      (1 - smoothstep(burstLength - 0.11, burstLength, burstAge)) : 0;
    const haptic = ringing ? burstAge * 58 : 0;
    smartphone.position.set(phoneX + Math.sin(haptic) * 0.0055 * buzz, phoneBaseY,
      phoneZ + Math.sin(haptic + 1.8) * 0.0055 * buzz);
    smartphone.rotation.y = phoneRotation + Math.sin(haptic + 0.6) * 0.028 * buzz;
    ringPulse.value = buzz;
    const targetMode = ringing || (callActive && !callEnded) ? 2 : motif === 'ad' && !callEnded ? 1 : 0;
    phoneMode.value = damp(phoneMode.value, targetMode, 7.5, dt);
    rings.forEach((ring, i) => {
      const phase = (burstAge - i * 0.077) / (burstLength - i * 0.077);
      ring.visible = ringing && !lightsOut && phase > 0 && phase < 1;
      if (!ring.visible) return;
      ring.scale.setScalar(0.15 - i * 0.038 + phase * (0.19 + 0.23 * lite));
      ring.position.y = phoneBaseY + 0.03 + (phase * 0.12 + i * 0.009) * lite;
      setOpacity(ring.material, Math.sin(Math.PI * phase));
    });

    pieces.forEach(({ piece, angle, radius, height }, i) => {
      const calm = memoryMode === 'blurry' ? 0.17 : 1;
      const spread = radius + slip * (0.24 + i % 4 * 0.068);
      const orbit = angle + local * (0.073 * calm + slip * 0.30);
      piece.position.set(Math.cos(orbit) * spread, height + Math.sin(local * 1.3 + i) * (0.038 * calm + slip * 0.13),
        Math.sin(orbit) * spread);
      piece.rotation.set(slip * Math.sin(local * 3 + i), angle * 0.13, angle + slip * Math.cos(local * 3 + i));
    });

    ornamentCooling.value = tradedCount >= 4 ? smoothstep(0, 1.3, voiceAge) : 0;
    voices.forEach(({ orb, mat, glow, veil }, i) => {
      const gain = christmas.amount * smoothstep(0.05 + i * 0.12, 0.80 + i * 0.12, voiceAge)
        * (1 - smoothstep(2.2 + i * 0.9, 3.7 + i * 0.9, voiceAge));
      orb.visible = gain > 0.005;
      if (!orb.visible) return;
      orb.position.y = 1.24 + i % 2 * 0.105 + 0.061 * lite * Math.sin(local * 1.42 + i);
      orb.position.x = STAGE_X + (i - 1.5) * 0.27 + 0.033 * lite * Math.cos(local + i);
      veil.rotation.y = 0.27;
      setOpacity(mat, gain);
      setOpacity(glow, gain * 0.74);
      uniformsOf(mat).u_emissiveIntensity.value = 1.7;
      uniformsOf(glow).u_emissiveIntensity.value = 0.82;
    });

    keepsakes.forEach(({ holder, materials, x, y, z }, i) => {
      const keepsake = keepsakes[i];
      keepsake.age += dt;
      const consumed = i < tradedCount;
      const dissolve = consumed ? smoothstep(0, 1.42, keepsake.age) : 0;
      const alpha = (1 - dissolve) * roomLight;
      holder.visible = alpha > 0.006;
      if (!holder.visible) return;
      holder.position.set(x, y + dissolve * 0.34 * lite, z + dissolve * 0.14 * lite);
      const restTilt = i % 2 ? 0.033 : -0.038;
      holder.rotation.set(
        (Math.sin(local * 0.8 + i) * 0.018 - dissolve * 0.18) * lite,
        dissolve * 0.15 * lite,
        restTilt + (Math.sin(local * 1.05 + i * 1.7) * 0.028 + dissolve * 0.24) * lite,
      );
      holder.scale.setScalar(1 - dissolve * 0.18);
      for (const mat of materials) setOpacity(mat, alpha);
    });

    fairy.forEach((mat, i) => {
      const sparse = i % 4 === 0 ? 0.39 : 0.025;
      const uniforms = uniformsOf(mat);
      uniforms.u_emissive.value.copy(WARM_LIGHT).lerp(COLD_LIGHT, smoothstep(0.22, 1, warmth));
      uniforms.u_emissiveIntensity.value = lerp(2.4 + lite * 0.31 * Math.sin(local * 3.2 + i), sparse,
        smoothstep(0, 1, warmth)) * roomLight;
    });
    uniformsOf(lampGlow).u_emissiveIntensity.value = roomLight * (1.05 - warmth * 0.26);
    uniformsOf(lampBulb).u_emissiveIntensity.value = roomLight * 1.35;
    uniformsOf(screen).u_emissiveIntensity.value = (roomLight < 0.002 ? 0 : roomLight) * 0.9;
    uniformsOf(laptopScreen).u_emissiveIntensity.value = (roomLight < 0.002 ? 0 : roomLight) * 0.42;
    cameraProp.update(dt, time, pointer, reducedMotion);
  }

  function restart() {
    motif = 'dorm';
    tradedCount = 0;
    armed = callActive = callEnded = lightsOut = false;
    phoneMode.value = 0;
    ringStarted = -Infinity;
    denialAge = voiceAge = Infinity;
    memoryMode = 'normal';
    warmth = slip = clock.value = 0;
    roomLight = localTimeScale = 1;
    for (const entry of Object.values(vignettes)) {
      entry.amount = 0;
      entry.object.visible = false;
    }
    for (const keepsake of keepsakes) keepsake.age = Infinity;
    cameraProp.reset();
    update(0, 0, null, false);
  }

  restart();
  return {
    group, cameraProp, setMotif,
    setMemoryFocusMode(mode) { memoryMode = mode; },
    onRing() { ringStarted = performance.now(); callActive = true; callEnded = false; },
    onEndCall() { callActive = false; callEnded = true; },
    onTradeApproved,
    onTradeDenied() { denialAge = 0; },
    onArmFinal() { armed = true; },
    onCameraClick(attempt) { cameraProp.triggerClick(attempt); },
    onLightsOff() { lightsOut = true; },
    getAnchorWorldPosition, restart, update,
    dispose() {
      cameraProp.dispose();
      group.removeFromParent();
      for (const resource of resources) resource.dispose();
      textureLib.dispose();
    },
  };
}
