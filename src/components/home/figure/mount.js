// Mounts the roly-poly hero scene into `host` (a positioned element). Returns { destroy }.
// The canvas is created here and removed on destroy, so a remount (route change, reduced-motion toggle, React strict mode)
// always gets a fresh WebGL context. Everything that listens or loops is torn down in destroy().
import * as THREE from 'three';
import { createStage } from './stage.js';
import { buildBust } from './bust.js';
import { buildBlock, buildCoin, BLOCKS } from './props.js';
import { D, HAT_LOW } from './dims.js';
import { DEFAULTS } from './params.js';

export function mountFigure({ host, resetBtn, hintEl, reduced, canvasClass, debug = false, settled = false }) {
const cleanups = [];
const on = (target, type, fn, opts) => { target.addEventListener(type, fn, opts); cleanups.push(() => target.removeEventListener(type, fn, opts)); };
let destroyed = false;
const hero = host;
const root = host.parentElement || host; // the hero: text underneath, the figure drawn in front
const canvas = document.createElement('canvas');
canvas.className = canvasClass || '';
canvas.setAttribute('aria-hidden', 'true');
canvas.style.pointerEvents = 'none'; // the text and buttons underneath stay usable; grabs are routed from the hero (see the input section)
host.prepend(canvas);

const stage = createStage(canvas);
const { scene, camera, renderer } = stage;
renderer.debug.checkShaderErrors = process.env.NODE_ENV !== 'production'; // reading the log waits for the GPU
let compiling = null; // no frame is drawn while the shaders compile in the background
let world = stage.fit(hero.clientWidth, hero.clientHeight);

// ---- visuals (built once, rebound to physics bodies on reset) ----------------------------------
const bust = buildBust();
const BLOCK = 0.78, COIN_R = 0.3, COIN_T = 0.17;
const blockViz = BLOCKS.map((b) => buildBlock(b, BLOCK));
const coinViz = [buildCoin(COIN_R, COIN_T, '#ffc83d', '#14103a'), buildCoin(COIN_R, COIN_T, '#ffe9cf', '#2a1f66')];
scene.add(bust.torso, bust.head, bust.cap, bust.bucket, ...blockViz, ...coinViz);

// ---- layouts ------------------------------------------------------------------------------------
const beside = () => world.wpx > 760; // the text is a column on the left: same breakpoint as Hero.module.css
const roomy = () => beside() && figureX() + 2.6 < world.W / 2; // blocks fit between the figure and the right wall
const ps = () => (roomy() ? 1 : 0.8); // props shrink in a narrow room so the floor is not a traffic jam
const clampX = (x) => Math.max(-world.W / 2 + 0.6, Math.min(world.W / 2 - 0.6, x));

// ---- the hero text, in world units ------------------------------------------------------------------
// The figure is drawn in front of the text and may cover it while carried or thrown, but it does not rest there: the
// text column comes from the real DOM boxes, so it holds at every size and after a resize.
let keepOut = [];
function computeKeepOut() {
  keepOut = [];
  for (const el of root.querySelectorAll('[data-keepout]')) {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    const a = toWorld(r.left, r.top), b = toWorld(r.right, r.bottom);
    if (a && b) keepOut.push({ x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), y0: Math.min(a.y, b.y), y1: Math.max(a.y, b.y) });
  }
}
// does a figure standing on the floor at x (belly, shoulders, head) cover the text?
function standingCovers(x, margin) {
  const f = world.floorY, y0 = f + D.baseR;
  const circles = [[x, y0, D.baseR], [x, y0 + 0.95, 0.7], [x, y0 + D.neckY + D.headOffset, D.headR + 0.12]];
  return keepOut.some((r) => circles.some(([cx, cy, cr]) => {
    const dx = Math.max(r.x0 - cx, 0, cx - r.x1), dy = Math.max(r.y0 - cy, 0, cy - r.y1);
    return dx * dx + dy * dy < (cr + margin) * (cr + margin);
  }));
}
// its own side: right of centre when the text is beside it, and further right if the text would still reach it
function figureX() {
  if (!beside()) return 0;
  let x = world.W * 0.2;
  const max = world.W / 2 - 1.3;
  while (x < max && standingCovers(x, 0.35)) x += 0.2;
  return Math.min(x, max);
}

