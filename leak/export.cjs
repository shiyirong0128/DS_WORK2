// node export.cjs   (Node 22.2+). All files retain a common world origin, Y up.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { crc32, deflateSync } = require('node:zlib');
const THREE = require('./vendor/three.min.js');

const floors = ['F1', 'F2', 'F3', 'F4', 'Roof'];
function loadHouse(root) {
  const context = { THREE, console };
  for (const file of ['core.js', 'furniture.js', 'marine.js', 'house.js']) {
    const filename = path.join(root, 'src', file);
    vm.runInNewContext(fs.readFileSync(filename, 'utf8'), context, { filename });
  }
  return vm.runInNewContext('buildHouse()', context);
}

function u32(n, big = false) {
  const out = Buffer.alloc(4);
  if (big) out.writeUInt32BE(n);
  else out.writeUInt32LE(n);
  return out;
}
const byte = v => Math.min(255, Math.max(0, Math.round(v * 255)));
const vec = () => new THREE.Vector3();

// Preserve hard edges and colour seams while welding identical vertices.
// Drop triangles *after* float32 conversion so both readers see the same mesh.
function flatten(root, name) {
  const vertices = [], indices = [], welded = new Map();
  const bounds = new THREE.Box3();
  const face = vec(), edge = vec(), scratch = Buffer.alloc(28);
  let rejected = 0;
  function vertex({ p, n, rgba }) {
    const normal = n.lengthSq() > 0 && Number.isFinite(n.lengthSq()) ? n : face;
    scratch.writeFloatLE(p.x, 0);
    scratch.writeFloatLE(p.y, 4);
    scratch.writeFloatLE(p.z, 8);
    scratch.writeFloatLE(normal.x, 12);
    scratch.writeFloatLE(normal.y, 16);
    scratch.writeFloatLE(normal.z, 20);
    scratch.writeUInt32LE(rgba, 24);
    const key = scratch.toString('latin1');
    if (!welded.has(key)) {
      welded.set(key, vertices.length);
      vertices.push(Buffer.from(scratch));
      bounds.expandByPoint(p);
    }
    indices.push(welded.get(key));
  }

  function part(g, world, mat, tint, start, end) {
    const { position, normal, color } = g.attributes;
    const inverse = new THREE.Matrix3().getNormalMatrix(world);
    const back = mat.side === THREE.BackSide;
    const reversed = (world.determinant() < 0) !== back;
    const cache = new Map();
    const base = (mat.color || new THREE.Color()).clone().multiply(tint);
    const colour = new THREE.Color();
    function read(i) {
      const k = g.index ? g.index.getX(i) : i;
      if (cache.has(k)) return cache.get(k);
      const p = vec().fromBufferAttribute(position, k).applyMatrix4(world);
      p.set(Math.fround(p.x), Math.fround(p.y), Math.fround(p.z));
      const n = vec();
      if (normal) n.fromBufferAttribute(normal, k).applyNormalMatrix(inverse);
      if (back) n.negate();
      let alpha = mat.opacity ?? 1;
      colour.copy(base);
      if (mat.vertexColors && color) {
        colour.multiply(new THREE.Color().fromBufferAttribute(color, k));
        if (color.itemSize === 4) alpha *= color.getW(k);
      }
      colour.convertLinearToSRGB();
      const rgba = (byte(colour.r) | byte(colour.g) << 8 |
        byte(colour.b) << 16 | byte(alpha) << 24) >>> 0;
      const v = { p, n, rgba };
      cache.set(k, v);
      return v;
    }
    for (let i = start; i + 2 < end; i += 3) {
      const a = read(i), b = read(i + (reversed ? 2 : 1)), c = read(i + (reversed ? 1 : 2));
      face.subVectors(b.p, a.p).cross(edge.subVectors(c.p, a.p));
      if (!Number.isFinite(face.lengthSq()) || face.lengthSq() <= 1e-22) {
        rejected++;
        continue;
      }
      face.normalize();
      vertex(a);
      vertex(b);
      vertex(c);
    }
  }

  function visit(node) {
    if (node.userData.skipExport) return;
    if (node.isMesh && node.geometry?.attributes.position) {
      const g = node.geometry, count = g.index?.count ?? g.attributes.position.count;
      const ranges = Array.isArray(node.material) ? g.groups : [{ start: 0, count }];
      for (let i = 0; i < (node.isInstancedMesh ? node.count : 1); i++) {
        const world = node.matrixWorld.clone(), tint = new THREE.Color();
        if (node.isInstancedMesh) {
          const instance = new THREE.Matrix4();
          node.getMatrixAt(i, instance);
          world.multiply(instance);
          if (node.instanceColor) node.getColorAt(i, tint);
        }
        for (const range of ranges) {
          const mat = Array.isArray(node.material) ? node.material[range.materialIndex] : node.material;
          const start = Math.max(range.start, g.drawRange.start);
          const end = Math.min(range.start + range.count, g.drawRange.start + g.drawRange.count, count);
          if (mat) part(g, world, mat, tint, start, end);
        }
      }
    }
    node.children.forEach(visit);
  }
  visit(root);
  return { name, data: Buffer.concat(vertices), count: vertices.length, indices, bounds, rejected };
}

