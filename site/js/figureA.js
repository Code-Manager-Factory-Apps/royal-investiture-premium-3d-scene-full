import * as THREE from 'three';

/**
 * Figure A: Uniformed Sovereign (Left)
 * Root placed at (-0.42, 0, 0) in world space, facing +X, right side +Z.
 * Total height ~1.77m, shoes flush on Y = 0.
 * Right arm extends forward with thumb & index pinching RoyalInsignia at
 * world (0.205, 1.362, 0.074), normal (-0.92, 0.08, 0.38).
 */

const ROOT_X = -0.42;

function toLocal(wx, wy, wz) {
  return new THREE.Vector3(wx - ROOT_X, wy, wz);
}

function enableShadows(root) {
  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
}

/**
 * Builds a seamless 360-degree sculpted head with brow, nose, cheeks, jaw, chin,
 * lips, ears, eyes, eyebrows, and combed silver-white hair.
 */
function buildSculptedHead(m) {
  const headRoot = new THREE.Group();
  headRoot.name = 'FigureA_HeadGroup';
  // World head center (-0.34, 1.63, 0) -> local (0.08, 1.63, 0), inclined ~14 deg down
  headRoot.position.copy(toLocal(-0.34, 1.63, 0));
  headRoot.rotation.z = -14 * (Math.PI / 180);

  // Neck connecting collar (Y ~ 1.48) into head base
  const neckGeo = new THREE.CylinderGeometry(0.056, 0.064, 0.14, 24);
  const neck = new THREE.Mesh(neckGeo, m.skinSovereign);
  neck.position.set(-0.015, -0.09, 0);
  neck.rotation.z = 0.12;
  headRoot.add(neck);

  // Sculpted cranium & face via smooth anatomical displacement of high-res sphere
  // Local head space: +X is forward (face), +Y is up (crown), ±Z is left/right
  const headGeo = new THREE.SphereGeometry(0.105, 48, 36);
  const pos = headGeo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    // Base cranial proportions: slightly elongated front-to-back, narrower side-to-side
    let x = v.x * 1.06;
    let y = v.y * 1.24;
    let z = v.z * 0.86;

    const nx = v.x / 0.105;
    const ny = v.y / 0.105;
    const nz = v.z / 0.105;

    // Taper lower jaw & chin
    if (ny < 0.0) {
      const jawFactor = Math.min(1, -ny);
      z *= 1.0 - 0.24 * jawFactor * (0.4 + 0.6 * Math.max(0, nx));
      if (nx > 0.2) {
        // Chin prominence
        const chinBell = Math.exp(-Math.pow((ny + 0.72) / 0.22, 2)) * Math.exp(-Math.pow(nz / 0.35, 2));
        x += 0.014 * chinBell;
      }
    }

    // Forehead slope
    if (nx > 0.1 && ny > 0.22) {
      const fh = Math.exp(-Math.pow((ny - 0.48) / 0.32, 2)) * Math.max(0, nx);
      x -= 0.008 * fh;
    }

    // Brow ridge
    if (nx > 0.35 && Math.abs(ny - 0.18) < 0.18) {
      const brow = Math.exp(-Math.pow((ny - 0.18) / 0.09, 2)) * Math.exp(-Math.pow(nz / 0.62, 2));
      x += 0.009 * brow;
    }

    // Eye sockets (gentle inward indentation)
    if (nx > 0.45 && ny > -0.02 && ny < 0.16 && Math.abs(nz) > 0.12 && Math.abs(nz) < 0.52) {
      const eyeSocket =
        Math.exp(-Math.pow((ny - 0.07) / 0.075, 2)) *
        Math.exp(-Math.pow((Math.abs(nz) - 0.31) / 0.14, 2));
      x -= 0.011 * eyeSocket;
    }

    // Nose bridge & tip (distinguished aquiline profile)
    if (nx > 0.55 && ny > -0.24 && ny < 0.18 && Math.abs(nz) < 0.22) {
      const noseWidth = Math.exp(-Math.pow(nz / 0.105, 2));
      const noseLength = Math.exp(-Math.pow((ny + 0.04) / 0.16, 2));
      const tipBoost = Math.exp(-Math.pow((ny + 0.15) / 0.065, 2));
      x += (0.024 * noseLength + 0.012 * tipBoost) * noseWidth;
    }

    // Cheekbones
    if (nx > 0.25 && ny > -0.22 && ny < 0.06 && Math.abs(nz) > 0.28) {
      const cheek =
        Math.exp(-Math.pow((ny + 0.08) / 0.14, 2)) *
        Math.exp(-Math.pow((Math.abs(nz) - 0.48) / 0.18, 2));
      x += 0.008 * cheek;
      z += Math.sign(nz) * 0.005 * cheek;
    }

    // Upper & lower lips + philtrum
    if (nx > 0.55 && ny > -0.46 && ny < -0.24 && Math.abs(nz) < 0.28) {
      const lipW = Math.exp(-Math.pow(nz / 0.17, 2));
      const upperLip = Math.exp(-Math.pow((ny + 0.30) / 0.038, 2));
      const lowerLip = Math.exp(-Math.pow((ny + 0.38) / 0.042, 2));
      const mouthCrease = Math.exp(-Math.pow((ny + 0.34) / 0.02, 2));
      x += (0.009 * upperLip + 0.008 * lowerLip - 0.006 * mouthCrease) * lipW;
    }

    // Back of cranium / occipital fullness
    if (nx < -0.3) {
      const occ = Math.exp(-Math.pow((ny - 0.1) / 0.5, 2));
      x -= 0.008 * occ;
    }

    pos.setXYZ(i, x, y, z);
  }
  headGeo.computeVertexNormals();

  const cranium = new THREE.Mesh(headGeo, m.skinSovereign);
  headRoot.add(cranium);

  // Eyes (eyeballs + dark irises + subtle eyelids)
  const eyeMatWhite = m.shirtWhite;
  const eyeMatDark = m.shoeBlackLeather;
  for (const side of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(0.088, 0.011, side * 0.031);

    const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.0115, 16, 12), eyeMatWhite);
    eyeball.scale.set(0.85, 0.9, 1.0);
    eyeGroup.add(eyeball);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0058, 12, 10), eyeMatDark);
    iris.position.set(0.0065, -0.001, 0);
    eyeGroup.add(iris);

    // Subtle upper eyelid fold
    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.0124, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.48),
      m.skinSovereign
    );
    lid.rotation.z = -0.25;
    eyeGroup.add(lid);

    headRoot.add(eyeGroup);

    // Eyebrows (short silver-white)
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.095, 0.029, side * 0.015),
      new THREE.Vector3(0.093, 0.032, side * 0.032),
      new THREE.Vector3(0.083, 0.027, side * 0.048),
    ]);
    const browGeo = new THREE.TubeGeometry(browCurve, 10, 0.0042, 6, false);
    const browMesh = new THREE.Mesh(browGeo, m.hairSilverWhite);
    browMesh.scale.set(0.8, 0.75, 1.0);
    headRoot.add(browMesh);

    // Sculpted Ears
    const earGroup = new THREE.Group();
    earGroup.position.set(-0.008, -0.008, side * 0.089);
    earGroup.rotation.y = side * 0.18;

    const earOuter = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0055, 8, 18, Math.PI * 1.45), m.skinSovereign);
    earOuter.rotation.z = Math.PI * 0.65;
    earOuter.scale.set(0.75, 1.15, 0.75);
    earGroup.add(earOuter);

    const earInner = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 10), m.skinSovereign);
    earInner.scale.set(0.55, 1.0, 0.45);
    earGroup.add(earInner);

    headRoot.add(earGroup);
  }

  // Short combed grey-white hair (cap + swept side locks + neat nape hair)
  const hairCapGeo = new THREE.SphereGeometry(0.109, 36, 28, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const hPos = hairCapGeo.attributes.position;
  for (let i = 0; i < hPos.count; i++) {
    v.fromBufferAttribute(hPos, i);
    let x = v.x * 1.07;
    let y = v.y * 1.24;
    let z = v.z * 0.89;
    // Recede hairline slightly at the front temples for older gentleman look
    if (v.x > 0.03) {
      const temple = Math.max(0, Math.abs(v.z) - 0.025);
      x -= temple * 0.22;
      y += 0.006;
    }
    hPos.setXYZ(i, x, y, z);
  }
  hairCapGeo.computeVertexNormals();
  const hairCap = new THREE.Mesh(hairCapGeo, m.hairSilverWhite);
  hairCap.position.set(-0.006, 0.012, 0);
  hairCap.rotation.z = 0.14;
  headRoot.add(hairCap);

  // Side-swept hair volume & back-of-head hair coverage
  const backHairGeo = new THREE.SphereGeometry(0.106, 28, 20, Math.PI * 0.55, Math.PI * 0.9, Math.PI * 0.22, Math.PI * 0.52);
  const backHair = new THREE.Mesh(backHairGeo, m.hairSilverWhite);
  backHair.scale.set(1.06, 1.16, 0.89);
  backHair.position.set(-0.01, 0.004, 0);
  headRoot.add(backHair);

  // Sideburns & temple locks
  for (const side of [-1, 1]) {
    const sideLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.038, 6, 10), m.hairSilverWhite);
    sideLock.position.set(0.012, 0.015, side * 0.084);
    sideLock.rotation.z = -0.18;
    sideLock.scale.set(1.3, 1.0, 0.45);
    headRoot.add(sideLock);
  }

  return headRoot;
}

