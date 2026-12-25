'use strict';

// Interactive camera clearance. All values below are in the apartment's
// local coordinates, before the single 0.76x scale on LeakHouse.
module.exports = function waterline(ctx, levels) {
  const { THREE, mesh, wetMaterial, cotton, ball, hoop } = ctx;
  const whale = levels[2].getObjectByName('wet/whale');
  whale.position.y = 2.49;
  whale.rotation.z = .10;
  whale.scale.setScalar(.78);

  // Each floor gets one free surface and one front edge, sharing a seam.
  // The old stack of overlapping double-sided boxes drew the same water
  // three times and carried a transparent bottom through the floor tiles.
  const heights = [.135, .28, .39, .5];
  const tints = [0x52daf5, 0x38dbe8, 0x28c4e9, 0x188ed8];
  // Keep the central path and the space between each clue and camera clear.
  const shoals = [
    [[-3.62,1.26],[2.92,.70],[-2.52,.90]],
    [[-4.34,.72],[-3.07,1.10],[3.72,.02],[4.56,.43]],
    [[-2.12,-.46],[-.95,-.18],[3.75,-.73],[4.47,-.15]],
    [[-5.19,-.72],[3.80,-.60],[4.65,-.14]]
  ];
  for (let i = 0; i < 4; i++) {
    const level = levels[i], pool = level.getObjectByName('wet/pool' + i);
    const h = heights[i], w = 5.89, front = 3.94, back = -3.81;
    pool.position.y = h;
    pool.clear();
    const top = new THREE.PlaneGeometry(2*w, front-back).rotateX(-Math.PI/2);
    mesh(pool, top, wetMaterial(tints[i], .42), 0, 0, (front+back)/2);
    mesh(pool, new THREE.PlaneGeometry(2*w, h-.014),
      wetMaterial(tints[i], .68), 0, -(h-.014)/2, front);
    const rand = ctx.rand32(128+i);
    for (let j=0; j<20; j++) {
      const x = (j%5-2)*2.10+rand()-.5, z = Math.floor(j/5)*1.4-1.60+rand()*.65;
      ball(pool,x,.019,z,.09+rand()*.19,.012,.027,0xcdffff,7,3);
    }
    const fish = level.children.filter(m => m.name.startsWith('wet/fish'));
    fish.forEach((f,j) => {
      if (!shoals[i][j]) { level.remove(f); return; }
      const [x,z] = shoals[i][j];
      f.position.set(x, Math.max(.215,h+.036), z);
      f.scale.setScalar(.74);
      f.rotation.y = x < 0 ? 0 : Math.PI;
    });
  }

  // Lower the float and its line by the same amount as the new waterline.
  const bob = levels[1].getObjectByName('Fishing_Float');
  const line = bob.parent.children.find(m =>
    m.geometry?.parameters?.radiusTop === .012 && Math.abs(m.position.x-1.3)<.001);
  if (!line) throw Error('Missing vertical fishing line');
  const delta = bob.position.y - heights[1];
  line.scale.y = 1 + delta/line.geometry.parameters.height;
  line.position.y -= delta/2;
  bob.position.y = heights[1];
  hoop(bob,0,.025,0,.255,.015,0xc9fffd,22);
  hoop(bob,0,.025,0,.395,.011,0x88f5fc,24);

  // Cap the cut faces of each rainbow band with two small banks of clouds.
  const sunny = levels[4].getObjectByName('Sunny');
  for (const sign of [-1,1]) cotton(sunny, .34+sign*4.54, 2.46, -3.44, .68);
};
