// Rapier world for the roly-poly bust and its props.
// Everything is simulated in the z = 0 plane (translation z locked, rotation about z only):
// the render is 3D, the contact model is 2.5D, which keeps the face pointed at the viewer.
import RAPIER from '@dimforge/rapier3d-compat';
import { D, torsoProfile, capOuterProfile, bucketOuterProfile, revolvePoints, HAT_LOW, HAT_HALF_WIDTH } from './dims.js';
import { DEFAULTS } from './params.js';

export const DT = 1 / 120;
const MAX_SPEED = 40, MAX_SPIN = 28;
const HAT_PROFILE = { cap: capOuterProfile, bucket: bucketOuterProfile };
// Worn, a hat adds the same 0.08 to the head as before (the neck feel is unchanged). Loose, it is heavier so the 16-mass belly
// cannot crush it through the floor when it rolls over it; launch impulses scale with the mass so a pop looks the same.
const WORN_MASS = 0.08, LOOSE_MASS = 0.3, MASS_K = LOOSE_MASS / WORN_MASS;

const ALL = 0xffff;
const G = { WORLD: 1, BODY: 2, HEAD: 4, CAP: 8, PROP: 16 };
// Loose hats collide with everything, including the belly (a swapped-out hat lands, rolls and gets bumped like any prop).
const LOOSE_FILTER = ALL;
const WORN_FILTER = ALL & ~G.HEAD & ~G.BODY; // a worn hat is part of the figure: it ignores head and torso
const grp = (mem, filter) => ((mem << 16) | filter) >>> 0;
const Z_AXIS = { x: 0, y: 0, z: 1 };
const QI = { x: 0, y: 0, z: 0, w: 1 };

const angleOf = (body) => {
  const q = body.rotation();
  return 2 * Math.atan2(q.z, q.w);
};
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const quatZ = (a) => ({ x: 0, y: 0, z: Math.sin(a / 2), w: Math.cos(a / 2) });

export class Physics {
  static async create(params) {
    await RAPIER.init();
    return new Physics(params);
  }

  constructor(params = {}) {
    this.R = RAPIER;
    this.p = { ...DEFAULTS, ...params };
    this.world = new RAPIER.World({ x: 0, y: this.p.gravity, z: 0 });
    this.world.timestep = DT;
    try { this.world.numSolverIterations = 8; } catch (e) { /* older builds */ }
    this.queue = new RAPIER.EventQueue(true);
    this.steps = 0;
    this.entities = [];
    this.byCollider = new Map();
    this.boundsBody = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    this.boundsColliders = [];
    this.bounds = { W: 10, H: 6, floorY: -2 };
    this.grab = null;
    this.figure = null;
    this.lean = 0;
    this.leanTries = 0;
    this.squeezeStreak = 0;
    this.lastSqueeze = -1e9;
    this.perch = 0;        // seconds the figure has sat tilted or lifted on something loose
    this.keepOut = [];     // world-space rectangles of the hero text: the figure may cross them but may not rest on them
    this.homeX = 0;        // the figure's own side
    this.cover = 0;        // seconds it has rested over the text
    this.returning = false;
    this.returnClock = 0;
    this.returnStable = 0;
    this.recovering = 0;
    this.recoveryDir = 0;
    this.obstructed = 0;
    this.balanceRecovery = 0;
    this.stats = { lean: 0, respawn: 0, respawned: {}, squeeze: 0, returns: 0 }; // how often each non-physical helper fired
    this.lastImpact = null;
    this.clock = () => this.steps * DT * 1000;
    this.onCapKnock = null;
    this.onCapAttach = null;
  }

  // ---- world bounds: floor + walls + ceiling follow the visible viewport -------------------------
  setBounds(W, H, floorY) {
    const { world, R } = this;
    for (const c of this.boundsColliders) world.removeCollider(c, false);
    this.boundsColliders = [];
    // the walls sit a hair inside the viewport so props at the wall aren't clipped by perspective
    W = W - 0.36;
    this.bounds = { W, H, floorY };
    const add = (hx, hy, cx, cy, vertical = true) => {
      const desc = R.ColliderDesc.cuboid(hx, hy, 2)
        .setTranslation(cx, cy, 0)
        .setFriction(vertical ? 0 : 0.9)         // frictionless walls: a ball wedged in a corner could not roll back up
        .setFrictionCombineRule(vertical ? R.CoefficientCombineRule.Min : R.CoefficientCombineRule.Average)
        .setRestitution(0.2)
        .setCollisionGroups(grp(G.WORLD, ALL));
      this.boundsColliders.push(world.createCollider(desc, this.boundsBody));
    };
    add(W / 2 + 4, 1.5, 0, floorY - 1.5, false);           // floor, top face at floorY
    add(1.5, H + 8, -W / 2 - 1.5, 0);                      // left wall (inner face at -W/2)
    add(1.5, H + 8, W / 2 + 1.5, 0);                       // right wall
    add(W / 2 + 4, 1.5, 0, H / 2 + 1.5);                   // ceiling at the top edge of the view
  }

  // ---- body helpers ---------------------------------------------------------------------------
  _dyn(x, y, rot = 0, { lin = 0.05, ang = 0.2, sleep = true } = {}) {
    const desc = this.R.RigidBodyDesc.dynamic()
      .setTranslation(x, y, 0)
      .setRotation(quatZ(rot))
      .enabledTranslations(true, true, false)
      .enabledRotations(false, false, true)
      .setLinearDamping(lin)
      .setAngularDamping(ang)
      .setCanSleep(sleep)
      .setCcdEnabled(true);
    return this.world.createRigidBody(desc);
  }

  _entity(kind, body, extra = {}) {
    const e = { kind, body, radius: 1, speed: 0, ...extra };
    this.entities.push(e);
    return e;
  }

  _collider(entity, desc) {
    const c = this.world.createCollider(desc, entity.body);
    this.byCollider.set(c.handle, entity);
    return c;
  }

