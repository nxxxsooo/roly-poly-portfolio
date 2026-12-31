// Renders stills of the homepage figure: the live model from bust.js, posed without physics, with extra
// expression parts and a finer body that the homepage does not load.
import * as THREE from 'three';
import { buildModelBust } from './model.js';
import { D, torsoProfile } from '/src/components/home/figure/dims.js';

const LIP = 0x8a2f35;
const mat = (color, roughness = 0.5) => new THREE.MeshStandardMaterial({ color, roughness });

// Each expression: gaze x/y, head yaw/pitch/roll, brows [left, right] as [lift, tilt], eyes per side, mouth.
// "left" is the viewer's left. Eyes: open | happy | shut | half | wide | star | heart.
export const EXPRESSIONS = {
  smile: { gaze: [0, 0], head: [0, 0, 0], brows: [[0.02, 0], [0.02, 0]], eyes: ['happy', 'happy'], mouth: 'smile' },
  laugh: { gaze: [0, 0], head: [0.06, -0.1, 0.07], brows: [[0.015, 0.05], [0.015, 0.05]], eyes: ['happy', 'happy'], mouth: 'laugh', blush: 1.5 },
  thinking: { gaze: [0.9, 0.95], head: [0.2, -0.08, 0.07], brows: [[-0.01, -0.12], [0.035, 0.12]], eyes: ['open', 'open'], mouth: 'skew' },
  surprised: { gaze: [0, 0], head: [0, -0.04, 0], brows: [[0.025, 0.12], [0.025, 0.12]], eyes: ['wide', 'wide'], mouth: 'o' },
  wink: { gaze: [0.1, 0], head: [-0.12, 0, 0.08], brows: [[-0.01, 0.05], [0.03, 0.08]], eyes: ['happy', 'open'], mouth: 'grin' },
  sleepy: { gaze: [0, -0.5], head: [0.08, 0.1, 0.09], brows: [[0.03, 0.22], [0.03, 0.22]], eyes: ['half', 'half'], mouth: 'yawn' },
  focused: { gaze: [0, -0.55], head: [0, 0.12, 0], brows: [[-0.045, -0.28], [-0.045, -0.28]], eyes: ['open', 'open'], mouth: 'flat' },
  shy: { gaze: [-0.95, -0.45], head: [0.24, 0.1, 0.08], brows: [[0.04, 0.26], [0.04, 0.26]], eyes: ['open', 'open'], mouth: 'small', blush: 3 },
  bright: { gaze: [0, 0], head: [-0.05, 0, 0.05], brows: [[0.015, 0.06], [0.025, 0.08]], eyes: ['open', 'open'], pupil: 1.3, mouth: 'grin' },
  confident: { gaze: [0.1, 0], head: [-0.16, -0.04, 0.07], brows: [[-0.03, -0.14], [0.045, 0.16]], eyes: ['open', 'open'], pupil: 1.1, mouth: 'smirk' },
  cool: { gaze: [0, 0], head: [-0.14, -0.08, 0.08], brows: [[0, -0.05], [0.045, 0.14]], eyes: ['open', 'open'], mouth: 'smirk', shades: true },
  starry: { gaze: [0, 0], head: [0, -0.06, 0.04], brows: [[0.03, 0.12], [0.03, 0.12]], eyes: ['star', 'star'], mouth: 'laugh', blush: 1.5 },
  love: { gaze: [0, 0], head: [0.06, -0.02, 0.08], brows: [[0.025, 0.12], [0.025, 0.12]], eyes: ['heart', 'heart'], mouth: 'grin', blush: 2.5 },
  touched: { gaze: [0, 0.25], head: [0.04, -0.04, 0.06], brows: [[0.03, 0.34], [0.03, 0.34]], eyes: ['open', 'open'], pupil: 1.4, mouth: 'pout', blush: 2, tears: 'well' },
  speechless: { gaze: [0.75, -0.25], head: [0.05, 0.02, 0], brows: [[-0.01, 0], [-0.01, 0]], eyes: ['half', 'half'], mouth: 'line' },
  awkward: { gaze: [0.9, 0.1], head: [-0.1, 0.03, -0.04], brows: [[0.03, 0.26], [0.03, 0.26]], eyes: ['open', 'open'], pupil: 0.85, mouth: 'teeth', sweat: true },
  crying: { gaze: [0, 0], head: [0, -0.06, 0.05], brows: [[0.025, 0.4], [0.025, 0.4]], eyes: ['shut', 'shut'], mouth: 'wail', tears: 'stream' },
  angry: { gaze: [0, 0], head: [0, 0.08, 0], brows: [[-0.04, -0.42], [-0.04, -0.42]], eyes: ['open', 'open'], mouth: 'frown', puff: true, flush: 0.42 },
};

