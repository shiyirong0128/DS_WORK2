// Run from any directory with node creator/split.cjs. Source scene files are
// evaluated once. The offline viewer and the full-building GLBs are untouched.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const THREE = require('../vendor/three.min.js');
const { flatten, glb } = require('../export.cjs');

const output = path.resolve(process.argv[2] || path.join(__dirname, '../../.qa/leak/parts'));
fs.mkdirSync(output, { recursive: true });
const context = { THREE, console };
for (const script of ['core', 'furniture', 'marine', 'house', 'island']) {
  const filename = path.resolve(__dirname, '../src', script + '.js');
  vm.runInNewContext(fs.readFileSync(filename, 'utf8'), context, { filename });
}
const geometry = require('./geometry.cjs');
geometry.install(context);
const { levels } = context.buildHouse();
geometry.prepare(context, levels);
require('./waterline.cjs')(context, levels);
const parts = [];
const xyz = v => v.toArray().map(n => +n.toFixed(6));
const bounds = b => ({ min: xyz(b.min), max: xyz(b.max) });

function save(name, objects, role, hidden = false) {
  const children = Array.isArray(objects) ? objects : [objects];
  for (const child of children) child.updateWorldMatrix(true, true);
  const batch = flatten({ children, userData: {} }, name);
  if (!batch.count) throw new Error('Missing meshes in ' + name);
  const center = batch.bounds.getCenter(new THREE.Vector3());
  const world = bounds(batch.bounds);
  const size = xyz(batch.bounds.getSize(new THREE.Vector3()));
  batch.bounds.makeEmpty();
  const point = new THREE.Vector3();
  for (let i = 0; i < batch.data.length; i += 28) {
    for (let axis = 0; axis < 3; axis++) {
      const at = i + 4 * axis;
      const n = Math.fround(batch.data.readFloatLE(at) - center.getComponent(axis));
      batch.data.writeFloatLE(n, at);
      point.setComponent(axis, n);
    }
    batch.bounds.expandByPoint(point);
  }
  const file = name + '.glb';
  const binary = glb([{ name: name + '_root', batches: [batch] }]);
  const dest = path.join(output, file);
  if (!fs.existsSync(dest) || !fs.readFileSync(dest).equals(binary)) fs.writeFileSync(dest, binary);
  const info = { name, file, role, hidden, center: xyz(center), size, bounds: world,
    localBounds: bounds(batch.bounds), vertices: batch.count,
    triangles: batch.indices.length / 3, bytes: binary.length };
  parts.push(info);
  console.log(name, info.center, info.triangles);
}

for (const [i, level] of levels.entries()) {
  const byName = name => level.children.find(child => child.name === name);
  const id = ['F1', 'F2', 'F3', 'F4', 'Roof'][i];
  const core = byName(i === 4 ? 'RF' : id);
  save(id, i === 0 ? [core, byName('Pail')] : core, 'architecture');
}

const pieces = levels.flatMap(level => level.children);
const one = name => pieces.find(child => child.name === name);
save('Water', pieces.filter(o => /^wet\/(pool|fish|drop)/.test(o.name)), 'drain');
save('Whale', one('wet/whale'), 'swim');
for (let i = 0; i < 3; i++) save('Jelly' + (i+1), one('wet/jelly' + i), 'float');
save('Valve', one('Valve'), 'turn');
save('Cloud', one('Cloud'), 'float');
save('Shower', one('wet/shower'), 'shutoff');
save('Rainbow', one('Sunny'), 'reveal', true);

function landscape() {
  const scene = new THREE.Group();
  const { batch } = context;
  let seaAttributes;
  // Adapt the offline diorama before its meshes are combined. The new quay
  // replaces the low jetty, and a walking camera doesn't need a sea skirt.
  context.batch = root => {
    for (const m of [...root.children]) {
      const { x, y, z } = m.position;
      if (z > 6 && x < -2 && x > -6 && y < 0) root.remove(m);
      else if (m.geometry?.parameters?.height === 42 && y < -20) root.remove(m);
    }
    // Keep distant waves and clouds light enough for a mobile renderer.
    root.traverse(m => {
      if (m.geometry?.type !== 'SphereGeometry') return;
      if (m.scale.y === .044) m.geometry = new THREE.SphereGeometry(1, 5, 3);
      else if (m.material.color.getHex() === 0xfffdf4) m.geometry = new THREE.SphereGeometry(1, 9, 6);
    });
    const result = batch(root);
    if (root.position.y === -1.65) {
      // The original renderer repaints its orthographic skirt at radius 42.
      // Save the unmodified colour seams for the full 3D landscape instead.
      const a = result.children[0].geometry.attributes;
      seaAttributes = { normal: a.normal.clone(), color: a.color.clone() };
    }
    return result;
  };
  try {
    const { sea } = context.buildIsland(scene);
    if (seaAttributes) Object.assign(sea.children[0].geometry.attributes, seaAttributes);
  }
  finally { context.batch = batch; }
  addQuay(scene);
  return scene;
}

