import { createStage } from '/src/components/home/figure/stage.js';

export const VIEWS = {
  bust: { h: 2.95, cy: 1.5 },
  head: { h: 2.2, cy: 2 },
  face: { h: 2.05, cy: 2 },
  full: { h: 4.3, cy: 0.98 },
};

export function makeStudio() {
  const canvas = document.createElement('canvas');
  const { renderer, scene, camera, key } = createStage(canvas);
  const [floor, wall] = scene.children.filter((part) => part.isMesh);
  floor.visible = false;
  renderer.setPixelRatio(1);
  key.shadow.mapSize.set(4096, 4096);
  key.position.set(-3.2, 7.4, 9.5);
  key.target.position.set(0, 1, 0);
  Object.assign(key.shadow.camera, { left: -3.5, right: 3.5, top: 3.5, bottom: -3.5, near: 1, far: 40 });
  key.shadow.camera.updateProjectionMatrix();
  wall.scale.set(20, 20, 1);
  wall.position.set(0, 0, -1.35);

  function draw(figure, { view = 'full', width = 1024, height = width, background = null, supersample = 2, center } = {}) {
    const { h, cy } = VIEWS[view];
    const y = center ?? cy;
    const dist = h / 2 / Math.tan(7 * Math.PI / 180);
    renderer.setSize(Math.min(width * supersample, 4096), Math.min(height * supersample, 4096), false);
    camera.fov = 14;
    camera.aspect = width / height;
    camera.position.set(0, y - dist * 0.012, dist);
    camera.lookAt(0, y, 0);
    camera.updateProjectionMatrix();
    wall.visible = !!background;
    scene.add(figure);
    renderer.render(scene, camera);

    const frame = document.createElement('canvas');
    frame.width = width;
    frame.height = height;
    const ctx = frame.getContext('2d');
    if (background) {
      if (background === 'orange') {
        const gradient = ctx.createRadialGradient(width / 2, height * 0.48, 0, width / 2, height * 0.48, Math.max(width, height) * 0.75);
        gradient.addColorStop(0, '#ff8a5e');
        gradient.addColorStop(0.55, '#ff6a3d');
        gradient.addColorStop(1, '#f9592b');
        ctx.fillStyle = gradient;
      } else {
        ctx.fillStyle = background === 'cream' ? '#ffe9cf' : background;
      }
      ctx.fillRect(0, 0, width, height);
    }
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(canvas, 0, 0, width, height);
    scene.remove(figure);
    return frame;
  }

  return { draw };
}

export function png(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('PNG encoding failed')), 'image/png');
  });
}

export function disposeFigure(figure) {
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  figure.traverse(({ geometry, material }) => {
    if (geometry) geometries.add(geometry);
    if (material) materials.add(material);
  });
  for (const material of materials) {
    for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
    material.dispose();
  }
  for (const texture of textures) texture.dispose();
  for (const geometry of geometries) geometry.dispose();
}