/**
 * Builds the dark navy frock-coat tunic, high velvet collar with gold trim,
 * flared below-knee skirt (to Y=0.42), and wide gold-and-crimson striped belt (Y=1.06..1.14).
 */
function buildFrockCoatAndBelt(m) {
  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'FigureA_TunicAndBelt';

  // Upper torso (shoulders Y=1.46 down to waist Y=1.06)
  // Using custom Lathe-like sculpted profile with elliptical cross-section
  const torsoGeo = new THREE.CylinderGeometry(0.165, 0.155, 0.42, 32, 16);
  const tPos = torsoGeo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < tPos.count; i++) {
    v.fromBufferAttribute(tPos, i);
    // y in [-0.21, 0.21] -> world Y [1.06, 1.48]
    const t = (v.y + 0.21) / 0.42; // 0 at waist, 1 at shoulders
    // Broaden shoulders in Z, taper waist, add chest fullness in +X
    const zScale = 0.88 + 0.28 * Math.pow(t, 0.8) - 0.10 * Math.sin(t * Math.PI);
    const xScale = 0.80 + 0.08 * Math.sin(t * Math.PI * 0.85);
    let x = v.x * xScale;
    let z = v.z * zScale;
    if (v.x > 0) {
      x += 0.018 * Math.sin(t * Math.PI);
    }
    tPos.setXYZ(i, x, v.y, z);
  }
  torsoGeo.computeVertexNormals();
  const torso = new THREE.Mesh(torsoGeo, m.navyTunicWool);
  torso.position.set(0.01, 1.27, 0);
  bodyGroup.add(torso);

  // Tailored shoulder cap / yoke to blend smoothly into sleeves
  const yokeGeo = new THREE.SphereGeometry(0.185, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.48);
  const yoke = new THREE.Mesh(yokeGeo, m.navyTunicWool);
  yoke.scale.set(0.76, 0.52, 1.08);
  yoke.position.set(0.01, 1.41, 0);
  bodyGroup.add(yoke);

  // High standing navy velvet collar
  const collarGeo = new THREE.CylinderGeometry(0.073, 0.084, 0.072, 28, 1, true);
  const collar = new THREE.Mesh(collarGeo, m.navyVelvetCollar);
  collar.material = m.navyVelvetCollar.clone();
  collar.material.side = THREE.DoubleSide;
  collar.position.set(0.025, 1.495, 0);
  collar.rotation.z = -0.14;
  bodyGroup.add(collar);

  // Gold trim along top and front of collar
  const collarTrimTop = new THREE.Mesh(new THREE.TorusGeometry(0.073, 0.0045, 8, 28), m.goldTrim);
  collarTrimTop.position.set(0.030, 1.529, 0);
  collarTrimTop.rotation.x = Math.PI / 2;
  collarTrimTop.rotation.y = 0.14;
  bodyGroup.add(collarTrimTop);

  // White shirt collar peeking above the velvet collar
  const shirtCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.069, 0.024, 24), m.shirtWhite);
  shirtCollar.position.set(0.031, 1.536, 0);
  shirtCollar.rotation.z = -0.14;
  bodyGroup.add(shirtCollar);

  // Frock-coat skirt: Y=1.08 down to hem Y=0.42 (height 0.66m)
  const skirtGeo = new THREE.CylinderGeometry(0.158, 0.235, 0.66, 36, 14, true);
  const sPos = skirtGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    v.fromBufferAttribute(sPos, i);
    const t = (v.y + 0.33) / 0.66; // 0 at hem (0.42), 1 at waist (1.08)
    // Natural oval cross-section + slight rear pleat drape
    let x = v.x * (0.94 + 0.08 * (1 - t));
    let z = v.z * (0.98 + 0.06 * (1 - t));
    if (v.x < -0.05) {
      // Subtle rear coat-tail flare
      x -= 0.025 * (1 - t);
    }
    sPos.setXYZ(i, x, v.y, z);
  }
  skirtGeo.computeVertexNormals();

  const skirtMat = m.navyTunicWool.clone();
  skirtMat.side = THREE.DoubleSide;
  const skirt = new THREE.Mesh(skirtGeo, skirtMat);
  skirt.position.set(0.005, 0.75, 0);
  bodyGroup.add(skirt);

  // Gold trim along the bottom hem of the tunic skirt (Y = 0.42)
  const hemCurvePts = [];
  for (let a = 0; a <= 32; a++) {
    const theta = (a / 32) * Math.PI * 2;
    let hx = Math.cos(theta) * 0.235 * 1.02 + 0.005;
    if (Math.cos(theta) < -0.2) hx -= 0.025;
    const hz = Math.sin(theta) * 0.235 * 1.04;
    hemCurvePts.push(new THREE.Vector3(hx, 0.423, hz));
  }
  const hemCurve = new THREE.CatmullRomCurve3(hemCurvePts, true);
  const hemTrim = new THREE.Mesh(new THREE.TubeGeometry(hemCurve, 48, 0.005, 6, true), m.goldTrim);
  bodyGroup.add(hemTrim);

  // Vertical front coat-edge trim / placket line
  const frontPlacket = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.65, 0.022), m.navyVelvetCollar);
  frontPlacket.position.set(0.195, 0.75, 0.025);
  frontPlacket.rotation.z = 0.11;
  bodyGroup.add(frontPlacket);

  // Gold buttons down the upper front chest & rear waist
  for (let b = 0; b < 5; b++) {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 8), m.goldBullion);
    btn.scale.set(0.55, 1, 1);
    btn.position.set(0.153 - b * 0.003, 1.41 - b * 0.068, 0.025);
    bodyGroup.add(btn);
  }
  // Rear waist buttons (classic frock coat detail)
  for (const side of [-1, 1]) {
    const rearBtn = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8), m.goldBullion);
    rearBtn.scale.set(0.55, 1, 1);
    rearBtn.position.set(-0.132, 1.03, side * 0.045);
    bodyGroup.add(rearBtn);
  }

  // Wide gold-and-crimson striped waist belt (Y = 1.06 .. 1.14)
  const beltGeo = new THREE.CylinderGeometry(0.158, 0.162, 0.078, 36);
  const belt = new THREE.Mesh(beltGeo, m.beltGoldCrimson);
  belt.scale.set(0.84, 1.0, 0.94);
  belt.position.set(0.01, 1.10, 0);
  bodyGroup.add(belt);

  // Belt buckle / clasp at front
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.082, 0.056), m.goldBullion);
  buckle.position.set(0.145, 1.10, 0.01);
  bodyGroup.add(buckle);

  return bodyGroup;
}