function dropLayout() {
  const f = world.floorY, fx = figureX();
  if (roomy()) {
    return {
      fig: { x: fx, y: f + D.baseR + 0.45 },
      blocks: [{ x: clampX(fx + 2.3), y: f + 1.4 }, { x: clampX(fx - 3.4), y: f + 2.4 }, { x: clampX(fx + 3.0), y: f + 3.6 }],
      coins: [{ x: clampX(fx + 3.0), y: f + 5.2 }, { x: clampX(fx - 4.2), y: f + 5.8 }],
      hat: { x: fx - 1.75, y: f + 1.6, rot: 0.12 }, // the second hat, on the floor beside the bust
    };
  }
  // narrow room: three blocks in a little pyramid on the left, the hat alone on the right (or left of a figure that stands there), no coins
  const wallX = (world.W - 0.36) / 2, s = BLOCK * ps(), e = wallX - 0.45;
  return {
    fig: { x: fx, y: f + D.baseR + 0.45 },
    blocks: [{ x: -e, y: f + 1.4 }, { x: -e + s + 0.03, y: f + 2.4 }, { x: -e + (s + 0.03) / 2, y: f + 4.0 }],
    coins: [],
    hat: { x: beside() ? fx - 1.75 : wallX - 0.84, y: f + 1.6, rot: 0.1 },
  };
}

// the simulation can start from the composed static pose (phones: the tap that wakes it replaces the poster, not the scene)
function settledLayout() {
  const L = staticLayout(), f = world.floorY, k = ps();
  return { fig: { x: L.fig.x, y: f + D.baseR + 0.02 }, blocks: L.blocks, coins: L.coins, hat: L.hat, k };
}

function staticLayout() {
  const f = world.floorY, fx = figureX(), s = BLOCK * ps(), r = COIN_R * ps();
  const by = f + s / 2;
  const hatY = f - HAT_LOW.bucket; // a hat lying on its brim: its origin sits below the floor line
  if (roomy()) {
    return {
      fig: { x: fx, tilt: -0.04 },
      blocks: [{ x: fx - 3.4, y: by, rot: 0.03 }, { x: fx + 2.15, y: by, rot: -0.02 }, { x: fx + 2.1, y: by + s, rot: 0.09 }],
      coins: [{ x: fx + 1.3, y: f + r, rot: 0.2 }, { x: fx - 4.3, y: f + r, rot: -0.3 }],
      hat: { x: fx - 1.75, y: hatY, rot: 0.02 },
    };
  }
  const wallX = (world.W - 0.36) / 2, e = wallX - 0.45;
  return {
    fig: { x: fx, tilt: -0.04 },
    blocks: [{ x: -e, y: by, rot: 0.03 }, { x: -e + s + 0.03, y: by, rot: -0.04 }, { x: -e + (s + 0.03) / 2, y: by + s, rot: 0.05 }],
    coins: [],
    hat: { x: beside() ? fx - 1.75 : wallX - 0.84, y: hatY, rot: 0.02 },
  };
}

// ---- state --------------------------------------------------------------------------------------
let physics = null;
let fig = null;
let propEntities = []; // blocks + coins in the order [blocks..., coins...]
let hoverCursor = '';
const frameStats = { frames: 0, lastMs: 0, physMs: 0 };
const pointer = { x: 0, y: 0, seen: false, t: 0 };
let surpriseUntil = 0;
let seenImpact = -1;
const hatGlow = { cap: 0, bucket: 0 };
let running = false, rafId = 0, lastT = 0, acc = 0;
let visible = !document.hidden, inView = true;

function applyZ(group, x, y, angle) {
  group.position.set(x, y, 0);
  group.rotation.set(0, 0, angle);
}

