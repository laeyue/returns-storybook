import * as THREE from 'three';
import woodPlanksUrl from '../../assets/textures/wood_planks.jpg';
import cozyFabricUrl from '../../assets/textures/cozy_fabric.jpg';
import ceramicClayUrl from '../../assets/textures/ceramic_clay.jpg';
import pineFoliageUrl from '../../assets/textures/pine_foliage.jpg';

const TAU = 2 * Math.PI;
const { sin, cos, floor, abs, hypot, max, min } = Math;

function canvas(width, height = width) {
  const surface = document.createElement('canvas');
  surface.width = width;
  surface.height = height;
  return surface;
}

function hash(x, y, seed = 0) {
  let bits = Math.imul(x + seed, 0x1f123bb5) ^ Math.imul(y + seed, 0x5f356495);
  bits = Math.imul(bits ^ (bits >>> 16), 0x45d9f3b);
  return ((bits ^ (bits >>> 16)) >>> 0) / 4294967296;
}

function wrap(index, period) {
  return (index + period) % period;
}

function noise(u, v, columns, rows, seed = 0) {
  const x = u * columns, y = v * rows;
  const ix = floor(x), iy = floor(y);
  const tx = x - ix, ty = y - iy;
  const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
  const x0 = wrap(ix, columns), x1 = wrap(ix + 1, columns);
  const y0 = wrap(iy, rows), y1 = wrap(iy + 1, rows);
  const top = hash(x0, y0, seed) * (1 - sx) + hash(x1, y0, seed) * sx;
  const bottom = hash(x0, y1, seed) * (1 - sx) + hash(x1, y1, seed) * sx;
  return top * (1 - sy) + bottom * sy - 0.5;
}

function pebbleHeight(u, v) {
  const cells = 46;
  const x = u * cells, y = v * cells;
  const ix = floor(x), iy = floor(y);
  let nearest = Infinity, next = Infinity;
  for (let cy = iy - 1; cy <= iy + 1; cy++) {
    for (let cx = ix - 1; cx <= ix + 1; cx++) {
      const px = cx + 0.5 + 0.65 * (hash(wrap(cx, cells), wrap(cy, cells), 17) - 0.5);
      const py = cy + 0.5 + 0.65 * (hash(wrap(cx, cells), wrap(cy, cells), 29) - 0.5);
      const distance = (x - px) ** 2 + (y - py) ** 2;
      if (distance < nearest) {
        next = nearest;
        nearest = distance;
      } else if (distance < next) {
        next = distance;
      }
    }
  }
  const edge = min(1, (next - nearest) * 5);
  return edge * (2 - edge) * (0.4 - 0.23 * nearest);
}

function weave(u, v) {
  const warp = cos(TAU * u * 104);
  const weft = cos(TAU * v * 104);
  const overUnder = cos(TAU * u * 52) * cos(TAU * v * 52);
  return 0.12 * (warp + weft) + 0.09 * (warp - weft) * overUnder;
}

function brushed(u, v) {
  return 0.48 * noise(u, v, 3, 128, 9) + 0.30 * noise(u, v, 17, 210, 7)
    + 0.10 * noise(u, v, 9, 41, 11);
}

function paperFibers(u, v) {
  return 0.28 * noise(u, v, 32, 160, 3) + 0.23 * noise(u, v, 148, 37, 13)
    + 0.27 * noise(u, v, 24, 28, 9);
}

function frostGrain(u, v) {
  const crystal = 1 - abs(noise(u, v, 19, 23, 29) * 2);
  const branch = 1 - 2 * abs(noise(u, v, 43, 58, 19));
  const streak = noise(u, v, 96, 4, 23);
  return 0.67 * crystal ** 6 * branch ** 3 + streak * 0.13 - 0.10;
}

function knurl(u, v) {
  const cut = abs(sin(TAU * (u * 36 + v * 3))) * abs(sin(TAU * (u * 36 - v * 3)));
  return 0.39 * cut + 0.10 * cos(TAU * u * 72) - 0.16;
}

