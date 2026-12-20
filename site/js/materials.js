import * as THREE from 'three';

const textureSize = 512;

function makeCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = textureSize;
  canvas.height = textureSize;
  return canvas;
}

function seededRandom(seed = 1) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function canvasTexture(draw, options = {}) {
  const canvas = makeCanvas();
  const ctx = canvas.getContext('2d');
  draw(ctx, canvas, seededRandom(options.seed ?? 17));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(options.repeatX ?? 1, options.repeatY ?? 1);
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

function noise(ctx, random, amount = 1700, alpha = 0.045) {
  for (let i = 0; i < amount; i++) {
    const v = random() > 0.5 ? 255 : 15;
    ctx.fillStyle = `rgba(${v},${v},${v},${alpha * random()})`;
    const s = 1 + Math.floor(random() * 2);
    ctx.fillRect(random() * textureSize, random() * textureSize, s, s);
  }
}

function wovenTexture(base, strand, accent, repeatX = 2, repeatY = 2, seed = 23) {
  return canvasTexture((ctx, canvas, random) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const step = 5;
    for (let y = -step; y < textureSize + step; y += step) {
      ctx.fillStyle = random() > 0.48 ? strand : accent;
      ctx.globalAlpha = 0.11 + random() * 0.11;
      ctx.fillRect(0, y, textureSize, 1 + random() * 1.4);
    }
    for (let x = -step; x < textureSize + step; x += step) {
      ctx.fillStyle = random() > 0.5 ? accent : strand;
      ctx.globalAlpha = 0.08 + random() * 0.1;
      ctx.fillRect(x, 0, 1 + random() * 1.2, textureSize);
    }
    ctx.globalAlpha = 1;
    noise(ctx, random, 2600, 0.035);
  }, { repeatX, repeatY, seed });
}

function damaskTexture() {
  return canvasTexture((ctx, canvas, random) => {
    const g = ctx.createLinearGradient(0, 0, textureSize, textureSize);
    g.addColorStop(0, '#812b2a'); g.addColorStop(0.5, '#a7463c'); g.addColorStop(1, '#762322');
    ctx.fillStyle = g; ctx.fillRect(0, 0, textureSize, textureSize);
    const motif = (x, y, scale = 1) => {
      ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
      ctx.strokeStyle = '#d29369'; ctx.lineWidth = 2.2; ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.moveTo(0, -48); ctx.bezierCurveTo(35, -34, 30, -7, 0, 0);
      ctx.bezierCurveTo(-30, 7, -35, 34, 0, 48);
      ctx.bezierCurveTo(15, 20, 15, -20, 0, -48); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, 0, 12, 24, 0, 0, Math.PI * 2); ctx.stroke();
      for (const sign of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(0, sign * 20); ctx.quadraticCurveTo(sign * 17, sign * 13, sign * 21, sign * 26); ctx.stroke();
      }
      ctx.restore();
    };
    for (let y = 0; y <= textureSize + 100; y += 128) {
      for (let x = 0; x <= textureSize + 100; x += 128) motif(x + ((y / 128) % 2) * 64, y, 0.92);
    }
    noise(ctx, random, 1800, 0.04);
  }, { repeatX: 2, repeatY: 2, seed: 11 });
}

function parquetTexture() {
  return canvasTexture((ctx, canvas, random) => {
    ctx.fillStyle = '#765034'; ctx.fillRect(0, 0, textureSize, textureSize);
    const plankW = 128, plankH = 64;
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 4; col++) {
        const x = col * plankW, y = row * plankH;
        const hue = 25 + Math.floor(random() * 10);
        ctx.fillStyle = `hsl(${hue}, 39%, ${30 + random() * 12}%)`;
        ctx.fillRect(x + 1, y + 1, plankW - 2, plankH - 2);
        ctx.strokeStyle = 'rgba(42,25,15,.55)'; ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, plankW - 2, plankH - 2);
        ctx.strokeStyle = 'rgba(222,173,116,.2)'; ctx.lineWidth = 1;
        for (let n = 0; n < 8; n++) {
          const yy = y + 7 + n * 7;
          ctx.beginPath(); ctx.moveTo(x + 8, yy);
          ctx.bezierCurveTo(x + 34, yy - 3 + random() * 6, x + 88, yy + 3 - random() * 6, x + 119, yy);
          ctx.stroke();
        }
      }
    }
    noise(ctx, random, 1700, 0.035);
  }, { repeatX: 2, repeatY: 2, seed: 31 });
}