  // ---- the figure: torso(base) + head + cap ---------------------------------------------------
  spawnFigure(x, y, visuals) {
    const { R } = this;
    const torsoBody = this._dyn(x, y, 0, { lin: 0.06, ang: 0.5, sleep: false } /* sleeping would freeze a slow, still-tilted wobble */);
    const torso = this._entity('torso', torsoBody, { radius: 1.5, visual: visuals.torso });

    // belly: rounded, rolling surface
    const p = this.p;
    torso.cols = [];
    torso.ball = this._collider(torso, R.ColliderDesc.ball(D.baseR).setMass(0.15).setFriction(p.ballFriction).setFrictionCombineRule(R.CoefficientCombineRule.Min).setRestitution(p.restitution)
      .setCollisionGroups(grp(G.BODY, ALL & ~G.HEAD)));
    torso.cols.push(torso.ball);
    // shoulders: hull of the torso profile above the belly equator
    const pts = [];
    for (const [r, h] of torsoProfile()) {
      if (h < 0.1) continue;
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        pts.push(r * Math.cos(a) * 0.94, h, r * Math.sin(a) * 0.9);
      }
    }
    torso.cols.push(this._collider(torso, R.ColliderDesc.convexHull(new Float32Array(pts)).setMass(0.3).setFriction(0.5).setRestitution(0.2)
      .setCollisionGroups(grp(G.BODY, ALL & ~G.HEAD))));
    // the lead weight that makes it self-righting: heavy, low, inside the belly
    torso.weight = this._collider(torso, R.ColliderDesc.ball(D.weightR).setTranslation(0, -p.comHeight, 0).setMass(p.baseMass)
      .setCollisionGroups(grp(G.BODY, ALL & ~G.HEAD)));

    const hx = x, hy = y + D.neckY + D.headOffset;
    const headBody = this._dyn(hx, hy, 0, { lin: 0.05, ang: 0.15, sleep: false });
    const head = this._entity('head', headBody, { radius: 0.8, visual: visuals.head });
    this._collider(head, R.ColliderDesc.ball(D.headR).setMass(0.35).setFriction(0.5).setRestitution(0.3)
      .setCollisionGroups(grp(G.HEAD, ALL & ~G.BODY)));