function buildPhysicsWorld(fromPose = false) {
  if (fig) physics.removeAll();
  const L = fromPose ? settledLayout() : dropLayout();
  fig = physics.spawnFigure(L.fig.x, L.fig.y, { torso: bust.torso, head: bust.head, cap: bust.cap });
  physics.spawnHat('bucket', L.hat.x, L.hat.y, L.hat.rot, bust.bucket);
  propEntities = [];
  const k = ps();
  [...blockViz, ...coinViz].forEach((v) => v.scale.setScalar(k));
  coinViz.forEach((v, i) => { v.visible = i < L.coins.length; });
  L.blocks.forEach((p, i) => propEntities.push(physics.spawnBlock(p.x, p.y, BLOCK * k, fromPose ? p.rot : (i - 1) * 0.15, blockViz[i])));
  L.coins.forEach((p, i) => propEntities.push(physics.spawnCoin(p.x, p.y, COIN_R * k, COIN_T * k, fromPose ? p.rot : i * 0.8, coinViz[i])));
  physics.setKeepOut(keepOut, figureX());
  pickMap.clear();
  pickMap.set(bust.torso, fig.torso); pickMap.set(bust.head, fig.head); pickMap.set(bust.cap, fig.cap); pickMap.set(bust.bucket, fig.bucket);
  propEntities.forEach((e) => pickMap.set(e.visual, e));
  hintEl.textContent = HINT_DEFAULT;
}

const pickMap = new Map();
const HINT_DEFAULT = 'Grab me. Throw things. Swap my hat.';
const HINT_NOHAT = 'No hat on. Drop one on my head.';

// ---- static pose (prefers-reduced-motion) ---------------------------------------------------------
function placeStatic() {
  const L = staticLayout();
  const tilt = L.fig.tilt;
  const ty = world.floorY + D.baseR;
  applyZ(bust.torso, L.fig.x, ty, 0);
  const px = L.fig.x, py = ty + D.neckY; // neck pivot
  const hc = { x: px - Math.sin(tilt) * D.headOffset, y: py + Math.cos(tilt) * D.headOffset };
  applyZ(bust.head, hc.x, hc.y, tilt);
  const cc = Math.cos(tilt), ss = Math.sin(tilt);
  applyZ(bust.cap, hc.x + cc * D.capOff.x - ss * D.capOff.y, hc.y + ss * D.capOff.x + cc * D.capOff.y, tilt);
  [...blockViz, ...coinViz].forEach((v) => v.scale.setScalar(ps()));
  coinViz.forEach((v, i) => { v.visible = i < L.coins.length; });
  L.blocks.forEach((b, i) => applyZ(blockViz[i], b.x, b.y, b.rot));
  L.coins.forEach((c, i) => applyZ(coinViz[i], c.x, c.y, c.rot));
  applyZ(bust.bucket, L.hat.x, L.hat.y, L.hat.rot); // the second hat, lying on the floor
  // a composed, friendly pose: looking towards the headline, calm face
  const wide = beside();
  bust.animate(1, wide ? -0.75 : -0.2, wide ? 0.0 : 0.35, 1, 0, 0, 'cap', null);
  bust.animate(1, wide ? -0.75 : -0.2, wide ? 0.0 : 0.35, 1, 0, 0, 'cap', null);
  renderer.render(scene, camera);
  frameStats.frames++;
}

// ---- input --------------------------------------------------------------------------------------
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const hitPoint = new THREE.Vector3();

function setNdc(cx, cy) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
}
function toWorld(cx, cy) {
  setNdc(cx, cy);
  return ray.ray.intersectPlane(plane, hitPoint) ? { x: hitPoint.x, y: hitPoint.y } : null;
}
function pickAt(cx, cy) {
  setNdc(cx, cy);
  const roots = [...pickMap.keys()];
  const hits = ray.intersectObjects(roots, true);
  for (const h of hits) {
    const owner = h.object.userData.root;
    if (owner && pickMap.has(owner) && h.object.visible) return pickMap.get(owner);
  }
  return null;
}

let activeGrab = null; // { pointerId, entity }
let lastCapTap = 0;
let simClock = false; // tests: pointer timestamps follow simulation time instead of the wall clock
const stampOf = (e) => (simClock ? physics.steps * (1000 / 120) : e.timeStamp);