// LEK1 is little-endian, including all uint32 counts and indices. No padding.
function unity(batches) {
  const blocks = [Buffer.from('LEK1'), u32(batches.length)];
  for (const batch of batches) {
    const name = Buffer.from(batch.name, 'utf8');
    const stream = Buffer.alloc(batch.indices.length * 4);
    batch.indices.forEach((v, i) => stream.writeUInt32LE(v, i * 4));
    blocks.push(u32(name.length), name, u32(batch.count), u32(batch.indices.length), batch.data, stream);
  }
  return Buffer.concat(blocks);
}

// Bake flat colours into 8 x 8 swatches, sampled at their centres. A regular
// base-colour texture survives importers that discard vertex colour channels.
function png(colours, side) {
  function chunk(label, data) {
    const tagged = Buffer.concat([Buffer.from(label), data]);
    return Buffer.concat([u32(data.length, true), tagged, u32(crc32(tagged), true)]);
  }
  const size = side * 8, stride = 1 + size * 4;
  const pixels = Buffer.alloc(stride * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const colour = colours[(y >> 3) * side + (x >> 3)] ?? 0xffffffff;
      pixels.writeUInt32LE(colour, y * stride + 1 + 4 * x);
    }
  }
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(size, true), u32(size, true), Buffer.from([8, 6, 0, 0, 0])])),
    chunk('IDAT', deflateSync(pixels)), chunk('IEND', Buffer.alloc(0))
  ]);
}

