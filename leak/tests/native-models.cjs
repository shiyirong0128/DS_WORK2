'use strict';

// node leak/tests/native-models.cjs [directory containing manifest.json and 18 GLBs]
// Read the actual exported buffers. Do not use Three.js or the exporter to
// reconstruct the scene: that would also reproduce any export-time mistakes.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { crc32, inflateSync } = require('node:zlib');
const dir = path.resolve(process.argv[2] || path.join(__dirname, '../../.qa/leak/parts'));
const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
const names = ['F1', 'F2', 'F3', 'F4', 'Roof', 'Island', 'Water', 'Whale', 'Valve',
  'Jelly1', 'Jelly2', 'Jelly3', 'Cloud', 'Shower', 'Rainbow'];
const colliders = ['CollisionBase', 'CollisionUpper', 'Guards'];
assert.deepEqual(manifest.parts.map(p => p.name).sort(), names.slice().sort());
const close = (a, b) => Math.abs(a - b) < 1e-5;
const floors = [.135, .28, .39, .5].map((height, i) => ({
  base: 4.5 * i, height, top: 0, front: 0, fish: 0, maxFishZ: -Infinity
}));

// The native exporter uses unfiltered 8-bit RGBA swatches, eight pixels wide.
// Sample the embedded pixels using the decoded UVs, including their alpha.
function palette(png) {
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  const side = png.readUInt32BE(16);
  assert.equal(side, png.readUInt32BE(20));
  assert(side >= 8 && side <= 2048 && !(side & (side - 1)), 'Invalid palette size');
  assert.deepEqual([...png.subarray(24, 29)], [8, 6, 0, 0, 0]);
  const chunks = [];
  for (let i = 8; i < png.length;) {
    const end = i + 8 + png.readUInt32BE(i);
    assert.equal(crc32(png.subarray(i + 4, end)), png.readUInt32BE(end), 'PNG checksum');
    if (png.toString('ascii', i + 4, i + 8) === 'IDAT') chunks.push(png.subarray(i + 8, end));
    i = end + 4;
  }
  const stride = 1 + side * 4;
  const pixels = inflateSync(Buffer.concat(chunks), { maxOutputLength: stride * side });
  assert.equal(pixels.length, stride * side);
  for (let y = 0; y < side; y++) assert.equal(pixels[y * stride], 0, 'Unexpected PNG filter');
  return ([u, v]) => {
    const x = u * side, y = v * side;
    assert(x % 8 === 4 && y % 8 === 4 && x < side && y < side, 'UV outside swatch centre');
    return pixels.readUInt32BE(1 + y * stride + x * 4);
  };
}

function waterTriangle(points, rgba, normal) {
  const floor = floors[Math.floor(points[0][1] / 4.5)];
  const { base, height } = floor;
  if ((rgba & 255) !== 255) {
    // Two triangles per top and front. No transparent bottom, back or
    // overlapping strip to draw over the player's face or through the tiles.
    if (normal[1] > 0) {
      assert(points.every(p => close(p[1], base + height)), 'Incorrect water height');
      assert.equal(rgba & 255, Math.round(.42 * 255));
      floor.top += normal[1] / 2;
    } else {
      assert(normal[2] > 0 && points.every(p => close(p[2], 3.94) &&
        (close(p[1], base + .014) || close(p[1], base + height))), 'Unexpected water layer');
      assert.equal(rgba & 255, Math.round(.68 * 255));
      floor.front += normal[2] / 2;
    }
  } else if (![0xcdffff, 0x1ec5f8].includes(rgba >>> 8)) {
    // Opaque geometry other than the surface highlights and falling drops
    // is fish. Z increases toward the front rail and the follow camera.
    for (const [x, y, z] of points) {
      assert(z < 1.5 && (z < 0 || Math.abs(x) > 1.75), 'Fish obstructs the central approach');
      assert(y > base + .013 && y < base + .9, 'Fish intersects floor or floats too high');
      floor.maxFishZ = Math.max(floor.maxFishZ, z);
    }
    floor.fish++;
  }
}