// Input. The canvas is in front of the hero text but lets everything through; grabs are decided here instead. A press that
// lands on a link or button is theirs (the figure never takes it, even when it is drawn over it); a press on a drawn part of
// the figure or a prop takes hold of it; a press on bare canvas is plain text and selects it as usual.
const CONTROLS = 'a, button, input, select, textarea, summary, [role="button"]';
const isControl = (t) => !!(t && t.closest && t.closest(CONTROLS));

// hover: the figure perks up (a real nudge to the head spring plus a livelier face) when the cursor is over it
let hoverFig = false, lastPerk = -1e9;
function setHover(v, e) {
  if (v === hoverFig) return;
  hoverFig = v;
  const now = performance.now();
  if (v && physics && !activeGrab && now - lastPerk > 1400) {
    lastPerk = now;
    const hx = viewportPoint(stage.project(physics.transform(fig.head).x, physics.transform(fig.head).y)).x;
    physics.perk(e && e.clientX < hx ? -1 : 1);
    perkCount++;
  }
}
let perkCount = 0;

function setCursor(c) { if (c !== hoverCursor) { hoverCursor = c; root.style.cursor = c; } }

function onDown(e) {
  if (!physics || reduced || activeGrab) return;
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  if (isControl(e.target)) return;
  const hit = pickAt(e.clientX, e.clientY);
  if (!hit) return;
  const w = toWorld(e.clientX, e.clientY);
  if (!w) return;
  if (hit.kind === 'hat' && hit.attached) {
    const now = performance.now();
    if (now - lastCapTap < 380) { // double click / double tap on the worn hat: take it off
      lastCapTap = 0;
      physics.detachHat(hit, { pop: true, dir: w.x >= physics.transform(fig.head).x ? 1 : -1 });
      e.preventDefault();
      return;
    }
    lastCapTap = now;
  }
  canvas.style.pointerEvents = 'auto'; // while holding, the canvas takes the pointer so nothing underneath reacts
  try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointers */ }
  activeGrab = { pointerId: e.pointerId, entity: physics.beginGrab(hit, w.x, w.y, stampOf(e)), type: e.pointerType };
  window.getSelection && window.getSelection().removeAllRanges();
  root.style.cursor = 'grabbing';
  e.preventDefault();
  wake();
}
function onHover(e) {
  if (activeGrab || !physics || reduced || e.pointerType !== 'mouse') return;
  if (isControl(e.target)) { setCursor(''); setHover(false); return; }
  const hit = pickAt(e.clientX, e.clientY);
  setCursor(hit ? 'grab' : '');
  setHover(!!hit && (hit.kind === 'torso' || hit.kind === 'head' || (hit.kind === 'hat' && hit.attached)), e);
}
const release = (e) => {
  if (activeGrab && (!e || e.pointerId === activeGrab.pointerId)) {
    physics.endGrab(e ? stampOf(e) : undefined);
    activeGrab = null;
    canvas.style.pointerEvents = 'none';
    root.style.cursor = hoverCursor;
    if (e) host.dataset.played = '1'; // the visitor has played: Hero.module.css shows the way to the avatar picker
  }
};
function onGrabMove(e) {
  if (!activeGrab || e.pointerId !== activeGrab.pointerId) return;
  if (e.pointerType === 'mouse' && e.buttons === 0) { release(e); return; } // button let go outside the window
  // coalesced events give the release velocity a proper sample rate even when frames are slow
  const evs = !simClock && e.getCoalescedEvents ? e.getCoalescedEvents() : [];
  for (const ce of evs.length ? evs : [e]) {
    const w = toWorld(ce.clientX, ce.clientY);
    if (w) physics.moveGrab(w.x, w.y, stampOf(ce));
  }
}
on(root, 'pointerdown', onDown);
on(root, 'pointermove', onHover);
on(root, 'pointerleave', () => { if (!activeGrab) { setHover(false); setCursor(''); } });
on(canvas, 'pointermove', onGrabMove);
on(root, 'pointermove', (e) => { if (e.target !== canvas) onGrabMove(e); }); // a grab that started without capture
on(canvas, 'pointerup', release);
on(canvas, 'pointercancel', release);
on(canvas, 'lostpointercapture', release);
on(root, 'pointerup', (e) => { if (e.target !== canvas) release(e); });
on(window, 'blur', () => release()); // never leave the figure hanging from a pointer that is gone
on(root, 'contextmenu', (e) => { if (activeGrab) e.preventDefault(); });
on(root, 'selectstart', (e) => { if (activeGrab) e.preventDefault(); });
on(root, 'dragstart', (e) => { if (activeGrab) e.preventDefault(); });
// Touch: scroll the page unless the finger landed on the figure or a prop (pointerdown has already decided).
on(root, 'touchstart', (e) => { if (activeGrab && activeGrab.type === 'touch') e.preventDefault(); }, { passive: false });
on(root, 'touchmove', (e) => { if (activeGrab && activeGrab.type === 'touch') e.preventDefault(); }, { passive: false });