/**
 * Builds a gold bullion shoulder epaulette with twisted border and royal crown emblem.
 */
function buildEpaulette(m, side) {
  const epGroup = new THREE.Group();
  epGroup.name = `FigureA_Epaulette_${side > 0 ? 'Right' : 'Left'}`;
  epGroup.position.set(0.01, 1.468, side * 0.145);
  epGroup.rotation.x = side * 0.24;

  // Base strap
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.012, 0.125), m.goldBullion);
  epGroup.add(strap);

  // Outer crescent pad
  const crescent = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.016, 18), m.goldBullion);
  crescent.position.set(0, -0.002, side * 0.052);
  crescent.scale.set(1.15, 1.0, 0.85);
  epGroup.add(crescent);

  // Twisted gold cord border around the epaulette
  const border = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.006, 8, 20), m.goldTrim);
  border.rotation.x = Math.PI / 2;
  border.position.set(0, 0.005, side * 0.052);
  epGroup.add(border);

  // Royal crown emblem on top of the epaulette
  const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.013, 0.014, 14), m.goldBullion);
  crownBase.position.set(0, 0.014, side * 0.038);
  epGroup.add(crownBase);

  const crownVelvet = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 10), m.insigniaEnamel);
  crownVelvet.position.set(0, 0.020, side * 0.038);
  epGroup.add(crownVelvet);

  const crownCross = new THREE.Mesh(new THREE.SphereGeometry(0.005, 8, 8), m.goldBullion);
  crownCross.position.set(0, 0.033, side * 0.038);
  epGroup.add(crownCross);

  return epGroup;
}

