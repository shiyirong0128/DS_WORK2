// node creator/collision-mesh.cjs. One static mesh per part, common origin.
// A WPrefab physicsColliderData component on an empty Group has no surface.
// These meshes supply the surface. Never add a Rigidbody to them or an ancestor:
// a convex hull would close the stairwell and seal the building.
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const THREE = require('../vendor/three.min.js');
const { flatten, glb } = require('../export.cjs');

const H = 4.5, halfRun = 2.65, inner = 6.04, outer = 8.44;
const material = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 });
const base = new THREE.Group(), upper = new THREE.Group(), guards = new THREE.Group();
function shape(parent, name, geo, x, y, z) {
  const m = new THREE.Mesh(geo, material);
  m.name = name;
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
function box(p, name, x, y, z, w, h, d, angle = 0) {
  const m = shape(p, name, new THREE.BoxGeometry(w, h, d), x, y, z);
  m.rotation.y = angle;
}
function prism(points, depth) {
  const face = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(face, { depth, bevelEnabled: false });
}
function floor(p, h, footprint) {
  // One support face across each threshold. Quay and ground floor share y=0.
  const slab = prism(footprint.map(([x, z]) => [x, -z]), .25);
  shape(p, 'floor', slab.rotateX(-Math.PI / 2), 0, h - .25, 0);
}
floor(base, 0, [[-10, 16], [10, 16], [10, 4.3], [outer, 4.3], [outer, -4.3],
  [inner, -4.3], [inner, -4.05], [-6.04, -4.05], [-6.04, 4.3], [-10, 4.3]]);
for (let storey = 1; storey <= 4; storey++) {
  const y = storey * H;
  floor(upper, y, [[-6.04, -4.05], [inner, -4.05], [inner, -4.3], [outer, -4.3],
    [outer, -halfRun], [inner, -halfRun], [inner, halfRun], [outer, halfRun],
    [outer, 4.3], [inner, 4.3], [inner, 4.05], [-6.04, 4.05]]);
  // A continuous incline under the 24 visible nosings. Extrude in X. Prism
  // ends are vertical so both landing seams match, even on the underside.
  const ramp = prism([[-halfRun, 0], [halfRun, H], [halfRun, H - .25], [-halfRun, -.25]], outer - inner);
  shape(upper, 'flight', ramp.rotateY(Math.PI / 2), inner, y - H, 0);
}

function walls(p, low, high) {
  const y = (low + high) / 2, h = high - low;
  box(p, 'west', -6, y, 0, .23, h, 8.66);
  box(p, 'back', 0, y, -3.975, 12.14, h, .21);
  box(guards, 'insideRail', 6, y, 0, .12, h, halfRun * 2);
  box(guards, 'outsideRail', 8.4, y, 0, .16, h, 8.65);
  for (const side of [-1, 1]) {
    box(guards, 'endRail', 7.2, y, side * 4.27, 2.5, h, .16);
    box(p, 'newel', 5.97, y, side * 4, .23, h, .59);
  }
}
walls(base, -.25, 4.25);
walls(upper, 4.25, 22);
// Leave the first storey open onto the entire entrance sill.
box(guards, 'highGuard', 0, 13.125, 4.03, 12, 17.75, .16);
box(base, 'underStair', 7.24, 1.7, -2.61, 2.4, 3.5, .12);
box(guards, 'topRail', 7.24, 20, 2.61, 2.4, 4, .12);
for (const side of [-1, 1]) {
  box(guards, 'quaySide', side * 9.54, 1.88, 10.16, .18, 4, 11.86);
  box(guards, 'quayWing', side * 7.82, 1.88, 4.32, 3.77, 4, .17);
}
box(guards, 'quayEnd', 0, 1.88, 15.9, 19.25, 4, .22);

// Only static furniture obstructs walking. Leave fish, tentacles, drops,
// the overhead whale and every water surface clear of the physical shell.
box(base, 'sofa', -2.73, .69, -1.93, 3.63, 1.38, 1.73);
box(base, 'bookshelf', .12, 1.23, -3.16, 2.12, 2.46, .85);
box(base, 'tv', 2.98, 1.14, -1.43, 2.66, 2.28, 1.12, -.273);
box(base, 'bucket', -1, .57, .6, 1.02, 1.14, 1.02);
box(base, 'planter', -5.05, .44, -.79, .49, .88, .49);
box(upper, 'jetty', -2.99, 5.04, -2.1, 4.46, 1.08, 2.62);
box(upper, 'angler', -2.23, 6.18, -1.09, .99, 2.31, 1);
// The fishing line is fixed. Keep it out of the avatar's head when approaching.
box(guards, 'float', 1.30, 5.43, 1, .56, 1.86, .56);
box(upper, 'fridge', .29, 5.91, -2.88, 1.56, 2.82, 1.5);
box(upper, 'galley', 2.87, 5.23, -2.89, 3.41, 1.46, 1.4);
box(upper, 'chest', -4.13, 9.78, .18, 1.72, 1.56, 1.04, .35);
// Low rounded lanterns sway in front of the reef, behind the interaction lane.
for (const [x, r] of [[-3.86,.43],[-1,.68],[2.41,.52]])
  box(upper, 'lamp', x, 14.57, -.85, 2*r, 2.14, 2*r);
for (const i of [2, 3]) box(upper, 'reef', -.9, i * H + .6, -2.7, 9.62, 1.2, 2.06);
box(upper, 'tank', -3.54, 19.75, -2.32, 2.55, 3.5, 2.52);
box(upper, 'tap', 1, 19.12, .55, 1.55, 2.24, .8);
box(upper, 'riser', 4.46, 20.6, .16, .34, 5.2, .34);
box(upper, 'planters', -5.29, 18.47, .26, .47, .94, 6.44);

// Verify support and clearance at the quay, rooms, both landing seams and
// across the width of all four flights using the authored triangle surfaces.
function verify() {
  const down = new THREE.Vector3(0, -1, 0);
  function surface(x, y, z) {
    const ray = new THREE.Raycaster(new THREE.Vector3(x, y + 1.35, z), down, 0, 1.37);
    const [hit] = ray.intersectObjects([base, upper], true);
    assert.ok(hit && Math.abs(hit.point.y - y) < .0001, 'No support or blocked at ' + [x, y, z]);
  }
  function segment(from, to, blocked) {
    const origin = new THREE.Vector3(...from);
    const direction = new THREE.Vector3(...to).sub(origin), distance = direction.length();
    const ray = new THREE.Raycaster(origin, direction.normalize(), 0, distance);
    const hit = ray.intersectObjects([base, upper, guards], true).length > 0;
    assert.equal(hit, blocked, 'Unexpected clearance ' + from + ' -> ' + to);
  }
  // Check the west and east gaps beside the quay, and the three exposed edges.
  for (const side of [-1, 1]) {
    segment([side * 8.9, .42, 5], [side * 8.9, .42, 4], true);
    segment([0, .42, 9], [side * 10.25, .42, 9], true);
  }
  segment([1.30, 5.40, 1.90], [1.30, 5.40, 1.00], true);
  segment([1.30, 5.40, 2.80], [1.30, 5.40, 1.72], false);
  segment([0, .42, 9], [0, .42, 16.2], true);
  for (const x of [-5.4, -1, 0, 4.8]) {
    for (let i = 0; i < 138; i++) surface(x, 0, 15.4 - i / 10);
  }
  for (let level = 0; level <= 4; level++) {
    const y = level * H;
    for (const x of [-5.4, -1, 0, 4.8]) {
      segment([x, y + .42, 3], [x, y + .42, 5], level > 0);
    }
    for (const side of [-1, 1]) {
      for (const z of [2.96, 3.18, 3.42]) {
        segment([5.12, y + .42, side * z], [7.7, y + .42, side * z], false);
      }
      segment([7.2, y + .42, side * 3.18], [7.2, y + .42, side * 5], true);
      segment([7.2, y + .42, side * 3.18], [9, y + .42, side * 3.18], true);
    }
    for (let i = 0; i < 127; i++) surface(-5.02 + i / 10, y, 3.19);
    if (level > 0) {
      for (let i = 0; i < 65; i++) surface(5.12, y, -3.17 + i / 10);
      for (let i = 0; i < 26; i++) surface(5.12 + i / 10, y, -3.17);
    }
    if (level === 4) continue;
    for (const x of [6.42, 6.79, 7.2, 7.61, 8.02]) {
      for (const h of [.14, .84, 1.35]) {
        segment([x, y + h, halfRun], [x, y + h + H, -halfRun], false);
      }
      for (let i = -12; i <= 118; i++) {
        surface(x, y + H * Math.max(0, Math.min(1, i / 106)), halfRun - i * .05);
      }
    }
  }
}

base.updateWorldMatrix(true, true);
upper.updateWorldMatrix(true, true);
guards.updateWorldMatrix(true, true);
verify();
const output = path.resolve(process.argv[2] || path.join(__dirname, '../../.qa/leak/parts'));
fs.mkdirSync(output, { recursive: true });
for (const [name, parent] of [['CollisionBase', base], ['CollisionUpper', upper], ['Guards', guards]]) {
  const batch = flatten(parent, name + '_mesh');
  assert.equal(batch.rejected, 0);
  for (let i = 0; i < batch.count; i++) assert.equal(batch.data[i * 28 + 27], 0);
  const bytes = glb([{ name: name + '_root', batches: [batch] }]);
  const file = path.join(output, name + '.glb');
  if (!fs.existsSync(file) || !fs.readFileSync(file).equals(bytes)) fs.writeFileSync(file, bytes);
  console.log(name, batch.indices.length / 3, 'triangles', batch.bounds.min.toArray(), batch.bounds.max.toArray());
}