on(window, 'pointermove', (e) => {
  pointer.x = e.clientX; pointer.y = e.clientY; pointer.seen = true; pointer.t = performance.now();
}, { passive: true });

on(resetBtn, 'click', () => { if (physics) { buildPhysicsWorld(); acc = 0; wake(); } });

// ---- loop ---------------------------------------------------------------------------------------
function updateVisuals(dt, now) {
  const torsoT = physics.transform(fig.torso), headT = physics.transform(fig.head);
  applyZ(bust.torso, torsoT.x, torsoT.y - D.baseR * bust.look.sq, torsoT.angle); // squash keeps the base on the floor
  applyZ(bust.head, headT.x, headT.y, headT.angle);
  for (const h of fig.hats) { const t = physics.transform(h); applyZ(h.visual, t.x, t.y, t.angle); }
  for (const e of propEntities) { const t = physics.transform(e); applyZ(e.visual, t.x, t.y, t.angle); }

  // gaze target: the pointer, or a slow idle wander if it has not been seen for a while
  let gx, gy;
  const hp = viewportPoint(stage.project(headT.x, headT.y)); // pointer coordinates are viewport pixels
  if (!pointer.seen) {
    gx = Math.sin(now * 0.0005) * 0.6; gy = Math.sin(now * 0.0007 + 1) * 0.25 + 0.1;
  } else {
    const R = Math.max(220, world.wpx * 0.22);
    gx = Math.max(-1, Math.min(1, (pointer.x - hp.x) / R));
    gy = Math.max(-1, Math.min(1, -(pointer.y - hp.y) / R));
  }
  const held = fig.torso.held;
  const calm = held ? 0 : Math.max(0, Math.min(1, 1.15 - fig.torso.speed / 1.4));
  if (!fig.worn && !hintEl.dataset.nohat) { hintEl.dataset.nohat = '1'; hintEl.textContent = HINT_NOHAT; }
  if (fig.worn && hintEl.dataset.nohat) { delete hintEl.dataset.nohat; hintEl.textContent = HINT_DEFAULT; }
  const surprise = held || fig.torso.speed > 5.5 || now < surpriseUntil ? 1 : 0;
  for (const h of fig.hats) { // a hat in the hand glows when it is close enough to click on
    const target = h.held && physics.hatSnapReady(h) ? 1 : 0;
    hatGlow[h.id] += (target - hatGlow[h.id]) * (1 - Math.exp(-dt * 14));
  }
  const li = physics.lastImpact;
  if (li && li.step !== seenImpact) { seenImpact = li.step; bust.impact(li.dv); }
  bust.animate(dt, gx, gy, calm, surprise, physics.transform(fig.head).y, fig.worn ? fig.worn.id : null, hatGlow, hoverFig && !held ? 1 : 0);
}