/**
 * Builds the thick braided gold aiguillette draping across the right shoulder and chest,
 * with hanging gold aglets, plus the rear gold sword-sling cord.
 */
function buildAiguillette(m) {
  const aigGroup = new THREE.Group();
  aigGroup.name = 'FigureA_Aiguillette';

  // Helper to build a braided cord along a CatmullRomCurve3 using twin intertwined helices
  function addBraidedLoop(points, radius, turns) {
    const curve = new THREE.CatmullRomCurve3(points);
    const segments = 64;
    const frames = curve.computeFrenetFrames(segments, false);

    for (const phase of [0, Math.PI]) {
      const helixPts = [];
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const p = curve.getPointAt(t);
        const angle = t * Math.PI * 2 * turns + phase;
        const offset = new THREE.Vector3()
          .addScaledVector(frames.normals[i], Math.cos(angle) * radius * 0.55)
          .addScaledVector(frames.binormals[i], Math.sin(angle) * radius * 0.55);
        helixPts.push(p.add(offset));
      }
      const hCurve = new THREE.CatmullRomCurve3(helixPts);
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(hCurve, 72, radius * 0.62, 7, false), m.goldBullion);
      aigGroup.add(mesh);
    }
  }

  // Outer long drape loop from right shoulder down over upper arm/chest and back to lapel
  addBraidedLoop(
    [
      new THREE.Vector3(-0.01, 1.465, 0.145),
      new THREE.Vector3(0.02, 1.38, 0.215),
      new THREE.Vector3(0.075, 1.25, 0.205),
      new THREE.Vector3(0.145, 1.21, 0.125),
      new THREE.Vector3(0.158, 1.32, 0.065),
      new THREE.Vector3(0.105, 1.43, 0.075),
    ],
    0.0085,
    18
  );

  // Inner shorter chest loop
  addBraidedLoop(
    [
      new THREE.Vector3(0.02, 1.46, 0.135),
      new THREE.Vector3(0.075, 1.37, 0.165),
      new THREE.Vector3(0.135, 1.31, 0.115),
      new THREE.Vector3(0.155, 1.38, 0.065),
      new THREE.Vector3(0.095, 1.46, 0.085),
    ],
    0.0075,
    14
  );

  // Hanging gold aglets (metal tips) near front upper chest
  for (let i = 0; i < 2; i++) {
    const aglet = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0065, 0.055, 10), m.goldBullion);
    aglet.position.set(0.152 - i * 0.012, 1.355 - i * 0.01, 0.062 + i * 0.014);
    aglet.rotation.z = 0.18;
    aigGroup.add(aglet);
  }

  // Rear gold cord / sling loop visible at lower back/hip in profile & 3/4 views
  const rearSling = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.145, 1.07, 0.06),
    new THREE.Vector3(-0.205, 0.92, 0.08),
    new THREE.Vector3(-0.185, 0.78, 0.04),
    new THREE.Vector3(-0.145, 0.88, -0.02),
  ]);
  const rearSlingMesh = new THREE.Mesh(new THREE.TubeGeometry(rearSling, 28, 0.007, 8, false), m.goldBullion);
  aigGroup.add(rearSlingMesh);

  return aigGroup;
}

