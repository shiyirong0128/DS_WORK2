// Local metres. The apartment opens towards +Z, with a clear path along its front.
function plantPot(p, x, y, z, s) {
  const pot = group(p, x, y, z);
  pot.scale.setScalar(s);
  cyl(pot, 0, .135, 0, .163, .116, .27, 0xc46040, 12);
  cyl(pot, 0, .25, 0, .175, .174, .056, 0xffbe7c, 12);
  cyl(pot, 0, .28, 0, .15, .15, .009, 0x543c37, 12);
  // Four facets across a folded leaf keep both the tip and the underside readable.
  for (let i = 0; i < 9; i++) {
    const tier = Math.floor(i / 3);
    const reach = [.375, .267, .124][tier];
    const height = [.35, .53, .74][tier] * (1 - .05 * (i % 3));
    const pos = [0, .262, 0], triangles = [];
    for (let j = 1; j < 5; j++) {
      const t = j / 5;
      const h = height * (1 - (1 - t) ** 1.5) + (.2 - tier * .06) * Math.sin(Math.PI * t);
      const r = reach * t, w = .097 * Math.sin(Math.PI * t) * (1 - tier * .09);
      pos.push(r, .26 + h + w * .36, 0, r, .26 + h, w, r, .26 + h - w * .24, 0, r, .26 + h, -w);
      for (let k = 0; k < 4; k++) {
        const a = (j - 1) * 4 + 1 + k, b = (j - 1) * 4 + 1 + (k + 1) % 4;
        if (j === 1) triangles.push(0, b, a);
        else triangles.push(a - 4, b - 4, a, b - 4, b, a);
        if (j === 4) triangles.push(a, b, 17);
      }
    }
    pos.push(reach, .26 + height, 0);
    const leaf = new THREE.BufferGeometry();
    leaf.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    leaf.setIndex(triangles);
    leaf.computeVertexNormals();
    mesh(pot, leaf, [0x297764, 0x329879, 0x73b75c, 0x479963][i % 4]).rotation.y = 2.4 * i;
  }
  return pot;
}