function frame(t) {
  rafId = 0;
  if (!running) return;
  rafId = requestAnimationFrame(frame);
  // A queued rAF can carry a timestamp from before wake() (especially in a background/software-GL tab).
  // Negative dt makes the gaze's exponential smoothing explode instead of converge.
  const dt = Math.max(0, Math.min((t - lastT) / 1000, 1 / 20));
  lastT = t;
  acc += dt;
  let n = 0;
  const p0 = performance.now();
  while (acc >= 1 / 120 && n < 6) { physics.step(); acc -= 1 / 120; n++; }
  frameStats.physMs += (performance.now() - p0 - frameStats.physMs) * 0.05;
  if (n === 6) acc = 0;
  physics.enforceBounds(figureX() + (Math.random() - 0.5) * 2);
  updateVisuals(dt, t);
  renderer.render(scene, camera);
  frameStats.frames++;
  frameStats.lastMs = dt * 1000;
}

function wake() {
  const should = !!physics && !compiling && !reduced && visible && inView && !simClock; // simClock = a test is stepping the sim by hand
  if (should && !running) { running = true; lastT = performance.now(); acc = 0; rafId = requestAnimationFrame(frame); }
  else if (!should && running) { running = false; if (rafId) cancelAnimationFrame(rafId); rafId = 0; }
}
on(document, 'visibilitychange', () => { visible = !document.hidden; if (!visible) release(); wake(); });
const io = new IntersectionObserver((entries) => { const en = entries[entries.length - 1]; inView = en.isIntersecting && en.intersectionRatio > 0; wake(); }, { threshold: [0, 0.01] });
io.observe(hero);
cleanups.push(() => io.disconnect());

function onResize() {
  world = stage.fit(hero.clientWidth, hero.clientHeight);
  computeKeepOut();
  if (reduced) { placeStatic(); return; }
  if (physics) {
    physics.setBounds(world.W, world.H, world.floorY);
    physics.setKeepOut(keepOut, figureX());
    physics.fitToBounds();
    if (!running && !compiling) { updateVisuals(0.016, performance.now()); renderer.render(scene, camera); }
  }
}
const ro = new ResizeObserver(() => onResize());
ro.observe(hero);
for (const el of root.querySelectorAll('[data-keepout]')) ro.observe(el); // the text reflows when fonts arrive
cleanups.push(() => ro.disconnect());

// ---- boot ---------------------------------------------------------------------------------------
async function boot() {
  computeKeepOut();
  if (reduced) {
    hero.dataset.mode = 'static';
    placeStatic();
  } else {
    const { Physics } = await import('./physics.js'); // WASM is only fetched when we will simulate
    if (destroyed) return;
    const p = await Physics.create({ ...DEFAULTS });
    if (destroyed) return;
    physics = p;
    physics.clock = () => (simClock ? physics.steps * (1000 / 120) : performance.now());
    physics.onCapKnock = (hat) => { surpriseUntil = performance.now() + 900; }; // startled when a hat is knocked or popped off
    physics.setBounds(world.W, world.H, world.floorY);
    buildPhysicsWorld(settled);
    updateVisuals(0.016, performance.now());
    compiling = renderer.compileAsync(scene, camera);
    await compiling;
    compiling = null;
    if (destroyed) return;
    updateVisuals(0.016, performance.now());
    renderer.render(scene, camera); // the first frame is on the canvas before the poster or the loading state goes away
    hero.dataset.mode = 'sim';
    if (new URLSearchParams(location.search).has('tune')) { // separate chunk, fetched only with ?tune
      import('./tune.js').then((m) => { if (!destroyed) cleanups.push(m.mountTune({ values: physics.p, defaults: DEFAULTS, onChange: (patch) => physics.setParams(patch) }) || (() => {})); });
    }
    updateVisuals(0.016, performance.now());
    wake();
  }
  if (debug) window.__figure = makeHook();
}