/**
 * Builds the small gold winged badge on Figure A's upper right sleeve/chest.
 */
function buildWingedBadge(m) {
  const badge = new THREE.Group();
  badge.name = 'FigureA_WingedBadge';
  badge.position.set(0.028, 1.372, 0.194);
  badge.rotation.y = 0.12;

  const center = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 12, 10), m.goldBullion);
  center.scale.set(1.0, 1.1, 0.45);
  badge.add(center);

  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.010, 0.004), m.goldBullion);
    wing.position.set(s * 0.017, 0.003, 0);
    wing.rotation.z = s * 0.25;
    badge.add(wing);
  }

  return badge;
}

/**
 * Builds an anatomically sculpted 5-fingered hand.
 * @param {'pinch'|'relaxed'} pose
 */
function buildHand(m, side, pose) {
  const hand = new THREE.Group();
  hand.name = `FigureA_Hand_${side > 0 ? 'Right' : 'Left'}`;

  // Palm / metacarpus
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.026, 0.068), m.skinSovereign);
  palm.position.set(0.036, 0, 0);
  hand.add(palm);

  // Helper to add a 3-segment articulated finger
  function addFinger(basePos, lengths, radii, curlAngles, yaw = 0) {
    const fRoot = new THREE.Group();
    fRoot.position.copy(basePos);
    fRoot.rotation.y = yaw;

    let parent = fRoot;
    for (let i = 0; i < lengths.length; i++) {
      const segGroup = new THREE.Group();
      segGroup.rotation.z = curlAngles[i];

      const seg = new THREE.Mesh(
        new THREE.CapsuleGeometry(radii[i], lengths[i], 6, 10),
        m.skinSovereign
      );
      seg.rotation.z = Math.PI / 2;
      seg.position.set(lengths[i] * 0.5, 0, 0);
      segGroup.add(seg);

      const nextPivot = new THREE.Group();
      nextPivot.position.set(lengths[i], 0, 0);
      segGroup.add(nextPivot);

      parent.add(segGroup);
      parent = nextPivot;
    }
    hand.add(fRoot);
  }

  if (pose === 'pinch') {
    // Right hand pinching the insignia: thumb & index meet at tip, other 3 fingers curled
    // Thumb (on -Z / upper side toward camera/chest)
    addFinger(
      new THREE.Vector3(0.024, 0.008, -0.026),
      [0.032, 0.028],
      [0.0095, 0.0082],
      [0.18, -0.35],
      0.32
    );
    // Index finger reaching forward to meet thumb
    addFinger(
      new THREE.Vector3(0.070, 0.006, -0.020),
      [0.032, 0.024, 0.018],
      [0.0078, 0.0068, 0.0058],
      [-0.18, -0.32, -0.25],
      0.08
    );
    // Middle, Ring, Pinky curled naturally inward
    addFinger(
      new THREE.Vector3(0.072, 0.002, -0.002),
      [0.034, 0.024, 0.018],
      [0.0078, 0.0066, 0.0056],
      [-0.45, -0.75, -0.55],
      0.02
    );
    addFinger(
      new THREE.Vector3(0.070, -0.002, 0.016),
      [0.031, 0.022, 0.017],
      [0.0072, 0.0062, 0.0052],
      [-0.58, -0.82, -0.60],
      -0.04
    );
    addFinger(
      new THREE.Vector3(0.066, -0.005, 0.031),
      [0.025, 0.018, 0.014],
      [0.0064, 0.0054, 0.0046],
      [-0.65, -0.85, -0.62],
      -0.10
    );
  } else {
    // Left relaxed hanging hand
    addFinger(
      new THREE.Vector3(0.024, 0.006, 0.028),
      [0.030, 0.024],
      [0.009, 0.008],
      [-0.22, -0.25],
      -0.35
    );
    const zOffsets = [0.022, 0.007, -0.009, -0.024];
    const lens = [
      [0.032, 0.022, 0.017],
      [0.034, 0.024, 0.018],
      [0.031, 0.022, 0.016],
      [0.025, 0.018, 0.014],
    ];
    for (let f = 0; f < 4; f++) {
      addFinger(
        new THREE.Vector3(0.070, 0, zOffsets[f]),
        lens[f],
        [0.0074, 0.0064, 0.0054],
        [-0.24 - f * 0.06, -0.35 - f * 0.06, -0.25],
        0
      );
    }
  }

  return hand;
}