// a point on the front of the skull, in face space
const onSkull = (x, y, out = 0) => new THREE.Vector3(x, y, 0.703 * Math.sqrt(Math.max(0, 1 - (x / 0.74) ** 2 - (y / 0.71) ** 2)) + out);

function badge(kind) {
  const s = new THREE.Shape();
  if (kind === 'star') {
    for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.068 : 0.142;
      s[i ? 'lineTo' : 'moveTo'](r * Math.cos(a), r * Math.sin(a));
    }
  } else {
    s.moveTo(0, -0.125);
    s.bezierCurveTo(-0.05, -0.075, -0.145, -0.02, -0.145, 0.05);
    s.bezierCurveTo(-0.145, 0.13, -0.035, 0.145, 0, 0.065);
    s.bezierCurveTo(0.035, 0.145, 0.145, 0.13, 0.145, 0.05);
    s.bezierCurveTo(0.145, -0.02, 0.05, -0.075, 0, -0.125);
  }
  s.closePath();
  return new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 5, curveSegments: 32 }), mat(kind === 'star' ? 0xf59a00 : 0xc8102e, 0.4));
}

function drop(r) {
  const pts = Array.from({ length: 41 }, (_, i) => {
    const t = (i / 40) * Math.PI;
    return new THREE.Vector2(Math.max(r * Math.sin(t) * Math.sin(t / 2) ** 1.4, 0.0001), r * 1.45 * Math.cos(t));
  }).reverse();
  return new THREE.Mesh(new THREE.LatheGeometry(pts, 40), water());
}

const water = () => new THREE.MeshPhysicalMaterial({ color: 0x4fb4ff, roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.88 });

function clenchedTeeth(w, h) {
  const box = (bw, bh, r) => {
    const s = new THREE.Shape();
    s.moveTo(-bw + r, -bh); s.lineTo(bw - r, -bh); s.quadraticCurveTo(bw, -bh, bw, -bh + r); s.lineTo(bw, bh - r); s.quadraticCurveTo(bw, bh, bw - r, bh);
    s.lineTo(-bw + r, bh); s.quadraticCurveTo(-bw, bh, -bw, bh - r); s.lineTo(-bw, -bh + r); s.quadraticCurveTo(-bw, -bh, -bw + r, -bh);
    return s;
  };
  const slab = (shape, depth, color, z) => {
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 4, curveSegments: 20 }), mat(color, 0.45));
    m.position.z = z;
    return m;
  };
  const g = new THREE.Group();
  g.add(slab(box(w, h, h * 0.8), 0.05, LIP, -0.05), slab(box(w * 0.88, h * 0.72, h * 0.55), 0.012, 0xfffaf0, 0.008));
  const line = (lw, lh, x) => { const m = new THREE.Mesh(new THREE.BoxGeometry(lw, lh, 0.006), mat(0x8a5a58, 0.7)); m.position.set(x, 0, 0.03); g.add(m); };
  line(w * 1.74, 0.007, 0);
  for (const x of [-0.5, 0, 0.5]) line(0.007, h * 1.4, x * w);
  g.rotation.x = 0.45;
  return g;
}

