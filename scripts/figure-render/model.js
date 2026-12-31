import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { buildBust } from '/src/components/home/figure/bust.js';
import { D } from '/src/components/home/figure/dims.js';

export function buildModelBust(arms) {
  const random = Math.random;
  let seed = 101;
  Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
  try {
    return buildBust({ arms });
  } finally {
    Math.random = random;
  }
}

export function buildModel(hatId, arms) {
  const { torso, head, hats } = buildModelBust(arms);
  const model = new THREE.Group();
  const hat = hats[hatId].root;

  model.name = 'Roly Poly';
  torso.name = 'Torso';
  head.name = 'Head';
  hat.name = hatId === 'cap' ? 'Navy cap' : 'Lime bucket hat';
  head.position.y = D.neckY + D.headOffset;
  hat.position.copy(head.position).add(new THREE.Vector3(D.capOff.x, D.capOff.y, D.capOff.z));
  model.position.y = D.baseR;
  model.add(torso, head, hat);
  return model;
}

// glTF can express standard tangent-space normals, while the live figure uses height textures.
function normalFromBump(bump, scale) {
  const { width, height } = bump.image;
  const source = bump.image.getContext('2d').getImageData(0, 0, width, height).data;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(width, height);
  const sample = (x, y) => source[4 * (((y + height) % height) * width + (x + width) % width)] / 255;
  const n = new THREE.Vector3();
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    n.set((sample(x - 1, y) - sample(x + 1, y)) * scale,
      (sample(x, y + 1) - sample(x, y - 1)) * scale, 1).normalize();
    image.data.set([n.x * 127.5 + 127.5, n.y * 127.5 + 127.5, n.z * 127.5 + 127.5, 255], (y * width + x) * 4);
  }
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = bump.wrapS;
  texture.wrapT = bump.wrapT;
  texture.repeat.copy(bump.repeat);
  return texture;
}

export async function exportModel(hatId, arms) {
  const model = buildModel(hatId, arms);
  const processed = new Set();
  model.traverse((part) => {
    part.userData = part.isMesh ? { castShadow: part.castShadow, receiveShadow: part.receiveShadow } : {};
    const material = part.material;
    if (!material?.bumpMap || processed.has(material)) return;
    processed.add(material);
    material.normalMap = normalFromBump(material.bumpMap, material.bumpScale);
    material.bumpMap = null;
    material.bumpScale = 1;
  });
  return new GLTFExporter().parseAsync(model, { binary: true, onlyVisible: true });
}

export async function loadModel(data) {
  const { scene } = await new GLTFLoader().parseAsync(data, '');
  scene.traverse((part) => {
    if (part.isMesh) {
      part.castShadow = part.userData.castShadow === true;
      part.receiveShadow = part.userData.receiveShadow === true;
    }
  });
  return scene;
}