function living(p) {
  const dark = 0x263f50, brass = 0xd0913a, oak = 0xb56942, teak = 0x804438;
  const cream = 0xffe9b3, vermilion = 0xb94739, coral = 0xf56c55, mint = 0x46b2a7;
  const room = group(p);
  room.name = '01_Living_Room';

  // The two seat cushions and split back follow the centre seam of the frame.
  const sofa = group(room, -2.73, 0, -1.93);
  sofa.name = 'Coral_Sofa';
  for (const side of [-1, 1]) {
    for (const z of [-.59, .59]) {
      cyl(sofa, side * 1.49, .221, z, .094, .063, .43, teak, 7).rotation.z = side * .12;
    }
  }
  box(sofa, 0, .406, 0, 3.42, .124, 1.52, teak);
  roundBox(sofa, 0, .578, 0, 3.64, .32, 1.75, .117, vermilion);
  roundBox(sofa, 0, 1.08, -.69, 3.52, 1.3, .42, .17, vermilion).rotation.x = -.095;
  for (const side of [-1, 1]) {
    roundBox(sofa, 1.645 * side, .895, .03, .409, .82, 1.77, .168, 0xe75845);
    roundBox(sofa, .712 * side, .817, .234, 1.406, .345, 1.344, .135, 0xff8364);
    roundBox(sofa, .712 * side, 1.391, -.344, 1.408, .993, .427, .175, coral).rotation.x = -.16;
    for (const offset of [-.31, .31]) {
      ball(sofa, .712 * side + offset, 1.48, -.143, .052, .052, .023, vermilion, 7, 4);
    }
    const pillow = group(sofa, 1.024 * side, 1.304, .157);
    pillow.rotation.set(-.26, -.26 * side, -.2 * side);
    roundBox(pillow, 0, 0, 0, .651, .67, .324, .154, side < 0 ? mint : 0xffc440);
    ball(pillow, 0, 0, .154, .053, .053, .025, cream, 7, 4);
  }

  const lamp = group(room, -5.088, 0, -2.17);
  cyl(lamp, 0, .12, 0, .286, .357, .24, brass, 14);
  cyl(lamp, 0, 1.33, 0, .04, .044, 2.26, brass, 9);
  ball(lamp, 0, 2.054, 0, .135, .179, .135, 0xfff8bb, 8, 5);
  cyl(lamp, 0, 2.405, 0, .338, .564, .67, 0xffc047, 14);
  cyl(lamp, 0, 2.09, 0, .566, .58, .062, cream, 14);
  cyl(lamp, 0, 2.754, 0, .34, .35, .045, cream, 14);
  rod(lamp, [.245, 2.086, .1], [.245, 1.721, .1], .011, teak, 5);
  ball(lamp, .245, 1.71, .1, .041, .061, .041, brass, 6, 4);
  plantPot(room, -5.05, 0, -.79, 1.55);

  const shelf = group(room, .12, 0, -3.157);
  shelf.name = 'Walnut_Library';
  box(shelf, 0, 1.313, -.367, 2.07, 2.25, .084, teak);
  for (const sx of [-1, 1]) {
    box(shelf, sx * 1.01, 1.239, 0, .095, 2.478, .816, oak);
    box(shelf, sx * .477, .561, .339, .921, .765, .133, 0xe6ae76);
    ball(shelf, sx * .122, .666, .435, .051, .051, .044, brass, 7, 5);
  }
  for (const h of [.136, .98, 1.698, 2.45]) box(shelf, 0, h, 0, 2.139, .098, .887, oak);
  const books = [0x44647a, 0xf07d53, 0xffce6f, 0xefc78b, 0x458f81, 0xd45f4e];
  for (let i = 0; i < 6; i++) {
    const x = -.838 + i * .16, h = [.52, .45, .43, .552, .47, .535][i];
    const book = group(shelf, x + (i === 5 ? .126 : 0), 1.03 + h / 2, .063);
    if (i === 5) book.rotation.z = -.437;
    box(book, 0, 0, 0, .148, h, .549, books[i]);
    box(book, 0, h * .29, .276, .131, .038, .012, cream);
  }
  for (let i = 0; i < 3; i++) {
    const book = group(shelf, .61, 1.101 + i * .147, .067);
    book.rotation.y = (i - 1) * .1;
    box(book, 0, 0, 0, .574, .138, .477, books[i]);
    box(book, 0, 0, .239, .52, .079, .016, cream);
  }
  // A small analogue radio and a trio of ceramic vessels.
  box(shelf, -.445, 2.003, .02, .923, .506, .511, 0xffbb47);
  for (let i = 0; i < 5; i++) box(shelf, -.784 + i * .082, 2, .283, .034, .308, .02, teak);
  box(shelf, -.246, 2.106, .281, .282, .093, .024, cream);
  for (const x of [-.337, -.156]) rod(shelf, [x, 1.925, .26], [x, 1.925, .337], .06, dark, 9);
  for (let i = 0; i < 3; i++) {
    const x = .207 + i * .282, h = [.38, .541, .305][i], c = [mint, cream, coral][i];
    cyl(shelf, x, 1.75 + h * .366, .086, .074, .129, h * .732, c, 9);
    cyl(shelf, x, 1.75 + h * .85, .086, .068, .064, h * .3, c, 9);
  }
  plantPot(shelf, -.718, 2.501, .003, .84);
  const clock = group(room, .229, 3.341, -3.715);
  rod(clock, [0, 0, -.138], [0, 0, .082], .478, dark, 24);
  rod(clock, [0, 0, .079], [0, 0, .102], .413, cream, 24);
  for (let i = 0; i < 12; i++) {
    const tick = group(clock);
    tick.rotation.z = Math.PI * i / 6;
    box(tick, 0, .351, .109, i % 3 ? .013 : .037, .063, .016, dark);
  }
  rod(clock, [-.144, .146, .131], [0, 0, .131], .025, dark, 6);
  rod(clock, [.27, .14, .131], [0, 0, .131], .017, dark, 6);
  ball(clock, 0, 0, .144, .052, .052, .03, vermilion, 8, 4);

  const tv = group(room, 2.982, 0, -1.433);
  tv.name = 'Rabbit_Ears_TV';
  tv.rotation.y = -.273;
  for (const side of [-1, 1]) {
    for (const z of [-.354, .354]) {
      cyl(tv, side * 1.03, .19, z, .083, .057, .38, teak, 7);
    }
    box(tv, .643 * side, .555, .482, 1.225, .367, .078, 0xe9ae77);
    box(tv, .643 * side, .564, .554, .334, .047, .073, teak);
    box(tv, .61 * side, .925, 0, .214, .185, .544, dark);
  }
  box(tv, 0, .551, -.02, 2.63, .5, 1, oak);
  box(tv, 0, .813, 0, 2.741, .125, 1.159, 0xf4bf83);
  roundBox(tv, 0, 1.628, 0, 2.108, 1.34, .991, .17, 0x348e8e);
  roundBox(tv, -.181, 1.628, .492, 1.549, 1.146, .161, .079, cream);
  roundBox(tv, -.181, 1.628, .558, 1.413, 1.014, .221, .109, dark);
  roundBox(tv, -.181, 1.628, .647, 1.283, .876, .126, .061, 0x466881);
  for (let i = 0; i < 2; i++) {
    box(tv, -.617 + i * .119, 1.835, .714, .047, .237 - i * .064, .017, 0x86b5bc).rotation.z = -.541;
    const h = 1.76 + .279 * i;
    rod(tv, [.788, h, .486], [.788, h, .568], .108, dark, 12);
    rod(tv, [.788, h, .566], [.788, h, .605], .081, cream, 12);
    box(tv, .788, h, .609, .021, .131, .015, brass).rotation.z = i ? -.69 : .25;
  }
  for (let i = 0; i < 5; i++) box(tv, .789, 1.209 + i * .073, .504, .233, .029, .019, dark);
  ball(tv, 0, 2.299, 0, .19, .117, .185, dark, 10, 5);
  for (const side of [-1, 1]) {
    const end = [side * .52, side < 0 ? 2.956 : 2.822, 0];
    rod(tv, [0, 2.326, 0], end, .018, dark, 6);
    ball(tv, ...end, .047, .047, .047, brass, 6, 4);
  }
  return room;
}