/**
 * Builds an arm between shoulder, elbow, and wrist points with seamless sleeve,
 * velvet cuff, gold cuff trim/buttons, white shirt cuff, and 5-fingered hand.
 */
function buildArm(m, shoulderPos, elbowPos, wristPos, side, handPose) {
  const armGroup = new THREE.Group();
  armGroup.name = `FigureA_Arm_${side > 0 ? 'Right' : 'Left'}`;

  // Smooth sleeve tube from shoulder -> elbow -> wrist
  const sleeveCurve = new THREE.CatmullRomCurve3([
    shoulderPos,
    shoulderPos.clone().lerp(elbowPos, 0.55),
    elbowPos,
    elbowPos.clone().lerp(wristPos, 0.5),
    wristPos,
  ]);
  const sleeveGeo = new THREE.TubeGeometry(sleeveCurve, 32, 0.052, 16, false);
  const sleeve = new THREE.Mesh(sleeveGeo, m.navyTunicWool);
  armGroup.add(sleeve);

  // Shoulder joint cap for seamless transition
  const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 14), m.navyTunicWool);
  shoulderCap.position.copy(shoulderPos);
  armGroup.add(shoulderCap);

  // Direction along forearm at wrist
  const forearmDir = new THREE.Vector3().subVectors(wristPos, elbowPos).normalize();
  const cuffQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), forearmDir);

  // Velvet sleeve cuff band
  const velvetCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.053, 0.055, 0.068, 18), m.navyVelvetCollar);
  velvetCuff.position.copy(wristPos).addScaledVector(forearmDir, -0.036);
  velvetCuff.quaternion.copy(cuffQuat);
  armGroup.add(velvetCuff);

  // Gold cuff trim ring
  const goldCuffRing = new THREE.Mesh(new THREE.TorusGeometry(0.0535, 0.004, 8, 20), m.goldTrim);
  goldCuffRing.position.copy(wristPos).addScaledVector(forearmDir, -0.070);
  goldCuffRing.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), forearmDir);
  armGroup.add(goldCuffRing);

  // White shirt cuff peeking out past sleeve
  const shirtCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.043, 0.032, 16), m.shirtWhite);
  shirtCuff.position.copy(wristPos).addScaledVector(forearmDir, 0.008);
  shirtCuff.quaternion.copy(cuffQuat);
  armGroup.add(shirtCuff);

  // Hand attached at wrist
  const hand = buildHand(m, side, handPose);
  hand.position.copy(wristPos).addScaledVector(forearmDir, 0.018);

  if (handPose === 'pinch') {
    // Orient hand +X toward the insignia pinch target (0.198, 1.362, 0.078)
    const pinchTarget = toLocal(0.198, 1.362, 0.078);
    const handDir = new THREE.Vector3().subVectors(pinchTarget, hand.position).normalize();
    hand.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), handDir);
    // Slight roll so thumb is on top and fingers curl naturally underneath
    hand.rotateX(-0.35);
  } else {
    hand.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), forearmDir);
    hand.rotateX(Math.PI * 0.5);
  }
  armGroup.add(hand);

  return armGroup;
}

