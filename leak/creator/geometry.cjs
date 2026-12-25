'use strict';

// Native GLB preparation, before the individual meshes are merged by flatten().
function install(context) {
  const { THREE, group, mesh, plantPot } = context;
  context.lifeRing = function (parent, x, y, z, radius) {
    const ring = group(parent, x, y, z);
    // One continuous tube. Painted stripes meet at identical section planes
    // instead of intersecting a second tube with a different facet count.
    for (let i = 0; i < 8; i++) {
      const red = i % 2;
      const arc = Math.PI / (red ? 3 : 6);
      const section = new THREE.TorusGeometry(radius, radius * .31, 8, red ? 6 : 3, arc);
      mesh(ring, section, red ? 0xff633c : 0xfff1cb).rotation.z =
        Math.floor(i / 2) * Math.PI / 2 + (red ? 1 : -1) * Math.PI / 12;
    }
    return ring;
  };

  context.plantPot = function (...args) {
    const pot = plantPot(...args);
    for (const leaf of pot.children) {
      const g = leaf.geometry;
      if (g.type !== 'BufferGeometry' || g.attributes.position.count !== 18) continue;
      // Place each folded cross-section perpendicular to the leaf's spine.
      // A vertical section on an almost vertical stem folded the normals back
      // through the leaf at its base, creating dark triangular patches.
      const pos = g.attributes.position;
      const spine = [0, 2, 6, 10, 14, 17].map(i =>
        new THREE.Vector3(pos.getX(i), pos.getY(i), 0));
      for (let j = 1; j <= 4; j++) {
        const i = 4 * j - 3, c = spine[j];
        const t = spine[j + 1].clone().sub(spine[j - 1]).normalize();
        const width = pos.getZ(i + 1);
        pos.setXYZ(i, c.x - t.y * width * .36, c.y + t.x * width * .36, 0);
        pos.setXYZ(i + 2, c.x + t.y * width * .24, c.y - t.x * width * .24, 0);
      }
      // Keep the pointed tip and the folds crisp. Averaging four facets at
      // the tip can otherwise point a normal against its very small end face.
      leaf.geometry = g.toNonIndexed();
      leaf.geometry.computeVertexNormals();
    }
    return pot;
  };
}

// Replace a floor's raised crossing strips with an inlaid grid. Every spot
// on the walking surface has one upward-facing triangle layer, including
// where the two colours meet. Preserve the visible edge of the original slab.
function inlay(context, shell) {
  const { THREE, mesh } = context;
  const boxes = shell.children.filter(m => m.geometry?.type === 'BoxGeometry');
  const floor = boxes.find(m => m.geometry.parameters.height === .022 &&
    m.geometry.parameters.width === 11.94);
  const seams = boxes.filter(m => m.position.y === .009 && m.geometry.parameters.height === .008);
  if (!floor || seams.length !== 18) throw new Error('Unexpected apartment tile layout');
  const makeAxis = (outer, last) => {
    const edge = [-outer];
    for (let j = -last; j <= last; j++) edge.push(j - .009, j + .009);
    return edge.concat(outer);
  };
  const X = makeAxis(5.97, 5), Z = makeAxis(4.01, 3);
  const groups = [[], []], y = .013;
  for (let i = 0; i + 1 < X.length; i++) {
    for (let j = 0; j + 1 < Z.length; j++) {
      const a = X[i], b = X[i + 1], c = Z[j], d = Z[j + 1];
      groups[(i | j) & 1].push(a,y,c, a,y,d, b,y,d, a,y,c, b,y,d, b,y,c);
    }
  }
  for (let i = 0; i < 2; i++) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(groups[i], 3));
    g.computeVertexNormals();
    mesh(shell, g, i ? seams[0].material : floor.material);
  }
  shell.remove(...seams);
  const geo = floor.geometry;
  const indices = Array.from(geo.index.array);
  geo.setIndex(indices.filter(k => geo.attributes.normal.getY(k) < .5));
  geo.clearGroups();
  floor.scale.y = .028 / .022;
  floor.position.y = -.001;
}

function prepare(context, levels) {
  for (const [i, level] of levels.entries()) {
    const shell = level.getObjectByName(i === 4 ? 'RF' : 'F' + (i + 1));
    inlay(context, shell);
  }
  // Six capped half-spokes left 24 duplicate triangles inside the hub.
  // Use three continuous diameters in the same local coordinate system.
  const valve = levels[4].getObjectByName('Valve');
  const spokes = valve.children.filter(m => m.geometry?.parameters?.radiusTop === .06);
  if (spokes.length !== 6) throw new Error('Unexpected valve spoke layout');
  valve.remove(...spokes);
  for (let i = 0; i < 3; i++) {
    const x = .65 * Math.cos(i * Math.PI / 3), y = .65 * Math.sin(i * Math.PI / 3);
    context.rod(valve, [-x,-y,0], [x,y,0], .06, 0xf94636);
  }
}

module.exports = { install, prepare };
