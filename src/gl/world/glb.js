import * as THREE from 'three';

const attributes = { POSITION: ['position', 3], NORMAL: ['normal', 3], TEXCOORD_0: ['uv', 2] };
const components = {
  5121: [Uint8Array, 'getUint8'],
  5123: [Uint16Array, 'getUint16'],
  5125: [Uint32Array, 'getUint32'],
  5126: [Float32Array, 'getFloat32'],
};

// The bundled Sculta assets use embedded, uncompressed triangle meshes.
export function buildGlbGroup(bytes, resolveMaterial, resources) {
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (data.byteLength < 12 || data.getUint32(0, true) !== 0x46546c67 ||
      data.getUint32(4, true) !== 2 || data.getUint32(8, true) !== data.byteLength) {
    throw new Error('Invalid GLB 2.0 header');
  }

  let json, binary;
  for (let offset = 12; offset < data.byteLength;) {
    const length = data.getUint32(offset, true);
    const type = data.getUint32(offset + 4, true);
    const start = offset + 8;
    if (length % 4 || start + length > data.byteLength) throw new Error('Invalid GLB chunk length');
    if (type === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(bytes.subarray(start, start + length)));
    if (type === 0x004e4942) binary = new DataView(data.buffer, data.byteOffset + start, length);
    offset = start + length;
  }
  if (!json || !binary || json.buffers?.length !== 1 || json.buffers[0].uri !== undefined ||
      json.buffers[0].byteLength > binary.byteLength) {
    throw new Error('GLB must contain JSON and one embedded buffer');
  }

  function readAccessor(index, width, isIndex = false) {
    const accessor = json.accessors[index];
    const view = json.bufferViews[accessor.bufferView];
    const component = components[accessor.componentType];
    if (!component || (accessor.componentType === 5126) === isIndex ||
        accessor.type !== (width === 1 ? 'SCALAR' : 'VEC' + width) ||
        accessor.sparse || view?.buffer !== 0) {
      throw new Error('Unsupported GLB accessor ' + index);
    }
    const [ArrayType, read] = component;
    const size = ArrayType.BYTES_PER_ELEMENT;
    const stride = view.byteStride ?? width * size;
    const base = view.byteOffset ?? 0;
    const start = accessor.byteOffset ?? 0;
    if (base < 0 || start < 0 || base + view.byteLength > json.buffers[0].byteLength ||
        stride < width * size || accessor.count < 1 ||
        start + (accessor.count - 1) * stride + width * size > view.byteLength) {
      throw new Error('GLB accessor exceeds its buffer view');
    }
    const values = new ArrayType(accessor.count * width);
    for (let row = 0; row < accessor.count; row++) {
      for (let col = 0; col < width; col++) {
        values[row * width + col] = binary[read](base + start + row * stride + col * size, true);
      }
    }
    return new THREE.BufferAttribute(values, width);
  }

  const group = new THREE.Group();
  const parts = Object.create(null);
  const geometries = new Set();
  function buildNode(index) {
    const node = json.nodes[index];
    const object = new THREE.Group();
    object.name = node.name ?? '';
    if (node.name) parts[node.name] = object;
    if (node.matrix) {
      object.matrix.fromArray(node.matrix);
      object.matrix.decompose(object.position, object.quaternion, object.scale);
    } else {
      if (node.translation) object.position.fromArray(node.translation);
      if (node.rotation) object.quaternion.fromArray(node.rotation);
      if (node.scale) object.scale.fromArray(node.scale);
    }

    if (node.mesh !== undefined) {
      json.meshes[node.mesh].primitives.forEach((primitive, primIndex) => {
        if ((primitive.mode ?? 4) !== 4 || primitive.attributes.POSITION === undefined) {
          throw new Error('GLB primitive must contain triangle positions');
        }
        const geometry = new THREE.BufferGeometry();
        geometries.add(geometry);
        for (const [semantic, [name, width]] of Object.entries(attributes)) {
          const accessor = primitive.attributes[semantic];
          if (accessor !== undefined) geometry.setAttribute(name, readAccessor(accessor, width));
        }
        if (primitive.indices !== undefined) geometry.setIndex(readAccessor(primitive.indices, 1, true));
        if (!geometry.hasAttribute('normal')) geometry.computeVertexNormals();
        const materialName = json.materials?.[primitive.material]?.name ?? '';
        const material = resolveMaterial(object.name, materialName, primIndex);
        if (!material?.isMaterial) throw new Error('Missing GLB material for ' + object.name);
        const mesh = new THREE.Mesh(geometry, material);
        mesh.userData.materialName = materialName;
        object.add(mesh);
      });
    }
    for (const child of node.children ?? []) object.add(buildNode(child));
    return object;
  }

  try {
    for (const root of json.scenes[json.scene ?? 0].nodes ?? []) group.add(buildNode(root));
  } catch (error) {
    for (const geometry of geometries) geometry.dispose();
    throw error;
  }
  for (const geometry of geometries) resources.add(geometry);
  return { group, parts };
}
