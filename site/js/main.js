import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createMaterials, createShadingMaterials, disposeMaterials } from './materials.js';
import { createFigureA } from './figureA.js';
import { createFigureB } from './figureB.js';
import { createRoomArchitecture } from './roomArchitecture.js';
import { createRoomEnsemble } from './roomEnsemble.js';
import { CAMERA_PRESETS, createLightingRig, createCameraController, createShadingController } from './cameraRig.js';
import { exportSceneToGLB } from './exporter.js';

const $ = (selector) => document.querySelector(selector);
const canvas = $('#scene-canvas');
const preloader = $('#preloader');
const preloaderBar = $('#preloader-bar');
const preloaderText = $('#preloader-text');
const toast = $('#status-toast');

if (!canvas) throw new Error('Missing #scene-canvas.');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#171313');
const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.05, 100);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.075;
controls.rotateSpeed = 0.62;
controls.zoomSpeed = 0.8;
controls.panSpeed = 0.65;
controls.minDistance = 1.25;
controls.maxDistance = 12;
controls.target.set(-0.03, 1, 0);

let materials;
let sceneRoot;
let shadingController;
let cameraController;
let lighting;
let toastTimer;
let exportBusy = false;

function showToast(message, duration = 2600) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), duration);
}

function setLoading(percent, message) {
  if (preloaderBar) preloaderBar.style.width = `${percent}%`;
  if (preloaderText) preloaderText.textContent = message;
}

