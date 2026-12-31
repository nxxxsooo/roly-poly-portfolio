// The procedural bust: navy cap, round glasses, dark jacket, from the approved avatar.
// Three roots (torso, head, cap) follow three physics bodies; everything else hangs off them.
import * as THREE from 'three';
import { D, torsoProfile, BUCKET, bucketOuterProfile } from './dims.js';

const SKIN = 0xf0bd95;
const SKIN_SHADE = 0xe3a07a;

function canvasTexture(w, h, draw, { repeat, srgb = false } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function shadowed(mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

function limb(a, b, r, mat) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const len = va.distanceTo(vb);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), mat);
  m.position.copy(va).add(vb).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
  return m;
}

function glassesArm(s, mat, arms) {
  const hinge = [s * 0.495, 0, 0.72];
  const radius = 0.019;
  if (arms !== 'full') return limb(hinge, [s * 0.74, -0.01, 0], radius, mat);

  // Keep the hinge fixed; the temple follows the skull and hooks over the ear.
  const temple = new THREE.CatmullRomCurve3([
    new THREE.Vector3(...hinge),
    new THREE.Vector3(s * 0.583, -0.004, 0.46),
    new THREE.Vector3(s * 0.629, 0.012, 0.367),
    new THREE.Vector3(s * 0.691, 0.036, 0.248),
    new THREE.Vector3(s * 0.73, 0.065, 0.11),
    new THREE.Vector3(s * 0.737, 0.085, -0.025),
    new THREE.Vector3(s * 0.731, 0.015, -0.139),
  ]);
  return new THREE.Mesh(new THREE.TubeGeometry(temple, 20, radius, 10), mat);
}

