import * as THREE from 'three';

/**
 * Builds the completely enclosed 11m x 10m x 5.4m palace room architecture:
 * - Room bounds: X[-5.5, 5.5], Z[-4.8, 5.2], Y[0, 5.4]
 * - Terracotta carpet (8.4 x 7.4m, top at Y=0) over oak parquet border (11 x 10m, top at Y=-0.005)
 * - Rear wall (Z=-4.8) with cream panels, fluted gilded pilasters, and central carved gold cartouche at (-0.04, 2.05, -4.72)
 * - Right crimson velvet curtain alcove X[1.25..5.45], Z[-4.65..-1.35] with sculpted pleats, pelmet & tie-backs
 * - Left & right arched side bays with fluted pilasters and wainscot dado
 * - Front wall (Z=5.2) with grand double gilded doors and overdoor pediment
 * - Coffered ceiling (Y=5.4) with stepped beams and gilded rosettes at chandelier anchors
 *
 * @param {Record<string, THREE.Material>} m Shared materials from createMaterials()
 * @returns {THREE.Group}
 */
export function createRoomArchitecture(m) {
  const root = new THREE.Group();
  root.name = 'PalaceRoom_Architecture';

  const matWall = m.wallCreamPanel;
  const matGold = m.gildedGold;
  const matGoldTrim = m.goldTrim || m.gildedGold;
  const matVelvet = m.velvetCrimson;
  const matCarpet = m.carpetTerracotta;
  const matParquet = m.woodParquet;
  const matCeiling = m.ceilingCream;

  // Room constants (meters, Y-up)
  const X_MIN = -5.5;
  const X_MAX = 5.5;
  const Z_MIN = -4.8;
  const Z_MAX = 5.2;
  const ROOM_W = X_MAX - X_MIN; // 11.0
  const ROOM_D = Z_MAX - Z_MIN; // 10.0
  const ROOM_H = 5.4;
  const CENTER_Z = (Z_MIN + Z_MAX) * 0.5; // 0.2
  const DADO_H = 0.92;
  const PLINTH_H = 0.16;
  const CORNICE_Y = 4.92;

  // Shared helper for shadow-enabled meshes
  function makeMesh(geom, mat, name, cast = false, receive = true) {
    const mesh = new THREE.Mesh(geom, mat);
    if (name) mesh.name = name;
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    return mesh;
  }

  // ---------------------------------------------------------------------------
  // 1. FLOOR: Oak Parquet Border (11x10m @ Y=-0.005) & Terracotta Carpet (8.4x7.4m @ Y=0)
  // ---------------------------------------------------------------------------
  const floorGroup = new THREE.Group();
  floorGroup.name = 'Room_Floor';

  // Solid subfloor slab + parquet top at Y = -0.005
  const parquetThickness = 0.08;
  const parquetGeo = new THREE.BoxGeometry(ROOM_W, parquetThickness, ROOM_D);
  const parquetMesh = makeMesh(
    parquetGeo,
    matParquet,
    'Floor_OakParquet',
    false,
    true
  );
  parquetMesh.position.set(0, -0.005 - parquetThickness * 0.5, CENTER_Z);
  floorGroup.add(parquetMesh);

  // Subtle inlaid parquet border strips around perimeter for architectural richness
  const inlayStripMat = matGoldTrim;
  const inlayOffset = 0.65;
  const inlayW = ROOM_W - inlayOffset * 2;
  const inlayD = ROOM_D - inlayOffset * 2;
  const inlayThick = 0.002;
  const inlayWidth = 0.035;

  const inlayN = makeMesh(
    new THREE.BoxGeometry(inlayW, inlayThick, inlayWidth),
    inlayStripMat,
    'Floor_ParquetInlay_N',
    false,
    true
  );
  inlayN.position.set(0, -0.004, Z_MIN + inlayOffset);
  floorGroup.add(inlayN);

  const inlayS = inlayN.clone();
  inlayS.name = 'Floor_ParquetInlay_S';
  inlayS.position.z = Z_MAX - inlayOffset;
  floorGroup.add(inlayS);

  const inlayWMesh = makeMesh(
    new THREE.BoxGeometry(inlayWidth, inlayThick, inlayD),
    inlayStripMat,
    'Floor_ParquetInlay_W',
    false,
    true
  );
  inlayWMesh.position.set(X_MIN + inlayOffset, -0.004, CENTER_Z);
  floorGroup.add(inlayWMesh);

  const inlayEMesh = inlayWMesh.clone();
  inlayEMesh.name = 'Floor_ParquetInlay_E';
  inlayEMesh.position.x = X_MAX - inlayOffset;
  floorGroup.add(inlayEMesh);

  // Terracotta Carpet: 8.4m x 7.4m, top surface strictly at Y = 0
  const carpetW = 8.4;
  const carpetD = 7.4;
  const carpetH = 0.005;
  const carpetGeo = new THREE.BoxGeometry(carpetW, carpetH, carpetD);
  const carpetMesh = makeMesh(
    carpetGeo,
    matCarpet,
    'Floor_TerracottaCarpet',
    false,
    true
  );
  // Center Z at 0.2 so carpet covers X[-4.2, 4.2] and Z[-3.5, 3.9]
  carpetMesh.position.set(0, -carpetH * 0.5, CENTER_Z);
  floorGroup.add(carpetMesh);

  // Woven gilded/crimson border trim flush along carpet perimeter
  const borderW = 0.09;
  const borderH = 0.0055;
  const cBorderN = makeMesh(
    new THREE.BoxGeometry(carpetW, borderH, borderW),
    matGoldTrim,
    'Carpet_Border_N',
    false,
    true
  );
  cBorderN.position.set(0, -borderH * 0.5 + 0.0003, CENTER_Z - carpetD * 0.5 + borderW * 0.5);
  floorGroup.add(cBorderN);

  const cBorderS = cBorderN.clone();
  cBorderS.name = 'Carpet_Border_S';
  cBorderS.position.z = CENTER_Z + carpetD * 0.5 - borderW * 0.5;
  floorGroup.add(cBorderS);

  const cBorderW = makeMesh(
    new THREE.BoxGeometry(borderW, borderH, carpetD - borderW * 2),
    matGoldTrim,
    'Carpet_Border_W',
    false,
    true
  );
  cBorderW.position.set(-carpetW * 0.5 + borderW * 0.5, -borderH * 0.5 + 0.0003, CENTER_Z);
  floorGroup.add(cBorderW);

  const cBorderE = cBorderW.clone();
  cBorderE.name = 'Carpet_Border_E';
  cBorderE.position.x = carpetW * 0.5 - borderW * 0.5;
  floorGroup.add(cBorderE);

  root.add(floorGroup);

  // ---------------------------------------------------------------------------
  // 2. WATERTIGHT OUTER SHELL (4 Solid Walls + Ceiling Slab)
  // ---------------------------------------------------------------------------
  const shellGroup = new THREE.Group();
  shellGroup.name = 'Room_OuterShell';
  const wallThick = 0.28;

  // Rear wall (Z = -4.8)
  const rearWall = makeMesh(
    new THREE.BoxGeometry(ROOM_W + wallThick * 2, ROOM_H + 0.2, wallThick),
    matWall,
    'Wall_Rear',
    false,
    true
  );
  rearWall.position.set(0, ROOM_H * 0.5, Z_MIN - wallThick * 0.5);
  shellGroup.add(rearWall);

  // Front wall (Z = 5.2)
  const frontWall = makeMesh(
    new THREE.BoxGeometry(ROOM_W + wallThick * 2, ROOM_H + 0.2, wallThick),
    matWall,
    'Wall_Front',
    false,
    true
  );
  frontWall.position.set(0, ROOM_H * 0.5, Z_MAX + wallThick * 0.5);
  shellGroup.add(frontWall);

  // Left wall (X = -5.5)
  const leftWall = makeMesh(
    new THREE.BoxGeometry(wallThick, ROOM_H + 0.2, ROOM_D + wallThick * 2),
    matWall,
    'Wall_Left',
    false,
    true
  );
  leftWall.position.set(X_MIN - wallThick * 0.5, ROOM_H * 0.5, CENTER_Z);
  shellGroup.add(leftWall);

  // Right wall (X = 5.5)
  const rightWall = makeMesh(
    new THREE.BoxGeometry(wallThick, ROOM_H + 0.2, ROOM_D + wallThick * 2),
    matWall,
    'Wall_Right',
    false,
    true
  );
  rightWall.position.set(X_MAX + wallThick * 0.5, ROOM_H * 0.5, CENTER_Z);
  shellGroup.add(rightWall);

  // Ceiling base slab above Y = 5.4
  const ceilingSlab = makeMesh(
    new THREE.BoxGeometry(ROOM_W + wallThick * 2, 0.24, ROOM_D + wallThick * 2),
    matCeiling,
    'Ceiling_BaseSlab',
    false,
    true
  );
  ceilingSlab.position.set(0, ROOM_H + 0.12, CENTER_Z);
  shellGroup.add(ceilingSlab);

  root.add(shellGroup);

  // ---------------------------------------------------------------------------
  // REUSABLE ARCHITECTURAL HELPERS
  // ---------------------------------------------------------------------------

  /**
   * Creates a fluted gilded pilaster with stepped plinth, fluted shaft, and Corinthian-style capital.
   * Local +Z faces into the room.
   */
  function createFlutedPilaster(width = 0.34, depth = 0.11, name = 'Pilaster') {
    const g = new THREE.Group();
    g.name = name;

    // 1. Plinth base (Y = 0 .. DADO_H)
    const plinthBottom = makeMesh(
      new THREE.BoxGeometry(width * 1.18, PLINTH_H, depth * 1.35),
      matWall,
      `${name}_PlinthBase`,
      true,
      true
    );
    plinthBottom.position.set(0, PLINTH_H * 0.5, depth * 0.65);
    g.add(plinthBottom);

    const plinthGoldCap = makeMesh(
      new THREE.BoxGeometry(width * 1.22, 0.04, depth * 1.42),
      matGold,
      `${name}_PlinthGoldCap`,
      true,
      true
    );
    plinthGoldCap.position.set(0, PLINTH_H + 0.02, depth * 0.68);
    g.add(plinthGoldCap);

    const dadoBodyH = DADO_H - PLINTH_H - 0.04;
    const dadoBody = makeMesh(
      new THREE.BoxGeometry(width * 1.08, dadoBodyH, depth * 1.18),
      matWall,
      `${name}_DadoBody`,
      true,
      true
    );
    dadoBody.position.set(0, PLINTH_H + 0.04 + dadoBodyH * 0.5, depth * 0.58);
    g.add(dadoBody);

    const dadoCap = makeMesh(
      new THREE.BoxGeometry(width * 1.2, 0.06, depth * 1.35),
      matGold,
      `${name}_DadoCap`,
      true,
      true
    );
    dadoCap.position.set(0, DADO_H + 0.01, depth * 0.65);
    g.add(dadoCap);

    // 2. Torus/attic base above dado
    const torusBase = makeMesh(
      new THREE.BoxGeometry(width * 1.1, 0.09, depth * 1.2),
      matGold,
      `${name}_ShaftBase`,
      true,
      true
    );
    torusBase.position.set(0, DADO_H + 0.085, depth * 0.58);
    g.add(torusBase);

    // 3. Fluted shaft (Y = DADO_H + 0.13 .. 4.54)
    const shaftY0 = DADO_H + 0.13;
    const shaftY1 = 4.54;
    const shaftH = shaftY1 - shaftY0;
    const shaftCore = makeMesh(
      new THREE.BoxGeometry(width, shaftH, depth * 0.72),
      matGold,
      `${name}_ShaftCore`,
      true,
      true
    );
    shaftCore.position.set(0, shaftY0 + shaftH * 0.5, depth * 0.36);
    g.add(shaftCore);

    // 5 vertical flutes (half-cylinders / ribs) along the front face
    const fluteCount = 5;
    const fluteRadius = (width * 0.78) / (fluteCount * 2.2);
    const fluteGeo = new THREE.CylinderGeometry(fluteRadius, fluteRadius, shaftH - 0.06, 8);
    const fluteSpan = width * 0.74;
    for (let i = 0; i < fluteCount; i++) {
      const fx = -fluteSpan * 0.5 + (i / (fluteCount - 1)) * fluteSpan;
      const flute = makeMesh(fluteGeo, matGold, `${name}_Flute_${i}`, false, true);
      flute.scale.set(0.85, 1, 0.55);
      flute.position.set(fx, shaftY0 + shaftH * 0.5, depth * 0.74);
      g.add(flute);
    }

    // Side edge fillets on shaft
    const filletGeo = new THREE.BoxGeometry(width * 0.09, shaftH, depth * 0.95);
    const filletL = makeMesh(filletGeo, matGold, `${name}_FilletL`, true, true);
    filletL.position.set(-width * 0.46, shaftY0 + shaftH * 0.5, depth * 0.48);
    g.add(filletL);
    const filletR = filletL.clone();
    filletR.name = `${name}_FilletR`;
    filletR.position.x = width * 0.46;
    g.add(filletR);

    // 4. Ornate gilded capital (Y = 4.54 .. CORNICE_Y)
    const neckRing = makeMesh(
      new THREE.BoxGeometry(width * 1.12, 0.05, depth * 1.18),
      matGold,
      `${name}_CapNeck`,
      true,
      true
    );
    neckRing.position.set(0, 4.565, depth * 0.58);
    g.add(neckRing);

    const bell = makeMesh(
      new THREE.BoxGeometry(width * 1.06, 0.22, depth * 1.12),
      matGold,
      `${name}_CapBell`,
      true,
      true
    );
    bell.position.set(0, 4.70, depth * 0.56);
    g.add(bell);

    // Volute scrolls on capital corners
    const voluteGeo = new THREE.TorusGeometry(0.048, 0.018, 8, 14);
    const voluteL = makeMesh(voluteGeo, matGold, `${name}_VoluteL`, true, true);
    voluteL.position.set(-width * 0.45, 4.78, depth * 1.08);
    g.add(voluteL);
    const voluteR = voluteL.clone();
    voluteR.name = `${name}_VoluteR`;
    voluteR.position.x = width * 0.45;
    g.add(voluteR);

    const abacus = makeMesh(
      new THREE.BoxGeometry(width * 1.28, 0.08, depth * 1.42),
      matGold,
      `${name}_CapAbacus`,
      true,
      true
    );
    abacus.position.set(0, 4.86, depth * 0.70);
    g.add(abacus);

    return g;
  }

  /**
   * Creates a framed cream wall panel with gilded inner & outer molding strips.
   * Local +Z faces into the room.
   */
  function createFramedPanel(panelW, panelH, name = 'WallPanel') {
    const g = new THREE.Group();
    g.name = name;

    // Backing cream panel slightly raised from wall
    const back = makeMesh(
      new THREE.BoxGeometry(panelW, panelH, 0.02),
      matWall,
      `${name}_Back`,
      false,
      true
    );
    back.position.z = 0.01;
    g.add(back);

    // Outer gilded frame
    const frameThick = 0.048;
    const frameDepth = 0.036;
    const topBar = makeMesh(
      new THREE.BoxGeometry(panelW, frameThick, frameDepth),
      matGold,
      `${name}_FrameTop`,
      true,
      true
    );
    topBar.position.set(0, panelH * 0.5 - frameThick * 0.5, frameDepth * 0.5);
    g.add(topBar);

    const botBar = topBar.clone();
    botBar.name = `${name}_FrameBot`;
    botBar.position.y = -panelH * 0.5 + frameThick * 0.5;
    g.add(botBar);

    const leftBar = makeMesh(
      new THREE.BoxGeometry(frameThick, panelH - frameThick * 2, frameDepth),
      matGold,
      `${name}_FrameLeft`,
      true,
      true
    );
    leftBar.position.set(-panelW * 0.5 + frameThick * 0.5, 0, frameDepth * 0.5);
    g.add(leftBar);

    const rightBar = leftBar.clone();
    rightBar.name = `${name}_FrameRight`;
    rightBar.position.x = panelW * 0.5 - frameThick * 0.5;
    g.add(rightBar);

    // Inner recessed gilded molding
    const inset = 0.16;
    const innerW = panelW - inset * 2;
    const innerH = panelH - inset * 2;
    if (innerW > 0.25 && innerH > 0.25) {
      const iThick = 0.028;
      const iDepth = 0.028;
      const iTop = makeMesh(
        new THREE.BoxGeometry(innerW, iThick, iDepth),
        matGoldTrim,
        `${name}_InnerTop`,
        false,
        true
      );
      iTop.position.set(0, innerH * 0.5 - iThick * 0.5, iDepth * 0.5);
      g.add(iTop);

      const iBot = iTop.clone();
      iBot.name = `${name}_InnerBot`;
      iBot.position.y = -innerH * 0.5 + iThick * 0.5;
      g.add(iBot);

      const iLeft = makeMesh(
        new THREE.BoxGeometry(iThick, innerH - iThick * 2, iDepth),
        matGoldTrim,
        `${name}_InnerLeft`,
        false,
        true
      );
      iLeft.position.set(-innerW * 0.5 + iThick * 0.5, 0, iDepth * 0.5);
      g.add(iLeft);

      const iRight = iLeft.clone();
      iRight.name = `${name}_InnerRight`;
      iRight.position.x = innerW * 0.5 - iThick * 0.5;
      g.add(iRight);
    }

    return g;
  }

  /**
   * Builds a dado/wainscot strip along a wall of given length.
   * Local +Z faces into the room; centered along X.
   */
  function createWainscotRun(length, panelCount, name = 'Wainscot') {
    const g = new THREE.Group();
    g.name = name;

    // Baseboard plinth
    const plinth = makeMesh(
      new THREE.BoxGeometry(length, PLINTH_H, 0.05),
      matWall,
      `${name}_Plinth`,
      false,
      true
    );
    plinth.position.set(0, PLINTH_H * 0.5, 0.025);
    g.add(plinth);

    const plinthGold = makeMesh(
      new THREE.BoxGeometry(length, 0.025, 0.055),
      matGoldTrim,
      `${name}_PlinthGold`,
      false,
      true
    );
    plinthGold.position.set(0, PLINTH_H + 0.012, 0.027);
    g.add(plinthGold);

    // Chair rail at Y = DADO_H
    const rail = makeMesh(
      new THREE.BoxGeometry(length, 0.065, 0.07),
      matWall,
      `${name}_ChairRail`,
      true,
      true
    );
    rail.position.set(0, DADO_H, 0.035);
    g.add(rail);

    const railGold = makeMesh(
      new THREE.BoxGeometry(length, 0.024, 0.076),
      matGold,
      `${name}_ChairRailGold`,
      false,
      true
    );
    railGold.position.set(0, DADO_H + 0.02, 0.038);
    g.add(railGold);

    // Dado panels
    if (panelCount > 0) {
      const margin = 0.22;
      const avail = length - margin * 2;
      const slotW = avail / panelCount;
      const pW = Math.max(0.3, slotW - 0.16);
      const pH = DADO_H - PLINTH_H - 0.16;
      for (let i = 0; i < panelCount; i++) {
        const px = -avail * 0.5 + slotW * (i + 0.5);
        const dp = createFramedPanel(pW, pH, `${name}_DadoPanel_${i}`);
        dp.position.set(px, PLINTH_H + 0.08 + pH * 0.5, 0.005);
        g.add(dp);
      }
    }

    return g;
  }

  /**
   * Builds a sculpted crown cornice + entablature run along a wall of given length.
   * Local +Z faces into the room; Y spans CORNICE_Y (4.92) to ROOM_H (5.40).
   */
  function createEntablatureRun(length, name = 'Entablature') {
    const g = new THREE.Group();
    g.name = name;

    // Architrave band
    const architrave = makeMesh(
      new THREE.BoxGeometry(length, 0.10, 0.11),
      matWall,
      `${name}_Architrave`,
      true,
      true
    );
    architrave.position.set(0, CORNICE_Y + 0.05, 0.055);
    g.add(architrave);

    const archGold = makeMesh(
      new THREE.BoxGeometry(length, 0.032, 0.125),
      matGold,
      `${name}_ArchGold`,
      false,
      true
    );
    archGold.position.set(0, CORNICE_Y + 0.09, 0.062);
    g.add(archGold);

    // Frieze band
    const frieze = makeMesh(
      new THREE.BoxGeometry(length, 0.22, 0.09),
      matWall,
      `${name}_Frieze`,
      false,
      true
    );
    frieze.position.set(0, CORNICE_Y + 0.21, 0.045);
    g.add(frieze);

    // Gold dentil blocks along frieze
    const dentilStep = 0.22;
    const dentilCount = Math.floor((length - 0.3) / dentilStep);
    const dentilGeo = new THREE.BoxGeometry(0.08, 0.055, 0.04);
    for (let i = 0; i < dentilCount; i++) {
      const dx = -((dentilCount - 1) * dentilStep) * 0.5 + i * dentilStep;
      const dentil = makeMesh(dentilGeo, matGold, null, false, true);
      dentil.position.set(dx, CORNICE_Y + 0.31, 0.11);
      g.add(dentil);
    }

    // Projecting crown cornice
    const crown1 = makeMesh(
      new THREE.BoxGeometry(length, 0.08, 0.19),
      matCeiling,
      `${name}_Crown1`,
      true,
      true
    );
    crown1.position.set(0, CORNICE_Y + 0.37, 0.095);
    g.add(crown1);

    const crownGold = makeMesh(
      new THREE.BoxGeometry(length, 0.035, 0.22),
      matGold,
      `${name}_CrownGold`,
      false,
      true
    );
    crownGold.position.set(0, CORNICE_Y + 0.42, 0.11);
    g.add(crownGold);

    const crownTop = makeMesh(
      new THREE.BoxGeometry(length, 0.06, 0.25),
      matCeiling,
      `${name}_CrownTop`,
      true,
      true
    );
    crownTop.position.set(0, ROOM_H - 0.03, 0.125);
    g.add(crownTop);

    return g;
  }

  // ---------------------------------------------------------------------------
  // 3. REAR WALL (Z = -4.8): Cream Panels, Fluted Gilded Pilasters & Gold Cartouche
  // ---------------------------------------------------------------------------
  const rearGroup = new THREE.Group();
  rearGroup.name = 'Room_RearWall';
  rearGroup.position.set(0, 0, Z_MIN);

  rearGroup.add(createWainscotRun(ROOM_W, 5, 'Rear_Wainscot'));
  rearGroup.add(createEntablatureRun(ROOM_W, 'Rear_Entablature'));

  // Fluted gilded pilasters framing central cartouche bay & flanking bays
  const rearPilasterXs = [-5.30, -3.30, -1.28, 1.20, 3.25, 5.30];
  rearPilasterXs.forEach((px, idx) => {
    const pil = createFlutedPilaster(0.34, 0.11, `Rear_Pilaster_${idx}`);
    pil.position.set(px, 0, 0);
    rearGroup.add(pil);
  });

  // Cream framed panels between pilasters
  const rearPanelSpecs = [
    { x: -4.30, w: 1.44, h: 3.40 },
    { x: -2.29, w: 1.44, h: 3.40 },
    { x: -0.04, w: 1.92, h: 3.48 }, // Center bay behind cartouche
    { x: 2.225, w: 1.46, h: 3.40 },
    { x: 4.275, w: 1.46, h: 3.40 },
  ];
  rearPanelSpecs.forEach((spec, idx) => {
    const p = createFramedPanel(spec.w, spec.h, `Rear_Panel_${idx}`);
    p.position.set(spec.x, 2.86, 0);
    rearGroup.add(p);
  });

  // Central Carved Gold Cartouche at world (-0.04, 2.05, -4.72)
  // Since rearGroup is at Z = -4.80, local Z = +0.08 puts the cartouche center at Z = -4.72
  const cartouche = createCarvedGoldCartouche(matGold, matGoldTrim);
  cartouche.position.set(-0.04, 2.05, 0.08);
  rearGroup.add(cartouche);

  root.add(rearGroup);

  // ---------------------------------------------------------------------------
  // 4. LEFT WALL (X = -5.5): 3 Arched Side Bays & Fluted Pilasters
  // ---------------------------------------------------------------------------
  const leftGroup = new THREE.Group();
  leftGroup.name = 'Room_LeftWall';
  leftGroup.position.set(X_MIN, 0, CENTER_Z);
  leftGroup.rotation.y = Math.PI * 0.5; // Local +Z points into room (+X)

  leftGroup.add(createWainscotRun(ROOM_D, 4, 'Left_Wainscot'));
  leftGroup.add(createEntablatureRun(ROOM_D, 'Left_Entablature'));

  const leftPilasterZs = [-4.65, -1.65, 1.55, 4.65];
  leftPilasterZs.forEach((pz, idx) => {
    const pil = createFlutedPilaster(0.32, 0.11, `Left_Pilaster_${idx}`);
    pil.position.set(-pz, 0, 0);
    leftGroup.add(pil);
  });

  const leftBayCenters = [-3.15, -0.05, 3.10];
  leftBayCenters.forEach((bz, idx) => {
    const bay = createArchedBay(2.25, 3.45, `Left_ArchedBay_${idx}`);
    bay.position.set(-bz, 1.10, 0);
    leftGroup.add(bay);
  });

  root.add(leftGroup);

  // ---------------------------------------------------------------------------
  // 5. RIGHT WALL (X = +5.5): Arched Bays (forward) & Solid Wall behind Curtain
  // ---------------------------------------------------------------------------
  const rightGroup = new THREE.Group();
  rightGroup.name = 'Room_RightWall';
  rightGroup.position.set(X_MAX, 0, CENTER_Z);
  rightGroup.rotation.y = -Math.PI * 0.5; // Local +Z points into room (-X)

  rightGroup.add(createWainscotRun(ROOM_D, 4, 'Right_Wainscot'));
  rightGroup.add(createEntablatureRun(ROOM_D, 'Right_Entablature'));

  const rightPilasterZs = [-4.65, -1.55, 1.55, 4.65];
  rightPilasterZs.forEach((pz, idx) => {
    const pil = createFlutedPilaster(0.32, 0.11, `Right_Pilaster_${idx}`);
    pil.position.set(pz, 0, 0);
    rightGroup.add(pil);
  });

  // Forward bays visible outside the curtain alcove
  const rightBayCenters = [0.0, 3.10];
  rightBayCenters.forEach((bz, idx) => {
    const bay = createArchedBay(2.25, 3.45, `Right_ArchedBay_${idx}`);
    bay.position.set(bz, 1.10, 0);
    rightGroup.add(bay);
  });

  root.add(rightGroup);

  // ---------------------------------------------------------------------------
  // 6. FRONT WALL (Z = 5.2): Grand Double Gilded Doors & Flanking Panels
  // ---------------------------------------------------------------------------
  const frontGroup = new THREE.Group();
  frontGroup.name = 'Room_FrontWall';
  frontGroup.position.set(0, 0, Z_MAX);
  frontGroup.rotation.y = Math.PI; // Local +Z points into room (-Z)

  // Wainscot on left and right of the double doors (door opening ~ 2.4m wide)
  const frontSideLen = (ROOM_W - 2.6) * 0.5; // 4.2m each side
  const frontWainscotL = createWainscotRun(frontSideLen, 2, 'Front_Wainscot_L');
  frontWainscotL.position.set(-ROOM_W * 0.5 + frontSideLen * 0.5, 0, 0);
  frontGroup.add(frontWainscotL);

  const frontWainscotR = createWainscotRun(frontSideLen, 2, 'Front_Wainscot_R');
  frontWainscotR.position.set(ROOM_W * 0.5 - frontSideLen * 0.5, 0, 0);
  frontGroup.add(frontWainscotR);

  frontGroup.add(createEntablatureRun(ROOM_W, 'Front_Entablature'));

  const frontPilasterXs = [-5.30, -1.48, 1.48, 5.30];
  frontPilasterXs.forEach((px, idx) => {
    const pil = createFlutedPilaster(0.34, 0.11, `Front_Pilaster_${idx}`);
    pil.position.set(px, 0, 0);
    frontGroup.add(pil);
  });

  // Flanking cream-and-gold panels
  const frontPanelL = createFramedPanel(2.85, 3.40, 'Front_Panel_L');
  frontPanelL.position.set(-3.39, 2.86, 0);
  frontGroup.add(frontPanelL);

  const frontPanelR = createFramedPanel(2.85, 3.40, 'Front_Panel_R');
  frontPanelR.position.set(3.39, 2.86, 0);
  frontGroup.add(frontPanelR);

  // Grand Double Gilded Doors at center (X = 0)
  const doors = createDoubleGildedDoors();
  frontGroup.add(doors);

  root.add(frontGroup);

  // ---------------------------------------------------------------------------
  // 7. RIGHT CRIMSON VELVET CURTAIN ALCOVE: X[1.25..5.45], Z[-4.65..-1.35]
  // ---------------------------------------------------------------------------
  const curtainGroup = createVelvetCurtainAlcove();
  root.add(curtainGroup);

  // ---------------------------------------------------------------------------
  // 8. COFFERED CEILING (Y = 5.4) WITH GILDED ROSETTES
  // ---------------------------------------------------------------------------
  const ceilingGroup = createCofferedCeiling();
  root.add(ceilingGroup);

  // ---------------------------------------------------------------------------
  // SUB-BUILDERS
  // ---------------------------------------------------------------------------

  /**
   * Sculpted Baroque Gold Cartouche centered at local (0, 0, 0), +Z facing into room.
   */
  function createCarvedGoldCartouche(goldMat, trimMat) {
    const g = new THREE.Group();
    g.name = 'Rear_CarvedGoldCartouche';

    // Central oval medallion core
    const medGeo = new THREE.CylinderGeometry(0.30, 0.30, 0.055, 28);
    medGeo.rotateX(Math.PI * 0.5);
    const med = makeMesh(medGeo, goldMat, 'Cartouche_MedallionCore', true, true);
    med.scale.set(0.84, 1.18, 1.0);
    g.add(med);

    // Beveled outer oval torus ring
    const ringGeo = new THREE.TorusGeometry(0.32, 0.042, 12, 32);
    const ring = makeMesh(ringGeo, goldMat, 'Cartouche_OvalRim', true, true);
    ring.scale.set(0.86, 1.20, 0.85);
    ring.position.z = 0.025;
    g.add(ring);

    // Inner filigree ring
    const innerRing = makeMesh(
      new THREE.TorusGeometry(0.22, 0.018, 10, 28),
      trimMat,
      'Cartouche_InnerRim',
      true,
      true
    );
    innerRing.scale.set(0.84, 1.16, 0.85);
    innerRing.position.z = 0.036;
    g.add(innerRing);

    // Symmetrical Baroque C-scroll flourishes on left and right
    const scrollCurves = [
      // Upper-side C-scroll
      [
        new THREE.Vector3(0.24, 0.32, 0.02),
        new THREE.Vector3(0.46, 0.42, 0.06),
        new THREE.Vector3(0.56, 0.22, 0.05),
        new THREE.Vector3(0.42, 0.02, 0.04),
        new THREE.Vector3(0.30, 0.06, 0.03),
      ],
      // Lower-side S-scroll
      [
        new THREE.Vector3(0.26, -0.05, 0.03),
        new THREE.Vector3(0.52, -0.18, 0.06),
        new THREE.Vector3(0.44, -0.44, 0.05),
        new THREE.Vector3(0.20, -0.46, 0.03),
        new THREE.Vector3(0.14, -0.34, 0.02),
      ],
      // Outer acanthus sweep
      [
        new THREE.Vector3(0.12, 0.46, 0.02),
        new THREE.Vector3(0.38, 0.56, 0.05),
        new THREE.Vector3(0.62, 0.40, 0.04),
        new THREE.Vector3(0.64, 0.04, 0.03),
      ],
    ];

    [-1, 1].forEach((side) => {
      scrollCurves.forEach((pts, idx) => {
        const mirrored = pts.map((p) => new THREE.Vector3(p.x * side, p.y, p.z));
        const curve = new THREE.CatmullRomCurve3(mirrored);
        const tube = makeMesh(
          new THREE.TubeGeometry(curve, 18, 0.028, 8, false),
          goldMat,
          `Cartouche_Scroll_${side > 0 ? 'R' : 'L'}_${idx}`,
          true,
          true
        );
        g.add(tube);

        // Terminal rosette curl
        const endPt = mirrored[mirrored.length - 1];
        const bud = makeMesh(
          new THREE.SphereGeometry(0.036, 10, 10),
          goldMat,
          `Cartouche_ScrollBud_${side > 0 ? 'R' : 'L'}_${idx}`,
          true,
          true
        );
        bud.position.copy(endPt);
        g.add(bud);
      });
    });

    // Royal crown / crest finial at top of cartouche
    const crownBase = makeMesh(
      new THREE.CylinderGeometry(0.15, 0.12, 0.06, 16),
      goldMat,
      'Cartouche_CrownBase',
      true,
      true
    );
    crownBase.position.set(0, 0.46, 0.04);
    g.add(crownBase);

    const crownDome = makeMesh(
      new THREE.SphereGeometry(0.13, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      goldMat,
      'Cartouche_CrownDome',
      true,
      true
    );
    crownDome.position.set(0, 0.48, 0.04);
    g.add(crownDome);

    const finialOrb = makeMesh(
      new THREE.SphereGeometry(0.036, 10, 10),
      goldMat,
      'Cartouche_FinialOrb',
      true,
      true
    );
    finialOrb.position.set(0, 0.63, 0.04);
    g.add(finialOrb);

    // Lower pendant / festoon drop
    const drop = makeMesh(
      new THREE.ConeGeometry(0.085, 0.24, 12),
      goldMat,
      'Cartouche_LowerDrop',
      true,
      true
    );
    drop.rotation.z = Math.PI;
    drop.scale.set(1.0, 1.0, 0.55);
    drop.position.set(0, -0.50, 0.03);
    g.add(drop);

    return g;
  }

  /**
   * Creates an arched classical palace bay (tall recessed cream/mirrored bay with gilded archivolt & keystone).
   * Local (0, 0, 0) is bottom-center of the bay; +Z faces into room.
   */
  function createArchedBay(bayW, bayH, name = 'ArchedBay') {
    const g = new THREE.Group();
    g.name = name;

    const archRadius = bayW * 0.42;
    const rectH = bayH - archRadius;

    // Rectangular jambs left & right
    const jambW = 0.14;
    const jambGeo = new THREE.BoxGeometry(jambW, rectH, 0.06);
    const jambL = makeMesh(jambGeo, matGold, `${name}_JambL`, true, true);
    jambL.position.set(-archRadius - jambW * 0.5, rectH * 0.5, 0.03);
    g.add(jambL);

    const jambR = jambL.clone();
    jambR.name = `${name}_JambR`;
    jambR.position.x = archRadius + jambW * 0.5;
    g.add(jambR);

    // Impost blocks at springline
    const impostGeo = new THREE.BoxGeometry(jambW * 1.45, 0.07, 0.09);
    const impL = makeMesh(impostGeo, matGold, `${name}_ImpostL`, true, true);
    impL.position.set(-archRadius - jambW * 0.5, rectH, 0.045);
    g.add(impL);

    const impR = impL.clone();
    impR.name = `${name}_ImpostR`;
    impR.position.x = archRadius + jambW * 0.5;
    g.add(impR);

    // Semi-circular gilded archivolt arch
    const archGeo = new THREE.TorusGeometry(archRadius + jambW * 0.5, 0.055, 10, 28, Math.PI);
    const arch = makeMesh(archGeo, matGold, `${name}_Archivolt`, true, true);
    arch.scale.set(1, 1, 0.65);
    arch.position.set(0, rectH, 0.03);
    g.add(arch);

    // Keystone at apex of arch
    const keystone = makeMesh(
      new THREE.BoxGeometry(0.14, 0.22, 0.09),
      matGold,
      `${name}_Keystone`,
      true,
      true
    );
    keystone.position.set(0, rectH + archRadius + jambW * 0.5, 0.045);
    g.add(keystone);

    // Recessed cream inner panel + delicate gilded muntin grid (palace French-window / mirror look)
    const innerPanel = makeMesh(
      new THREE.BoxGeometry(archRadius * 1.92, rectH - 0.08, 0.02),
      matWall,
      `${name}_InnerPanel`,
      false,
      true
    );
    innerPanel.position.set(0, rectH * 0.5, 0.01);
    g.add(innerPanel);

    const mullionV = makeMesh(
      new THREE.BoxGeometry(0.03, rectH - 0.12, 0.03),
      matGoldTrim,
      `${name}_MullionV`,
      false,
      true
    );
    mullionV.position.set(0, rectH * 0.5, 0.022);
    g.add(mullionV);

    [0.33, 0.66].forEach((t, idx) => {
      const transom = makeMesh(
        new THREE.BoxGeometry(archRadius * 1.88, 0.03, 0.03),
        matGoldTrim,
        `${name}_Transom_${idx}`,
        false,
        true
      );
      transom.position.set(0, rectH * t, 0.022);
      g.add(transom);
    });

    return g;
  }

  /**
   * Grand double gilded palace doors on the front wall (local +Z faces into room).
   */
  function createDoubleGildedDoors() {
    const g = new THREE.Group();
    g.name = 'Front_DoubleGildedDoors';

    const doorW = 1.14;
    const doorH = 3.55;
    const totalW = doorW * 2 + 0.04;

    // Outer gilded door surround frame
    const frameW = 0.16;
    const frameL = makeMesh(
      new THREE.BoxGeometry(frameW, doorH + 0.08, 0.12),
      matGold,
      'Doors_FrameL',
      true,
      true
    );
    frameL.position.set(-totalW * 0.5 - frameW * 0.5, doorH * 0.5, 0.06);
    g.add(frameL);

    const frameR = frameL.clone();
    frameR.name = 'Doors_FrameR';
    frameR.position.x = totalW * 0.5 + frameW * 0.5;
    g.add(frameR);

    const lintel = makeMesh(
      new THREE.BoxGeometry(totalW + frameW * 2 + 0.16, 0.18, 0.15),
      matGold,
      'Doors_Lintel',
      true,
      true
    );
    lintel.position.set(0, doorH + 0.09, 0.075);
    g.add(lintel);

    // Overdoor gilded pediment / crest
    const pediment = makeMesh(
      new THREE.ConeGeometry(1.45, 0.42, 4),
      matGold,
      'Doors_OverdoorPediment',
      true,
      true
    );
    pediment.rotation.y = Math.PI * 0.25;
    pediment.scale.set(1.0, 1.0, 0.14);
    pediment.position.set(0, doorH + 0.38, 0.07);
    g.add(pediment);

    // Two door leaves
    [-1, 1].forEach((side) => {
      const leafName = side < 0 ? 'DoorLeaf_Left' : 'DoorLeaf_Right';
      const leaf = new THREE.Group();
      leaf.name = leafName;
      leaf.position.set(side * (doorW * 0.5 + 0.01), 0, 0.02);

      // Door body (cream/wood)
      const body = makeMesh(
        new THREE.BoxGeometry(doorW, doorH, 0.055),
        matWall,
        `${leafName}_Body`,
        true,
        true
      );
      body.position.set(0, doorH * 0.5, 0.025);
      leaf.add(body);

      // Lower and upper boiserie panels with gold trim
      const lowerP = createFramedPanel(doorW - 0.26, 0.95, `${leafName}_LowerPanel`);
      lowerP.position.set(0, 0.68, 0.05);
      leaf.add(lowerP);

      const upperP = createFramedPanel(doorW - 0.26, 1.85, `${leafName}_UpperPanel`);
      upperP.position.set(0, 2.32, 0.05);
      leaf.add(upperP);

      // Gilded brass handle & backplate near center meeting stile
      const handleX = -side * (doorW * 0.5 - 0.11);
      const plate = makeMesh(
        new THREE.BoxGeometry(0.045, 0.20, 0.015),
        matGold,
        `${leafName}_HandlePlate`,
        true,
        true
      );
      plate.position.set(handleX, 1.05, 0.06);
      leaf.add(plate);

      const lever = makeMesh(
        new THREE.BoxGeometry(0.11, 0.022, 0.045),
        matGold,
        `${leafName}_HandleLever`,
        true,
        true
      );
      lever.position.set(handleX + side * 0.04, 1.06, 0.085);
      leaf.add(lever);

      g.add(leaf);
    });

    // Center astragal molding
    const astragal = makeMesh(
      new THREE.BoxGeometry(0.045, doorH, 0.075),
      matGold,
      'Doors_Astragal',
      true,
      true
    );
    astragal.position.set(0, doorH * 0.5, 0.045);
    g.add(astragal);

    return g;
  }

  /**
   * Creates a sculpted, pleated crimson velvet curtain panel using a parametric sine-wave mesh.
   * Built along X in [-length/2, length/2], Y in [-height/2, height/2], with pleats oscillating in Z.
   */
  function createPleatedCurtainMesh(length, height, pleatCount, amp = 0.095, name = 'Curtain') {
    const segX = Math.max(48, pleatCount * 8);
    const segY = 20;
    const geo = new THREE.PlaneGeometry(length, height, segX, segY);
    const pos = geo.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const u = (x + length * 0.5) / length;
      const v = (y + height * 0.5) / height;

      // Multi-harmonic pleat fold for natural heavy velvet drapery
      const phase = u * pleatCount * Math.PI * 2;
      const primaryFold = Math.sin(phase);
      const secondaryFold = 0.25 * Math.sin(phase * 2.0 + 0.6);
      // Slightly deeper folds toward the middle/bottom, gathered tighter at top header
      const heightEnvelope = 0.65 + 0.35 * (1.0 - v * 0.6);
      const z = (primaryFold + secondaryFold) * amp * heightEnvelope;

      // Subtle hem flare near the floor
      const flare = v < 0.15 ? (0.15 - v) * 0.18 : 0;
      pos.setZ(i, z + flare);
    }

    geo.computeVertexNormals();
    return makeMesh(geo, matVelvet, name, true, true);
  }

  /**
   * Builds the full sculpted crimson velvet curtain alcove:
   * X in [1.25..5.45], Z in [-4.65..-1.35], Y in [0..4.88].
   */
  function createVelvetCurtainAlcove() {
    const g = new THREE.Group();
    g.name = 'Room_VelvetCurtainAlcove';

    const x0 = 1.25;
    const x1 = 5.45;
    const z0 = -4.65;
    const z1 = -1.35;
    const spanX = x1 - x0; // 4.20m
    const spanZ = z1 - z0; // 3.30m
    const curtainH = 4.72;

    // 1. Rear-run pleated velvet curtain along Z = -4.53 (X: 1.25 .. 5.45)
    const rearCurtain = createPleatedCurtainMesh(spanX, curtainH, 18, 0.095, 'Curtain_RearRun');
    rearCurtain.position.set((x0 + x1) * 0.5, curtainH * 0.5, z0 + 0.12);
    g.add(rearCurtain);

    // 2. Right-side pleated velvet curtain along X = 5.33 (Z: -4.65 .. -1.35)
    const sideCurtain = createPleatedCurtainMesh(spanZ, curtainH, 14, 0.095, 'Curtain_RightRun');
    sideCurtain.rotation.y = -Math.PI * 0.5;
    sideCurtain.position.set(x1 - 0.12, curtainH * 0.5, (z0 + z1) * 0.5);
    g.add(sideCurtain);

    // 3. Sculpted corner & leading-edge gathered velvet columns (frames the alcove cleanly)
    const edgeColumnGeo = new THREE.CylinderGeometry(0.14, 0.17, curtainH, 16);
    const leftEdgeCol = makeMesh(edgeColumnGeo, matVelvet, 'Curtain_LeftEdgeDrape', true, true);
    leftEdgeCol.position.set(x0 + 0.08, curtainH * 0.5, z0 + 0.14);
    g.add(leftEdgeCol);

    const frontEdgeCol = makeMesh(edgeColumnGeo, matVelvet, 'Curtain_FrontEdgeDrape', true, true);
    frontEdgeCol.position.set(x1 - 0.14, curtainH * 0.5, z1 - 0.08);
    g.add(frontEdgeCol);

    // Gilded tie-back bands around the edge drapes at Y = 1.45m
    const tieGeo = new THREE.TorusGeometry(0.16, 0.028, 10, 20);
    const tieL = makeMesh(tieGeo, matGold, 'Curtain_TieBack_L', true, true);
    tieL.rotation.x = Math.PI * 0.5;
    tieL.position.set(x0 + 0.08, 1.45, z0 + 0.14);
    g.add(tieL);

    const tieF = tieL.clone();
    tieF.name = 'Curtain_TieBack_F';
    tieF.position.set(x1 - 0.14, 1.45, z1 - 0.08);
    g.add(tieF);

    // 4. Gilded curtain rods & turned finials
    const rodRear = makeMesh(
      new THREE.CylinderGeometry(0.028, 0.028, spanX + 0.16, 12),
      matGold,
      'Curtain_RodRear',
      true,
      true
    );
    rodRear.rotation.z = Math.PI * 0.5;
    rodRear.position.set((x0 + x1) * 0.5, 4.74, z0 + 0.14);
    g.add(rodRear);

    const rodSide = makeMesh(
      new THREE.CylinderGeometry(0.028, 0.028, spanZ + 0.16, 12),
      matGold,
      'Curtain_RodSide',
      true,
      true
    );
    rodSide.rotation.x = Math.PI * 0.5;
    rodSide.position.set(x1 - 0.14, 4.74, (z0 + z1) * 0.5);
    g.add(rodSide);

    const finialGeo = new THREE.SphereGeometry(0.055, 12, 12);
    const finL = makeMesh(finialGeo, matGold, 'Curtain_Finial_L', true, true);
    finL.position.set(x0 - 0.04, 4.74, z0 + 0.14);
    g.add(finL);

    const finF = makeMesh(finialGeo, matGold, 'Curtain_Finial_F', true, true);
    finF.position.set(x1 - 0.14, 4.74, z1 + 0.04);
    g.add(finF);

    // 5. Pelmet / Valance box at top (Y = 4.56 .. 4.88)
    const pelmetRear = makeMesh(
      new THREE.BoxGeometry(spanX + 0.10, 0.30, 0.24),
      matVelvet,
      'Curtain_PelmetRear',
      true,
      true
    );
    pelmetRear.position.set((x0 + x1) * 0.5, 4.73, z0 + 0.14);
    g.add(pelmetRear);

    const pelmetGoldRear = makeMesh(
      new THREE.BoxGeometry(spanX + 0.12, 0.045, 0.26),
      matGold,
      'Curtain_PelmetGoldRear',
      true,
      true
    );
    pelmetGoldRear.position.set((x0 + x1) * 0.5, 4.58, z0 + 0.14);
    g.add(pelmetGoldRear);

    const pelmetSide = makeMesh(
      new THREE.BoxGeometry(0.24, 0.30, spanZ + 0.10),
      matVelvet,
      'Curtain_PelmetSide',
      true,
      true
    );
    pelmetSide.position.set(x1 - 0.14, 4.73, (z0 + z1) * 0.5);
    g.add(pelmetSide);

    const pelmetGoldSide = makeMesh(
      new THREE.BoxGeometry(0.26, 0.045, spanZ + 0.12),
      matGold,
      'Curtain_PelmetGoldSide',
      true,
      true
    );
    pelmetGoldSide.position.set(x1 - 0.14, 4.58, (z0 + z1) * 0.5);
    g.add(pelmetGoldSide);

    return g;
  }

  /**
   * Builds the coffered palace ceiling at Y = 5.4 with 3x3 grid of recessed coffers,
   * gilded molding ribs, and ornate ceiling rosettes at the chandelier anchors.
   */
  function createCofferedCeiling() {
    const g = new THREE.Group();
    g.name = 'Room_CofferedCeiling';

    const beamDepth = 0.24;
    const beamY = ROOM_H - beamDepth * 0.5; // 5.28

    // Grid dividers in X and Z (3x3 coffers)
    const beamXs = [-1.85, 1.85];
    const beamZs = [CENTER_Z - 1.68, CENTER_Z + 1.68];

    beamXs.forEach((bx, idx) => {
      const beam = makeMesh(
        new THREE.BoxGeometry(0.32, beamDepth, ROOM_D),
        matCeiling,
        `Ceiling_BeamX_${idx}`,
        true,
        true
      );
      beam.position.set(bx, beamY, CENTER_Z);
      g.add(beam);

      const trim = makeMesh(
        new THREE.BoxGeometry(0.36, 0.035, ROOM_D),
        matGold,
        `Ceiling_BeamXTrim_${idx}`,
        false,
        true
      );
      trim.position.set(bx, ROOM_H - beamDepth - 0.01, CENTER_Z);
      g.add(trim);
    });

    beamZs.forEach((bz, idx) => {
      const beam = makeMesh(
        new THREE.BoxGeometry(ROOM_W, beamDepth, 0.32),
        matCeiling,
        `Ceiling_BeamZ_${idx}`,
        true,
        true
      );
      beam.position.set(0, beamY, bz);
      g.add(beam);

      const trim = makeMesh(
        new THREE.BoxGeometry(ROOM_W, 0.035, 0.36),
        matGold,
        `Ceiling_BeamZTrim_${idx}`,
        false,
        true
      );
      trim.position.set(0, ROOM_H - beamDepth - 0.01, bz);
      g.add(trim);
    });

    // Rosettes inside each coffer center (plus exact chandelier anchor rosettes)
    const cofferXs = [-3.65, 0.0, 3.65];
    const cofferZs = [CENTER_Z - 3.35, CENTER_Z, CENTER_Z + 3.35];

    cofferXs.forEach((cx, ix) => {
      cofferZs.forEach((cz, iz) => {
        const ros = createCeilingRosette(0.32, `Ceiling_Rosette_${ix}_${iz}`);
        ros.position.set(cx, ROOM_H, cz);
        g.add(ros);
      });
    });

    // Exact chandelier anchor medallions at (-1.95, 5.4, -2.45) and (+2.2, 5.4, +1.85)
    const heroAnchor = createCeilingRosette(0.38, 'Ceiling_HeroChandelierMedallion');
    heroAnchor.position.set(-1.95, ROOM_H, -2.45);
    g.add(heroAnchor);

    const secAnchor = createCeilingRosette(0.34, 'Ceiling_SecondaryChandelierMedallion');
    secAnchor.position.set(2.2, ROOM_H, 1.85);
    g.add(secAnchor);

    return g;
  }

  function createCeilingRosette(radius, name) {
    const g = new THREE.Group();
    g.name = name;

    const disc = makeMesh(
      new THREE.CylinderGeometry(radius, radius * 1.08, 0.04, 20),
      matGold,
      `${name}_Disc`,
      false,
      true
    );
    disc.position.y = -0.02;
    g.add(disc);

    const ring = makeMesh(
      new THREE.TorusGeometry(radius * 0.65, 0.024, 8, 20),
      matGold,
      `${name}_Ring`,
      false,
      true
    );
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = -0.045;
    g.add(ring);

    const boss = makeMesh(
      new THREE.SphereGeometry(radius * 0.22, 12, 10),
      matGold,
      `${name}_Boss`,
      false,
      true
    );
    boss.scale.set(1, 0.55, 1);
    boss.position.y = -0.04;
    g.add(boss);

    return g;
  }

  return root;
}