function voxelGrain(u, v, seed, columns, rows) {
  const x = floor(u * 32), y = floor(v * 32);
  const block = hash(floor(u * columns), floor(v * rows), seed);
  return 0.55 * (block - 0.5) + 0.22 * (hash(x, y, seed + 23) - 0.5);
}

function rotaryGrain(u, v) {
  const x = u - 0.5, y = v - 0.5;
  const radius = hypot(x, y);
  const angle = Math.atan2(y, x);
  const slot = ((Math.round(-11 * angle / TAU) % 11) + 11) % 11;
  const ticks = slot !== 10 && radius > 0.426 && radius < 0.464 && cos(11 * angle) > 0.97;
  const enamel = radius > 0.308 && radius < 0.407;
  return (ticks ? -0.42 : enamel ? 0.22 : 0) + 0.035 * sin(TAU * radius * 141);
}

export function createTextureLibrary({ maxAnisotropy = 4, onReady } = {}) {
  const textures = {};
  const pendingImages = new Set();
  let disposed = false;

  function configure(texture, colorSpace = THREE.SRGBColorSpace) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = colorSpace;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = Math.min(8, maxAnisotropy || 4);
    return texture;
  }

  function loadSurface(name, url) {
    // Match the JPEG dimensions so WebGL can reuse its immutable texture storage.
    const fallback = canvas(512);
    const context = fallback.getContext('2d');
    context.fillStyle = '#d8d1c7';
    context.fillRect(0, 0, fallback.width, fallback.height);
    const texture = configure(new THREE.CanvasTexture(fallback));
    textures[name] = texture;

    const image = new Image();
    pendingImages.add(image);
    function clearHandlers() {
      image.onload = image.onerror = null;
      pendingImages.delete(image);
    }
    function ready() {
      clearHandlers();
      if (disposed) return;
      texture.image = image;
      texture.needsUpdate = true;
      onReady?.();
    }

    image.onload = ready;
    image.onerror = clearHandlers;
    image.src = url;
    if (image.complete && image.naturalWidth && pendingImages.has(image)) ready();
  }

  function surface(name, base, contrast, field, { size = 256, height = size, bump } = {}) {
    const colorCanvas = canvas(size, height);
    const colorContext = colorCanvas.getContext('2d');
    const color = colorContext.createImageData(size, height);
    const bumpCanvas = bump ? canvas(size, height) : null;
    const bumpContext = bumpCanvas?.getContext('2d');
    const relief = bumpContext?.createImageData(size, height);

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < size; x++) {
        const grain = hash(x, y, 71) - 0.5;
        const level = field((x + 0.5) / size, (y + 0.5) / height, grain);
        const index = (y * size + x) * 4;
        const shade = contrast * level + 4 * grain;
        color.data[index] = base[0] + shade;
        color.data[index + 1] = base[1] + shade;
        color.data[index + 2] = base[2] + shade;
        color.data[index + 3] = 255;
        if (relief) {
          relief.data[index] = relief.data[index + 1] = relief.data[index + 2] = 128 + 102 * level;
          relief.data[index + 3] = 255;
        }
      }
    }
    colorContext.putImageData(color, 0, 0);
    textures[name] = configure(new THREE.CanvasTexture(colorCanvas));
    if (relief) {
      bumpContext.putImageData(relief, 0, 0);
      textures[bump] = configure(new THREE.CanvasTexture(bumpCanvas), THREE.NoColorSpace);
    }
  }

  function radial(name, stops) {
    const image = canvas(256);
    const context = image.getContext('2d');
    const gradient = context.createRadialGradient(128, 128, 0, 128, 128, 127);
    for (const [position, alpha] of stops) {
      gradient.addColorStop(position, `rgba(255, 255, 255, ${alpha})`);
    }
    context.fillStyle = gradient;
    context.fillRect(0, 0, 256, 256);
    textures[name] = configure(new THREE.CanvasTexture(image));
  }

  loadSurface('woodPlanks', woodPlanksUrl);
  loadSurface('cozyFabric', cozyFabricUrl);
  loadSurface('ceramicClay', ceramicClayUrl);
  loadSurface('pineFoliage', pineFoliageUrl);

  surface('plaster', [231, 218, 203], 49, (u, v, grain) =>
    0.42 * noise(u, v, 54, 54) + 0.35 * noise(u, v, 113, 109, 3) + grain * 0.25,
  { size: 512, bump: 'plasterBump' });
  surface('linen', [231, 222, 207], 72, (u, v) => weave(u, v) + 0.12 * paperFibers(u, v),
    { size: 512, bump: 'linenBump' });
  surface('kraftPaper', [219, 191, 156], 76, paperFibers, { size: 512, bump: 'kraftBump' });
  surface('frostedGlass', [162, 183, 208], 36, frostGrain, { size: 512, bump: 'frostedGlassBump' });
  surface('filmGrain', [215, 192, 175], 42, (u, v, grain) =>
    grain * 0.35 + 0.14 * noise(u, v, 44, 44) - 0.45 * min(1, 2 * hypot(u - 0.5, v - 0.5)) ** 2,
  { size: 512 });

  surface('brushedChampagne', [232, 224, 212], 28, (u, v, grain) => 0.45 * brushed(u, v) + 0.35 * grain,
    { size: 512, height: 256, bump: 'brushedMetalBump' });
  surface('pebbledLeather', [121, 115, 113], 100, (u, v, grain) => pebbleHeight(u, v) + 0.07 * grain,
    { size: 512, bump: 'pebbledLeatherBump' });
  surface('knurledMetal', [198, 199, 200], 116, (u, v) => knurl(u, v) + 0.22 * brushed(u, v),
    { size: 512, height: 256, bump: 'knurledMetalBump' });
  surface('flashDiffuser', [218, 223, 226], 68, (u, v) =>
    0.22 * cos(TAU * u * 44) + 0.09 * cos(TAU * v * 16) + 0.15 * noise(u, v, 60, 28),
  { size: 512, height: 256, bump: 'flashDiffuserBump' });
  surface('opticalGlass', [61, 78, 93], 66, (u, v) => {
    const radius = hypot(u - 0.5, v - 0.5);
    const falloff = max(0, 1 - radius * 2);
    return falloff * (0.46 + 0.16 * cos(TAU * radius * 5));
  }, { size: 512 });
  surface('brushedBrass', [228, 198, 152], 42, (u, v, grain) => 0.55 * brushed(u, v) + 0.25 * grain,
    { size: 512, height: 256, bump: 'brushedBrassBump' });
  surface('rotaryDialFace', [224, 195, 150], 114, rotaryGrain, { size: 512 });

  surface('giftWrapA', [219, 177, 158], 77, (u, v) =>
    0.24 * sin(TAU * (u + v) * 7) + 0.50 * weave(u, v) + paperFibers(u, v),
  { size: 512 });
  surface('giftWrapB', [176, 198, 165], 75, (u, v) =>
    0.24 * cos(TAU * (u + v) * 12) * cos(TAU * (u - v) * 12) + paperFibers(u, v));

  surface('voxelGrass', [161, 184, 130], 119, (u, v) => voxelGrain(u, v, 7, 16, 16));
  surface('voxelClay', [211, 173, 150], 110, (u, v) => voxelGrain(u, v, 13, 8, 16));
  surface('voxelWood', [197, 161, 126], 103, (u, v) =>
    voxelGrain(u, v, 17, 4, 16) + 0.13 * sin(TAU * v * 8));
  surface('voxelLantern', [244, 197, 127], 93, (u, v) =>
    voxelGrain(u, v, 31, 16, 8) + 0.18 * cos(TAU * u * 4));

  radial('radialSoft', [[0, 0.73], [0.42, 0.27], [1, 0]]);
  radial('radialFloor', [[0.49, 1], [0.66, 0.72], [1, 0]]);

  return {
    textures,
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const image of pendingImages) image.onload = image.onerror = null;
      pendingImages.clear();
      for (const texture of Object.values(textures)) texture.dispose();
    },
  };
}
