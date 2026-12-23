// All dimensions are in metres. The profile runs from tail to nose along +X.
// A one-point ring closes a shape. Adjacent colour regions share smooth normals.
function marineShell(parent, rows, colourAt) {
  const pos = [], rings = [], faces = [], parts = new Map();
  const count = Math.max(...rows.map(row => row.length));
  for (const row of rows) {
    rings.push(row.map(point => {
      pos.push(...point);
      return pos.length / 3 - 1;
    }));
  }
  for (let i = 1; i < rings.length; i++) {
    const first = rings[i - 1], next = rings[i];
    for (let j = 0; j < count; j++) {
      const a = first[j % first.length], b = next[j % next.length];
      const c = next[(j + 1) % next.length], d = first[(j + 1) % first.length];
      const colour = typeof colourAt === 'function' ? colourAt(i - 1, j) : colourAt;
      if (!parts.has(colour)) parts.set(colour, []);
      const section = parts.get(colour);
      if (b !== c) { faces.push(a, b, c); section.push(a, b, c); }
      if (a !== d) { faces.push(a, c, d); section.push(a, c, d); }
    }
  }
  const base = new THREE.BufferGeometry();
  base.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  base.setIndex(faces);
  base.computeVertexNormals();
  if (parts.size === 1) {
    mesh(parent, base, parts.keys().next().value);
    return;
  }
  // Export independent primitives without unused vertices on either side.
  for (const [colour, indices] of parts) {
    const geometry = new THREE.BufferGeometry();
    const lookup = new Map(), points = [], normals = [];
    geometry.setIndex(indices.map(k => {
      if (!lookup.has(k)) {
        lookup.set(k, lookup.size);
        for (let i = 3*k; i < 3*k + 3; i++) {
          points.push(pos[i]);
          normals.push(base.attributes.normal.array[i]);
        }
      }
      return lookup.get(k);
    }));
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    mesh(parent, geometry, colour);
  }
}

// Swept elliptical sections. Keeping a fixed transverse axis prevents twists
// at inflection points on a flipper, a branch or a jellyfish's trailing arms.
function marineSweep(parent, profile, axis, segments, colour) {
  const u = new THREE.Vector3(...axis).normalize();
  const centers = profile.map(p => new THREE.Vector3(...p));
  const rows = profile.map(([x, y, z, width, depth = width], i) => {
    if (!width) return [[x, y, z]];
    const direction = centers[Math.min(i + 1, centers.length - 1)].clone()
      .sub(centers[Math.max(i - 1, 0)]);
    const v = u.clone().cross(direction).normalize();
    return Array.from({ length: segments }, (_, j) => {
      const angle = 2 * Math.PI * j / segments;
      return centers[i].clone().addScaledVector(u, width * Math.cos(angle))
        .addScaledVector(v, depth * Math.sin(angle)).toArray();
    });
  });
  marineShell(parent, rows, colour);
}

