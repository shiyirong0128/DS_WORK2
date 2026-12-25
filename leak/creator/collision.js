// Scene SDK operation, run via "authoring prefab execute ... --file collision.js".
// Attach the named GLBs first. CollisionBase, CollisionUpper and Guards share the
// uncentred Three.js origin. With the creator's X reflection their Unity-local
// positions are both (0,0,0), at the same scale and rotation as the building.
const FIRST_FLOOR_ONLY = false;
const BASE_MODEL = 'CollisionBase';
const UPPER_MODEL = 'CollisionUpper';
const VISUALS = ['Island', 'F1', 'F2', 'F3', 'F4', 'Roof', 'Water', 'Whale',
  'Jelly1', 'Jelly2', 'Jelly3', 'Valve', 'Cloud', 'Shower', 'Rainbow'];

const type = 'physicsColliderData';
const physical = await scene.components.schema(type);
if (!physical.writable) throw new Error('Current SDK cannot configure physical surfaces.');

async function pages(read) {
  const items = [];
  let cursor;
  do {
    const page = await read(cursor ? {cursor, limit: 50} : {limit: 50});
    items.push(...page.items);
    cursor = page.nextCursor;
    if (page.truncated && !cursor) throw new Error('Incomplete SDK query');
  } while (cursor);
  return items;
}

const fields = ['handle', 'name', 'parent', 'active', 'componentTypes', 'layer'];
const all = await pages(options => scene.nodes.query({}, {...options, fields}));
const rows = new Map(all.map(row => [row.handle, row]));
function descendant(row, handle) {
  for (let r = row; r; r = rows.get(r.parent)) if (r.handle === handle) return true;
  return false;
}
function model(name, required) {
  const named = all.filter(row => row.name === name);
  // A GLB mesh often has the same name as its instance. Only the outer
  // instance wins, and unrelated duplicates must be resolved by the author.
  const candidates = named.filter(r => !named.some(q => r !== q && descendant(r, q.handle)));
  if (candidates.length > 1) throw new Error('Ambiguous model: ' + name);
  if (!candidates.length && required) throw new Error('Missing model: ' + name);
  if (!candidates.length) return null;
  const root = candidates[0];
  const nodes = all.filter(r => descendant(r, root.handle) && (r === root ||
    r.componentTypes.some(c => c === type || c === 'glbSliceData' || c === 'aigcModelData')));
  if (!nodes.some(r => r.componentTypes.some(c => c === 'glbSliceData' || c === 'aigcModelData'))) {
    throw new Error(name + ' must be an imported GLB instance with real geometry.');
  }
  return {root, nodes: nodes.map(r => r.handle)};
}

const base = model(BASE_MODEL, true);
const upper = model(UPPER_MODEL, !FIRST_FLOOR_ONLY);
const guards = model('Guards', true);
const visuals = VISUALS.map(name => model(name, name === 'F1')).filter(Boolean);
const solid = [...base.nodes, ...(!FIRST_FLOOR_ONLY ? upper.nodes : [])];
const decorative = visuals.flatMap(v => v.nodes);
if (new Set([...solid, ...guards.nodes, ...decorative]).size !== solid.length + guards.nodes.length + decorative.length) {
  throw new Error('Place collision geometry and visible models on independent branches.');
}

async function configure(handles, enableCollision, layer = 0) {
  const values = {enableCollision, enableRigidBody: false};
  for (let index = 0; index < handles.length; index += 25) {
    const nodes = handles.slice(index, index + 25);
    const prior = await scene.components.get({nodes, type});
    if (prior.items.length !== nodes.length || prior.truncated) throw new Error('Incomplete component read.');
    const add = [], set = [];
    for (const row of prior.items) {
      if (row.values === null) add.push(row.node);
      else if (row.values.enableCollision !== enableCollision || row.values.enableRigidBody) set.push(row.node);
    }
    if (add.length) await scene.components.add({nodes: add, type, values});
    if (set.length) await scene.components.set({nodes: set, type, values});
    if (enableCollision) await scene.nodes.update(nodes, {layer});
    const check = await scene.components.get({nodes, type});
    if (check.items.length !== nodes.length || check.items.some(r =>
      r.values?.enableCollision !== enableCollision || r.values.enableRigidBody)) {
      throw new Error('Collision verification failed.');
    }
  }
}
await configure(decorative, false);
await configure(solid, true);
// With the avatar controller in Creator 2.0.2, layer 9 blocks walking but
// leaves the camera free to look through the open section and stair rails.
// Actual walls, furniture and walkable surfaces stay on the default layer.
await configure(guards.nodes, true, 9);
const rail = await scene.nodes.get(guards.nodes, {fields: ['name', 'active', 'layer']});
if (rail.items.length !== guards.nodes.length || rail.items.some(n => !n.active || n.layer !== 9))
  throw new Error('Invalid rail layer.');
await scene.nodes.update([base.root.handle], {active: true});
if (upper) await scene.nodes.update([upper.root.handle], {active: !FIRST_FLOOR_ONLY});
const active = await scene.nodes.get(solid, {fields: ['name', 'active', 'layer']});
if (active.items.length !== solid.length || active.items.some(node => !node.active || node.layer !== 0)) {
  throw new Error('Support surface is inactive or on the wrong layer.');
}
return {
  firstFloorOnly: FIRST_FLOOR_ONLY,
  solid: active.items,
  visuals: visuals.map(v => v.root.name),
  placement: await scene.transforms.get({nodes: [base.root.handle, ...(upper ? [upper.root.handle] : [])], space: 'world'})
};