// The walkable surface is a single solid slab with an inlaid mosaic at y=0.
// A shallow tongue meets the flat part of the rounded entrance threshold.
function addQuay(scene) {
  const { group, box, cyl, rod, bend, lifeRing, ball, mesh } = context;
  const p = group(scene), teal = 0x13847c, ink = 0x194465, cream = 0xfff1cb;
  const brass = 0xffb422, coral = 0xf56345;
  box(p, 0, -1.035, 10.15, 20, 1.93, 11.7, 0xeab479);
  box(p, 0, -1.34, 10.15, 20.24, .22, 11.91, cream);
  box(p, 0, -.32, 10.15, 20.1, .22, 11.8, teal);
  box(p, 0, -.18, 10.15, 20.16, .11, 11.86, cream);
  box(p, 0, -.195, 4.218, 12.2, .39, .164, cream);
  // Use a custom top surface rather than coplanar decals or raised steps.
  const faces = new Map();
  function tile(x0, z0, x1, z1, c) {
    if (!faces.has(c)) faces.set(c, []);
    faces.get(c).push(x0,0,z0, x0,0,z1, x1,0,z1, x0,0,z0, x1,0,z1, x1,0,z0);
  }
  const sandstone = [0xffe0a3, 0xffe8b9, 0xffe2ae, 0xffe9ba, 0xffdfae];
  const rnd = context.rand32(136);
  for (let i = 0; i < 20; i++) {
    for (let j = 0; j < 12; j++) {
      const x = i - 10, z = 4.3 + .975 * j;
      const rim = i === 0 || i === 19 || j === 11;
      const shade = rim ? ((i+j)%2 ? 0x59bba5 : 0x41a59a) : sandstone[Math.floor(rnd()*5)];
      tile(x, z, x+1, z+.975, shade);
    }
  }
  for (const [c, coords] of faces) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3));
    g.computeVertexNormals();
    mesh(p, g, c);
  }
  // Inset perimeter walls close the 7 cm apron below the top surface.
  for (const x of [-9.96, 9.96]) box(p, x, -.046, 10.15, .08, .09, 11.7, cream);
  for (const z of [4.34, 15.96]) box(p, 0, -.046, z, 19.84, .09, .08, cream);
  // Place hardware outside the central sight line and clear of the stairs.
  for (const side of [-1, 1]) {
    const x = side * 9.47;
    for (let j = 0; j <= 4; j++) {
      const z = 5.61 + 2.44 * j;
      cyl(p, x, .39, z, .124, .146, 1.24, ink, 10);
      cyl(p, x, .84, z, .133, .133, .108, cream, 10);
      cyl(p, x, 1.012, z, .148, .148, .09, brass, 10);
      if (j) bend(p, [[x,.78,z-2.44],[x,.49,z-1.22],[x,.78,z]], .041, cream, 8);
      if (j === 0 || j === 4) {
        cyl(p, x, 1.29, z, .04, .04, .51, teal, 8);
        ball(p, x, 1.58, z, .206, .22, .206, cream, 10, 6);
        cyl(p, x, 1.775, z, .06, .247, .15, coral, 10);
      }
    }
    const buoy = lifeRing(p, side*9.294, .63, 10.49, .393);
    buoy.rotation.y = -side*Math.PI/2;
    for (let j=0;j<3;j++) {
      const x0 = side * (6.48 + j*1.04);
      rod(p, [x0,-1.86,15.76], [x0,.14,15.76], .151, ink, 10);
      cyl(p, x0,.143,15.76,.178,.178,.067, cream,10);
    }
  }
}

save('Island', landscape(), 'environment');
const manifest = {
  units: 'metres',
  coordinates: 'Three.js right-handed, +X right, +Y up, +Z towards the front quay',
  placement: 'Place each GLB at center with identity rotation and unit scale. Bounds are in world coordinates.',
  quay: { min: [-10, -2, 4.3], max: [10, 0, 16] },
  threshold: { min: [-6.1, -.39, 4.136], max: [6.1, 0, 4.3] },
  valvePivot: [1, 19.4, .8],
  parts
};
fs.writeFileSync(path.join(output, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