function musicTexture() {
  return canvasTexture((ctx, canvas, random) => {
    ctx.fillStyle = '#f0e5c9'; ctx.fillRect(0, 0, textureSize, textureSize);
    for (let line = 0; line < 6; line++) {
      const top = 88 + line * 64;
      ctx.strokeStyle = '#6e6557'; ctx.lineWidth = 1;
      for (let n = 0; n < 5; n++) {
        ctx.beginPath(); ctx.moveTo(46, top + n * 8); ctx.lineTo(470, top + n * 8); ctx.stroke();
      }
      for (let n = 0; n < 7; n++) {
        const x = 66 + random() * 365, y = top + 8 + Math.floor(random() * 4) * 8;
        ctx.save(); ctx.translate(x, y); ctx.rotate(-0.2);
        ctx.fillStyle = '#28241f'; ctx.beginPath(); ctx.ellipse(0, 0, 6, 4, -0.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(5, -24, 1.5, 24); ctx.restore();
      }
    }
    ctx.fillStyle = 'rgba(74,54,34,.5)'; ctx.font = 'bold 18px serif'; ctx.fillText('Adagio  —  Maestoso', 56, 57);
    noise(ctx, random, 2500, 0.045);
  }, { repeatX: 1, repeatY: 1, seed: 71 });
}

function stripeTexture() {
  return canvasTexture((ctx, canvas, random) => {
    ctx.fillStyle = '#b78a37'; ctx.fillRect(0, 0, textureSize, textureSize);
    for (let y = 0; y < textureSize; y += 30) {
      ctx.fillStyle = '#742b2a'; ctx.fillRect(0, y, textureSize, 9);
      ctx.fillStyle = 'rgba(255,224,142,.52)'; ctx.fillRect(0, y + 10, textureSize, 2);
    }
    for (let x = 3; x < textureSize; x += 11) {
      ctx.fillStyle = random() > 0.5 ? 'rgba(250,220,145,.35)' : 'rgba(74,49,22,.24)';
      ctx.fillRect(x, 0, 1, textureSize);
    }
    noise(ctx, random, 1600, 0.03);
  }, { repeatX: 2, repeatY: 1, seed: 49 });
}

function tieTexture() {
  return canvasTexture((ctx, canvas, random) => {
    ctx.fillStyle = '#153b68'; ctx.fillRect(0, 0, textureSize, textureSize);
    ctx.save(); ctx.translate(textureSize / 2, textureSize / 2); ctx.rotate(-Math.PI / 4);
    for (let x = -700; x < 700; x += 34) {
      ctx.fillStyle = '#c6a363'; ctx.fillRect(x, -700, 5, 1400);
      ctx.fillStyle = '#7191b1'; ctx.fillRect(x + 8, -700, 2, 1400);
    }
    for (let x = -700; x < 700; x += 68) for (let y = -700; y < 700; y += 68) {
      ctx.fillStyle = random() > 0.5 ? '#e5c98d' : '#9eb6cc';
      ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(x + 5, y); ctx.lineTo(x, y + 5); ctx.lineTo(x - 5, y); ctx.closePath(); ctx.fill();
    }
    ctx.restore(); noise(ctx, random, 1200, 0.03);
  }, { repeatX: 1, repeatY: 2, seed: 59 });
}

function skinTexture() {
  return canvasTexture((ctx, canvas, random) => {
    ctx.fillStyle = '#bf9279'; ctx.fillRect(0, 0, textureSize, textureSize);
    for (let i = 0; i < 4300; i++) {
      const r = 0.6 + random() * 1.8;
      ctx.fillStyle = random() > 0.52 ? 'rgba(255,224,195,.13)' : 'rgba(105,60,44,.1)';
      ctx.beginPath(); ctx.ellipse(random() * textureSize, random() * textureSize, r * 1.7, r, random() * Math.PI, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 260; i++) {
      ctx.strokeStyle = 'rgba(139,91,70,.07)'; ctx.lineWidth = 1;
      const x = random() * textureSize, y = random() * textureSize;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 12, y + 3, x + 24, y); ctx.stroke();
    }
  }, { repeatX: 2, repeatY: 2, seed: 81 });
}

function hairTexture() {
  return canvasTexture((ctx, canvas, random) => {
    ctx.fillStyle = '#39342f'; ctx.fillRect(0, 0, textureSize, textureSize);
    for (let i = 0; i < 1700; i++) {
      const x = random() * textureSize, y = random() * textureSize;
      ctx.strokeStyle = random() > 0.48 ? 'rgba(205,198,178,.32)' : 'rgba(8,8,8,.28)';
      ctx.lineWidth = 0.5 + random() * 1.3;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x + 5, y - 10, x - 5, y - 20, x + 2, y - 28); ctx.stroke();
    }
    noise(ctx, random, 900, 0.04);
  }, { repeatX: 2, repeatY: 2, seed: 91 });
}