// A visible point on the hat, not its body origin (which may lie below the brim).
// The debug pointer driver uses an exposed edge if the centre is hidden behind the belly.
const _box = new THREE.Box3(), _c = new THREE.Vector3();
function hatPoint(id) {
  bust.hats[id].root.updateMatrixWorld(true);
  _box.setFromObject(bust.hats[id].root).getCenter(_c);
  const centre = viewportPoint(stage.project(_c.x, _c.y, _c.z));
  if (!physics || fig[id].attached) return centre;
  const exposed = (p) => !isControl(document.elementFromPoint(p.x, p.y)) && pickAt(p.x, p.y) === fig[id];
  if (exposed(centre)) return centre;
  const dx = (_box.max.x - _box.min.x) * world.ppu / 2;
  const dy = (_box.max.y - _box.min.y) * world.ppu / 2;
  for (const [sx, sy] of [[0.7, 0], [-0.7, 0], [0, -0.6], [0, 0.6], [0.7, -0.6], [-0.7, -0.6], [0.7, 0.6], [-0.7, 0.6]]) {
    const p = { x: centre.x + dx * sx, y: centre.y + dy * sy };
    if (exposed(p)) return p;
  }
  return centre;
}
// debug hook coordinates are viewport pixels (the canvas does not start at the top of the page)
function viewportPoint(q) { const r = canvas.getBoundingClientRect(); return { x: q.x + r.left, y: q.y + r.top }; }