function smoothProfile() {
  const pts = torsoProfile().map(([r, y]) => new THREE.Vector3(r, y, 0));
  const belly = Array.from({ length: 49 }, (_, i) => {
    const a = -Math.PI / 2 + (i / 48) * (Math.PI / 2);
    return new THREE.Vector2(Math.max(D.baseR * Math.cos(a), 0.0001), D.baseR * Math.sin(a));
  });
  const upper = new THREE.CatmullRomCurve3(pts.slice(13)).getPoints(96).filter((p) => p.y > 0.005);
  return [...belly, ...upper.map((p) => new THREE.Vector2(p.x, p.y))];
}

function refineTorso(torso) {
  const prof = smoothProfile();
  const lathes = torso.children.filter((m) => m.geometry.type === 'LatheGeometry');
  lathes.forEach((m, i) => {
    const { phiStart, phiLength } = m.geometry.parameters;
    if (i === 0) { m.geometry = new THREE.LatheGeometry(prof, 192); return; }
    const old = m.geometry.parameters.points;
    const y0 = old[0].y, y1 = old[old.length - 1].y;
    const near = prof.reduce((a, p) => (Math.abs(p.y - y0) < Math.abs(a.y - y0) ? p : a));
    const grow = old[0].x - near.x;
    m.geometry = new THREE.LatheGeometry(prof.filter((p) => p.y >= y0 - 0.001 && p.y <= y1 + 0.001).map((p) => new THREE.Vector2(p.x + Math.max(grow, 0.014), p.y)), 32, phiStart, phiLength);
  });
}

function arc(radius, tube, length, material, up) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 14, 48, length), material);
  m.rotation.z = (up ? Math.PI / 2 : -Math.PI / 2) - length / 2;
  const g = new THREE.Group();
  g.add(m);
  for (const a of [0, length]) { // round ends
    const cap = new THREE.Mesh(new THREE.SphereGeometry(tube, 14, 10), material);
    cap.position.set(radius * Math.cos(a + m.rotation.z), radius * Math.sin(a + m.rotation.z), 0);
    g.add(cap);
  }
  return g;
}

function openMouth(w, h, wail = false) {
  const half = (sx, sy, y = 0) => {
    const s = new THREE.Shape();
    s.moveTo(-w * sx, y);
    s.bezierCurveTo(-w * sx, y - h * sy * 1.3, w * sx, y - h * sy * 1.3, w * sx, y);
    s.closePath();
    return s;
  };
  const slab = (shape, depth, color, z, bevel = 0.012) => {
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 40 }), mat(color, 0.55));
    m.position.z = z;
    return m;
  };
  const g = new THREE.Group();
  g.add(slab(half(1, 1), 0.05, 0x5a1420, -0.05, 0.018));
  const teeth = new THREE.Shape();
  teeth.moveTo(-w * 0.86, -0.004); teeth.lineTo(w * 0.86, -0.004); teeth.lineTo(w * 0.78, -h * 0.24); teeth.lineTo(-w * 0.78, -h * 0.24); teeth.closePath();
  if (!wail) g.add(slab(teeth, 0.012, 0xfffaf0, 0.014, 0.006));
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(w * 0.5, 28, 18), mat(0xe0646c, 0.5));
  tongue.scale.set(1, 0.5, 0.16); tongue.position.set(0, -h * (wail ? 0.24 : 0.72), 0.014);
  g.add(tongue);
  g.rotation.x = 0.42;
  return g;
}