function plasterTexture() {
  return canvasTexture((ctx, canvas, random) => {
    const g = ctx.createLinearGradient(0, 0, 0, textureSize);
    g.addColorStop(0, '#f2e8d2'); g.addColorStop(0.52, '#e8dcc2'); g.addColorStop(1, '#dfd1b4');
    ctx.fillStyle = g; ctx.fillRect(0, 0, textureSize, textureSize);
    for (let i = 0; i < 70; i++) {
      const x = random() * textureSize, y = random() * textureSize;
      ctx.fillStyle = random() > 0.5 ? 'rgba(255,255,255,.11)' : 'rgba(127,101,70,.045)';
      ctx.beginPath(); ctx.ellipse(x, y, 16 + random() * 35, 3 + random() * 10, random() * Math.PI, 0, Math.PI * 2); ctx.fill();
    }
    noise(ctx, random, 3200, 0.035);
  }, { repeatX: 2, repeatY: 2, seed: 101 });
}

function brushedMetalTexture() {
  return canvasTexture((ctx, canvas, random) => {
    const g = ctx.createLinearGradient(0, 0, textureSize, textureSize);
    g.addColorStop(0, '#b8a06a'); g.addColorStop(0.48, '#f0d48a'); g.addColorStop(1, '#98733a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, textureSize, textureSize);
    for (let y = 0; y < textureSize; y += 2) {
      ctx.strokeStyle = random() > 0.5 ? 'rgba(255,245,206,.13)' : 'rgba(57,42,19,.09)';
      ctx.lineWidth = random() > 0.8 ? 1 : 0.5;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(textureSize, y + (random() - 0.5) * 2); ctx.stroke();
    }
    noise(ctx, random, 700, 0.025);
  }, { repeatX: 2, repeatY: 2, seed: 111 });
}

function createMaterials() {
  const m = {};
  const make = (name, color, roughness = 0.7, extra = {}) => {
    m[name] = new THREE.MeshStandardMaterial({ color, roughness, ...extra });
    return m[name];
  };
  const applyMap = (mat, map, bumpScale = 0.025) => {
    mat.map = map;
    mat.bumpMap = map;
    mat.bumpScale = bumpScale;
    mat.needsUpdate = true;
    return mat;
  };

  const skinMap = skinTexture();
  for (const [name, color] of [['skinSovereign', '#bd8869'], ['skinRecipient', '#a66f4f'], ['skinGuestFair', '#d2a183'], ['skinGuestWarm', '#986447']]) {
    applyMap(make(name, color, 0.83), skinMap, 0.008);
  }
  const hairMap = hairTexture();
  applyMap(make('hairSilverWhite', '#b8b8b0', 0.72), hairMap, 0.012);
  applyMap(make('hairDarkSwept', '#171511', 0.63), hairMap, 0.012);
  applyMap(make('beardDark', '#211b18', 0.88), hairMap, 0.012);
  applyMap(make('navyTunicWool', '#101923', 0.9), wovenTexture('#18232c', '#38424a', '#090e14', 2, 2, 1), 0.035);
  make('navyVelvetCollar', '#111a26', 0.94, { sheen: 0.38, sheenColor: new THREE.Color('#263447') });
  const goldMap = brushedMetalTexture();
  applyMap(make('goldBullion', '#bd9144', 0.38, { metalness: 0.82 }), goldMap, 0.004);
  applyMap(make('goldTrim', '#d6ad61', 0.32, { metalness: 0.78 }), goldMap, 0.004);
  applyMap(make('beltGoldCrimson', '#b68a3a', 0.48, { metalness: 0.55 }), stripeTexture(), 0.015);
  make('shirtWhite', '#eee9dc', 0.76);
  make('shoeBlackLeather', '#161719', 0.27, { metalness: 0.04 });
  const silverMap = canvasTexture((ctx, canvas, random) => {
    const g = ctx.createLinearGradient(0, 0, textureSize, textureSize);
    g.addColorStop(0, '#8e9699'); g.addColorStop(0.45, '#e8ece8'); g.addColorStop(1, '#747d82');
    ctx.fillStyle = g; ctx.fillRect(0, 0, textureSize, textureSize);
    for (let y = 0; y < textureSize; y += 3) {
      ctx.strokeStyle = random() > 0.5 ? 'rgba(255,255,255,.16)' : 'rgba(32,42,46,.1)';
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(textureSize, y); ctx.stroke();
    }
  }, { repeatX: 2, repeatY: 2, seed: 121 });
  applyMap(make('insigniaSilver', '#c8c9c4', 0.24, { metalness: 0.86 }), silverMap, 0.003);
  make('insigniaEnamel', '#253f60', 0.3, { metalness: 0.25 });
  applyMap(make('suitBlueWool', '#294a70', 0.88), wovenTexture('#2e5278', '#7790a7', '#182d49', 2, 2, 2), 0.024);
  applyMap(make('tieBluePattern', '#183a65', 0.58), tieTexture(), 0.012);
  make('glassesFrame', '#22201d', 0.24, { metalness: 0.52 });
  make('glassesLens', '#9eb7c2', 0.12, { metalness: 0.15, transparent: true, opacity: 0.32, depthWrite: false });
  make('shoeDarkBrown', '#30231d', 0.3);
  applyMap(make('wallCreamPanel', '#eadfc4', 0.72), plasterTexture(), 0.008);
  make('gildedGold', '#c49a50', 0.34, { metalness: 0.73 });
  make('velvetCrimson', '#781f26', 0.94, { sheen: 0.48, sheenColor: new THREE.Color('#57202a') });
  applyMap(make('carpetTerracotta', '#93423a', 0.96), damaskTexture(), 0.045);
  applyMap(make('woodParquet', '#795334', 0.43), parquetTexture(), 0.018);
  make('ceilingCream', '#e7dcc1', 0.8);
  make('chandelierCrystal', '#e4dfce', 0.13, { metalness: 0.08, transparent: true, opacity: 0.78, depthWrite: false });
  make('candleGlow', '#ffd38a', 0.3, { emissive: new THREE.Color('#ff9f3c'), emissiveIntensity: 1.8 });
  applyMap(make('sheetMusicPaper', '#eee2c3', 0.85), musicTexture(), 0.006);
  make('guestWineSequin', '#672632', 0.3, { metalness: 0.26, sheen: 0.65, sheenColor: new THREE.Color('#ba5265') });
  make('guestDarkRobe', '#282c31', 0.86);
  make('attendantUniform', '#20272f', 0.78);
  make('attendantRedTrim', '#9a2c31', 0.56);
  make('woodDark', '#3b281d', 0.46);
  make('instrumentSpruce', '#b8783e', 0.42);
  return m;
}

function createShadingMaterials() {
  return {
    clay: new THREE.MeshStandardMaterial({ color: '#b7a89c', roughness: 0.82 }),
    wireframe: new THREE.MeshBasicMaterial({ color: '#d8d1c6', wireframe: true })
  };
}

function disposeMaterials(materials) {
  if (!materials) return;
  const disposedTextures = new Set();
  for (const material of Object.values(materials)) {
    if (!material) continue;
    for (const value of Object.values(material)) {
      if (value && value.isTexture && !disposedTextures.has(value)) {
        value.dispose();
        disposedTextures.add(value);
      }
    }
    material.dispose?.();
  }
}

export { createMaterials, createShadingMaterials, disposeMaterials };