function fishing(p) {
  const room = group(p);
  room.name = '02_Gone_Fishing';
  const ink = 0x24364c, blue = 0x395a78, teal = 0x267b80, coral = 0xee6245;
  const gold = 0xffb627, cream = 0xffefca, white = 0xfff9e8, silver = 0xb6d4d3;
  const peach = 0xf4a973, oak = 0xb96942, teak = 0x854f38;

  // The household's dining table has become a little landing stage.
  const dock = group(room, -2.991, 0, -2.104);
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      box(dock, side * 1.898, .483, end * 1.043, .189, .965, .189, teak);
    }
    box(dock, 0, .824, side * 1.043, 4.391, .191, .178, oak);
  }
  for (let i = 0; i < 11; i++) {
    const x = (i - 5) * .408;
    box(dock, x, .997, 0, .392, .154, 2.625, [0xe6a25d, 0xd89353, 0xefb872][i % 3]);
    for (const z of [-1.043, 1.043]) cyl(dock, x, 1.075, z, .024, .024, .007, teak, 6);
  }
  const buoy = group(dock, -1.164, 1.072, 1.437);
  // A continuous ring, with four painted bands following the curvature.
  for (let i = 0; i < 8; i++) {
    const angle = i % 2 ? Math.PI / 3 : Math.PI / 6;
    const stripe = new THREE.TorusGeometry(.438, .123, 8, i % 2 ? 6 : 3, angle);
    mesh(buoy, stripe, i % 2 ? coral : white).rotation.z = Math.floor(i / 2) * Math.PI / 2 +
      (i % 2 ? Math.PI / 12 : -Math.PI / 12);
  }
  const tackle = group(dock, -1.24, 1.079, -.185);
  tackle.rotation.y = .167;
  roundBox(tackle, 0, .213, 0, 1.183, .421, .78, .07, teal);
  roundBox(tackle, 0, .479, 0, 1.209, .155, .809, .056, cream);
  box(tackle, 0, .695, 0, .501, .073, .121, ink);
  for (const side of [-1, 1]) {
    box(tackle, .219 * side, .611, 0, .066, .148, .121, ink);
    box(tackle, .393 * side, .419, .412, .106, .175, .063, gold);
  }
  cyl(dock, 1.624, 1.329, .675, .343, .27, .508, silver, 12);
  cyl(dock, 1.624, 1.58, .675, .372, .364, .065, cream, 12);
  cyl(dock, 1.624, 1.613, .675, .303, .302, .01, teal, 12);

  // The angler sits on an upturned crate with his feet dangling off the edge.
  box(room, -2.244, 1.267, -1.277, .885, .379, .809, oak);
  const man = group(room, -2.236, 1.463, -1.089);
  man.name = 'Grandpa';
  man.rotation.y = .342;
  for (const side of [-1, 1]) {
    const a = .229 * side;
    rod(man, [a, .152, 0], [a, .117, .584], .165, blue, 10);
    ball(man, a, .104, .586, .163, .163, .167, blue, 9, 6);
    rod(man, [a, .107, .59], [a, -.252, .619], .143, blue, 9);
    cyl(man, a, -.302, .631, .16, .144, .369, ink, 10);
    cyl(man, a, -.145, .631, .17, .17, .066, gold, 10);
    roundBox(man, a, -.457, .71, .319, .246, .521, .09, ink);
    roundBox(man, a, -.564, .71, .331, .078, .531, .036, 0xbb723f);
  }
  ball(man, 0, .521, 0, .512, .561, .461, gold, 13, 9);
  ball(man, 0, .371, .017, .52, .286, .46, 0xe99223, 12, 6);
  cyl(man, 0, .92, 0, .398, .451, .172, teal, 12);
  box(man, 0, .587, .448, .03, .51, .026, 0xca702c);
  for (let i = 0; i < 3; i++) {
    ball(man, .061, .441 + i * .166, .467, .036, .036, .021, ink, 6, 4);
  }
  const head = group(man, 0, 1.294, .01);
  head.rotation.set(.097, .179, 0);
  ball(head, 0, 0, 0, .538, .522, .512, peach, 16, 11);
  ball(head, 0, .019, -.149, .561, .51, .461, cream, 14, 8);
  ball(head, 0, -.259, .122, .486, .348, .414, white, 13, 8);
  for (const side of [-1, 1]) {
    ball(head, side * .532, -.017, .005, .103, .143, .109, peach, 8, 6);
    ball(head, side * .203, .054, .465, .041, .069, .029, ink, 8, 6);
    ball(head, side * .211, .152, .452, .108, .032, .036, white, 9, 5).rotation.z = -.211 * side;
    ball(head, side * .337, -.063, .396, .098, .051, .03, 0xed8260, 8, 5).rotation.y = side * .653;
    ball(head, side * .143, -.186, .527, .188, .082, .083, cream, 10, 6).rotation.z = -.287 * side;
  }
  ball(head, 0, -.071, .506, .118, .093, .128, 0xf0875c, 10, 7);
  const hat = group(head, 0, .296, -.031);
  hat.rotation.x = -.089;
  cyl(hat, 0, .168, 0, .411, .53, .41, 0xf6cb70, 16);
  cyl(hat, 0, .036, 0, .516, .545, .136, teal, 16);
  cyl(hat, 0, -.041, 0, .557, .758, .097, 0xfcd78c, 18);
  cyl(hat, 0, -.098, 0, .757, .759, .035, 0xcb8143, 18);
  // Fixed endpoints match the float and its interaction marker in the game.
  for (const [shoulder, elbow, hand] of [
    [[-2.611, 2.211, -.864], [-2.671, 1.986, -.512], [-2.213, 2.092, -.359]],
    [[-1.854, 2.211, -1.135], [-1.624, 2.071, -.666], [-1.602, 2.408, -.124]]
  ]) {
    ball(room, ...shoulder, .214, .209, .212, gold, 9, 6);
    rod(room, shoulder, elbow, .199, gold, 9);
    ball(room, ...elbow, .198, .2, .197, gold, 9, 6);
    rod(room, elbow, hand, .16, gold, 9);
    const cuff = hand.map((v, k) => v * .737 + elbow[k] * .263);
    rod(room, cuff, hand, .162, teal, 9);
    ball(room, ...hand, .147, .144, .162, peach, 10, 7);
  }
  const cane = [[-2.569, 1.903, -.5], [-1.602, 2.408, -.124], [-.683, 2.906, .232],
    [.14, 3.24, .551], [.802, 3.376, .807], [1.3, 3.334, 1]];
  for (let i = 1; i < cane.length; i++) {
    const a = cane[i - 1], b = cane[i], r = [.073, .048, .041, .034, .028][i - 1];
    rod(room, a, b, r, i === 1 ? teak : ink, 8);
    rod(room, a, a.map((v, k) => v * .899 + b[k] * .101), r + .006, gold, 8);
  }
  rod(room, [-1.999, 2.046, -.38], [-1.999, 2.046, -.159], .113, coral, 12);
  rod(room, [-1.999, 2.046, -.16], [-1.999, 2.046, -.106], .059, cream, 10);
  rod(room, cane[5], [1.3, .76, 1], .012, ink, 5);
  const float = group(room, 1.3, .4, 1);
  float.name = 'Fishing_Float';
  cyl(float, 0, .24, 0, .028, .028, .35, ink, 7);
  ball(float, 0, .104, 0, .143, .17, .143, coral, 12, 7);
  cyl(float, 0, .082, 0, .147, .142, .079, white, 12);
  ball(float, 0, .39, 0, .047, .047, .047, gold, 7, 4);

  // Galley kitchen. A pair of notes held by magnets break up the fridge doors.
  const fridge = group(room, .29, 0, -2.875);
  fridge.name = 'Mint_Fridge';
  const enamel = 0x71c6b5;
  box(fridge, 0, .082, 0, 1.399, .164, 1.199, teal);
  roundBox(fridge, 0, 1.448, -.102, 1.586, 2.801, 1.202, .126, teal);
  roundBox(fridge, 0, .971, .514, 1.566, 1.815, .346, .109, enamel);
  roundBox(fridge, 0, 2.388, .514, 1.566, .93, .346, .109, enamel);
  for (const h of [1.431, 2.346]) {
    roundBox(fridge, -.557, h, .756, .104, .503, .137, .044, cream);
  }
  box(fridge, .287, 2.174, .691, .521, .072, .023, cream);
  const note = group(fridge, .268, 1.476, .695);
  note.rotation.z = -.151;
  box(note, 0, 0, 0, .416, .469, .022, 0xffea98);
  for (let i = 0; i < 3; i++) box(note, 0, .046 - i * .082, .014, .285 - .037 * i, .018, .012, oak);
  ball(note, 0, .203, .019, .066, .066, .045, coral, 8, 5);
  ball(fridge, .493, 2.578, .691, .076, .076, .041, gold, 8, 5);
  const counter = group(room, 2.871, 0, -2.894);
  box(counter, 0, .668, 0, 3.364, 1.336, 1.281, oak);
  for (const x of [-1.239, -.417, .417, 1.239]) {
    box(counter, x, .719, .658, .791, 1.124, .089, cream);
    box(counter, x, 1.088, .733, .32, .057, .088, teal);
  }
  box(counter, 0, 1.392, 0, 3.435, .161, 1.414, 0xf8d8a0);
  box(counter, -.728, 1.484, .084, 1.384, .051, .89, silver);
  box(counter, -.728, 1.514, .084, 1.217, .026, .757, 0x537d84);
  rod(counter, [-.728, 1.455, -.469], [-.728, 2.108, -.469], .053, teal, 9);
  rod(counter, [-.728, 2.108, -.469], [-.728, 2.108, -.084], .053, teal, 9);
  rod(counter, [-.728, 2.108, -.084], [-.728, 1.976, -.084], .053, teal, 9);
  const pot = group(counter, .859, 1.473, -.036);
  box(pot, 0, .044, 0, 1.29, .085, 1.059, ink);
  cyl(pot, 0, .307, 0, .439, .403, .436, coral, 15);
  cyl(pot, 0, .514, 0, .454, .45, .054, cream, 15);
  cyl(pot, 0, .584, 0, .282, .446, .092, coral, 15);
  cyl(pot, 0, .679, 0, .089, .075, .098, ink, 9);
  for (const side of [-1, 1]) box(pot, .502 * side, .395, 0, .227, .068, .167, ink);
  return room;
}