    // springy neck: a spring joint pins the head to the neck (rest length 0, so it can also compress and bob),
    // plus a torsional spring + end stops applied as torques in step() (see _neckSpring).
    // (A rigid revolute hinge here made the whole figure overdamped: it would not rock or right itself.)
    const cap = this._makeHat('cap', hx + D.capOff.x, hy + D.capOff.y, visuals.cap);
    const fig = { torso, head, cap, hats: [cap], worn: null, hatJoint: null, neck: null };
    this.figure = fig;
    this._makeNeck();
    this._attachHat(cap, { initial: true });
    return fig;
  }

  _makeNeck() {
    const { R } = this;
    const { torso, head } = this.figure;
    if (this.figure.neck) this.world.removeImpulseJoint(this.figure.neck, true);
    const neck = this.world.createImpulseJoint(
      R.JointData.spring(0, this.p.neckStiff, this.p.neckDamp, { x: 0, y: D.neckY, z: 0 }, { x: 0, y: -D.headOffset, z: 0 }),
      torso.body, head.body, true);
    neck.setContactsEnabled(false);
    this.figure.neck = neck;
  }

  // A hat is a light body with a convex-hull collider revolved from its profile. Worn: fixed to the head (joint).
  // Loose: an ordinary prop. Exactly one hat is worn at a time.
  _makeHat(id, x, y, visual) {
    const { R } = this;
    const body = this._dyn(x, y, 0, { lin: 0.05, ang: 0.3, sleep: false });
    const hat = this._entity('hat', body, { id, radius: HAT_HALF_WIDTH[id] + 0.1, visual, attached: false, autoSeat: true, handback: false, ghost: 0, ghostBody: 0, noSnap: 0, filter: LOOSE_FILTER });
    hat.collider = this._collider(hat, R.ColliderDesc.convexHull(new Float32Array(revolvePoints(HAT_PROFILE[id]()))).setMass(LOOSE_MASS)
      .setFriction(0.45).setRestitution(0.3)
      .setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS)
      .setContactForceEventThreshold(500)
      .setCollisionGroups(grp(G.CAP, LOOSE_FILTER)));
    hat.filter = LOOSE_FILTER;
    return hat;
  }

  // The second hat, lying loose (e.g. on the floor among the props).
  spawnHat(id, x, y, rot, visual) {
    const hat = this._makeHat(id, x, y, visual);
    hat.body.setRotation(quatZ(rot), true);
    this.figure.hats.push(hat);
    this.figure[id] = hat;
    return hat;
  }

  _seatOf(hat) {
    const { head } = this.figure;
    const ha = angleOf(head.body), hp = head.body.translation();
    const c = Math.cos(ha), s = Math.sin(ha);
    return { x: hp.x + c * D.capOff.x - s * D.capOff.y, y: hp.y + s * D.capOff.x + c * D.capOff.y, a: ha };
  }

  // Put `hat` on the head. If a second hat is worn it comes off and drops (a swap).
  _attachHat(hat, { initial = false } = {}) {
    const { R, world } = this;
    const fig = this.figure;
    if (hat.attached) return;
    if (this.grab && this.grab.entity === hat) this.cancelGrab(); // it is part of the figure now, so the hand lets go
    if (fig.worn && fig.worn !== hat) {
      const seatX = this._seatOf(hat).x, from = hat.body.translation().x;
      // the old hat is handed back on the side the new one came from
      this.detachHat(fig.worn, { pop: false, swap: true, dir: Math.sign(from - seatX) || (seatX > 0 ? -1 : 1) });
    }
    const t = this._seatOf(hat);
    hat.body.setTranslation({ x: t.x, y: t.y, z: 0 }, true);
    hat.body.setRotation(quatZ(t.a), true);
    hat.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    hat.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    const joint = world.createImpulseJoint(
      R.JointData.fixed({ x: D.capOff.x, y: D.capOff.y, z: 0 }, QI, { x: 0, y: 0, z: 0 }, QI),
      fig.head.body, hat.body, true);
    joint.setContactsEnabled(false);
    fig.hatJoint = joint;
    fig.worn = hat;
    hat.attached = true;
    hat.autoSeat = true;
    hat.handback = false;
    hat.ghost = 0; hat.ghostBody = 0; hat.noSnap = 0; hat.dwell = 0;
    hat.collider.setMass(WORN_MASS);
    this._hatFilter(hat);
    if (!initial && this.onHatSeat) this.onHatSeat(hat);
  }

  // Take the worn hat off: knocked off / popped (pop), or handed back in a swap.
  detachHat(hat = this.figure.worn, { pop = true, swap = false, dir = 1 } = {}) {
    const fig = this.figure;
    if (!hat || !hat.attached) return;
    this.world.removeImpulseJoint(fig.hatJoint, true);
    fig.hatJoint = null;
    fig.worn = null;
    hat.attached = false;
    // A handed-back hat stays handed back, even if a second prop bounces it towards the head.
    // Picking it up re-arms seating. A knocked-off hat may still land back on naturally.
    hat.autoSeat = !swap;
    hat.handback = swap;
    // seconds the hat ignores the head (and the torso) so it can leave without a collision kick, then falls like any prop
    hat.ghost = swap ? 0.7 : 0.45;
    hat.ghostBody = swap ? 0.8 : 0.6;
    hat.noSnap = swap ? 1.6 : 0.45; // and may not re-seat itself straight away
    hat.collider.setMass(LOOSE_MASS);
    this._hatFilter(hat);
    if (swap) { // handed back sideways with a little hop, clear of the shoulders
      hat.body.applyImpulse({ x: dir * 0.32 * MASS_K, y: 0.3 * MASS_K, z: 0 }, true);
      hat.body.applyTorqueImpulse({ x: 0, y: 0, z: -dir * 0.03 * MASS_K }, true);
    } else if (pop) {
      hat.body.applyImpulse({ x: dir * 0.22 * MASS_K, y: 0.55 * MASS_K, z: 0 }, true);
      hat.body.applyTorqueImpulse({ x: 0, y: 0, z: -dir * 0.06 * MASS_K }, true);
    }
    if (!swap && this.onCapKnock) this.onCapKnock(hat);
  }

  // A loose hat ignores the head while it is in the hand (so a hat jammed between head and shoulder can be pulled out) or has just
  // come off, and ignores the torso just after coming off; otherwise it collides with everything.
  _hatFilter(hat) {
    let f = LOOSE_FILTER;
    if (hat.attached) f = WORN_FILTER;
    else {
      if (hat.ghost > 0 || hat.held) f &= ~G.HEAD;
      if (hat.ghostBody > 0) f &= ~G.BODY;
      // a hat in the hand does not shove the worn one (and with it the whole figure), and one that has just come off passes
      // through the hat that took its place
      if (hat.held || hat.ghost > 0 || hat.ghostBody > 0 || hat.handback) f &= ~G.CAP;
    }
    if (f !== hat.filter) { hat.filter = f; hat.collider.setCollisionGroups(grp(G.CAP, f)); }
  }

  // Is a loose hat close enough to the head to seat? It cannot overlap the head (they collide), so a hat dropped
  // on top rests on the skull, a fraction above the seat: that counts. `tight` (hat still in the hand) is a bit stricter.
  _hatNearSeat(hat, tight = false) {
    const { head } = this.figure;
    const ha = angleOf(head.body), hp = head.body.translation();
    const c = Math.cos(ha), s = Math.sin(ha);
    const cp = hat.body.translation();
    const dx = cp.x - hp.x, dy = cp.y - hp.y;
    const lx = dx * c + dy * s, ly = -dx * s + dy * c; // hat position in head space
    return tight ? Math.abs(lx) < 0.75 && ly > -0.3 && ly < 1.5 : Math.abs(lx) < 0.95 && ly > -0.4 && ly < 2.3; // wide: also a hat lying upside down on top of the worn one
  }

  // where a hat is in head space and what is stopping it from seating (debug / tests)
  hatInfo(hat) {
    const { head } = this.figure;
    const ha = angleOf(head.body), hp = head.body.translation(), cp = hat.body.translation();
    const dx = cp.x - hp.x, dy = cp.y - hp.y, c = Math.cos(ha), s = Math.sin(ha);
    return { lx: +(dx * c + dy * s).toFixed(2), ly: +(-dx * s + dy * c).toFixed(2), near: this._hatNearSeat(hat), tight: this._hatNearSeat(hat, true), ghost: +hat.ghost.toFixed(2), noSnap: +hat.noSnap.toFixed(2), held: !!hat.held, speed: +hat.speed.toFixed(2) };
  }

  hatSnapReady(hat) { return !!hat && !hat.attached && this._hatNearSeat(hat, true); }

  // let go without a throw (used when a held hat seats itself)
  cancelGrab() {
    const g = this.grab;
    if (!g) return;
    g.body.setAngularDamping(g.angDamp);
    g.entity.held = false;
    this.grab = null;
  }

  // ---- props ----------------------------------------------------------------------------------
  spawnBlock(x, y, size, rot, visual) {
    const { R } = this;
    const body = this._dyn(x, y, rot, { lin: 0.04, ang: 0.25 });
    const e = this._entity('block', body, { radius: size * 0.75, visual, size, ghostBody: 0 });
    const br = size * 0.1, h = size / 2;
    e.collider = this._collider(e, R.ColliderDesc.roundCuboid(h - br, h - br, h - br, br).setMass(this.p.blockMass)
      .setFriction(this.p.propFriction).setRestitution(this.p.propRestitution).setCollisionGroups(grp(G.PROP, ALL)));
    return e;
  }

  spawnCoin(x, y, radius, thick, rot, visual) {
    const { R } = this;
    const body = this._dyn(x, y, rot, { lin: 0.03, ang: 0.08 });
    const e = this._entity('coin', body, { radius: radius * 1.05, visual, ghostBody: 0 });
    const br = thick * 0.28;
    e.collider = this._collider(e, R.ColliderDesc.roundCylinder(thick / 2 - br, radius - br, br)
      .setRotation({ x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 }) // cylinder axis y -> z
      .setMass(this.p.coinMass).setFriction(this.p.propFriction * 0.7).setRestitution(this.p.propRestitution + 0.15).setCollisionGroups(grp(G.PROP, ALL)));
    return e;
  }

  // ---- dragging: a damped spring from the pointer to the exact point that was grabbed ---------------
  // The pull acts on that point (not the centre of mass), so the body hangs and swings from it. The spring is
  // mass-normalised with the effective mass at the grabbed point, tracks the pointer velocity (no steady lag), and
  // the hand carries `grabCarry` of the weight, so the figure hangs level instead of sagging like a rubber band.
  pick(entity) {
    // anything on the figure (head, a worn hat) grabs the torso: the head follows via the neck spring
    if (entity.kind === 'head' || (entity.kind === 'hat' && entity.attached)) return this.figure.torso;
    return entity;
  }

  // Clock for pointer timestamps. Defaults to simulation time (deterministic in tests); the page swaps in performance.now().
  now() { return this.clock(); }

  beginGrab(entity, wx, wy, t = this.now()) {
    const e = this.pick(entity);
    if (e.kind === 'hat' && !e.attached) { e.autoSeat = true; e.handback = false; }
    const b = e.body;
    const p = b.translation();
    const a = angleOf(b);
    const dx = wx - p.x, dy = wy - p.y;
    const c = Math.cos(-a), s = Math.sin(-a);
    this.grab = {
      entity: e, body: b, tx: wx, ty: wy,
      lx: dx * c - dy * s, ly: dx * s + dy * c,
      angDamp: b.angularDamping(),
      samples: [{ t, x: wx, y: wy }],
      vx: 0, vy: 0,
    };
    b.setAngularDamping(this.p.grabSwing);
    b.wakeUp();
    e.held = true;
    return e;
  }

  moveGrab(wx, wy, t = this.now()) {
    const g = this.grab;
    if (!g) return;
    const { W, H, floorY } = this.bounds;
    g.tx = Math.max(-W / 2 + 0.2, Math.min(W / 2 - 0.2, wx));
    g.ty = Math.max(floorY + 0.2, Math.min(H / 2 - 0.2, wy));
    g.samples.push({ t, x: g.tx, y: g.ty });
    while (g.samples.length > 2 && t - g.samples[0].t > 260) g.samples.shift();
  }

  // Pointer velocity (units/s) over the last `windowMs` ms. A pointer that stopped before `now` counts as stopped.
  _pointerVelocity(g, now, windowMs) {
    const s = g.samples, last = s[s.length - 1];
    if (s.length < 2 || now - last.t > windowMs) return { x: 0, y: 0 };
    let first = s[0];
    for (let i = s.length - 1; i >= 0; i--) { if (last.t - s[i].t >= windowMs) { first = s[i]; break; } first = s[i]; }
    const dt = Math.max(last.t - first.t, 24) / 1000;
    let vx = (last.x - first.x) / dt, vy = (last.y - first.y) / dt;
    const fade = Math.max(0, 1 - Math.max(0, now - last.t - windowMs * 0.4) / (windowMs * 0.6)); // stale tail fades out
    return { x: vx * fade, y: vy * fade };
  }

  endGrab(t = this.now()) {
    const g = this.grab;
    if (!g) return;
    const b = g.body;
    b.setAngularDamping(g.angDamp);
    g.entity.held = false;
    // Release: the grabbed point leaves at the pointer's velocity from the last ~90 ms (a flick throws, a slow release drops).
    const pv = this._pointerVelocity(g, t, this.p.throwWindow);
    if (g.entity.kind === 'hat' && !g.entity.attached && g.entity.noSnap <= 0 &&
        Math.hypot(pv.x, pv.y) < 4 && this._hatNearSeat(g.entity)) {
      // Commit a deliberate slow drop before the next contact solve. Otherwise an
      // inverted brim can kick off the worn hat before the auto-seat rule runs.
      this._attachHat(g.entity);
      this.lastRelease = { pointer: pv, speed: 0, samples: g.samples.length, seated: true };
      return;
    }
    let tx = pv.x * this.p.throwScale, ty = pv.y * this.p.throwScale;
    const tsp = Math.hypot(tx, ty);
    if (tsp > this.p.throwCap) { tx *= this.p.throwCap / tsp; ty *= this.p.throwCap / tsp; }
    const pos = b.translation(), a = angleOf(b), c = Math.cos(a), s = Math.sin(a);
    const com = b.worldCom();
    const ax = pos.x + g.lx * c - g.ly * s, ay = pos.y + g.lx * s + g.ly * c;
    const w = Math.max(-14, Math.min(14, b.angvel().z));
    // COM velocity so that the grabbed point moves at (tx,ty) while the body keeps its swing (angular velocity)
    const vx = tx + w * (ay - com.y), vy = ty - w * (ax - com.x);
    const sp = Math.hypot(vx, vy), MAX = this.p.throwCap + 6;
    const k = sp > MAX ? MAX / sp : 1;
    b.setLinvel({ x: vx * k, y: vy * k, z: 0 }, true);
    b.setAngvel({ x: 0, y: 0, z: w }, true);
    this.lastRelease = { pointer: pv, speed: Math.hypot(vx * k, vy * k), samples: g.samples.length };
    this.grab = null;
  }

  _applyGrab() {
    const g = this.grab, P = this.p;
    const b = g.body;
    const pos = b.translation();
    const a = angleOf(b);
    const c = Math.cos(a), s = Math.sin(a);
    const ax = pos.x + g.lx * c - g.ly * s;
    const ay = pos.y + g.lx * s + g.ly * c;
    const com = b.worldCom();
    const rx = ax - com.x, ry = ay - com.y;
    const lv = b.linvel();
    const w = b.angvel().z;
    const vx = lv.x - w * ry, vy = lv.y + w * rx;
    // follow the pointer's own velocity, smoothed, so a steady drag has no steady lag
    const pv = this._pointerVelocity(g, this.now(), 60);
    g.vx += (pv.x - g.vx) * 0.25; g.vy += (pv.y - g.vy) * 0.25;
    const fs = Math.hypot(g.vx, g.vy), FMAX = 30;
    const fx = fs > FMAX ? g.vx * FMAX / fs : g.vx, fy = fs > FMAX ? g.vy * FMAX / fs : g.vy;
    // spring with a capped reach, so a pointer that jumps far (or returns from outside the canvas) accelerates the
    // figure at a bounded rate instead of teleporting it
    let ex = g.tx - ax, ey = g.ty - ay;
    const el = Math.hypot(ex, ey), EMAX = 2.4;
    if (el > EMAX) { ex *= EMAX / el; ey *= EMAX / el; }
    // swing damping while held (Rapier's own angular damping is too weak to matter at these speeds)
    b.setAngvel({ x: 0, y: 0, z: w * Math.exp(-DT * P.grabSwing * 2.5) }, true);
    const W0 = P.grabFreq, Z = P.grabDamp;
    let axl = W0 * W0 * ex + 2 * Z * W0 * (fx - vx);
    let ayl = W0 * W0 * ey + 2 * Z * W0 * (fy - vy);
    const am = Math.hypot(axl, ayl);
    if (am > P.grabMaxAccel) { axl *= P.grabMaxAccel / am; ayl *= P.grabMaxAccel / am; }
    // effective mass at the grabbed point along the pull direction: the pull is sized for it, so the point accelerates
    // at the commanded rate whether the lever is across or along the pull (explicit integration stays stable)
    const m = b.mass();
    const I = b.principalInertia().z || 1;
    const al = Math.hypot(axl, ayl) || 1;
    const cross = (rx * ayl - ry * axl) / al;
    const meff = 1 / (1 / m + (cross * cross) / I);
    const gy = -this.world.gravity.y * m * P.grabCarry; // the hand's share of the weight, held at the grabbed point
    const gr = P.grabGrip;
    // `grabGrip` of the pull acts at the grabbed point (swings like a pendulum from it); the rest acts at the centre of
    // mass (translates the body without torquing it), like a grip that steadies the toy while it is carried
    b.applyImpulseAtPoint({ x: axl * meff * gr * DT, y: (ayl * meff * gr + gy) * DT, z: 0 }, { x: ax, y: ay, z: 0 }, true);
    if (gr < 1) b.applyImpulse({ x: axl * m * (1 - gr) * DT, y: ayl * m * (1 - gr) * DT, z: 0 }, true);
  }

  // ---- stepping -------------------------------------------------------------------------------
  step() {
    if (this.grab) this._applyGrab();
    if (this.figure) this._neckSpring();
    const vy0 = this.figure ? this.figure.torso.body.linvel().y : 0;
    this.world.step(this.queue);
    this.steps++;
    this.queue.drainContactForceEvents((ev) => {
      for (const h of [ev.collider1(), ev.collider2()]) {
        const e = this.byCollider.get(h);
        if (e && e.kind === 'hat' && e.attached) {
          const lv = this.figure.head.body.linvel();
          this.detachHat(e, { pop: true, dir: lv.x >= 0 ? -1 : 1 });
        }
      }
    });
    for (const e of this.entities) {
      const v = e.body.linvel();
      let sp = Math.hypot(v.x, v.y);
      if (sp > MAX_SPEED) { // safety net against solver spikes
        e.body.setLinvel({ x: (v.x / sp) * MAX_SPEED, y: (v.y / sp) * MAX_SPEED, z: 0 }, true);
        sp = MAX_SPEED;
      }
      const w = e.body.angvel().z;
      if (Math.abs(w) > MAX_SPIN) e.body.setAngvel({ x: 0, y: 0, z: Math.sign(w) * MAX_SPIN }, true);
      e.speed = sp;
    }
    if (this.figure) {
      this._figureRules();
      const vy1 = this.figure.torso.body.linvel().y;
      if (vy0 < -2.5 && vy1 > vy0 + 1.2 && !this.figure.torso.held) this.lastImpact = { dv: vy1 - vy0, step: this.steps };
    }
  }

  // Torsional spring-damper between torso and head (bobble-head neck) with progressive end stops.
  _neckSpring() {
    const { torso, head } = this.figure;
    const rel = wrap(angleOf(head.body) - angleOf(torso.body));
    const w = head.body.angvel().z - torso.body.angvel().z;
    const K = this.p.headSpring, C = this.p.headDamp, LIM = 0.85, KSTOP = 120, CSTOP = 2.2;
    let tau = -K * rel - C * w;
    // soft end stops (stiffer values go unstable at 120 Hz against the head's small inertia)
    if (rel > LIM) tau -= KSTOP * (rel - LIM) + (w > 0 ? CSTOP * w : 0);
    else if (rel < -LIM) tau -= KSTOP * (rel + LIM) + (w < 0 ? CSTOP * w : 0);
    const J = tau * DT;
    head.body.applyTorqueImpulse({ x: 0, y: 0, z: J }, true);
    torso.body.applyTorqueImpulse({ x: 0, y: 0, z: -J }, true);
  }

  // ---- live parameter changes (the ?tune panel) ------------------------------------------------
  setParams(patch) {
    const old = { ...this.p };
    const P = Object.assign(this.p, patch); // in place: the tuning panel holds a reference
    P.comHeight = Math.min(P.comHeight, D.baseR - D.weightR - 0.01); // the weight must stay inside the belly
    this.world.gravity = { x: 0, y: P.gravity, z: 0 };
    const f = this.figure;
    if (f) {
      f.torso.weight.setMass(P.baseMass);
      f.torso.weight.setTranslationWrtParent({ x: 0, y: -P.comHeight, z: 0 });
      f.torso.ball.setRestitution(P.restitution);
      f.torso.ball.setFriction(P.ballFriction);
      if (P.neckStiff !== old.neckStiff || P.neckDamp !== old.neckDamp) this._makeNeck();
    }
    for (const e of this.entities) {
      if (e.kind === 'block') { e.collider.setMass(P.blockMass); e.collider.setFriction(P.propFriction); e.collider.setRestitution(P.propRestitution); }
      if (e.kind === 'coin') { e.collider.setMass(P.coinMass); e.collider.setFriction(P.propFriction * 0.7); e.collider.setRestitution(P.propRestitution + 0.15); }
    }
  }

  // Hover reaction: a small, real nudge to the head so it perks up and bobs on its spring.
  perk(dir = 1) {
    if (!this.figure) return;
    const s = this.p.hoverPerk;
    this.figure.head.body.applyImpulse({ x: dir * 0.05 * s, y: 0.16 * s, z: 0 }, true);
    this.figure.head.body.applyTorqueImpulse({ x: 0, y: 0, z: -dir * 0.035 * s }, true);
  }

  _figureRules() {
    const { torso } = this.figure;
    // On the floor the rocking is damped hard so it wobbles a couple of times and stands; in the air it stays loose.
    const grounded = torso.body.translation().y - D.baseR - this.bounds.floorY < 0.06;
    if (!torso.held && grounded) {
      const w = torso.body.angvel().z;
      torso.body.setAngvel({ x: 0, y: 0, z: w * Math.exp(-DT * this.p.rockDamp) }, true);
      if (Math.abs(wrap(angleOf(torso.body))) < 0.6) { // rolling to and fro is part of the rocking: damp it too
        const v = torso.body.linvel();
        const k = Math.exp(-DT * this.p.rockDamp * 0.5);
        torso.body.setLinvel({ x: v.x * k, y: v.y, z: 0 }, true);
      }
    }
    // First recovery stage: if it comes to rest leaning on a block, coin, cap or the wall (friction can hold
    // it a few degrees off), after a second it gets a small wobble kick towards upright, like a tap on a toy.
    const tilt = Math.abs(wrap(angleOf(torso.body)));
    const still = !torso.held && tilt > 0.045 && torso.speed < 0.12 && Math.abs(torso.body.angvel().z) < 0.35;
    this.lean = still && this.p.rescue ? this.lean + DT : Math.max(0, this.lean - 2 * DT); // jitter on a perch must not reset the timer
    if (tilt < 0.03) this.leanTries = 0;
    if (this.lean > 1.0) {
      this.lean = 0; this.stats.lean++; this.leanTries++;
      const I = torso.body.principalInertia().z, sgn = -Math.sign(wrap(angleOf(torso.body)));
      torso.body.applyTorqueImpulse({ x: 0, y: 0, z: sgn * I * 3 * this.leanTries }, true);
      // still perched after two kicks (e.g. balanced on a block or the cap): a small hop towards open floor as well
      if (this.leanTries >= 3) {
        const m = torso.body.mass(), dir = -Math.sign(torso.body.translation().x) || 1;
        const f = Math.min(this.leanTries - 2, 4); // each further failed try hops a little harder and further
        torso.body.applyImpulse({ x: dir * m * 0.5 * f, y: m * (2 + f), z: 0 }, true);
      }
    }
    // Sitting tilted or lifted on something loose (a hat under the belly, a block on a shoulder) that the wobble kicks could not
    // shift: the loose thing is squeezed out from under the weight, like a bar of soap, and the figure settles onto the floor.
    // A slow, persistent obstruction is handled before a spin kick can wedge it further.
    const lifted = torso.body.translation().y - D.baseR - this.bounds.floorY > this.p.perchClearance; // a flattened hat can support it only 0.06 above the floor
    const calm = !torso.held && torso.speed < 0.12 && Math.abs(torso.body.angvel().z) < 0.35;
    const obstructed = !torso.held && this.p.rescue && (lifted || tilt > 0.052) &&
      torso.speed < 0.35 && Math.abs(torso.body.angvel().z) < 0.8;
    this.obstructed = obstructed ? this.obstructed + DT : Math.max(0, this.obstructed - DT);
    if (this.obstructed > this.p.perchTime * 0.45) {
      if (this._squeezeOut()) this.obstructed = 0;
    }
    // A wall can support the shoulder indefinitely even with zero friction. A sustained, inward
    // nudge breaks that contact; unlike repeated spin kicks it cannot wedge the head harder.
    let wallDir = 0;
    for (const part of [torso, this.figure.head]) {
      for (let i = 0; i < part.body.numColliders(); i++) this.world.contactPairsWith(part.body.collider(i), (c) => {
        if (c.handle === this.boundsColliders[1]?.handle) wallDir = 1;
        if (c.handle === this.boundsColliders[2]?.handle) wallDir = -1;
      });
    }
    if (this.p.rescue && !torso.held && wallDir && tilt > 0.08 && this.lean > 0.5) {
      this.recovering = 1.2; this.recoveryDir = wallDir;
    }
    if (this.recovering > 0 && !torso.held) {
      this.recovering -= DT;
      const b = torso.body, m = b.mass(), v = b.linvel();
      b.applyImpulse({ x: (this.recoveryDir * 2 - v.x) * m * DT * 8, y: 0, z: 0 }, true);
      this._balance(0);
    }
    if (this.balanceRecovery > 0 && !torso.held) { this.balanceRecovery -= DT; this._balance(0); }
    this.perch = calm && lifted && this.p.rescue ? this.perch + DT : Math.max(0, this.perch - 2 * DT);
    if ((this.leanTries >= 1 && calm && this.lean > 0.5) || this.perch > this.p.perchTime * (this.steps - this.lastSqueeze < 120 * 8 ? 0.6 : 1)) {
      this.perch = 0;
      if (this._squeezeOut()) { this.leanTries = 0; this.lean = 0; }
    }
    for (const e of this.entities) { // squeezed props pass the figure for a moment, then collide again
      if (e.kind !== 'block' && e.kind !== 'coin') continue;
      if (e.ghostBody > 0) {
        e.ghostBody -= DT;
        if (e.ghostBody <= 0 && this._stillInsideFigure(e)) e.ghostBody = 0.1;
        if (e.ghostBody <= 0) e.collider.setCollisionGroups(grp(G.PROP, ALL));
      }
    }
    this._returnRule(grounded);
    // loose hats: timers, re-collision with the head, and seating when released (or hovered long enough) near the head
    for (const hat of this.figure.hats) {
      if (hat.attached) continue;
      if (hat.ghost > 0) hat.ghost -= DT;
      if (hat.noSnap > 0) hat.noSnap -= DT;
      if (hat.ghostBody > 0) {
        hat.ghostBody -= DT;
        if (hat.ghostBody <= 0 && this._stillInsideFigure(hat)) {
          hat.ghostBody = 0.1; hat.ghost = Math.max(hat.ghost, 0.1);
        }
      }
      // A hand-back finishes on the floor, not in the middle of a wall bounce.
      // The old hat still hits the body/props; it cannot unseat the fresh choice
      // until it has landed and calmed (or the visitor deliberately picks it up).
      if (hat.handback && !hat.held && hat.speed < 0.15 && Math.abs(hat.body.angvel().z) < 0.35) {
        let onFloor = false;
        this.world.contactPairsWith(hat.collider, (c) => { if (c.handle === this.boundsColliders[0]?.handle) onFloor = true; });
        const contact = this.figure.worn?.collider.contactCollider(hat.collider, 0.02);
        if (onFloor && (!contact || contact.distance >= 0.02)) hat.handback = false;
      }
      this._hatFilter(hat);
      if (hat.held) {
        // still in the hand: seat once it has hovered over the head for a moment
        if (hat.noSnap <= 0 && this._hatNearSeat(hat, true)) {
          this.grab.dwell = (this.grab.dwell || 0) + DT;
          if (this.grab.dwell > 0.12) { this._attachHat(hat); break; }
        } else if (this.grab) this.grab.dwell = 0;
      } else if (hat.autoSeat && hat.ghost <= 0 && hat.noSnap <= 0 && hat.speed < 4 && this._hatNearSeat(hat)) {
        this._attachHat(hat); break;
      }
    }
  }

  // Push everything loose that touches the figure out from under it (sideways, a little up), ignoring the figure for a moment.
  _squeezeOut() {
    const { torso } = this.figure;
    const tx = torso.body.translation().x;
    const seen = new Set();
    const head = this.figure.head.body;
    const cols = [...torso.cols, ...Array.from({ length: head.numColliders() }, (_, i) => head.collider(i))];
    for (const col of cols) {
      this.world.contactPairsWith(col, (other) => {
        const e = this.byCollider.get(other.handle);
        if (!e || seen.has(e) || e.held) return;
        if (e.kind === 'hat' ? e.attached : e.kind !== 'block' && e.kind !== 'coin') return;
        seen.add(e);
      });
    }
    // squeezed again soon after the last time (it came back under the figure): harder and for longer
    const streak = this.steps - this.lastSqueeze < 120 * 8 ? Math.min(this.squeezeStreak + 1, 3) : 0;
    if (seen.size) { this.squeezeStreak = streak; this.lastSqueeze = this.steps; }
    for (const e of seen) {
      const dx = e.body.translation().x - tx;
      // out to whichever side it already leans to; straight underneath: towards the side with more room
      const dir = Math.abs(dx) > 0.25 ? Math.sign(dx) : (tx > 0 ? -1 : 1);
      const gh = 0.7 + 0.2 * streak;
      if (e.kind === 'hat') { e.ghostBody = gh + 0.1; e.ghost = gh + 0.1; e.noSnap = Math.max(e.noSnap, 1.2); this._hatFilter(e); }
      else { e.ghostBody = gh; e.collider.setCollisionGroups(grp(G.PROP, ALL & ~G.BODY & ~G.HEAD)); }
      const v = e.body.linvel();
      e.body.setLinvel({ x: dir * this.p.squeezeSpeed * (1 + 0.35 * streak), y: Math.max(v.y, 0) + 1.5 + streak * 0.8, z: 0 }, true);
      e.body.setAngvel({ x: 0, y: 0, z: -dir * 3 }, true);
    }
    // Nothing loose involved: wall contact has its own inward nudge instead.
    if (seen.size) { this.stats.squeeze++; this.balanceRecovery = 1; }
    return seen.size > 0;
  }

  // Never switch a squeezed object solid while it is still penetrating the figure. Doing so
  // injects a fresh solver kick and can create an endless hat/shoulder/wall cycle in a narrow room.
  // This geometric query ignores collision filters; ordinary collisions resume as soon as it is clear.
  _stillInsideFigure(e) {
    const parts = [this.figure.torso, this.figure.head];
    // Loose hats also ignore CAP during hand-back. Clearing the skull alone is not
    // enough: re-enabling a brim inside the new worn hat would immediately knock it off.
    if (e.kind === 'hat' && this.figure.worn && this.figure.worn !== e) parts.push(this.figure.worn);
    for (const part of parts) {
      for (let i = 0; i < part.body.numColliders(); i++) {
        const c = part.body.collider(i).contactCollider(e.collider, 0.02);
        if (c && c.distance < 0.02) {
          if (!e.held) {
            const tx = this.figure.torso.body.translation().x;
            const dir = Math.abs(tx) > this.bounds.W / 2 - 1.8 ? -Math.sign(tx) : Math.sign(e.body.translation().x - tx) || 1;
            // This runs at the re-collision deadline, not every tick. A tiny per-tick force
            // here loses to floor friction and leaves a swapped hat hidden inside the belly.
            const vx = e.body.linvel().x;
            e.body.applyImpulse({ x: (dir * this.p.squeezeSpeed * 0.6 - vx) * e.body.mass(), y: 0, z: 0 }, true);
          }
          return true;
        }
      }
    }
    return false;
  }

  // The hero text is printed on the wall, the figure stands in front of it. It may cover the text while carried or thrown, but
  // if it comes to rest over it, it rocks and scoots back towards its own side by itself.
  setKeepOut(rects, homeX) { this.keepOut = rects; this.homeX = homeX; }

  overlapsKeepOut(margin = 0) {
    if (!this.keepOut.length) return false;
    const { torso, head } = this.figure;
    const t = torso.body.translation(), h = head.body.translation(), a = angleOf(torso.body);
    const sh = { x: t.x - Math.sin(a) * 0.95, y: t.y + Math.cos(a) * 0.95 };
    const circles = [[t.x, t.y, D.baseR], [sh.x, sh.y, 0.7], [h.x, h.y, D.headR + 0.12]];
    for (const r of this.keepOut) {
      for (const [cx, cy, cr] of circles) {
        const dx = Math.max(r.x0 - cx, 0, cx - r.x1), dy = Math.max(r.y0 - cy, 0, cy - r.y1);
        if (dx * dx + dy * dy < (cr + margin) * (cr + margin)) return true;
      }
    }
    return false;
  }

  _returnRule(grounded) {
    const { torso } = this.figure;
    const P = this.p;
    if (!this.keepOut.length || torso.held || this.grab) { this.cover = 0; this.returning = false; this.returnStable = 0; return; }
    const x = torso.body.translation().x;
    const off = Math.abs(x - this.homeX) > 0.12; // match arrival tolerance: no near-home dead zone over the edge of the text
    if (!this.returning) {
      const rest = torso.speed < 0.15 && Math.abs(torso.body.angvel().z) < 0.5;
      this.cover = off && rest && grounded && this.overlapsKeepOut(0.05) ? this.cover + DT : 0;
      if (this.cover > P.returnPause) { this.returning = true; this.returnClock = P.returnPeriod; this.returnStable = 0; this.stats.returns++; }
      return;
    }
    const b = torso.body, pos = b.translation(), v = b.linvel();
    // During its little journey the toy actively balances. This motor is never used while
    // carried/thrown or during ordinary free rocking, so the accepted drag and landing feel stays intact.
    this._balance(0); // the hop supplies the rock; a continuous sway would prevent the arrival dwell from ever completing
    const dx = this.homeX - x;
    const onFloor = pos.y - D.baseR - this.bounds.floorY <= P.perchClearance;
    const desired = Math.sign(dx) * Math.min(P.returnSpeed, Math.abs(dx) * 5);
    b.applyImpulse({ x: (desired - v.x) * b.mass() * Math.min(1, DT * 16), y: 0, z: 0 }, true);
    const arrived = Math.abs(dx) < 0.12 && onFloor && torso.speed < 0.15 && Math.abs(wrap(angleOf(b))) < 0.04 && !this.overlapsKeepOut(0.05);
    this.returnStable = arrived ? this.returnStable + DT : 0;
    if (this.returnStable > 0.75) {
      this.returning = false; this.cover = 0; return;
    }
    this.returnClock += DT;
    if (this.returnClock < P.returnPeriod || Math.abs(wrap(angleOf(b))) > 0.3) return;
    // A hop clears the loose toys rather than bulldozing them into a pile. Allow taking off
    // from a prop as well as the floor: a prop must never become a permanent landing pad.
    if (!grounded && (Math.abs(v.y) > 0.2 || pos.y - D.baseR - this.bounds.floorY > 1.5)) return;
    if (Math.abs(dx) < 0.2) {
      if (!onFloor) this._squeezeOut(); // a flattened hat also counts: the normal grounded tolerance is too generous here
      return;
    }
    this.returnClock = 0;
    // One scoot: a hop over the toys and a little forward rock.
    const dir = Math.sign(dx) || 1, m = b.mass(), I = b.principalInertia().z;
    b.applyImpulse({ x: 0, y: m * P.returnHop, z: 0 }, true);
    b.applyTorqueImpulse({ x: 0, y: 0, z: -dir * I * P.returnRock }, true);
  }

  _balance(target) {
    const b = this.figure.torso.body, a = wrap(angleOf(b)), w = b.angvel().z;
    b.applyTorqueImpulse({ x: 0, y: 0, z: b.principalInertia().z * (this.p.returnBalance * (target - a) - 18 * w) * DT }, true);
  }

  // ---- safety net: nothing may be lost ---------------------------------------------------------
  // Returns the entities that were respawned.
  enforceBounds(dropX) {
    const { W, H, floorY } = this.bounds;
    const out = [];
    for (const e of this.entities) {
      if (e.kind === 'head' || (e.kind === 'hat' && e.attached)) continue; // ride with the torso
      const p = e.body.translation();
      const bad = !Number.isFinite(p.x) || !Number.isFinite(p.y) ||
        p.x < -W / 2 - 0.3 || p.x > W / 2 + 0.3 || p.y < floorY - (e.kind === 'hat' ? 0.7 : 0.3) || p.y > H / 2 + (e.kind === 'hat' ? 1.3 : 0.3); // a hat's origin sits 0.35-1.0 from its hull (below it upright, above it upside down), so resting on the floor puts it under the floor line
      if (bad) { this.stats.respawn++; this.stats.respawned[e.kind] = (this.stats.respawned[e.kind] || 0) + 1; console.info('[figure] respawn', e.id || e.kind, p.x, p.y, 'bounds', W, H, floorY); this.respawn(e, dropX); out.push(e); }
    }
    return out;
  }

  respawn(e, dropX) {
    const { W, H } = this.bounds;
    if (e.held) this.endGrab();
    const x = Math.max(-W / 2 + 1.2, Math.min(W / 2 - 1.2, dropX));
    const y = H / 2 - 1.3;
    if (e.kind === 'torso') { this.placeFigure(x, y); return; }
    if (e.kind === 'hat') { if (e.attached) return; e.noSnap = 1; }
    e.body.setTranslation({ x, y, z: 0 }, true);
    e.body.setRotation(quatZ(0), true);
    e.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    e.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
  }

  placeFigure(x, y, angle = 0) {
    const { torso, head } = this.figure;
    const zero = { x: 0, y: 0, z: 0 };
    const wasWorn = this.figure.worn;
    if (wasWorn) { this.world.removeImpulseJoint(this.figure.hatJoint, true); this.figure.hatJoint = null; this.figure.worn = null; wasWorn.attached = false; }
    torso.body.setTranslation({ x, y, z: 0 }, true);
    torso.body.setRotation(quatZ(angle), true);
    torso.body.setLinvel(zero, true); torso.body.setAngvel(zero, true);
    const hl = D.neckY + D.headOffset;
    head.body.setTranslation({ x: x - Math.sin(angle) * hl, y: y + Math.cos(angle) * hl, z: 0 }, true);
    head.body.setRotation(quatZ(angle), true);
    head.body.setLinvel(zero, true); head.body.setAngvel(zero, true);
    if (wasWorn) this._attachHat(wasWorn, { initial: true }); // the same hat goes back on
  }

  // After a resize: keep everything inside the new box without teleporting what is already fine.
  fitToBounds() {
    const { W, floorY } = this.bounds;
    for (const e of this.entities) {
      if (e.kind === 'head' || (e.kind === 'hat' && e.attached)) continue;
      const p = e.body.translation();
      const r = e.kind === 'torso' ? D.baseR : e.radius;
      const x = Math.max(-W / 2 + r, Math.min(W / 2 - r, p.x));
      const y = Math.max(floorY + r * 0.9, p.y);
      if (x !== p.x || y !== p.y) {
        if (e.kind === 'torso') {
          const dx = x - p.x, dy = y - p.y;
          for (const part of [this.figure.head, this.figure.worn]) {
            if (!part) continue;
            const q = part.body.translation();
            part.body.setTranslation({ x: q.x + dx, y: q.y + dy, z: 0 }, true);
          }
        }
        e.body.setTranslation({ x, y, z: 0 }, true);
        e.body.wakeUp();
      }
    }
  }

  // ---- reading state --------------------------------------------------------------------------
  transform(e) {
    const p = e.body.translation();
    return { x: p.x, y: p.y, angle: angleOf(e.body) };
  }

  allResting() {
    return this.entities.every((e) => e.body.isSleeping() || e.speed < 0.15);
  }

  removeAll() {
    if (this.grab) this.endGrab();
    for (const e of this.entities) this.world.removeRigidBody(e.body);
    this.entities = [];
    this.byCollider.clear();
    this.figure = null;
    this.cover = 0; this.returning = false; this.returnClock = 0; this.returnStable = 0;
    this.lean = 0; this.leanTries = 0; this.perch = 0; this.recovering = 0; this.recoveryDir = 0; this.obstructed = 0; this.balanceRecovery = 0;
  }
}