/**
 * Builds dark navy trousers and sculpted black leather dress shoes flush at Y = 0.
 */
function buildLegsAndShoes(m) {
  const legsGroup = new THREE.Group();
  legsGroup.name = 'FigureA_LegsAndShoes';

  for (const side of [-1, 1]) {
    const legZ = side * 0.095;

    // Upper & lower trouser leg from inside skirt (Y=0.92) down to ankle (Y=0.08)
    const trouserCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.92, legZ),
      new THREE.Vector3(0.008, 0.50, legZ),
      new THREE.Vector3(0.0, 0.085, legZ),
    ]);
    const trouser = new THREE.Mesh(new THREE.TubeGeometry(trouserCurve, 20, 0.076, 16, false), m.navyTunicWool);
    legsGroup.add(trouser);

    // Sculpted black leather dress shoe (flush on Y = 0)
    const shoe = new THREE.Group();
    shoe.position.set(0.035, 0, legZ);

    // Sole + heel resting flush at Y = 0
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.245, 0.014, 0.088), m.shoeBlackLeather);
    sole.position.set(0.02, 0.007, 0);
    shoe.add(sole);

    const heel = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.024, 0.084), m.shoeBlackLeather);
    heel.position.set(-0.065, 0.012, 0);
    shoe.add(heel);

    // Upper vamp & toe box
    const vamp = new THREE.Mesh(new THREE.SphereGeometry(0.048, 18, 14), m.shoeBlackLeather);
    vamp.scale.set(2.35, 0.85, 0.92);
    vamp.position.set(0.025, 0.038, 0);
    shoe.add(vamp);

    // Ankle collar of shoe
    const ankle = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.052, 0.058, 16), m.shoeBlackLeather);
    ankle.position.set(-0.035, 0.055, 0);
    shoe.add(ankle);

    legsGroup.add(shoe);
  }

  return legsGroup;
}