function glb(levels) {
  const doc = {
    asset: { version: '2.0', generator: 'Leak / Apartment' },
    scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [],
    buffers: [], bufferViews: [], accessors: [], materials: []
  };
  const bytes = [];
  let length = 0;
  function append(data, options = {}) {
    const id = doc.bufferViews.push({ buffer: 0, byteOffset: length, byteLength: data.length, ...options }) - 1;
    const padding = (4 - data.length % 4) % 4;
    bytes.push(data, Buffer.alloc(padding));
    length += data.length + padding;
    return id;
  }
  function accessor(bufferView, count, componentType, type, byteOffset = 0, extra = {}) {
    return doc.accessors.push({ bufferView, byteOffset, componentType, count, type, ...extra }) - 1;
  }
  const palette = new Map();
  const batches = levels.flatMap(level => level.batches);
  for (const { data, indices } of batches) {
    for (let i = 0; i < indices.length; i += 3) {
      const a = data.readUInt32LE(indices[i] * 28 + 24);
      const b = data.readUInt32LE(indices[i+1] * 28 + 24);
      const c = data.readUInt32LE(indices[i+2] * 28 + 24);
      if (a === b && b === c && !palette.has(a)) palette.set(a, palette.size);
    }
  }
  const side = 2 ** Math.ceil(Math.log2(Math.sqrt(Math.max(1, palette.size))));
  const materials = new Map();
  function material(flat, transparent) {
    const name = (flat ? 'Palette' : 'Gradient') + (transparent ? '_Glass' : '');
    if (materials.has(name)) return materials.get(name);
    const pbr = { metallicFactor: 0, roughnessFactor: .87 };
    if (flat) pbr.baseColorTexture = { index: 0 };
    const index = doc.materials.push({ name, pbrMetallicRoughness: pbr,
      doubleSided: true, alphaMode: transparent ? 'BLEND' : 'OPAQUE' }) - 1;
    materials.set(name, index);
    return index;
  }
  for (const { name, batches } of levels) {
    const children = [];
    doc.scenes[0].nodes.push(doc.nodes.push({ name, children }) - 1);
    for (const { name, data, count, bounds, indices } of batches) {
      const colour = i => data.readUInt32LE(i * 28 + 24);
      const opaque = [], glass = [];
      let flat = true;
      for (let i = 0; i < indices.length; i += 3) {
        const a = indices[i], b = indices[i+1], c = indices[i+2];
        const ca = colour(a), cb = colour(b), cc = colour(c);
        if (ca !== cb || ca !== cc) flat = false;
        ((ca & cb & cc) >>> 24 === 255 ? opaque : glass).push(a,b,c);
      }
      const stride = flat ? 32 : 40;
      const buffer = Buffer.alloc(count * stride);
      for (let i = 0; i < count; i++) {
        const offset = i * stride;
        data.copy(buffer, offset, i * 28, i * 28 + 24);
        const c = colour(i);
        if (flat) {
          const k = palette.get(c);
          buffer.writeFloatLE((k % side + .5) / side, offset + 24);
          buffer.writeFloatLE((Math.floor(k / side) + .5) / side, offset + 28);
        } else {
          const linear = new THREE.Color(c & 255, c >> 8 & 255, c >> 16 & 255)
            .multiplyScalar(1 / 255).convertSRGBToLinear();
          [linear.r, linear.g, linear.b, (c >>> 24) / 255].forEach((v, j) =>
            buffer.writeFloatLE(v, offset + 24 + j * 4));
        }
      }
      const view = append(buffer, { target: 34962, byteStride: stride });
      const attributes = {
        POSITION: accessor(view, count, 5126, 'VEC3', 0, {
          min: bounds.min.toArray(), max: bounds.max.toArray()
        }),
        NORMAL: accessor(view, count, 5126, 'VEC3', 12)
      };
      if (flat) attributes.TEXCOORD_0 = accessor(view, count, 5126, 'VEC2', 24);
      else attributes.COLOR_0 = accessor(view, count, 5126, 'VEC4', 24);
      const primitives = [];
      for (const list of [opaque, glass]) {
        if (!list.length) continue;
        const wide = count > 65535, packed = Buffer.alloc(list.length * (wide ? 4 : 2));
        list.forEach((v, j) => wide ? packed.writeUInt32LE(v, 4*j) : packed.writeUInt16LE(v, 2*j));
        const ids = accessor(append(packed, { target: 34963 }), list.length, wide ? 5125 : 5123, 'SCALAR');
        primitives.push({ attributes, indices: ids, material: material(flat, list === glass) });
      }
      const mesh = doc.meshes.push({ name, primitives }) - 1;
      children.push(doc.nodes.push({ name, mesh }) - 1);
    }
  }
  if (doc.materials.some(m => m.pbrMetallicRoughness.baseColorTexture)) {
    doc.images = [{ bufferView: append(png([...palette.keys()], side)), mimeType: 'image/png' }];
    doc.samplers = [{ magFilter: 9728, minFilter: 9728, wrapS: 33071, wrapT: 33071 }];
    doc.textures = [{ source: 0, sampler: 0 }];
  }
  doc.buffers.push({ byteLength: length });
  const json = Buffer.from(JSON.stringify(doc));
  const pad = Buffer.alloc((4 - json.length % 4) % 4, 32);
  const jsonSize = json.length + pad.length;
  return Buffer.concat([Buffer.from('glTF'), u32(2), u32(28 + jsonSize + length),
    u32(jsonSize), Buffer.from('JSON'), json, pad, u32(length), Buffer.from('BIN\0'), ...bytes]);
}

function exportHouse(root) {
  const house = loadHouse(root);
  if (house.levels.length !== floors.length) throw new Error('Expected four apartments and one roof');
  const levels = floors.map((name, i) => {
    const level = house.levels[i];
    level.updateWorldMatrix(true, true);
    const all = level.children.map((child, j) => flatten(child, child.name || name + '_' + j));
    const batches = all.filter(b => b.count);
    if (!batches.length) throw new Error('Empty level: ' + name);
    const faces = batches.reduce((sum,b) => sum + b.indices.length / 3, 0);
    const rejected = all.reduce((sum,b) => sum + b.rejected, 0);
    console.log(name, batches.length, 'batches,', faces, 'triangles,', rejected, 'degenerate or invalid faces dropped');
    return { name, batches };
  });
  for (const dir of ['unity', 'models']) fs.mkdirSync(path.join(root, dir), { recursive: true });
  fs.writeFileSync(path.join(root, 'unity', 'World.bytes'), unity(levels.flatMap(l => l.batches)));
  for (const level of levels) fs.writeFileSync(path.join(root, 'models', level.name + '.glb'), glb([level]));
  fs.writeFileSync(path.join(root, 'models', 'Apartment.glb'), glb(levels));
}

if (require.main === module) exportHouse(__dirname);
module.exports = exportHouse;
module.exports.flatten = flatten;
module.exports.glb = glb;
