// Loose props: labelled blocks and coin discs. The words come from site.config.ts.
import * as THREE from 'three';
import { site } from '../../../site.config';

// Rounded box with clean UVs (same trick as three's RoundedBoxGeometry: odd segment count, collapse the middle segment).
export function roundedBox(w, h, d, r, seg = 4) {
  const n = seg * 2 + 1;
  const g = new THREE.BoxGeometry(1, 1, 1, n, n, n);
  const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
  const half = 0.5 / n;
  const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
  const v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const sx = Math.sign(v.x) || 1, sy = Math.sign(v.y) || 1, sz = Math.sign(v.z) || 1;
    const fnx = Math.abs(nor.getX(i)), fny = Math.abs(nor.getY(i));
    c.set(v.x - Math.sign(v.x) * half, v.y - Math.sign(v.y) * half, v.z - Math.sign(v.z) * half);
    const nrm = c.clone().normalize();
    pos.setXYZ(i, nrm.x * r + sx * hx, nrm.y * r + sy * hy, nrm.z * r + sz * hz);
    nor.setXYZ(i, nrm.x, nrm.y, nrm.z);
    const p = new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i));
    // planar UVs per original face so lettering is not squeezed into the flat middle
    const nx = nor.getX(i), ny = nor.getY(i);
    if (fnx > 0.5) uv.setXY(i, (nx > 0 ? -p.z : p.z) / d + 0.5, p.y / h + 0.5);
    else if (fny > 0.5) uv.setXY(i, p.x / w + 0.5, (ny > 0 ? -p.z : p.z) / d + 0.5);
    else uv.setXY(i, (nor.getZ(i) > 0 ? p.x : -p.x) / w + 0.5, p.y / h + 0.5);
  }
  return g;
}

function labelTexture(text, bg, fg) {
  const S = 256;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, S, S);
  // quiet inner frame
  g.strokeStyle = fg; g.globalAlpha = 0.22; g.lineWidth = 5;
  g.beginPath(); g.roundRect(26, 26, S - 52, S - 52, 28); g.stroke(); g.globalAlpha = 1;
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  let size = 74;
  const font = (s) => `800 ${s}px "Avenir Next", "Helvetica Neue", Arial, sans-serif`;
  g.font = font(size);
  while (g.measureText(text).width > S - 80 && size > 30) { size -= 4; g.font = font(size); }
  g.fillText(text, S / 2, S / 2 + 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export const BLOCKS = site.figureBlocks;

export function buildBlock(spec, size) {
  const g = new THREE.Group();
  g.userData.pick = 'prop';
  const mat = new THREE.MeshPhysicalMaterial({
    map: labelTexture(spec.name, spec.bg, spec.fg), roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.25, envMapIntensity: 0.9,
  });
  const m = new THREE.Mesh(roundedBox(size, size, size, size * 0.1, 4), mat);
  m.castShadow = true; m.receiveShadow = true;
  g.add(m);
  g.traverse((o) => { if (o.isMesh) o.userData.root = g; });
  return g;
}

function coinTexture(bg, fg) {
  const S = 256;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, S, S);
  g.strokeStyle = fg; g.globalAlpha = 0.35; g.lineWidth = 8;
  g.beginPath(); g.arc(S / 2, S / 2, 92, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
  // four-point spark
  g.fillStyle = fg; g.beginPath();
  const cx = S / 2, cy = S / 2, R = 58, k = 12;
  g.moveTo(cx, cy - R); g.quadraticCurveTo(cx + k, cy - k, cx + R, cy); g.quadraticCurveTo(cx + k, cy + k, cx, cy + R);
  g.quadraticCurveTo(cx - k, cy + k, cx - R, cy); g.quadraticCurveTo(cx - k, cy - k, cx, cy - R); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function buildCoin(radius, thick, bg, fg) {
  const g = new THREE.Group();
  g.userData.pick = 'prop';
  const face = new THREE.MeshPhysicalMaterial({ map: coinTexture(bg, fg), roughness: 0.3, metalness: 0.25, clearcoat: 0.6, envMapIntensity: 1.1 });
  const edge = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(bg), roughness: 0.3, metalness: 0.35, envMapIntensity: 1.1 });
  const geo = new THREE.CylinderGeometry(radius, radius, thick, 48, 1);
  geo.rotateX(Math.PI / 2); // axis y -> z
  const m = new THREE.Mesh(geo, [edge, face, face]);
  m.castShadow = true; m.receiveShadow = true;
  g.add(m);
  g.traverse((o) => { if (o.isMesh) o.userData.root = g; });
  return g;
}
