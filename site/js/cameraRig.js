import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/**
 * Contract camera presets for the Royal Investiture 3D scene.
 * Coordinates are in meters (Y-up, carpet top Y = 0).
 */
export const CAMERA_PRESETS = [
  {
    id: 'photo',
    label: 'Photo Angle',
    key: '1',
    pos: [-0.03, 1.15, 3.05],
    target: [-0.03, 1.00, 0],
    fov: 38
  },
  {
    id: 'threeQuarter',
    label: '3/4 View',
    key: '2',
    pos: [1.95, 1.48, 2.35],
    target: [-0.03, 1.05, 0],
    fov: 40
  },
  {
    id: 'side',
    label: 'Side View',
    key: '3',
    pos: [-2.75, 1.38, 1.15],
    target: [0.05, 1.08, 0],
    fov: 42
  },
  {
    id: 'rear',
    label: 'Rear View',
    key: '4',
    pos: [0.05, 1.36, -2.55],
    target: [-0.03, 1.06, 0],
    fov: 42
  },
  {
    id: 'closeUp',
    label: 'Close-Up',
    key: '5',
    pos: [0.04, 1.52, 1.28],
    target: [-0.02, 1.50, 0.04],
    fov: 34
  },
  {
    id: 'topDown',
    label: 'Top-Down',
    key: '6',
    pos: [0, 4.75, 1.25],
    target: [0, 0.75, -0.25],
    fov: 48
  }
];

const ROOM_CAM_BOUNDS = {
  minX: -4.9,
  maxX: 4.9,
  minY: 0.25,
  maxY: 4.95,
  minZ: -4.3,
  maxZ: 4.7
};

const ROOM_TARGET_BOUNDS = {
  minX: -3.8,
  maxX: 3.8,
  minY: 0.15,
  maxY: 3.8,
  minZ: -3.5,
  maxZ: 3.5
};

function clampVec3(vec, bounds) {
  vec.x = Math.min(bounds.maxX, Math.max(bounds.minX, vec.x));
  vec.y = Math.min(bounds.maxY, Math.max(bounds.minY, vec.y));
  vec.z = Math.min(bounds.maxZ, Math.max(bounds.minZ, vec.z));
  return vec;
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Sets up RoomEnvironment IBL and warm palace key/rim/fill lighting with soft shadows.
 * @param {THREE.Scene} scene
 * @param {THREE.WebGLRenderer} renderer
 */
export function createLightingRig(scene, renderer) {
  if (renderer && renderer.shadowMap) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  let envRT = null;
  if (renderer) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const roomEnv = new RoomEnvironment();
    envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    if ('environmentIntensity' in scene) {
      scene.environmentIntensity = 0.42;
    }
    roomEnv.dispose();
    pmrem.dispose();
  }

  const group = new THREE.Group();
  group.name = 'PalaceLightingRig';

  // Warm cream ceiling bounce & terracotta/parquet floor bounce
  const hemi = new THREE.HemisphereLight(0xfff1d6, 0x5c362c, 0.48);
  group.add(hemi);

  // Main warm palace key light from front-left-above with soft shadows
  const keyLight = new THREE.DirectionalLight(0xfff0d4, 2.05);
  keyLight.position.set(-2.4, 4.35, 3.1);
  keyLight.target.position.set(0, 1.15, 0);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 14;
  keyLight.shadow.camera.left = -4.2;
  keyLight.shadow.camera.right = 4.2;
  keyLight.shadow.camera.top = 3.8;
  keyLight.shadow.camera.bottom = -2.5;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.025;
  keyLight.shadow.radius = 2.5;
  group.add(keyLight);
  group.add(keyLight.target);

  // Soft warm fill from front-right to model the blue suit and crimson backdrop
  const fillLight = new THREE.DirectionalLight(0xffe7c8, 0.72);
  fillLight.position.set(3.2, 2.9, 2.8);
  fillLight.target.position.set(0, 1.1, -0.4);
  group.add(fillLight);
  group.add(fillLight.target);

  // Warm golden rim light from rear-above to separate figures from the rear wall
  const rimLight = new THREE.DirectionalLight(0xffdfb0, 0.85);
  rimLight.position.set(0.6, 3.6, -3.4);
  rimLight.target.position.set(0, 1.25, 0);
  group.add(rimLight);
  group.add(rimLight.target);

  // Focused subtle accent pool on the pinning hand, insignia, and both faces
  const heroSpot = new THREE.SpotLight(0xfff2dc, 1.75, 7.5, Math.PI / 5, 0.65, 1.5);
  heroSpot.position.set(-0.35, 3.25, 1.95);
  heroSpot.target.position.set(0, 1.35, 0.05);
  group.add(heroSpot);
  group.add(heroSpot.target);

  scene.add(group);

  return {
    group,
    lights: { hemi, keyLight, fillLight, rimLight, heroSpot },
    envMap: envRT,
    dispose() {
      if (envRT) {
        envRT.dispose();
        envRT = null;
      }
    }
  };
}

/**
 * Controls camera presets, smooth transitions, auto-rotate, and room-clamped OrbitControls.
 * @param {THREE.PerspectiveCamera} cam
 * @param {import('three/addons/controls/OrbitControls.js').OrbitControls} ctrl
 */
