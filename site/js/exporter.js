import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

/** Export the visible scene as a self-contained binary glTF. */
export async function exportSceneToGLB(root, shadingController, name = 'royal-investiture-scene.glb') {
  if (!root) throw new Error('There is no scene to export.');

  const previousMode = shadingController?.getMode?.() ?? 'color';
  // Clay and wireframe modes are presentation overrides. The downloaded model
  // always contains the original materials and textures.
  shadingController?.setMode?.('color');

  try {
    const exporter = new GLTFExporter();
    const result = await exporter.parseAsync(root, {
      binary: true,
      onlyVisible: true,
      trs: false,
      embedImages: true,
      animations: []
    });
    const blob = new Blob([result], { type: 'model/gltf-binary' });
    const filename = name.toLowerCase().endsWith('.glb') ? name : `${name}.glb`;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Let the browser begin reading before releasing the temporary object URL.
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return { byteLength: blob.size, filename };
  } finally {
    if (previousMode !== 'color') shadingController?.setMode?.(previousMode);
  }
}