export function buildBust({ arms = 'short' } = {}) {
  // ---- materials ----
  const fabricBump = canvasTexture(128, 128, (g, w, h) => {
    const img = g.createImageData(w, h);
    for (let i = 0; i < w * h; i++) { const v = 110 + Math.random() * 90; img.data.set([v, v, v, 255], i * 4); }
    g.putImageData(img, 0, 0);
  }, { repeat: [5, 4] });
  const ribBump = canvasTexture(32, 16, (g, w, h) => {
    for (let x = 0; x < w; x++) { const v = 128 + 120 * Math.sin((x / w) * Math.PI * 2); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, h); }
  }, { repeat: [34, 1] });
  const blush = canvasTexture(64, 64, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    r.addColorStop(0, 'rgba(255,110,120,0.55)'); r.addColorStop(1, 'rgba(255,110,120,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, h);
  }, { srgb: true });
  blush.wrapS = blush.wrapT = THREE.ClampToEdgeWrapping;

  const skin = new THREE.MeshPhysicalMaterial({ color: SKIN, roughness: 0.52, sheen: 0.5, sheenColor: new THREE.Color(0xffb594), sheenRoughness: 0.5, clearcoat: 0.12, clearcoatRoughness: 0.5 });
  const skinShade = new THREE.MeshStandardMaterial({ color: SKIN_SHADE, roughness: 0.6 });
  const jacket = new THREE.MeshPhysicalMaterial({ color: 0x1a1f33, roughness: 0.62, sheen: 1, sheenColor: new THREE.Color(0x6277c0), sheenRoughness: 0.45, bumpMap: fabricBump, bumpScale: 0.35 });
  const jacketLight = new THREE.MeshPhysicalMaterial({ color: 0x2c3454, roughness: 0.5, sheen: 0.8, sheenColor: new THREE.Color(0x7d90d8) });
  const shirt = new THREE.MeshStandardMaterial({ color: 0xfff6e6, roughness: 0.75 });
  const navy = new THREE.MeshPhysicalMaterial({ color: 0x1a2f6e, roughness: 0.85, sheen: 0.6, sheenColor: new THREE.Color(0x5a78d8), sheenRoughness: 0.7, bumpMap: ribBump, bumpScale: 1.4, side: THREE.DoubleSide });
  const navyCuff = navy.clone(); navyCuff.color = new THREE.Color(0x16295f);
  const frameMat = new THREE.MeshPhysicalMaterial({ color: 0x0c0c14, roughness: 0.22, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.1 });
  const lensMat = new THREE.MeshPhysicalMaterial({ color: 0xd6e8ff, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.14, clearcoat: 1, envMapIntensity: 1.6, depthWrite: false });
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x15101a, roughness: 0.15, envMapIntensity: 2 });
  const brow = new THREE.MeshStandardMaterial({ color: 0x2a1b17, roughness: 0.8 });
  const lip = new THREE.MeshStandardMaterial({ color: 0x8a2f35, roughness: 0.5 });
  const mouthIn = new THREE.MeshStandardMaterial({ color: 0x3a0f1a, roughness: 0.7 });
  const zip = new THREE.MeshStandardMaterial({ color: 0xaab4d6, roughness: 0.3, metalness: 0.7 });

  // ======================= TORSO =======================
  const torso = new THREE.Group();
  torso.userData.pick = 'torso';
  const prof = torsoProfile().map(([r, y]) => new THREE.Vector2(r, y));
  const jacketMesh = shadowed(new THREE.Mesh(new THREE.LatheGeometry(prof, 72), jacket));
  jacketMesh.scale.z = 0.92;
  torso.add(jacketMesh);

  // open front: cream shirt wedge + lapel edges, all lathe slices of the same profile
  const sliceProfile = (y0, y1, grow) => prof.filter((p) => p.y >= y0 && p.y <= y1).map((p) => new THREE.Vector2(p.x + grow, p.y));
  // three's LatheGeometry maps phi to x = r*sin(phi), z = r*cos(phi), so phi = 0 is the front (+z).
  const slice = (y0, y1, grow, phi0, len, mat) =>
    shadowed(new THREE.Mesh(new THREE.LatheGeometry(sliceProfile(y0, y1, grow), 6, phi0, len), mat));
  const shirtWedge = slice(0.8, 1.3, 0.014, -0.4, 0.8, shirt);
  const lapelL = slice(0.1, 1.25, 0.024, 0.4, 0.07, jacketLight);
  const lapelR = slice(0.1, 1.25, 0.024, -0.47, 0.07, jacketLight);
  const zipper = slice(0.08, 0.8, 0.02, -0.02, 0.04, zip);
  for (const m of [shirtWedge, lapelL, lapelR, zipper]) { m.scale.z = 0.92; torso.add(m); }

  const collar = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.105, 14, 44), jacket), false, true);
  collar.rotation.x = Math.PI / 2; collar.position.y = 1.17; collar.scale.set(1, 0.92, 1.0);
  torso.add(collar);
  const neck = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.28, 0.34, 20), skinShade));
  neck.position.y = 1.32;
  torso.add(neck);
  const hem = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.862, 0.034, 10, 72), jacketLight));
  hem.rotation.x = Math.PI / 2; hem.position.y = 0.16; hem.scale.set(1, 0.92, 1);
  torso.add(hem);

  // ======================= HEAD =======================
  const head = new THREE.Group();
  head.userData.pick = 'head';
  const face = new THREE.Group(); // gets the look-at rotation
  head.add(face);
  const skull = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.74, 48, 32), skin));
  skull.scale.set(1, 0.96, 0.95);
  face.add(skull);

  for (const s of [-1, 1]) {
    const ear = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), skin));
    ear.scale.set(0.45, 1, 0.8); ear.position.set(s * 0.72, -0.04, -0.02);
    face.add(ear);
  }
  const nose = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 12), skinShade));
  nose.scale.set(1, 1.15, 0.95); nose.position.set(0, -0.15, 0.665);
  face.add(nose);

  const eyes = []; // {white, pupil, root}
  const eyeRoots = new THREE.Group(); face.add(eyeRoots);
  const browMeshes = [];
  for (const s of [-1, 1]) {
    const root = new THREE.Group(); root.position.set(s * 0.27, -0.02, 0.0); eyeRoots.add(root);
    const white_ = new THREE.Mesh(new THREE.SphereGeometry(0.105, 20, 14), white);
    white_.scale.set(1, 1.08, 0.5); white_.position.z = 0.625;
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.058, 16, 12), pupilMat);
    pupil.scale.z = 0.5; pupil.position.z = 0.655;
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    glint.position.set(0.02, 0.025, 0.03); pupil.add(glint);
    root.add(white_, pupil);
    eyes.push({ root, white: white_, pupil });

    // glasses (one eye ring + lens each)
    const rim = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.036, 16, 56), frameMat), true, false);
    rim.position.set(s * 0.27, -0.02, 0.735); rim.scale.z = 0.7;
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.222, 40), lensMat);
    lens.position.set(s * 0.27, -0.02, 0.735);
    face.add(rim, lens);
    face.add(glassesArm(s, frameMat, arms));

    const b = shadowed(new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.17, 4, 10), brow), true, false);
    b.rotation.z = Math.PI / 2 + s * 0.12; b.position.set(s * 0.27, 0.315, 0.655);
    face.add(b); browMeshes.push(b);

    const cheek = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.2), new THREE.MeshBasicMaterial({ map: blush, transparent: true, depthWrite: false }));
    cheek.position.set(s * 0.43, -0.2, 0.52); cheek.rotation.y = s * 0.6;
    face.add(cheek);
  }
  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.1, 8), frameMat);
  bridge.rotation.z = Math.PI / 2; bridge.position.set(0, 0.04, 0.742);
  face.add(bridge);

  const smile = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.027, 10, 32, 1.9), lip), true, false);
  smile.rotation.z = -Math.PI / 2 - 0.95; smile.position.set(0, -0.15, 0.625); smile.scale.z = 0.8;
  face.add(smile);
  const oMouth = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 12), mouthIn), false, false);
  oMouth.scale.set(1, 1.2, 0.35); oMouth.position.set(0, -0.35, 0.6); oMouth.visible = false;
  face.add(oMouth);

  // ======================= HATS =======================
  // Each hat: root (follows its physics body) > look (yaw/pitch with the head while worn) > tilt > meshes.
  function hatRoot(id) {
    const root = new THREE.Group();
    root.userData.pick = 'hat';
    root.userData.hatId = id;
    const look = new THREE.Group(); root.add(look);
    const tilt = new THREE.Group(); look.add(tilt);
    return { id, root, look, tilt, glowMats: [], glowColor: [0.2, 0.35, 0.9] };
  }

  // navy cap (the approved avatar's)
  const capHat = hatRoot('cap');
  capHat.tilt.rotation.x = 0.07;
  const dome = shadowed(new THREE.Mesh(new THREE.SphereGeometry(D.capR, 56, 28, 0, Math.PI * 2, 0, D.capCut), navy));
  dome.scale.set(1, 1.0, 0.98);
  capHat.tilt.add(dome);
  const cuffY = D.capR * Math.cos(D.capCut) - 0.02;
  const cuff = shadowed(new THREE.Mesh(new THREE.TorusGeometry(D.capR * Math.sin(D.capCut) + 0.025, 0.088, 16, 72), navyCuff));
  cuff.rotation.x = Math.PI / 2; cuff.position.y = cuffY; cuff.scale.set(1, 0.98, 0.8);
  capHat.tilt.add(cuff);
  const tag = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.075, 0.025), new THREE.MeshStandardMaterial({ color: 0xffe9cf, roughness: 0.6 })));
  tag.position.set(-0.28, cuffY - 0.01, D.capR * Math.sin(D.capCut) * 0.98 * 0.93 + 0.085);
  tag.rotation.y = -0.4;
  capHat.tilt.add(tag);
  capHat.glowMats = [navy, navyCuff];

  // lime bucket hat: tapered crown, short flat brim, ink-violet band. A different silhouette from the beanie (flared, not domed)
  // and a different colour family (lime crown, violet band).
  const bucketHat = hatRoot('bucket');
  bucketHat.tilt.rotation.x = -0.06; // front brim lifted a touch so it never hides the glasses
  const limeMat = new THREE.MeshPhysicalMaterial({ color: 0xc9f13d, roughness: 0.82, sheen: 0.7, sheenColor: new THREE.Color(0xeaff8a), sheenRoughness: 0.6, bumpMap: fabricBump, bumpScale: 0.5, side: THREE.DoubleSide });
  const bandMat = new THREE.MeshPhysicalMaterial({ color: 0x2a1f66, roughness: 0.55, sheen: 0.8, sheenColor: new THREE.Color(0x7d6ee0), sheenRoughness: 0.5 });
  const outer = bucketOuterProfile().map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y));
  // a hollow shell: the outer surface plus an inner crown wall a little inside it, so the hat looks hollow when it lies on its side
  const inner = [[0.58, 0.46], [0.56, 0.62], [0.5, 0.78], [0.38, 0.9], [0.2, 0.95], [0.0001, 0.96]].map(([r, y]) => new THREE.Vector2(r, y));
  const shell = shadowed(new THREE.Mesh(new THREE.LatheGeometry([...outer, ...inner], 72), limeMat));
  shell.scale.z = 0.98;
  bucketHat.tilt.add(shell);
  const band = shadowed(new THREE.Mesh(new THREE.TorusGeometry(BUCKET.crownBaseR - 0.01, 0.05, 12, 72), bandMat));
  band.rotation.x = Math.PI / 2; band.position.y = 0.52; band.scale.set(1, 0.98, 1);
  bucketHat.tilt.add(band);
  const stitchMat = new THREE.MeshStandardMaterial({ color: 0x9fbf1c, roughness: 0.9 });
  for (const [r, y] of [[0.72, 0.402], [0.76, 0.383]]) {
    const st_ = new THREE.Mesh(new THREE.TorusGeometry(r, 0.006, 6, 72), stitchMat);
    st_.rotation.x = Math.PI / 2; st_.position.y = y; bucketHat.tilt.add(st_);
  }
  const eyeletMat = new THREE.MeshStandardMaterial({ color: 0x14103a, roughness: 0.4, metalness: 0.4 });
  for (const sx of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 12), eyeletMat);
    e.position.set(sx * 0.57, 0.68, 0); e.rotation.z = Math.PI / 2 - sx * 0.18; bucketHat.tilt.add(e);
  }
  bucketHat.glowMats = [limeMat];
  bucketHat.glowColor = [0.3, 0.3, 0.05];

  const hats = { cap: capHat, bucket: bucketHat };
  const cap = capHat.root; // kept for callers that only know the navy cap

  // ======================= state & animation =======================
  const st = { hover: 0, sq: 0, sqv: 0, gx: 0, gy: 0, yaw: 0, pitch: 0, surprise: 0, blink: 0, nextBlink: 1.5, glow: 0, bob: 0, bobV: 0, lastVy: 0 };

  function setLook(yaw, pitch, worn) {
    face.rotation.set(pitch, yaw, 0, 'YXZ');
    for (const h of Object.values(hats)) h.look.rotation.set(h.id === worn ? pitch : 0, h.id === worn ? yaw : 0, 0, 'YXZ');
  }

  // gx, gy in [-1, 1] (cursor relative to the head); calm 0..1 = how settled the figure is; vy = head vertical velocity
  // impact: a landing squashes the body a little (visual only; the physics supplies the bounce)
  function impact(dv) { st.sqv += Math.min(dv * 0.3, 2.0); }

  // worn: id of the hat on the head ('cap' | 'bucket' | null); glows: { cap: 0..1, bucket: 0..1 } "will click on" highlight
  function animate(dt, gx, gy, calm, surprise, vy, worn, glows, hover = 0) {
    const kEye = 1 - Math.exp(-dt * 14), kHead = 1 - Math.exp(-dt * 5);
    const wEye = 0.55 + 0.45 * calm, wHead = 0.25 + 0.75 * calm;
    st.gx += (gx - st.gx) * kEye; st.gy += (gy - st.gy) * kEye;
    st.yaw += (gx * 0.34 * wHead - st.yaw) * kHead;
    st.pitch += (-gy * 0.2 * wHead - st.pitch) * kHead;
    setLook(st.yaw, st.pitch, worn);

    st.surprise += (surprise - st.surprise) * (1 - Math.exp(-dt * 10));
    st.hover += (hover - st.hover) * (1 - Math.exp(-dt * 9));
    const sdt = Math.min(dt, 1 / 30);
    st.sqv += (-st.sq * 260 - st.sqv * 11) * sdt; st.sq += st.sqv * sdt;
    st.sq = Math.max(-0.05, Math.min(0.12, st.sq));
    torso.scale.set(1 + st.sq * 0.45, 1 - st.sq, 1 + st.sq * 0.45);
    // blink
    st.nextBlink -= dt;
    if (st.nextBlink < 0) { st.blink = 0.13; st.nextBlink = 2 + Math.random() * 3.5; }
    st.blink = Math.max(0, st.blink - dt);
    const lid = st.blink > 0 ? 0.1 : 1;
    const wide = 1 + st.surprise * 0.16 + st.hover * 0.09;
    for (const e of eyes) {
      e.root.scale.set(1, lid * wide, 1);
      e.pupil.position.x = st.gx * 0.05;
      e.pupil.position.y = st.gy * 0.045;
      e.pupil.scale.setScalar(1 - st.surprise * 0.18);
    }
    const open = st.surprise > 0.45;
    smile.visible = !open; oMouth.visible = open;
    smile.scale.x = 1 + st.hover * 0.12;
    browMeshes.forEach((b, i) => { b.position.y = 0.315 + st.surprise * 0.055 + st.hover * 0.03; b.rotation.z = Math.PI / 2 + (i ? 1 : -1) * (0.12 - st.surprise * 0.1); });

    // visual-only vertical neck bob: a damped spring driven by the head's vertical acceleration
    const acc = (vy - st.lastVy) / Math.max(dt, 1e-3); st.lastVy = vy;
    st.bobV += (-acc * 0.0016 - st.bob * 260 - st.bobV * 14) * dt;
    st.bob = Math.max(-0.1, Math.min(0.1, st.bob + st.bobV * dt));
    skull.position.y = st.bob * 0.6;
    face.scale.y = 1 - st.bob * 0.5;

    for (const h of Object.values(hats)) {
      const g = (glows && glows[h.id]) || 0;
      for (const m of h.glowMats) m.emissive.setRGB(h.glowColor[0] * g, h.glowColor[1] * g, h.glowColor[2] * g);
    }
  }

  // all meshes use the nearest root's pick tag; make sure nothing reflects absurdly in the shadow pass
  for (const root of [torso, head, capHat.root, bucketHat.root]) root.traverse((o) => { if (o.isMesh) o.userData.root = root; });

  return { torso, head, cap, bucket: bucketHat.root, hats, animate, impact, setLook, eyes, look: st };
}