function makeHook() {
  const deg = (r) => (r * 180) / Math.PI;
  const norm = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  return {
    get mode() { return reduced ? 'static' : 'sim'; },
    get running() { return running; },
    get simSteps() { return physics ? physics.steps : 0; },
    get frames() { return frameStats.frames; },
    get physMs() { return frameStats.physMs; },
    get params() { return physics ? { ...physics.p } : null; },
    get helperStats() { return physics ? { ...physics.stats } : null; },
    get perks() { return perkCount; },
    get hover() { return hoverFig; },
    setParams(patch) { if (physics) physics.setParams(patch); },
    hatInfo(id) { return physics ? physics.hatInfo(fig[id]) : null; },
    get lastRelease() { return physics ? physics.lastRelease : null; },
    useSimClock(on = true) { simClock = on; wake(); },
    reseatCap() { if (physics && !fig.worn) physics._attachHat(fig.cap, { initial: true }); }, // test aid: put the navy cap back on if bare
    wear(id) { if (physics) physics._attachHat(fig[id], { initial: true }); }, // test aid
    debugRemoveProps() {
      for (const e of propEntities) { physics.world.removeRigidBody(e.body); physics.entities.splice(physics.entities.indexOf(e), 1); e.visual.visible = false; }
      propEntities = [];
    },
    debugTilt(deg, lift = 1.5) { // test aid: drop the figure from a given tilt
      if (!physics) return;
      physics.placeFigure(world.W * 0.0 - 2.4 + (beside() ? 0 : 2.4), world.floorY + D.baseR + lift, (deg * Math.PI) / 180);
    },
    debugVel() {
      const f = physics.figure; const v = (e) => { const l = e.body.linvel(); return [+l.x.toFixed(2), +l.y.toFixed(2), +e.body.angvel().z.toFixed(2)]; };
      const p = (e) => { const t = e.body.translation(); return [+t.x.toFixed(2), +t.y.toFixed(2)]; };
      return { torso: v(f.torso), head: v(f.head), cap: v(f.cap), pos: { torso: p(f.torso), head: p(f.head), cap: p(f.cap) }, capAttached: f.cap.attached };
    },
    debugMass() {
      if (!physics) return null;
      const f = physics.figure;
      const info = (e) => { const lc = e.body.localCom(); return { m: +e.body.mass().toFixed(3), com: [+lc.x.toFixed(3), +lc.y.toFixed(3)], I: +e.body.principalInertia().z.toFixed(3) }; };
      return { torso: info(f.torso), head: info(f.head), cap: info(f.cap) };
    },
    get keepOut() { return keepOut.map((r) => ({ ...r })); },
    get returning() { return physics ? physics.returning : false; },
    get homeX() { return figureX(); },
    homeCovers(margin = 0) { return standingCovers(figureX(), margin); }, // would the figure standing at home cover the text?
    overlaps(margin = 0) { return physics ? physics.overlapsKeepOut(margin) : false; },
    placeAtScreen(cx, cy, tiltDeg = 0) { // test aid: hang the figure (belly centre) at a viewport point
      const w = toWorld(cx, cy);
      if (physics && w) physics.placeFigure(w.x, w.y, (tiltDeg * Math.PI) / 180);
    },
    snapshot() { renderer.render(scene, camera); return canvas.toDataURL('image/png'); }, // test aid: the canvas alone, no page behind it
    get look() { return { yaw: bust.look.yaw, pitch: bust.look.pitch, gx: bust.look.gx, gy: bust.look.gy }; },
    get world() { return { W: world.W, H: world.H, floorY: world.floorY }; },
    reset() { if (physics) { buildPhysicsWorld(); acc = 0; wake(); } },
    state() {
      if (!physics) {
        return { mode: 'static', worn: 'cap', torso: { x: bust.torso.position.x, y: bust.torso.position.y, tiltDeg: 0 }, bucket: { x: bust.bucket.position.x, y: bust.bucket.position.y }, world: this.world };
      }
      const t = physics.transform(fig.torso), h = physics.transform(fig.head), c = physics.transform(fig.cap), b = physics.transform(fig.bucket);
      return {
        mode: 'sim',
        torso: { x: t.x, y: t.y, tiltDeg: deg(norm(t.angle)), speed: fig.torso.speed, asleep: fig.torso.body.isSleeping() },
        head: { x: h.x, y: h.y, tiltDeg: deg(norm(h.angle)) },
        cap: { x: c.x, y: c.y, attached: fig.cap.attached },
        hats: { cap: { x: c.x, y: c.y, attached: fig.cap.attached, speed: fig.cap.speed }, bucket: { x: b.x, y: b.y, attached: fig.bucket.attached, speed: fig.bucket.speed } },
        worn: fig.worn ? fig.worn.id : null,
        wornCount: fig.hats.filter((h) => h.attached).length,
        props: propEntities.map((e) => ({ kind: e.kind, ...physics.transform(e), speed: e.speed })),
        bounds: { ...physics.bounds },
        extents: { torsoRadius: D.baseR },
        held: !!physics.grab,
        heldKind: physics.grab ? physics.grab.entity.kind : null,
        stats: { ...physics.stats },
      };
    },
    screen() {
      const p = (o) => viewportPoint(stage.project(o.x, o.y));
      if (!physics) return { torso: viewportPoint(stage.project(bust.torso.position.x, bust.torso.position.y)), head: viewportPoint(stage.project(bust.head.position.x, bust.head.position.y)), hats: { cap: hatPoint('cap'), bucket: hatPoint('bucket') } };
      const t = physics.transform(fig.torso), h = physics.transform(fig.head), c = physics.transform(fig.cap);
      return { torso: p(t), head: p(h), cap: p(c), hats: { cap: hatPoint('cap'), bucket: hatPoint('bucket') }, props: propEntities.map((e) => p(physics.transform(e))) };
    },
    // test aid: advance the simulation without waiting for wall-clock frames (software GL runs far below 60 fps)
    advance(seconds, noBounds = false, render = true) {
      if (!physics) return;
      for (let i = 0; i < Math.round(seconds * 120); i++) physics.step();
      if (!noBounds) physics.enforceBounds(figureX());
      updateVisuals(0.016, performance.now());
      if (render) renderer.render(scene, camera);
      else scene.updateMatrixWorld(true); // numeric pointer tests still ray-pick the current scene; snapshots render on demand
    },
    knockCap() { if (physics) physics.detachHat(fig.worn, { pop: true, dir: 1 }); },
  };
}

boot().catch((err) => { console.error('figure boot failed', err); hero.dataset.mode = 'static'; });

function destroy() {
  destroyed = true;
  running = false;
  if (rafId) cancelAnimationFrame(rafId);
  rafId = 0;
  for (const fn of cleanups.splice(0)) fn();
  if (debug && window.__figure) delete window.__figure;
  release();
  physics = null;
  // three polls the materials until they are compiled and throws if the renderer is gone by then
  const free = () => { renderer.dispose(); renderer.forceContextLoss(); };
  if (compiling) compiling.then(free, free); else free();
  canvas.remove();
  hero.dataset.mode = 'loading';
}

return { destroy };
}