export function createCameraController(cam, ctrl) {
  const presetMap = new Map(CAMERA_PRESETS.map((p) => [p.id, p]));

  let activePreset = 'photo';
  let autoRotateEnabled = false;
  let transition = null;

  ctrl.enableDamping = true;
  ctrl.dampingFactor = 0.07;
  ctrl.minDistance = 0.55;
  ctrl.maxDistance = 7.5;
  ctrl.minPolarAngle = 0.08;
  ctrl.maxPolarAngle = Math.PI * 0.82;
  ctrl.autoRotateSpeed = 0.55;
  ctrl.autoRotate = false;

  const clampControls = () => {
    clampVec3(cam.position, ROOM_CAM_BOUNDS);
    clampVec3(ctrl.target, ROOM_TARGET_BOUNDS);
  };

  if (typeof ctrl.addEventListener === 'function') {
    ctrl.addEventListener('start', () => {
      if (transition) {
        transition = null;
        ctrl.autoRotate = autoRotateEnabled;
      }
    });
    ctrl.addEventListener('change', clampControls);
  }

  function applyPose(pos, target, fov) {
    cam.position.set(pos[0], pos[1], pos[2]);
    ctrl.target.set(target[0], target[1], target[2]);
    clampControls();
    if (typeof fov === 'number' && cam.fov !== fov) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    ctrl.update();
    clampControls();
  }

  function goToPreset(id, instant = false) {
    const preset = presetMap.get(id);
    if (!preset) return false;

    activePreset = preset.id;

    if (instant) {
      transition = null;
      ctrl.autoRotate = autoRotateEnabled;
      applyPose(preset.pos, preset.target, preset.fov);
      return true;
    }

    transition = {
      fromPos: cam.position.clone(),
      fromTarget: ctrl.target.clone(),
      fromFov: cam.fov,
      toPos: clampVec3(new THREE.Vector3(...preset.pos), ROOM_CAM_BOUNDS),
      toTarget: clampVec3(new THREE.Vector3(...preset.target), ROOM_TARGET_BOUNDS),
      toFov: preset.fov,
      elapsed: 0,
      duration: 0.85
    };
    ctrl.autoRotate = false;
    return true;
  }

  function setAutoRotate(enabled) {
    autoRotateEnabled = Boolean(enabled);
    if (!transition) {
      ctrl.autoRotate = autoRotateEnabled;
    }
    return autoRotateEnabled;
  }

  function isAutoRotating() {
    return autoRotateEnabled;
  }

  function getActivePreset() {
    return activePreset;
  }

  function update(dt) {
    const step = Math.min(Math.max(dt || 0.016, 0), 0.1);

    if (transition) {
      transition.elapsed += step;
      const t = Math.min(transition.elapsed / transition.duration, 1);
      const ease = easeInOutCubic(t);

      cam.position.lerpVectors(transition.fromPos, transition.toPos, ease);
      ctrl.target.lerpVectors(transition.fromTarget, transition.toTarget, ease);

      const nextFov = transition.fromFov + (transition.toFov - transition.fromFov) * ease;
      if (Math.abs(cam.fov - nextFov) > 1e-4) {
        cam.fov = nextFov;
        cam.updateProjectionMatrix();
      }

      if (t >= 1) {
        transition = null;
        ctrl.autoRotate = autoRotateEnabled;
      }
    }

    ctrl.update();
    clampControls();
  }

  // Initialize camera at the Photo Angle preset
  goToPreset('photo', true);

  return {
    goToPreset,
    setAutoRotate,
    isAutoRotating,
    getActivePreset,
    update
  };
}

/**
 * Lossless shading mode switcher ('color' | 'clay' | 'wireframe').
 * Stores original mesh materials in a WeakMap so restoration is exact and leaves no userData artifacts.
 * @param {THREE.Object3D} root
 * @param {{ clay: THREE.Material, wireframe: THREE.Material }} sMats
 */
export function createShadingController(root, sMats) {
  const originalMaterials = new WeakMap();
  let currentMode = 'color';

  function normalizeMode(mode) {
    if (mode === 'colour') return 'color';
    if (mode === 'color' || mode === 'clay' || mode === 'wireframe') return mode;
    return null;
  }

  function setMode(mode) {
    const nextMode = normalizeMode(mode);
    if (!nextMode) return currentMode;

    if (nextMode === 'color') {
      root.traverse((obj) => {
        if (obj.isMesh && originalMaterials.has(obj)) {
          obj.material = originalMaterials.get(obj);
        }
      });
      currentMode = 'color';
      return currentMode;
    }

    const overrideMat = nextMode === 'clay' ? sMats?.clay : sMats?.wireframe;
    if (!overrideMat) return currentMode;

    root.traverse((obj) => {
      if (!obj.isMesh) return;
      if (!originalMaterials.has(obj)) {
        originalMaterials.set(obj, obj.material);
      }
      obj.material = overrideMat;
    });

    currentMode = nextMode;
    return currentMode;
  }

  function getMode() {
    return currentMode;
  }

  return {
    setMode,
    getMode
  };
}
