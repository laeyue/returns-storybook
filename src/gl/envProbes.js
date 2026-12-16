import * as THREE from 'three';

function surface(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d');
}

function texture(context, colorSpace) {
  const result = new THREE.CanvasTexture(context.canvas);
  result.colorSpace = colorSpace;
  result.minFilter = THREE.LinearFilter;
  result.generateMipmaps = false;
  return result;
}

function seededRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function paintProbe(stops, lights, flecks, seed) {
  const width = 512, height = 256;
  const context = surface(width, height);
  const sky = context.createLinearGradient(0, 0, 0, height);
  stops.forEach(([offset, color]) => sky.addColorStop(offset, color));
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);

  function glow(x, y, radius, rgb, alpha) {
    for (const offset of [-width, 0, width]) {
      const center = x + offset;
      if (center + radius < 0 || center - radius > width) continue;
      const halo = context.createRadialGradient(center, y, 0, center, y, radius);
      halo.addColorStop(0, `rgba(${rgb},${alpha})`);
      halo.addColorStop(0.28, `rgba(${rgb},${alpha * 0.62})`);
      halo.addColorStop(1, `rgba(${rgb},0)`);
      context.fillStyle = halo;
      context.fillRect(center - radius, y - radius, radius * 2, radius * 2);
    }
  }

  const random = seededRandom(seed);
  for (let i = 0; i < 70; i++) {
    glow(random() * width, 45 + random() * 140, 12 + random() * 54, flecks, 0.025 + random() * 0.08);
  }
  lights.forEach((light) => glow(...light));
  for (let i = 0; i < 36; i++) {
    glow(random() * width, 70 + random() * 72, 2 + random() * 10, flecks, random() * 0.27);
  }

  const image = context.getImageData(0, 0, width, height);
  for (let i = 0; i < image.data.length; i += 4) {
    const grain = (random() - 0.5) * 5;
    for (let channel = 0; channel < 3; channel++) image.data[i + channel] += grain;
  }
  context.putImageData(image, 0, 0);
  const probe = texture(context, THREE.SRGBColorSpace);
  probe.mapping = THREE.EquirectangularReflectionMapping;
  probe.wrapS = THREE.RepeatWrapping;
  return probe;
}

function paintIris() {
  const size = 256;
  const context = surface(size, size);
  const image = context.createImageData(size, size);
  const random = seededRandom(3721);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x + 0.5) * 2 / size - 1;
      const ny = 1 - (y + 0.5) * 2 / size;
      const angle = Math.atan2(ny, nx);
      const radius = Math.hypot(nx, ny);
      const wobble = Math.sin(angle * 5) * 0.027 + Math.cos(angle * 9 + 0.8) * 0.013
        + Math.sin(angle * 19 - 0.5) * 0.008;
      const grain = (random() - 0.5) * 0.012;
      const edge = radius - wobble + grain;
      const i = (y * size + x) * 4;
      image.data[i] = 255 * (1 - edge / Math.SQRT2);
      image.data[i + 2] = 128 + 90 * Math.sin(edge * 34 + angle * 7) * Math.min(radius * 3, 1);
      image.data[i + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return texture(context, THREE.NoColorSpace);
}

export function createEnvProbes() {
  const envWarm = paintProbe([[0,'#333554'],[0.32,'#76546a'],[0.48,'#f5c78e'],[0.57,'#ca8e63'],[0.75,'#684133'],[1,'#35272e']],
    [[82,100,66,'255,173,73',0.83],[389,116,84,'255,230,180',0.76],[474,94,35,'255,187,100',0.54]], '255,200,123', 31);
  const envMemory = paintProbe([[0,'#b3a096'],[0.29,'#ddb886'],[0.49,'#ffe9be'],[0.59,'#f8cf91'],[0.78,'#b5825a'],[1,'#745046']],
    [[114,87,100,'255,248,224',0.85],[397,102,74,'255,238,190',0.77]], '255,237,193', 53);
  const envNight = paintProbe([[0,'#252c43'],[0.33,'#343e59'],[0.49,'#495573'],[0.62,'#242c41'],[1,'#191824']],
    [[310,97,76,'156,187,237',0.62],[300,88,23,'198,223,255',0.52],[44,116,44,'138,154,198',0.34]], '93,113,156', 26);
  const irisMask = paintIris();
  return {
    envWarm, envMemory, envNight, irisMask,
    dispose() {
      envWarm.dispose();
      envMemory.dispose();
      envNight.dispose();
      irisMask.dispose();
    },
  };
}