function whale(parent, x, y, z) {
  const body = group(parent, x, y, z);
  body.name = 'Bluebell';
  const blue = 0x307dc0, fin = 0x2461a5, ivory = 0xfff3d9, ink = 0x112a52;
  // x, spine height, vertical and horizontal radii, relative lip height.
  const shape = [
    [-2.35, .71, 0, 0, -.43], [-2.20, .69, .17, .18, -.52],
    [-2.04, .61, .21, .20, -.60], [-1.83, .47, .24, .24, -.66],
    [-1.61, .32, .29, .29, -.70], [-1.38, .18, .36, .37, -.71],
    [-1.12, .08, .46, .47, -.72], [-.83, .01, .59, .59, -.69],
    [-.51, -.02, .73, .72, -.65], [-.17, -.03, .88, .84, -.59],
    [.19, -.03, 1.01, .96, -.53], [.56, -.02, 1.12, 1.06, -.46],
    [.93, -.01, 1.19, 1.13, -.43], [1.25, 0, 1.22, 1.16, -.39],
    [1.51, 0, 1.22, 1.15, -.32], [1.74, 0, 1.21, 1.12, -.24],
    [1.92, 0, 1.18, 1.08, -.17], [2.04, 0, 1.15, 1.04, -.17],
    [2.17, 0, 1.11, .99, -.21], [2.31, -.01, 1.05, .92, -.26],
    [2.46, -.02, .95, .83, -.29], [2.60, -.04, .82, .72, -.32],
    [2.71, -.07, .68, .61, -.33], [2.80, -.11, .53, .49, -.34],
    [2.86, -.16, .39, .37, -.34], [2.90, -.22, .26, .26, -.31],
    [2.92, -.27, .15, .15, -.24], [2.93, -.30, 0, 0, 0]
  ];
  const point = ([a, b, ry, rz], angle, extra = 0) =>
    [a, b + (ry + extra) * Math.sin(angle), (rz + extra) * Math.cos(angle)];
  const rows = shape.map(row => {
    if (!row[2]) return [point(row, 0)];
    const theta = Math.asin(row[4]);
    return Array.from({ length: 36 }, (_, j) => point(row, j < 22
      ? theta + (Math.PI - 2 * theta) * j / 22
      : Math.PI - theta + (Math.PI + 2 * theta) * (j - 22) / 14));
  });
  marineShell(body, rows, (_, j) => j < 22 ? blue : ivory);
  const axis = [1, 0, 0];
  marineSweep(body, [
    [-.48, .45, 0, 0], [-.48, .59, 0, .52, .14], [-.52, .77, 0, .34, .11],
    [-.64, .94, 0, .19, .075], [-.79, 1.05, 0, .085, .04], [-.88, 1.07, 0, 0]
  ], axis, 10, fin);
  for (const side of [-1, 1]) {
    // The tail is banked, so its two lobes read separately in elevation.
    const banks = [
      [-2.07, .63, 0, 0], [-2.17, .71, .10, .27, .14],
      [-2.32, .80, .29, .44, .15], [-2.44, .89, .53, .46, .14],
      [-2.58, .96, .78, .41, .11], [-2.75, 1.00, .99, .32, .09],
      [-2.92, 1.06, 1.14, .19, .068], [-3.06, 1.11, 1.21, .09, .04],
      [-3.16, 1.16, 1.23, 0]
    ];
    marineSweep(body, banks.map(([a,b,c,w,h]) => [a,b-.43*c*side,c*side,w,h]),
      axis, 12, blue);
    marineSweep(body, [
      [.72, -.25, .81, 0], [.71, -.26, .94, .33, .17],
      [.58, -.35, 1.12, .39, .19], [.40, -.48, 1.31, .39, .16],
      [.15, -.62, 1.49, .35, .13], [-.11, -.73, 1.62, .27, .10],
      [-.32, -.80, 1.68, .16, .07], [-.45, -.83, 1.72, .08, .035],
      [-.54, -.84, 1.74, 0]
    ].map(([a,b,c,w,h]) => [a,b,c*side,w,h]), axis, 12, fin);
    const eye = group(body, 1.62, .07, side*1.126);
    eye.rotation.y = side*.14;
    ball(eye, 0, 0, 0, .186, .195, .077, ink, 14, 10);
    ball(eye, .046, .065, side*.073, .052, .053, .018, 0xffffff, 8, 5);
    ball(eye, -.055, -.044, side*.073, .024, .023, .012, 0xdaefff, 6, 4);
    ball(body, 1.30, -.161, side*1.143, .174, .081, .035, 0xfc9995, 10, 6);
    // Pale markings lie tangent to the curved skin.
    for (const [index, angle, r] of [[4,.42,.046],[6,.35,.082],[7,.68,.055],
      [8,.43,.128],[9,.85,.069],[10,.57,.09],[12,1.01,.055]]) {
      const a = point(shape[index], angle);
      const spot = ball(body, a[0], a[1], a[2]*side, r*1.28, r, r*.44,
        0x7bd6e4, 8, 5);
      spot.rotation.order = 'YXZ';
      spot.rotation.x = -side*angle;
      spot.rotation.y = -side*.33;
    }
    // Each groove converges under the chin, following the skin profile.
    for (const fraction of [.17, .42, .70]) {
      const curve = shape.slice(7, 26).map((row, i) => {
        const theta = Math.asin(row[4]);
        const [a,b,c] = point(row, theta - (Math.PI/2 + theta)*fraction, .002);
        return [a,b,c*side, i === 0 || i === 18 ? 0 : .014];
      });
      marineSweep(body, curve, [0,1,0], 5, 0x9ac8cf);
    }
    const smile = shape.slice(16).map((row, i) => {
      const [a,b,c] = point(row, Math.asin(row[4]), .003);
      return [a,b,c*side, i === 0 ? .032 : .024];
    });
    smile[smile.length - 1] = [2.938,-.30,0,.024];
    const [a,b,c] = smile[0];
    ball(body, a,b,c, .043,.043,.043, ink, 8, 5);
    marineSweep(body, smile, [0,1,0], 7, ink);
    const vent = ball(body, 1.12, 1.203, side*.08, .081,.016,.038, fin, 8, 4);
    vent.rotation.y = side*.4;
  }
  body.rotation.y = -.12;
  return body;
}