function setActivePreset(id) {
  document.querySelectorAll('[data-preset]').forEach((button) => {
    const active = button.dataset.preset === id;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

function setActiveShading(mode) {
  document.querySelectorAll('[data-shading]').forEach((button) => {
    const active = button.dataset.shading === mode;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

function setUIVisible(visible) {
  $('#ui-overlay')?.classList.toggle('ui-hidden', !visible);
  const button = $('#btn-toggle-ui');
  if (button) {
    button.setAttribute('aria-pressed', String(!visible));
    const label = button.querySelector('.ui-toggle-label');
    if (label) label.textContent = visible ? 'Hide UI' : 'Show UI';
  }
}

function setInfoOpen(open) {
  $('#info-drawer')?.classList.toggle('is-collapsed', !open);
  $('#btn-info-toggle')?.setAttribute('aria-expanded', String(open));
}

function setLightboxOpen(open) {
  $('#ref-lightbox')?.classList.toggle('is-open', open);
  document.body.classList.toggle('lightbox-open', open);
  if (open) $('#btn-lightbox-close')?.focus();
}

function initializeScene() {
  materials = createMaterials();
  const shadingMaterials = createShadingMaterials();
  sceneRoot = new THREE.Group();
  sceneRoot.name = 'RoyalInvestitureScene';
  scene.add(sceneRoot);

  setLoading(15, 'Building the palace chamber…');
  sceneRoot.add(createRoomArchitecture(materials));
  setLoading(36, 'Preparing the ceremony…');
  sceneRoot.add(createFigureA(materials));
  sceneRoot.add(createFigureB(materials));
  setLoading(62, 'Setting the orchestra and guests…');
  const ensemble = createRoomEnsemble(materials);
  sceneRoot.add(ensemble.group);

  setLoading(84, 'Lighting the scene…');
  lighting = createLightingRig(scene, renderer);
  cameraController = createCameraController(camera, controls);
  shadingController = createShadingController(sceneRoot, shadingMaterials);
  cameraController.goToPreset('photo', true);
  setActivePreset('photo');
  setActiveShading(shadingController.getMode());

  // Publish a small, useful inspection surface for QA and future integrations.
  window.__ROYAL_SCENE__ = {
    scene, root: sceneRoot, camera, renderer, controls,
    materials, shadingMaterials, lighting, cameraController,
    shadingController, presets: CAMERA_PRESETS,
    exportGLB: (name) => exportSceneToGLB(sceneRoot, shadingController, name)
  };
  setLoading(100, 'Ready');
  requestAnimationFrame(() => {
    preloader?.classList.add('is-hidden');
    window.setTimeout(() => preloader?.remove(), 700);
  });
}

function wireControls() {
  document.querySelectorAll('[data-preset]').forEach((button) => {
    button.addEventListener('click', () => {
      cameraController.goToPreset(button.dataset.preset);
      setActivePreset(button.dataset.preset);
    });
  });
  document.querySelectorAll('[data-shading]').forEach((button) => {
    button.addEventListener('click', () => {
      shadingController.setMode(button.dataset.shading);
      setActiveShading(button.dataset.shading);
    });
  });

  $('#btn-autorotate')?.addEventListener('click', () => {
    const enabled = !cameraController.isAutoRotating();
    cameraController.setAutoRotate(enabled);
    $('#btn-autorotate')?.setAttribute('aria-pressed', String(enabled));
    $('#btn-autorotate')?.classList.toggle('is-active', enabled);
    showToast(enabled ? 'Auto-rotate on' : 'Auto-rotate off');
  });
  $('#btn-toggle-ui')?.addEventListener('click', () => {
    const visible = $('#ui-overlay')?.classList.contains('ui-hidden');
    setUIVisible(Boolean(visible));
  });
  $('#btn-info-toggle')?.addEventListener('click', () => {
    setInfoOpen(Boolean($('#info-drawer')?.classList.contains('is-collapsed')));
  });

  const download = $('#btn-download-glb');
  download?.addEventListener('click', async () => {
    if (exportBusy) return;
    exportBusy = true;
    download.disabled = true;
    const label = download.querySelector('span');
    const original = label?.textContent;
    if (label) label.textContent = 'Preparing…';
    showToast('Preparing the full colour 3D model…', 5000);
    try {
      const result = await exportSceneToGLB(sceneRoot, shadingController);
      showToast(`Downloaded ${result.filename} · ${(result.byteLength / 1048576).toFixed(1)} MB`, 4200);
    } catch (error) {
      console.error('GLB export failed:', error);
      showToast('Model export failed. Please try again.', 4200);
    } finally {
      if (label) label.textContent = original;
      download.disabled = false;
      exportBusy = false;
    }
  });

  $('#btn-ref-zoom')?.addEventListener('click', () => setLightboxOpen(true));
  $('#btn-lightbox-close')?.addEventListener('click', () => setLightboxOpen(false));
  $('#ref-lightbox .lightbox-backdrop')?.addEventListener('click', () => setLightboxOpen(false));

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if ($('#ref-lightbox')?.classList.contains('is-open')) setLightboxOpen(false);
      else if ($('#ui-overlay')?.classList.contains('ui-hidden')) setUIVisible(true);
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    const target = event.target;
    if (target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(target.tagName))) return;
    if ($('#ref-lightbox')?.classList.contains('is-open')) return;
    if (/^[1-6]$/.test(event.key)) {
      const preset = Object.values(CAMERA_PRESETS).find((item) => item.key === event.key);
      if (preset) {
        event.preventDefault();
        cameraController.goToPreset(preset.id);
        setActivePreset(preset.id);
      }
    } else if (event.code === 'Space') {
      event.preventDefault();
      const enabled = !cameraController.isAutoRotating();
      cameraController.setAutoRotate(enabled);
      $('#btn-autorotate')?.setAttribute('aria-pressed', String(enabled));
      $('#btn-autorotate')?.classList.toggle('is-active', enabled);
    } else if (event.key.toLowerCase() === 'h') {
      setUIVisible(Boolean($('#ui-overlay')?.classList.contains('ui-hidden')));
    }
  });
}

function resize() {
  const width = Math.max(1, window.innerWidth);
  const height = Math.max(1, window.innerHeight);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
}

let lastTime = 0;
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastTime) / 1000 || 0, 0.05);
  lastTime = now;
  cameraController?.update(dt);
  controls.update();
  renderer.render(scene, camera);
}

try {
  initializeScene();
  wireControls();
  window.addEventListener('resize', resize, { passive: true });
  requestAnimationFrame(animate);
} catch (error) {
  console.error('Could not build the Royal Investiture scene:', error);
  setLoading(100, 'Unable to prepare scene');
  showToast('The 3D scene could not be loaded.', 6000);
}
