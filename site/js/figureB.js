import * as THREE from 'three';

/* Recipient: a complete, tailored figure. Coordinates are local to the root;
 * the face points toward -X, and the subject's left side is +Z. */
export function createFigureB(m) {
  const root = new THREE.Group();
  root.name = 'FigureB_Recipient';
  root.position.set(0.36, 0, 0);

  const skin = m.skinRecipient;
  const suit = m.suitBlueWool;
  const shirt = m.shirtWhite;
  const tie = m.tieBluePattern;
  const hair = m.hairDarkSwept;
  const beard = m.beardDark;
  const glasses = m.glassesFrame;
  const lens = m.glassesLens;
  const shoes = m.shoeDarkBrown;
  const seamMat = new THREE.MeshStandardMaterial({ color: 0x182b48, roughness: 0.88 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x171719, roughness: 0.68 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x252326, roughness: 0.74 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x201916, roughness: 0.4 });
  const white = new THREE.MeshStandardMaterial({ color: 0xe9e5dd, roughness: 0.7 });

  const sphereGeo = new THREE.SphereGeometry(1, 24, 16);
  function ellipsoid(parent, name, mat, p, s, seg = 24) {
    const mesh = new THREE.Mesh(seg === 24 ? sphereGeo : new THREE.SphereGeometry(1, seg, Math.max(12, Math.floor(seg * .67))), mat);
    mesh.name = name;
    mesh.position.set(...p);
    mesh.scale.set(...s);
    parent.add(mesh);
    return mesh;
  }
  function box(parent, name, mat, p, s, bevel = 0) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...s), mat);
    mesh.name = name; mesh.position.set(...p); parent.add(mesh);
    if (bevel) {
      // Softly rounded tailoring details use scaled, low-profile capsules elsewhere.
      mesh.userData.bevelHint = bevel;
    }
    return mesh;
  }
  function tube(parent, name, mat, points, radius, tubular = 24, radial = 8) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, tubular, radius, radial, false), mat);
    mesh.name = name; parent.add(mesh); return mesh;
  }
  function taperedLimb(parent, name, mat, a, b, rA, rB, radial = 12) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
    const d = end.clone().sub(start);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rB, rA, d.length(), radial, 1, false), mat);
    mesh.name = name; mesh.position.copy(start.add(end).multiplyScalar(.5));
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    parent.add(mesh); return mesh;
  }

  // Shoes and continuous trouser legs, grounded exactly at Y=0.
  for (const side of [-1, 1]) {
    const z = side * .105;
    ellipsoid(root, `FigureB shoe ${side}`, shoes, [-.045, .075, z], [.205, .075, .083], 28);
    box(root, `FigureB outsole ${side}`, soleMat, [-.042, .022, z], [.36, .035, .087]);
    // Toe points toward the direction the recipient faces (-X).
    ellipsoid(root, `FigureB toe ${side}`, shoes, [-.154, .082, z], [.105, .064, .081], 22);
    taperedLimb(root, `FigureB trouser leg ${side}`, suit,
      [.004, .91, z], [.006, .17, z * .91], .086, .071, 16);
    ellipsoid(root, `FigureB knee shaping ${side}`, suit, [.002, .53, z * .96], [.095, .155, .082], 20);
    // Pressed crease and hem turn are visible from front and rear.
    tube(root, `FigureB trouser crease ${side}`, seamMat,
      [[-.078, .84, z], [-.082, .64, z], [-.078, .43, z * .98], [-.071, .20, z * .91]], .0025, 14, 5);
    ellipsoid(root, `FigureB trouser hem ${side}`, seamMat, [.004, .18, z * .91], [.075, .018, .072], 18);
  }

  // Waist, shirt body and fitted waistcoat. The broad torso is a smooth ring loft
  // so the jacket remains volumetric and seamless all around the back.
  function torsoLoft(name, mat, rings, radial = 32) {
    const verts = [], inds = [];
    for (const [y, rx, rz, cx] of rings) {
      for (let i = 0; i < radial; i++) {
        const a = i / radial * Math.PI * 2;
        verts.push(cx + Math.cos(a) * rx, y, Math.sin(a) * rz);
      }
    }
    for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < radial; i++) {
      const a = r * radial + i, b = r * radial + (i + 1) % radial;
      const c = (r + 1) * radial + i, d = (r + 1) * radial + (i + 1) % radial;
      inds.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3)); g.setIndex(inds); g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, mat); mesh.name = name; root.add(mesh); return mesh;
  }
  torsoLoft('FigureB shirt torso', shirt, [[.91,.132,.163,0],[1.02,.16,.184,0],[1.25,.148,.178,0],[1.43,.166,.193,0],[1.51,.115,.145,0]], 32);
  torsoLoft('FigureB waistcoat', suit, [[.99,.153,.177,0],[1.12,.16,.183,0],[1.38,.158,.184,0],[1.48,.112,.14,0]], 32);
  torsoLoft('FigureB tailored jacket', suit, [[.91,.165,.195,.025],[1.04,.179,.205,.025],[1.28,.177,.207,.025],[1.43,.185,.217,.025],[1.51,.13,.16,.025]], 36);

  // Tailored jacket fronts are shaped lapels following the angled opening.
  // Front is -X; thin, rounded tubes give crisp edge stitching without a flat card.
  const lapelMat = suit;
  const leftLapels = [
    [[-.145,1.50,-.072],[-.186,1.43,-.105],[-.186,1.34,-.085],[-.17,1.23,-.025]],
    [[-.145,1.50,.072],[-.186,1.43,.105],[-.186,1.34,.085],[-.17,1.23,.025]]
  ];
  leftLapels.forEach((pts, i) => {
    // Build raised, broad lapel ribbons in the front plane.
    const geo = new THREE.BufferGeometry();
    const v = [];
    for (let j = 0; j < pts.length; j++) {
      const [x,y,z] = pts[j], w = j < 2 ? .037 : .029;
      v.push(x-.006,y,z-w, x-.006,y,z+w);
    }
    const ix = []; for (let j=0;j<pts.length-1;j++) ix.push(j*2,j*2+2,j*2+1,j*2+1,j*2+2,j*2+3);
    geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3)); geo.setIndex(ix); geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, lapelMat,); mesh.name = `FigureB jacket lapel ${i}`; root.add(mesh);
    tube(root, `FigureB lapel edge ${i}`, seamMat, pts.map(p=>[p[0]-.009,p[1],p[2]]), .002, 18, 5);
  });

  // Shirt collar wings and patterned tie, with a dimensional knot and tapered fall.
  ellipsoid(root, 'FigureB collar band', shirt, [-.092,1.493,0], [.07,.045,.086], 20);
  const collarL = box(root, 'FigureB collar wing L', shirt, [-.13,1.458,-.047], [.105,.072,.062]); collarL.rotation.z = -.16;
  const collarR = box(root, 'FigureB collar wing R', shirt, [-.13,1.458,.047], [.105,.072,.062]); collarR.rotation.z = .16;
  ellipsoid(root, 'FigureB tie knot', tie, [-.16,1.441,0], [.035,.045,.034], 18);
  const tieVerts = [];
  const tieProfile = [[1.412,.027],[1.205,.019],[1.155,0]];
  // Front and back surfaces in YZ: the broad face points toward -X.
  for (const x of [-.181,-.166]) for (const [y,w] of tieProfile) {
    tieVerts.push(x,y,-w, x,y,w);
  }
  const tieIndices = [0,2,1,1,2,3,2,4,3,3,4,5,6,7,9,6,9,8,8,9,11,8,11,10];
  const tieGeo = new THREE.BufferGeometry();
  tieGeo.setAttribute('position',new THREE.Float32BufferAttribute(tieVerts,3)); tieGeo.setIndex(tieIndices); tieGeo.computeVertexNormals();
  const tieMesh = new THREE.Mesh(tieGeo,tie); tieMesh.name='FigureB patterned blue tie'; root.add(tieMesh);
  // Discrete woven motif flecks across the visible tie face.
  for (let row=0; row<5; row++) for (const side of [-1,1]) {
    const y=1.386-row*.041;
    ellipsoid(root,`FigureB tie weave ${row} ${side}`,white,[-.184+(row%2)*.003,y,side*.008],[.002,.005,.002],8);
  }
  for (const z of [-.105,-.07,.07,.105]) ellipsoid(root,`FigureB waistcoat button ${z}`,dark,[-.159,1.10,z],[.009,.012,.008],10);

  // Shoulder line, sleeves, articulated elbows, shirt cuffs and relaxed hands.
  for (const side of [-1, 1]) {
    const shoulder=[.005,1.415,side*.183], elbow=[.025,1.105,side*.235], wrist=[-.002,.765,side*.258];
    ellipsoid(root,`FigureB shoulder ${side}`,suit,shoulder,[.145,.125,.095],22);
    taperedLimb(root,`FigureB upper sleeve ${side}`,suit,shoulder,elbow,.083,.071,16);
    ellipsoid(root,`FigureB elbow ${side}`,suit,elbow,[.076,.082,.075],18);
    taperedLimb(root,`FigureB lower sleeve ${side}`,suit,elbow,wrist,.069,.055,16);
    // Cuff rings encircle each wrist; both are visible in a full orbit.
    ellipsoid(root,`FigureB pale shirt cuff ${side}`,shirt,[-.002,.758,side*.258],[.061,.034,.061],18);
    const handY=.665, handZ=side*.258;
    ellipsoid(root,`FigureB palm ${side}`,skin,[-.005,handY,handZ],[.049,.082,.049],20);
    // Four gently curved fingers with individual rounded tips.
    for (let f=0; f<4; f++) {
      const dz=(f-1.5)*.021, len=[.079,.09,.084,.069][f], z=handZ+dz;
      const a=[-.006,handY-.048,z], b=[-.003,handY-.048-len*.57,z+side*.002], c=[.006,handY-.048-len,z+side*.005];
      tube(root,`FigureB finger ${side} ${f}`,skin,[a,b,c],.009,10,7);
      ellipsoid(root,`FigureB fingertip ${side} ${f}`,skin,c,[.009,.011,.009],12);
    }
    const thumbA=[-.008,handY-.006,handZ+side*.036], thumbB=[-.018,handY-.042,handZ+side*.060], thumbC=[-.025,handY-.066,handZ+side*.061];
    tube(root,`FigureB thumb ${side}`,skin,[thumbA,thumbB,thumbC],.011,10,7);
    ellipsoid(root,`FigureB thumb tip ${side}`,skin,thumbC,[.011,.012,.01],12);
  }

  // Neck and lifelike head. The nose and facial features project toward -X.
  taperedLimb(root,'FigureB neck',skin,[0,1.48,0],[-.005,1.57,0],.066,.071,18);
  const head = new THREE.Group(); head.name='FigureB head'; head.position.set(-.018,1.665,0); root.add(head);
  ellipsoid(head,'FigureB skull',skin,[0,0,0],[.112,.145,.105],32);
  ellipsoid(head,'FigureB jaw',skin,[-.015,-.067,0],[.092,.078,.09],24);
  // Ear shells and inner folds, at the sides of the head.
  for (const side of [-1,1]) {
    ellipsoid(head,`FigureB ear ${side}` ,skin,[.008,-.006,side*.102],[.035,.051,.021],18);
    ellipsoid(head,`FigureB ear inset ${side}`,dark,[-.006,-.007,side*.119],[.007,.025,.006],12);
  }
  ellipsoid(head,'FigureB nose bridge',skin,[-.105,-.008,0],[.039,.061,.031],20);
  ellipsoid(head,'FigureB nose tip',skin,[-.128,-.036,0],[.033,.026,.031],18);
  for (const side of [-1,1]) {
    const z=side*.045;
    ellipsoid(head,`FigureB cheek ${side}`,skin,[-.075,-.042,z],[.045,.047,.039],18);
    ellipsoid(head,`FigureB eye ${side}`,eyeMat,[-.101,.027,z],[.009,.012,.014],14);
    ellipsoid(head,`FigureB brow ${side}`,beard,[-.099,.052,z],[.012,.011,.031],14);
  }
  // Full beard follows cheek, jaw and chin while leaving nose and glasses clear.
  ellipsoid(head,'FigureB full beard jaw',beard,[-.048,-.092,0],[.083,.076,.087],26);
  for (const side of [-1,1]) {
    ellipsoid(head,`FigureB beard cheek ${side}`,beard,[-.055,-.052,side*.068],[.063,.062,.041],20);
    tube(head,`FigureB moustache curl ${side}`,[beard][0],
      [[-.121,-.055,0],[-.119,-.065,side*.027],[-.105,-.07,side*.05]],.012,10,7);
  }
  ellipsoid(head,'FigureB moustache',beard,[-.112,-.055,0],[.022,.018,.052],18);

  // Swept-back dark hair cap plus raised locks combed from the forehead toward
  // the rear (-/+ X is craniofacial axis; rear is +X).
  ellipsoid(head,'FigureB swept hair cap',hair,[.022,.098,0],[.105,.075,.106],28);
  ellipsoid(head,'FigureB rear hair mass',hair,[.072,.035,0],[.075,.095,.098],24);
  for (let i=0;i<7;i++) {
    const z=(i-3)*.024;
    tube(head,`FigureB swept lock ${i}`,hair,
      [[-.072,.104,z*.72],[-.025,.151,z],[.035,.165,z*.92],[.09,.135,z*.76]],.009,14,7);
  }
  // Hairline sideburns blend the cap into the beard at each temple.
  for (const side of [-1,1]) ellipsoid(head,`FigureB sideburn ${side}`,hair,[.012,.005,side*.092],[.038,.072,.023],18);

  // Thin wire spectacles. Each clear lens is a barely tinted transparent disc;
  // the wire is laid in the YZ plane across the front of the face.
  for (const side of [-1,1]) {
    const z=side*.045, cy=.021, rx=.034, ry=.027, x=-.128;
    const ring=[];
    for(let i=0;i<=24;i++) { const a=2*Math.PI*i/24; ring.push([x,cy+Math.sin(a)*ry,z+Math.cos(a)*rx]); }
    tube(head,`FigureB wire lens rim ${side}`,glasses,ring,.0025,48,5);
    ellipsoid(head,`FigureB translucent lens ${side}`,lens,[x+.004,cy,z],[.002,.025,.032],24);
    tube(head,`FigureB glasses temple ${side}`,glasses,
      [[x,cy,z+side*.033],[-.113,.025,side*.078],[-.057,.022,side*.099],[.005,.006,side*.101]],.0022,16,5);
  }
  tube(head,'FigureB glasses bridge',glasses,[[-.13,.021,-.012],[-.134,.025,0],[-.13,.021,.012]],.0025,8,5);

  // Rear vent seam and shoulder darts keep the suit convincing from behind.
  tube(root,'FigureB center back seam',seamMat,[[.169,1.35,0],[.18,1.16,0],[.176,1.01,0],[.16,.94,0]],.0018,18,5);
  for (const side of [-1,1]) {
    tube(root,`FigureB back dart ${side}`,seamMat,[[.181,1.40,side*.10],[.188,1.25,side*.135],[.18,1.06,side*.14]],.0015,14,5);
  }
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return root;
}