/**
 * Builds the sculpted RoyalInsignia at world (0.205, 1.362, 0.074)
 * with surface normal (-0.92, 0.08, 0.38).
 */
function buildRoyalInsignia(m) {
  const insig = new THREE.Group();
  insig.name = 'RoyalInsignia';
  insig.position.copy(toLocal(0.205, 1.362, 0.074));

  const normal = new THREE.Vector3(-0.92, 0.08, 0.38).normalize();
  insig.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);

  // Silver 8-pointed star / Maltese cross backing
  for (let i = 0; i < 4; i++) {
    const ray = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), m.insigniaSilver);
    ray.scale.set(0.32, 1.15, 0.16);
    ray.rotation.z = (i * Math.PI) / 4;
    insig.add(ray);
  }

  // Gold inner ring & royal medallion
  const goldRing = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0022, 8, 20), m.goldBullion);
  goldRing.position.z = 0.003;
  insig.add(goldRing);

  const enamelCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.004, 16), m.insigniaEnamel);
  enamelCenter.rotation.x = Math.PI / 2;
  enamelCenter.position.z = 0.003;
  insig.add(enamelCenter);

  // Top suspension crown & ribbon/pin clasp where fingers pinch
  const topCrown = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 10, 8), m.goldBullion);
  topCrown.position.set(0, 0.023, 0.002);
  insig.add(topCrown);

  const ribbonBar = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.012, 0.004), m.insigniaEnamel);
  ribbonBar.position.set(0, 0.031, 0.002);
  insig.add(ribbonBar);

  return insig;
}

/**
 * Creates the complete 360-degree Figure A (Uniformed Sovereign) group.
 * @param {object} m - Shared materials object from createMaterials()
 * @returns {THREE.Group}
 */
export function createFigureA(m) {
  const group = new THREE.Group();
  group.name = 'FigureA_Sovereign';
  group.position.set(ROOT_X, 0, 0);

  group.add(buildSculptedHead(m));
  group.add(buildFrockCoatAndBelt(m));
  group.add(buildEpaulette(m, 1));
  group.add(buildEpaulette(m, -1));
  group.add(buildAiguillette(m));
  group.add(buildWingedBadge(m));

  // Right arm (extended, pinching RoyalInsignia)
  group.add(
    buildArm(
      m,
      toLocal(-0.40, 1.43, 0.18),
      toLocal(-0.26, 1.18, 0.16),
      toLocal(0.07, 1.33, 0.095),
      1,
      'pinch'
    )
  );

  // Left arm (relaxed at side)
  group.add(
    buildArm(
      m,
      toLocal(-0.41, 1.43, -0.18),
      toLocal(-0.44, 1.15, -0.20),
      toLocal(-0.39, 0.87, -0.19),
      -1,
      'relaxed'
    )
  );

  group.add(buildLegsAndShoes(m));
  group.add(buildRoyalInsignia(m));

  enableShadows(group);
  return group;
}