function inspect(name) {
  const collision = colliders.includes(name);
  const entry = manifest.parts.find(p => p.name === name);
  const file = fs.readFileSync(path.join(dir, name + '.glb'));
  assert.equal(file.toString('ascii', 0, 4), 'glTF');
  assert.equal(file.readUInt32LE(4), 2);
  assert.equal(file.readUInt32LE(8), file.length);
  assert.equal(file.toString('ascii', 16, 20), 'JSON');
  const end = 20 + file.readUInt32LE(12);
  const doc = JSON.parse(file.toString('utf8', 20, end));
  assert.equal(file.toString('ascii', end + 4, end + 8), 'BIN\0');
  const bin = file.subarray(end + 8);
  assert.equal(file.readUInt32LE(end), bin.length);
  assert.equal(doc.buffers[0].byteLength, bin.length);
  assert.equal(doc.meshes.length, 1);
  assert.equal(doc.images.length, 1);
  assert.equal(doc.images[0].mimeType, 'image/png');
  assert.equal(doc.textures[0].source, 0);
  const sampler = doc.samplers[doc.textures[0].sampler];
  assert.deepEqual([sampler.minFilter, sampler.magFilter], [9728, 9728]);
  function view(id) {
    const { buffer, byteOffset: off = 0, byteLength } = doc.bufferViews[id];
    assert(buffer === 0 && off >= 0 && off + byteLength <= bin.length, 'Invalid buffer range');
    return bin.subarray(off, off + byteLength);
  }
  const sample = palette(view(doc.images[0].bufferView));
  function read(id, type) {
    const a = doc.accessors[id], b = view(a.bufferView);
    assert.equal(a.type, type);
    assert(a.count > 0);
    const indices = type === 'SCALAR';
    assert.equal(a.componentType, indices ? 5123 : 5126, 'Require uint16 indices and float32 attributes');
    const width = { SCALAR: 2, VEC2: 8, VEC3: 12 }[type];
    const stride = doc.bufferViews[a.bufferView].byteStride || width;
    assert(stride >= width);
    return Array.from({ length: a.count }, (_, i) => {
      const off = (a.byteOffset || 0) + i * stride;
      if (indices) return b.readUInt16LE(off);
      const v = Array.from({ length: width / 4 }, (_, j) => b.readFloatLE(off + 4 * j));
      assert(v.every(Number.isFinite), 'Non-finite vertex attribute');
      return v;
    });
  }
  const primitives = doc.meshes[0].primitives;
  const attr = primitives[0].attributes;
  const vertices = read(attr.POSITION, 'VEC3'), normals = read(attr.NORMAL, 'VEC3');
  const colours = read(attr.TEXCOORD_0, 'VEC2').map(sample);
  assert(vertices.length <= 65535 && vertices.length === normals.length && vertices.length === colours.length);
  assert(normals.every(n => Math.abs(Math.hypot(...n) - 1) < .0001), 'Unnormalised vertex normal');
  const bounds = {};
  for (const key of ['min', 'max']) {
    bounds[key] = [0, 1, 2].map(axis => {
      const v = Math[key](...vertices.map(p => p[axis]));
      assert(close(v, doc.accessors[attr.POSITION][key][axis]), 'Incorrect GLB bounds');
      const world = v + (entry?.center[axis] || 0);
      if (entry) assert(close(world, entry.bounds[key][axis]), 'Manifest position mismatches GLB');
      return world;
    });
  }
  const faces = new Set();
  let count = 0;
  for (const p of primitives) {
    assert.deepEqual(p.attributes, attr);
    assert.equal(p.mode ?? 4, 4);
    const mat = doc.materials[p.material];
    assert.equal(mat.pbrMetallicRoughness.baseColorTexture.index, 0);
    const ids = read(p.indices, 'SCALAR');
    assert.equal(ids.length % 3, 0);
    for (let i = 0; i < ids.length; i += 3) {
      const tri = ids.slice(i, i + 3);
      assert(tri.every(k => k < vertices.length), 'Index outside vertex buffer');
      const rgba = colours[tri[0]], alpha = rgba & 255;
      assert(tri.every(k => colours[k] === rgba), 'Palette swatches bleed across a face');
      assert.equal(mat.alphaMode, alpha === 255 ? 'OPAQUE' : 'BLEND');
      if (collision) assert.equal(alpha, 0, 'Visible collision geometry');
      else if (name !== 'Water') assert.equal(alpha, 255, 'Unexpected transparency');
      const points = tri.map(k => vertices[k]);
      const [a, b, c] = points;
      const u = b.map((x, j) => x - a[j]), v = c.map((x, j) => x - a[j]);
      const face = [u[1]*v[2] - u[2]*v[1], u[2]*v[0] - u[0]*v[2], u[0]*v[1] - u[1]*v[0]];
      const dot = tri.reduce((s, k) => s + normals[k].reduce((n, x, j) => n + x * face[j], 0), 0);
      assert(dot > 0, 'Degenerate face or reversed normals at triangle ' + count);
      // Internal faces may be shared by adjoining invisible collision slabs.
      if (!collision) {
        const key = points.map(p => p.join(',')).sort().join('/');
        assert(!faces.has(key), 'Duplicate visible face');
        faces.add(key);
      }
      if (name === 'Water') waterTriangle(points.map(p => p.map((x, j) => x + entry.center[j])), rgba, face);
      count++;
    }
  }
  if (entry) {
    assert.equal(entry.triangles, count);
    assert.equal(entry.vertices, vertices.length);
    assert.equal(entry.bytes, file.length);
  }
  return { bounds, count };
}

const models = {};
for (const name of [...names, ...colliders]) {
  try { models[name] = inspect(name); }
  catch (err) { throw new Error(name + '.glb failed validation', { cause: err }); }
}
for (const floor of floors) {
  assert(Math.abs(floor.top - 11.78 * 7.75) < .001, 'Missing or doubled water surface');
  assert(Math.abs(floor.front - 11.78 * (floor.height - .014)) < .001, 'Missing or doubled water edge');
  assert(floor.fish > 0, 'Missing fish');
}

// In leak-story.lua the third tickle advances the stage and resets the count.
// Use the actual local-space travel from leak-part.lua, before scene scaling.
const lua = fs.readFileSync(path.join(__dirname, '../creator/logic/leak-part.lua'), 'utf8');
const motion = lua.match(/rest\.y\s*\+\s*([.\d]+)\s*\*\s*math\.sin\([^)]*\)\s*\+\s*tickle\s*\*\s*([.\d]+)/);
assert(motion, 'Recheck whale animation bounds after changes to leak-part.lua');
const whale = models.Whale.bounds;
const low = whale.min[1] - Number(motion[1]), high = whale.max[1] + Number(motion[1]) + 2 * Number(motion[2]);
assert(low > 9 + 1.4, 'Whale intrudes into the approach below the chin');
assert(high < models.F4.bounds.min[1] - .1, 'Whale intersects fourth-floor slab');
console.log('Validated', Object.keys(models).length, 'native GLBs,', Object.values(models).reduce((n, m) => n + m.count, 0), 'triangles');
console.log('Whale Y range (m):', low.toFixed(3), high.toFixed(3));
console.log('Water heights (m):', floors.map(f => f.height).join(', '));
console.log('Nearest fish Z per floor (m):', floors.map(f => f.maxFishZ.toFixed(3)).join(', '));
