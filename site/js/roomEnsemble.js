import * as THREE from 'three';

/**
 * Decorative fixtures, a small seated chamber ensemble and the distant guests.
 * Coordinates are shared with the palace room in metres (Y up, carpet at Y=0).
 */
export function createRoomEnsemble(m) {
  const group = new THREE.Group();
  group.name = 'PalaceRoom_Ensemble';
  const lights = [];

  const mat = (key, fallbackColor, roughness = 0.55, metalness = 0) => m[key] || new THREE.MeshStandardMaterial({ color: fallbackColor, roughness, metalness });
  const gold = mat('gildedGold', 0xb88a3f, 0.27, 0.78);
  const trim = mat('goldTrim', 0xd3ad62, 0.31, 0.68);
  const crystal = mat('chandelierCrystal', 0xf4e7c5, 0.12, 0.18);
  const glow = mat('candleGlow', 0xffc465, 0.2, 0.05);
  const paper = mat('sheetMusicPaper', 0xf4edda, 0.82);
  const black = new THREE.MeshStandardMaterial({ color: 0x171719, roughness: 0.76 });
  const darkWood = mat('woodDark', 0x4c2617, 0.3);
  const spruce = mat('instrumentSpruce', 0x9b5729, 0.33);
  const robe = mat('guestDarkRobe', 0x28252b, 0.83);
  const wine = mat('guestWineSequin', 0x581d38, 0.27, 0.35);
  const uniform = mat('attendantUniform', 0x172b3b, 0.46);
  const red = mat('attendantRedTrim', 0x872d32, 0.42);
  const skin = mat('skinGuestWarm', 0x9b684c, 0.74);
  const skinFair = mat('skinGuestFair', 0xc99572, 0.73);
  const hair = mat('hairDarkSwept', 0x29211d, 0.72);
  const chairVelvet = mat('velvetCrimson', 0x6a1723, 0.48);

  function mesh(geometry, material, parent = group, name = '') {
    const o = new THREE.Mesh(geometry, material);
    if (name) o.name = name;
    o.castShadow = true;
    o.receiveShadow = true;
    parent.add(o);
    return o;
  }
  function sphere(parent, material, pos, scale, seg = 18) {
    const o = mesh(new THREE.SphereGeometry(1, seg, Math.max(12, Math.floor(seg * 0.72))), material, parent);
    o.position.set(...pos); o.scale.set(...scale); return o;
  }
  function cylinderBetween(parent, material, a, b, r1, r2 = r1, segments = 12) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
    const delta = end.clone().sub(start);
    const o = mesh(new THREE.CylinderGeometry(r2, r1, delta.length(), segments), material, parent);
    o.position.copy(start).add(end).multiplyScalar(0.5);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
    return o;
  }
  function rod(parent, material, a, b, radius) { return cylinderBetween(parent, material, a, b, radius, radius, 10); }
  function tube(parent, material, points, radius, closed = false, tubular = 48) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), closed, 'centripetal');
    return mesh(new THREE.TubeGeometry(curve, tubular, radius, 8, closed), material, parent);
  }

  // Fine linked chain and a ceiling rose for each hanging fixture.
  function chain(cx, cz, yBottom, scale = 1) {
    const topY = 5.36;
    const rose = mesh(new THREE.CylinderGeometry(0.17 * scale, 0.23 * scale, 0.055, 32), gold);
    rose.position.set(cx, 5.355, cz);
    const collar = mesh(new THREE.TorusGeometry(0.17 * scale, 0.025 * scale, 8, 32), trim);
    collar.rotation.x = Math.PI / 2; collar.position.set(cx, 5.31, cz);
    const length = topY - yBottom - 0.05;
    const links = Math.max(2, Math.floor(length / 0.12));
    for (let i = 0; i < links; i++) {
      const y = topY - 0.08 - (i + 0.5) * length / links;
      const link = mesh(new THREE.TorusGeometry(0.028 * scale, 0.009 * scale, 6, 10), gold);
      link.position.set(cx, y, cz); link.rotation.x = Math.PI / 2;
      if (i % 2) link.rotation.y = Math.PI / 2;
    }
    cylinderBetween(group, gold, [cx, yBottom, cz], [cx, topY - 0.035, cz], 0.014 * scale, 0.014 * scale, 8);
  }

  function chandelier(cx, cy, cz, scale, isHero = false) {
    const y = v => cy + v * scale;
    // Crowned central stem and tiered baluster.
    cylinderBetween(group, gold, [cx, y(-0.2), cz], [cx, y(0.23), cz], 0.035 * scale, 0.05 * scale, 20);
    for (const [dy, r] of [[-0.18, 0.11], [-0.08, 0.16], [0.02, 0.11], [0.15, 0.19], [0.23, 0.14]]) {
      const bead = mesh(new THREE.SphereGeometry(r * scale, 16, 12), trim);
      bead.position.set(cx, y(dy), cz); bead.scale.y = 0.42;
    }
    const ringY = y(-0.015), armR = 0.49 * scale, armCount = 6;
    const circle = new THREE.Mesh(new THREE.TorusGeometry(armR, 0.025 * scale, 8, 64), gold);
    circle.rotation.x = Math.PI / 2; circle.position.set(cx, ringY, cz); circle.castShadow = true; group.add(circle);
    // Scrolled arms rise from the central baluster and finish in candle cups.
    for (let i = 0; i < armCount; i++) {
      const a = i * Math.PI * 2 / armCount + Math.PI / 6;
      const ex = cx + Math.cos(a) * armR, ez = cz + Math.sin(a) * armR;
      const sx = cx + Math.cos(a) * 0.11 * scale, sz = cz + Math.sin(a) * 0.11 * scale;
      const p1 = [cx + Math.cos(a - 0.32) * 0.25 * scale, y(0.04), cz + Math.sin(a - 0.32) * 0.25 * scale];
      const p2 = [cx + Math.cos(a + 0.1) * 0.34 * scale, y(-0.11), cz + Math.sin(a + 0.1) * 0.34 * scale];
      tube(group, gold, [[sx, y(-0.12), sz], p1, p2, [ex, ringY, ez]], 0.024 * scale, false, 24);
      const cup = mesh(new THREE.CylinderGeometry(0.065 * scale, 0.085 * scale, 0.075 * scale, 18), trim);
      cup.position.set(ex, y(0.025), ez);
      const candle = mesh(new THREE.CylinderGeometry(0.022 * scale, 0.026 * scale, 0.13 * scale, 12), crystal);
      candle.position.set(ex, y(0.115), ez);
      const flame = sphere(group, glow, [ex, y(0.195), ez], [0.035 * scale, 0.08 * scale, 0.035 * scale], 12);
      flame.material = glow;
      const glassDrop = mesh(new THREE.OctahedronGeometry(0.075 * scale, 1), crystal);
      glassDrop.position.set(cx + Math.cos(a) * 0.56 * scale, y(-0.12), cz + Math.sin(a) * 0.56 * scale);
      glassDrop.scale.set(0.54, 1.45, 0.54);
      const light = new THREE.PointLight(0xffc875, isHero ? 1.22 : 0.64, isHero ? 4.0 : 3.2, 2);
      light.position.set(ex, y(0.22), ez); group.add(light); lights.push(light);
    }
    // Lower crystal bowl and hanging faceted pendants.
    const bowl = mesh(new THREE.SphereGeometry(0.22 * scale, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), crystal);
    bowl.position.set(cx, y(-0.08), cz); bowl.rotation.x = Math.PI;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      const bead = mesh(new THREE.OctahedronGeometry(0.065 * scale, 1), crystal);
      bead.position.set(cx + Math.cos(a) * 0.32 * scale, y(-0.27), cz + Math.sin(a) * 0.32 * scale);
      bead.scale.y = 1.5;
      cylinderBetween(group, trim, [cx + Math.cos(a) * 0.31 * scale, y(-0.17), cz + Math.sin(a) * 0.31 * scale], [bead.position.x, bead.position.y + 0.07 * scale, bead.position.z], 0.007 * scale, 0.007 * scale, 6);
    }
    const centralDrop = mesh(new THREE.OctahedronGeometry(0.11 * scale, 1), crystal);
    centralDrop.position.set(cx, y(-0.37), cz); centralDrop.scale.y = 1.75;
  }

  chain(-1.95, -2.45, 2.54, 1);
  chandelier(-1.95, 2.18, -2.45, 0.82, true); // candle bulbs span approximately Y=1.92–2.42
  chain(2.2, 1.85, 4.2, 0.68);
  chandelier(2.2, 3.85, 1.85, 0.66, false);

  // Gilded wall sconces along the rear wall, with real warm point sources.
  function sconce(x, z, y) {
    const plate = mesh(new THREE.SphereGeometry(0.12, 20, 14), gold);
    plate.position.set(x, y, z); plate.scale.set(1, 1.45, 0.32);
    const arm = tube(group, gold, [[x, y - 0.02, z + 0.02], [x, y - 0.12, z + 0.19], [x, y - 0.04, z + 0.31]], 0.025, false, 18);
    const dish = mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.045, 18), trim);
    dish.position.set(x, y - 0.02, z + 0.31);
    const candle = mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.16, 12), crystal);
    candle.position.set(x, y + 0.08, z + 0.31);
    sphere(group, glow, [x, y + 0.19, z + 0.31], [0.035, 0.075, 0.035], 12);
    const l = new THREE.PointLight(0xffc878, 0.38, 2.4, 2); l.position.set(x, y + 0.2, z + 0.4); group.add(l); lights.push(l);
    void arm;
  }
  sconce(-4.65, -4.55, 2.65); sconce(0.15, -4.55, 2.75); sconce(4.65, -4.55, 2.65);

  // Chairs and musicians in the orchestra's compact left-side footprint.
  function chair(x, z, yaw = 0) {
    const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = yaw; group.add(c);
    const seat = mesh(new THREE.BoxGeometry(0.43, 0.075, 0.39), chairVelvet, c); seat.position.set(0, 0.47, 0);
    const back = mesh(new THREE.BoxGeometry(0.42, 0.51, 0.075), darkWood, c); back.position.set(0, 0.77, -0.15);
    const inset = mesh(new THREE.BoxGeometry(0.31, 0.38, 0.025), chairVelvet, c); inset.position.set(0, 0.78, -0.105);
    for (const dx of [-0.16, 0.16]) for (const dz of [-0.14, 0.14]) {
      rod(c, gold, [dx, 0.45, dz], [dx * 1.04, 0.04, dz * 1.08], 0.018);
    }
    return c;
  }
  function seatedMusician(x, z, kind, yaw = 0) {
    const root = new THREE.Group(); root.position.set(x, 0, z); root.rotation.y = yaw; group.add(root);
    chair(0, 0, 0).position.set(x, 0, z); // standalone chair in world coordinates
    // Seated torso, shoulders, neck and natural oval head.
    const coat = kind === 'cello' ? mat('suitBlueWool', 0x293d54, 0.68) : mat('guestDarkRobe', 0x282a31, 0.8);
    const torso = sphere(root, coat, [0, 0.96, 0], [0.24, 0.36, 0.17], 24); torso.rotation.x = -0.08;
    sphere(root, skinFair, [0, 1.34, 0.015], [0.14, 0.18, 0.135], 24);
    sphere(root, hair, [0, 1.47, -0.005], [0.145, 0.09, 0.14], 20);
    // Ears, nose, eyes and collar keep the small-scale figures legible in 3D.
    for (const s of [-1, 1]) {
      sphere(root, skinFair, [s * 0.14, 1.34, 0], [0.034, 0.05, 0.035], 12);
      sphere(root, black, [s * 0.05, 1.37, 0.13], [0.016, 0.014, 0.009], 10);
    }
    sphere(root, skinFair, [0, 1.33, 0.14], [0.025, 0.022, 0.038], 12);
    const collar = mesh(new THREE.ConeGeometry(0.085, 0.15, 4), paper, root); collar.position.set(0, 1.12, 0.02); collar.rotation.y = Math.PI / 4;
    // Bent thighs and lower legs with shoes planted on the carpet.
    for (const s of [-1, 1]) {
      const hip = [s * 0.11, 0.72, 0.02], knee = [s * 0.19, 0.57, 0.36], ankle = [s * 0.19, 0.12, 0.38];
      cylinderBetween(root, black, hip, knee, 0.105, 0.095, 16);
      cylinderBetween(root, black, knee, ankle, 0.075, 0.065, 14);
      sphere(root, black, [s * 0.19, 0.065, 0.47], [0.075, 0.06, 0.15], 14);
    }
    // Arms descend from shoulders and bend forward to the instrument.
    const leftShoulder = [-0.2, 1.13, 0.015], leftElbow = [-0.28, 0.91, 0.18], leftHand = [-0.17, 0.8, 0.39];
    const rightShoulder = [0.2, 1.13, 0.015], rightElbow = [0.28, 0.94, 0.18], rightHand = [0.18, 0.83, 0.38];
    for (const [a, b, c] of [[leftShoulder, leftElbow, leftHand], [rightShoulder, rightElbow, rightHand]]) {
      sphere(root, coat, a, [0.105, 0.11, 0.11], 14);
      cylinderBetween(root, coat, a, b, 0.075, 0.06, 12);
      sphere(root, coat, b, [0.065, 0.065, 0.065], 12);
      cylinderBetween(root, coat, b, c, 0.06, 0.045, 12);
      sphere(root, skinFair, c, [0.052, 0.045, 0.05], 12);
    }
    if (kind === 'violin') makeViolin(root, [-0.03, 0.84, 0.42]);
    else makeCello(root, [0.03, 0.69, 0.48]);
  }
  function makeViolin(parent, p) {
    const [x, y, z] = p;
    const body = mesh(new THREE.LatheGeometry([
      new THREE.Vector2(0, -0.19), new THREE.Vector2(0.075, -0.17), new THREE.Vector2(0.13, -0.09), new THREE.Vector2(0.12, -0.02),
      new THREE.Vector2(0.08, 0.015), new THREE.Vector2(0.11, 0.075), new THREE.Vector2(0.115, 0.13), new THREE.Vector2(0.07, 0.19), new THREE.Vector2(0, 0.2),
    ], 32), spruce, parent);
    body.position.set(x, y, z); body.rotation.z = -0.42;
    cylinderBetween(parent, darkWood, [x, y + 0.11, z + 0.02], [x, y + 0.39, z + 0.02], 0.025, 0.022, 10);
    for (let i = -1; i <= 2; i++) rod(parent, trim, [x + i * 0.018, y - 0.17, z + 0.035], [x + i * 0.018, y + 0.37, z + 0.035], 0.0025);
    sphere(parent, darkWood, [x, y + 0.41, z + 0.02], [0.045, 0.035, 0.04], 12);
    // Bow, silver hair and a small bridge.
    rod(parent, darkWood, [x - 0.29, y + 0.3, z + 0.08], [x + 0.28, y - 0.05, z + 0.08], 0.009);
    rod(parent, paper, [x - 0.29, y + 0.31, z + 0.085], [x + 0.28, y - 0.04, z + 0.085], 0.0025);
    rod(parent, trim, [x - 0.045, y - 0.05, z + 0.045], [x + 0.045, y - 0.05, z + 0.045], 0.009);
  }
  function makeCello(parent, p) {
    const [x, y, z] = p;
    const body = mesh(new THREE.LatheGeometry([
      new THREE.Vector2(0, -0.43), new THREE.Vector2(0.16, -0.4), new THREE.Vector2(0.23, -0.29), new THREE.Vector2(0.21, -0.14),
      new THREE.Vector2(0.15, -0.04), new THREE.Vector2(0.19, 0.09), new THREE.Vector2(0.2, 0.26), new THREE.Vector2(0.14, 0.4), new THREE.Vector2(0, 0.44),
    ], 36), spruce, parent);
    body.position.set(x, y + 0.35, z); body.rotation.z = 0.08;
    cylinderBetween(parent, darkWood, [x, y + 0.68, z + 0.02], [x, y + 1.15, z + 0.02], 0.03, 0.025, 12);
    for (let i = -1; i <= 2; i++) rod(parent, trim, [x + i * 0.035, y - 0.04, z + 0.04], [x + i * 0.035, y + 1.12, z + 0.04], 0.0025);
    cylinderBetween(parent, gold, [x, y - 0.02, z], [x, 0.035, z], 0.014, 0.008, 10); // endpin contacts carpet
    rod(parent, darkWood, [x - 0.3, y + 0.64, z + 0.12], [x + 0.3, y + 0.2, z + 0.12], 0.01);
    rod(parent, paper, [x - 0.3, y + 0.65, z + 0.125], [x + 0.3, y + 0.21, z + 0.125], 0.0025);
  }
  seatedMusician(-3.05, -2.0, 'violin');
  seatedMusician(-2.48, -1.94, 'violin');
  seatedMusician(-2.02, -2.24, 'cello', -0.12);

  // Folding music stands, with clean white score pages, five staves, notes and bars.
  function musicStand(x, z, yaw = 0, secondary = false) {
    const stand = new THREE.Group(); stand.position.set(x, 0, z); stand.rotation.y = yaw; group.add(stand);
    const height = secondary ? 0.83 : 0.95;
    const top = secondary ? 1.19 : 1.28;
    cylinderBetween(stand, black, [0, 0.05, 0], [0, top, 0], 0.018, 0.012, 12);
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3;
      rod(stand, black, [0, 0.12, 0], [Math.cos(a) * 0.2, 0.025, Math.sin(a) * 0.2], 0.014);
      sphere(stand, black, [Math.cos(a) * 0.2, 0.025, Math.sin(a) * 0.2], [0.025, 0.02, 0.035], 10);
    }
    const page = mesh(new THREE.BoxGeometry(0.48, 0.34, 0.025), paper, stand, 'White_Sheet_Music');
    page.position.set(0, top + 0.16, 0.045); page.rotation.x = -0.2;
    const lip = mesh(new THREE.BoxGeometry(0.52, 0.035, 0.07), black, stand); lip.position.set(0, top - 0.025, 0.015);
    const ink = new THREE.MeshBasicMaterial({ color: 0x252327 });
    // Five horizontal staff lines on each visible score page.
    for (let i = 0; i < 5; i++) {
      const line = mesh(new THREE.BoxGeometry(0.37, 0.004, 0.002), ink, stand);
      line.position.set(0, top + 0.08 + i * 0.04, 0.061); line.rotation.x = -0.2;
    }
    // A compact clef and notes drawn as raised black ink marks.
    tube(stand, ink, [[-0.185, top + 0.1, 0.066], [-0.17, top + 0.19, 0.066], [-0.15, top + 0.12, 0.066], [-0.18, top + 0.1, 0.066]], 0.004, false, 14);
    for (let i = 0; i < 7; i++) {
      const nx = -0.11 + i * 0.045, ny = top + 0.095 + (i % 4) * 0.038;
      const note = sphere(stand, ink, [nx, ny, 0.068], [0.012, 0.007, 0.003], 8); note.rotation.z = -0.35;
      rod(stand, ink, [nx + 0.01, ny, 0.069], [nx + 0.01, ny + 0.07, 0.069], 0.0025);
    }
    return stand;
  }
  musicStand(-2.72, -1.72, 0.04, true);
  musicStand(-1.85, -2.05, 0, false);

  // Full dimensional guests: robe bodies, sleeves, heads and planted shoes.
  function guest(x, z, kind, h, yaw = Math.PI) {
    const root = new THREE.Group(); root.position.set(x, 0, z); root.rotation.y = yaw; group.add(root);
    const cloth = kind === 'wine' ? wine : robe;
    const headMat = kind === 'wine' ? skinFair : skin;
    const torsoH = h * 0.42;
    const torso = mesh(new THREE.CylinderGeometry(0.22, 0.36, torsoH, 20, 1), cloth, root);
    torso.position.y = h * 0.49; torso.scale.z = 0.62;
    // Robe hem and a layered shoulder/collar silhouette.
    const hem = mesh(new THREE.TorusGeometry(0.31, 0.018, 8, 40), kind === 'wine' ? trim : robe, root);
    hem.position.y = h * 0.28; hem.rotation.x = Math.PI / 2; hem.scale.z = 0.7;
    sphere(root, cloth, [0, h * 0.68, 0], [0.28, 0.2, 0.19], 20);
    cylinderBetween(root, skinMat(kind), [0, h * 0.68, 0], [0, h * 0.76, 0], 0.07, 0.065, 14);
    sphere(root, headMat, [0, h * 0.82, 0], [0.115, h * 0.075, 0.105], 20);
    sphere(root, hair, [0, h * 0.87, -0.01], [0.12, 0.06, 0.11], 16);
    // Arms hang inside the robe outline, hands remain visible near the hem.
    for (const s of [-1, 1]) {
      cylinderBetween(root, cloth, [s * 0.22, h * 0.64, 0], [s * 0.28, h * 0.39, 0.015], 0.075, 0.06, 12);
      sphere(root, headMat, [s * 0.28, h * 0.37, 0.02], [0.045, 0.055, 0.04], 12);
      const shoe = mesh(new THREE.BoxGeometry(0.11, 0.07, 0.23), black, root);
      shoe.position.set(s * 0.14, 0.035, 0.09);
    }
    if (kind === 'wine') {
      // Scattered sequin discs and a fine waist belt catch the chandelier light.
      for (let row = 0; row < 7; row++) for (let col = -3; col <= 3; col++) {
        const yy = h * (0.32 + row * 0.045), a = col * 0.34 + (row % 2) * 0.16;
        const sx = Math.sin(a) * (0.27 - row * 0.006), sz = Math.cos(a) * 0.16;
        const sequin = mesh(new THREE.SphereGeometry(0.012, 8, 6), trim, root);
        sequin.position.set(sx, yy, sz); sequin.scale.set(1, 0.72, 0.35);
      }
    }
    return root;
  }
  function skinMat(kind) { return kind === 'wine' ? skinFair : skin; }
  // Attendant stands at the rear edge with tailored uniform and red piping.
  function attendant() {
    const x = -0.68, z = -3.10, h = 1.72;
    const root = new THREE.Group(); root.position.set(x, 0, z); root.rotation.y = Math.PI; group.add(root);
    const jacket = mesh(new THREE.CylinderGeometry(0.17, 0.23, 0.58, 24), uniform, root); jacket.position.y = 1.13; jacket.scale.z = 0.68;
    const collar = mesh(new THREE.CylinderGeometry(0.075, 0.12, 0.12, 16), red, root); collar.position.y = 1.46; collar.scale.z = 0.72;
    const waist = mesh(new THREE.TorusGeometry(0.19, 0.018, 8, 32), trim, root); waist.position.y = 0.83; waist.rotation.x = Math.PI / 2; waist.scale.z = 0.68;
    const trousers = mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.74, 20), black, root); trousers.position.y = 0.41; trousers.scale.z = 0.62;
    for (const s of [-1, 1]) {
      sphere(root, uniform, [s * 0.19, 1.35, 0], [0.09, 0.11, 0.09], 14);
      cylinderBetween(root, uniform, [s * 0.19, 1.35, 0], [s * 0.24, 0.96, 0.025], 0.065, 0.048, 12);
      sphere(root, skin, [s * 0.24, 0.94, 0.03], [0.04, 0.055, 0.04], 12);
      const leg = mesh(new THREE.BoxGeometry(0.105, 0.08, 0.22), black, root); leg.position.set(s * 0.1, 0.04, 0.06);
    }
    sphere(root, skinFair, [0, 1.61, 0], [0.115, 0.15, 0.105], 20);
    sphere(root, hair, [0, 1.71, -0.005], [0.12, 0.065, 0.11], 16);
    sphere(root, red, [0, 1.12, 0.124], [0.032, 0.045, 0.012], 10);
    return root;
  }
  attendant();
  guest(2.25, -2.85, 'wine', 1.7, Math.PI);
  guest(1.65, -3.45, 'dark', 1.68, Math.PI);
  guest(2.95, -3.2, 'dark', 1.72, Math.PI);

  return { group, lights };
}