export function buildExpression(name, hatId, view, arms) {
  const e = EXPRESSIONS[name];
  const bust = buildModelBust(arms);
  refineTorso(bust.torso);
  const face = bust.head.children[0];
  const parts = face.children;
  const skull = parts[0];
  skull.geometry = new THREE.SphereGeometry(0.74, 128, 96);
  const brows = parts.filter((m) => m.geometry?.type === 'CapsuleGeometry');
  const cheeks = parts.filter((m) => m.geometry?.type === 'PlaneGeometry');
  const smile = parts.find((m) => m.geometry?.type === 'TorusGeometry' && m.geometry.parameters.arc < 6);
  const oMouth = parts.find((m) => m.visible === false);
  const lip = mat(LIP);
  const lash = mat(0x2a1b17, 0.6);

  bust.eyes.forEach((eye, i) => {
    const s = i ? 1 : -1;
    const kind = e.eyes[i];
    eye.pupil.position.x = e.gaze[0] * 0.05;
    eye.pupil.position.y = e.gaze[1] * 0.045;
    if (kind === 'wide') { eye.root.scale.setScalar(1.12); eye.root.position.z = -0.07; eye.pupil.scale.set(0.85, 0.85, 0.5); }
    if (e.pupil) eye.pupil.scale.set(e.pupil, e.pupil, 0.5);
    if (kind === 'star' || kind === 'heart') {
      eye.root.visible = false;
      const b = badge(kind);
      b.position.set(s * 0.27, -0.02, 0.685); b.rotation.y = s * 0.12;
      face.add(b);
    }
    if (kind === 'happy' || kind === 'shut') {
      eye.root.visible = false;
      const a = arc(0.108, 0.021, 2.3, lash, kind === 'happy');
      a.position.set(s * 0.27, kind === 'happy' ? -0.075 : 0.045, 0.672); a.rotation.y = s * 0.25;
      face.add(a);
    }
    if (kind === 'half') {
      const lid = new THREE.Mesh(new THREE.SphereGeometry(0.115, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2), skull.material);
      lid.scale.set(1, 1.08, 0.66); lid.position.z = 0.625; lid.rotation.x = 0.12;
      const edge = arc(0.112, 0.008, Math.PI, lash, false);
      edge.scale.set(1, 0.16, 1); edge.position.set(0, -0.004, 0.692);
      eye.root.add(lid, edge);
    }
  });
  brows.forEach((b, i) => {
    const s = i ? 1 : -1;
    b.geometry = new THREE.CapsuleGeometry(0.03, 0.17, 12, 28);
    b.position.y += e.brows[i][0];
    b.rotation.z = Math.PI / 2 + s * (0.12 - e.brows[i][1] - 0.12);
  });
  for (const c of cheeks) c.scale.setScalar(1 + ((e.blush ?? 1) - 1) * 0.25);
  if (e.blush > 1) for (const c of [...cheeks]) { const d = new THREE.Mesh(c.geometry, c.material.clone()); d.position.copy(c.position); d.position.z += 0.004; d.rotation.copy(c.rotation); d.scale.copy(c.scale); d.material.opacity = Math.min(e.blush - 1, 1); face.add(d); if (e.blush > 2) { const d2 = new THREE.Mesh(c.geometry, d.material); d2.position.copy(d.position); d2.position.z += 0.004; d2.rotation.copy(c.rotation); d2.scale.copy(c.scale); face.add(d2); } }

  smile.visible = e.mouth === 'smile' || e.mouth === 'grin';
  oMouth.visible = e.mouth === 'o' || e.mouth === 'yawn';
  if (oMouth.visible) oMouth.geometry = new THREE.SphereGeometry(0.095, 48, 32);
  if (e.mouth === 'yawn') { oMouth.scale.set(0.8, 0.8, 0.35); oMouth.position.y = -0.36; }
  if (e.mouth === 'grin') { smile.scale.x = 1.12; smile.rotation.z += 0.1; }
  const put = (m, x, y, z, rz = 0) => { m.position.set(x, y, z); m.rotation.z = rz; face.add(m); };
  if (e.mouth === 'laugh') put(openMouth(0.19, 0.2), 0, -0.265, 0.655);
  if (e.mouth === 'skew') put(arc(0.1, 0.021, 1.35, lip, true), 0.045, -0.42, 0.625, 0.2);
  if (e.mouth === 'flat') put(arc(0.42, 0.021, 0.38, lip, false), 0, 0.075, 0.625);
  if (e.mouth === 'small') put(arc(0.1, 0.022, 1.7, lip, false), -0.02, -0.25, 0.64, 0.08);

  if (e.mouth === 'smirk') put(arc(0.2, 0.025, 1.35, lip, false), 0.05, -0.17, 0.63, 0.3);
  if (e.mouth === 'line') put(arc(0.9, 0.021, 0.26, lip, false), 0, 0.53, 0.625);
  if (e.mouth === 'pout') put(arc(0.09, 0.022, 1.7, lip, true), 0, -0.41, 0.62);
  if (e.mouth === 'frown') put(arc(0.12, 0.024, 1.6, lip, true), 0, -0.45, 0.62);
  if (e.mouth === 'teeth') put(clenchedTeeth(0.15, 0.062), 0, -0.36, 0.635);
  if (e.mouth === 'wail') put(openMouth(0.17, 0.19, true), 0, -0.47, 0.585, Math.PI);

  if (e.shades) for (const l of parts.filter((m) => m.geometry?.type === 'CircleGeometry')) {
    l.material = new THREE.MeshBasicMaterial({ color: 0x100c22 });
    for (const [x, w, o] of [[-0.055, 0.05, 0.5], [0.02, 0.022, 0.35]]) {
      const shine = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.24), new THREE.MeshBasicMaterial({ color: 0xa9b8ff, transparent: true, opacity: o }));
      shine.position.set(l.position.x + x, l.position.y + 0.02, l.position.z + 0.004); shine.rotation.z = -0.55; face.add(shine);
    }
  }
  if (e.flush) skull.material.color.lerp(new THREE.Color(0xe8402c), e.flush);
  for (const s of [-1, 1]) {
    if (e.puff) {
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.34, 64, 48), skull.material);
      c.position.set(s * 0.35, -0.27, 0.29); face.add(c);
    }
    if (e.tears === 'well') {
      const w = new THREE.Mesh(new THREE.SphereGeometry(0.09, 32, 20), water());
      w.scale.set(1, 0.42, 0.35); w.position.set(s * 0.27, -0.105, 0.68); face.add(w);
    }
    if (e.tears === 'stream') {
      const path = [[0.27, -0.07], [0.3, -0.2], [0.325, -0.34], [0.33, -0.47]].map(([x, y]) => onSkull(s * x, y, 0.012));
      face.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), 48, 0.05, 20), water()));
      const end = new THREE.Mesh(new THREE.SphereGeometry(0.066, 32, 20), water());
      end.position.copy(path[3]); face.add(end);
    }
  }
  if (e.sweat) { const d = drop(0.075); d.position.copy(onSkull(0.57, 0.2, 0.05)); d.rotation.z = 0.15; face.add(d); }

  const hat = hatId && bust.hats[hatId];
  const [yaw, pitch, portraitRoll] = e.head;
  const roll = view === 'full' && name === 'wink' ? 0.1 : portraitRoll;
  bust.setLook(yaw, pitch, hatId);
  const fig = new THREE.Group();
  const neck = new THREE.Group(); // tilts the head and hat together
  // The full-body angles center the torso; tighter crops center the head and hat.
  const offset = view === 'full' ? 0 : -(D.headOffset + 0.2) * Math.sin(roll);
  neck.position.set(offset, D.neckY, 0);
  neck.rotation.z = -roll;
  bust.head.position.y = D.headOffset;
  neck.add(bust.head);
  if (hat) {
    hat.root.position.set(D.capOff.x, D.headOffset + D.capOff.y + 0.035, D.capOff.z - 0.03);
    neck.add(hat.root);
  }
  bust.torso.visible = view !== 'face';
  fig.add(bust.torso, neck);
  return fig;
}