function fish(parent, x, y, z, size = .55, color = 0xff8d38) {
  const root = group(parent, x, y, z);
  root.name = 'ReefFish';
  root.scale.setScalar(size);
  const shade = new THREE.Color(color).multiplyScalar(.64).getHex();
  const sections = [
    [-.51,0,.184,.036],[-.386,0,.134,.044],[-.31,0,.054,.037],
    [-.25,0,.079,.05],[-.17,0,.134,.079],[-.11,0,.17,.102],
    [.04,0,.215,.13],[.14,0,.216,.134],[.215,0,.201,.127],
    [.34,0,.155,.105],[.447,-.007,.084,.059],[.5,-.017,0,0]
  ];
  const rings = [[[-.427,0,0]], ...sections.map(([a,b,ry,rz],i) =>
    Array.from({length: ry ? 10 : 1}, (_, j) => {
      const t = 2*Math.PI*j/10;
      return [a + (i === 0 ? .098*Math.cos(t)**2 : 0), b + ry*Math.sin(t), rz*Math.cos(t)];
    }))];
  marineShell(root, rings, i => i < 3 ? shade : (i === 5 || i === 8 ? 0xfff6dc : color));
  marineSweep(root, [[.04,.12,0,0],[.025,.182,0,.149,.031],
    [-.038,.257,0,.084,.028],[-.12,.286,0,0]], [1,0,0], 6, shade);
  for (const side of [-1,1]) {
    ball(root, .321, .047, side*.105, .039,.044,.022, 0x14304e, 7, 4);
    ball(root, .333, .062, side*.124, .012,.012,.008, 0xffffff, 5, 3);
    marineSweep(root, [[.085,0,.093*side,0],[.032,-.027,.134*side,.074,.028],
      [-.034,-.068,.158*side,.057,.02],[-.108,-.119,.161*side,0]],
      [1,0,0], 6, shade);
  }
  return root;
}

function jelly(parent, x, y, z, size = 1) {
  const root = group(parent, x, y, z);
  root.name = 'LanternJelly';
  root.scale.setScalar(size);
  const bell = [[.094,0],[.102,.21],[.077,.304],[.125,.322],
    [.236,.31],[.334,.282],[.43,.209],[.486,.121],[.51,0]];
  marineShell(root, bell.map(([h,r],i) =>
    Array.from({length: r ? 24 : 1}, (_, j) => {
      const t = Math.PI*j/12;
      const wave = (i === 2 || i === 3) ? .031 * Math.cos(8*t) : 0;
      return [r*Math.cos(t), h + wave, r*Math.sin(t)];
    })), i => i < 2 ? 0xe36b89 : i === 2 ? 0xffdfaa : i < 5 ? 0xff8d94 : 0xffb3af);
  for (let i = 0; i < 6; i++) {
    const t = i * Math.PI/3;
    const length = i % 2 ? .48 : .61;
    marineSweep(root, Array.from({length: 8}, (_,j) => {
      const q = j/7;
      return [.187*Math.cos(t) + .045*Math.sin(t + 9*q), .139-length*q,
        .175*Math.sin(t) + .04*Math.cos(t + 7*q), j === 0 || j === 7 ? 0 : .037-.017*q];
    }), [1,0,0], 6, i % 2 ? 0xf989a5 : 0xffcdad);
  }
  for (const side of [-1,1]) {
    ball(root, side*.104,.215,.293, .025,.035,.018, 0x512b50, 6, 4);
    ball(root, side*.168,.19,.267, .032,.016,.011, 0xec537a, 6, 4);
  }
  return root;
}

function coral(parent, x, y, z, size = .85, color = 0xf96559) {
  const root = group(parent,x,y,z);
  root.name = 'SeaFan';
  root.scale.setScalar(size);
  const tips = new THREE.Color(color).lerp(new THREE.Color(0xffdda9), .37).getHex();
  const branch = (points) => {
    const [a,b,c,r] = points.at(-1);
    const [x0,y0,z0,r0] = points[0];
    const closed = [[x0,y0-.6*r0,z0,0], ...points,
      [a,b + .66*r,c,.76*r], [a,b + r,c,0]];
    marineSweep(root, closed, [1,0,0], 7, i => i >= closed.length-3 ? tips : color);
  };
  branch([[0,.078,0,.135],[-.035,.21,.015,.112],[.05,.42,.023,.09],
    [.04,.58,0,.075],[-.062,.79,0,.064],[-.055,.94,-.015,.059]]);
  branch([[-.024,.143,.01,.087],[-.24,.26,.045,.086],[-.29,.42,.038,.071],
    [-.257,.59,-.02,.063],[-.266,.722,-.04,.058]]);
  branch([[-.282,.375,.02,.063],[-.452,.453,.07,.056],[-.477,.593,.087,.049]]);
  branch([[.03,.35,0,.08],[.265,.472,-.066,.071],[.283,.644,-.048,.061],
    [.239,.797,-.052,.059]]);
  branch([[.27,.533,-.05,.054],[.43,.63,-.034,.051],[.455,.693,-.031,.047]]);
  branch([[.023,.174,.017,.072],[.169,.27,.207,.065],[.203,.423,.21,.059]]);
  branch([[.04,.55,0,.051],[.005,.625,-.188,.052],[.034,.728,-.217,.044]]);
  return root;
}
