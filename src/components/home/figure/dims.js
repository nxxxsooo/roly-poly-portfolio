// Shared geometry constants: the visuals (bust.js) and the colliders (physics.js) both read these,
// so the silhouette you see is the silhouette that collides.
export const D = {
  baseR: 0.85,        // radius of the rounded, weighted base (the roly-poly belly)
  weightR: 0.36,
  weightY: -0.46,     // lead weight sits low inside the base sphere
  neckY: 1.2,         // neck pivot, in torso space
  headOffset: 0.74,   // head centre above the neck pivot
  headR: 0.72,        // head collider radius
  capOff: { x: 0, y: 0.04, z: -0.03 }, // cap origin relative to head centre
  capR: 0.8,
  capCut: 0.97,       // polar angle (rad) where the dome ends
};

// Torso silhouette (radius, height) in torso space: spherical belly, sloped shoulders, short neck.
export function torsoProfile() {
  const pts = [];
  const R = D.baseR;
  for (let i = 0; i <= 14; i++) {
    const a = -Math.PI / 2 + (i / 14) * (Math.PI / 2); // belly: -90deg .. 0deg
    pts.push([Math.max(R * Math.cos(a), 0.0001), R * Math.sin(a)]);
  }
  pts.push([0.865, 0.2], [0.84, 0.42], [0.78, 0.62], [0.68, 0.82], [0.54, 0.99], [0.4, 1.12], [0.33, 1.22], [0.3, 1.3]);
  return pts;
}

// ---- hats -------------------------------------------------------------------------------------------
// Both hats share one origin convention (the head-centre seat plus D.capOff) so either fits the same joint.
// Profiles are (radius, height) in hat space; heights are above the hat origin.

// Bucket hat: tapered crown, short brim that droops a little, ink band. Lies brim-down on the floor.
export const BUCKET = { crownBaseR: 0.64, brimR: 0.78, baseY: 0.38, edgeY: 0.345, topY: 1.0 };
export function bucketOuterProfile() {
  return [
    [0, BUCKET.topY], [0.2, 0.995], [0.38, 0.97], [0.48, 0.92], [0.55, 0.8], [0.6, 0.62], [BUCKET.crownBaseR, 0.46],
    [0.7, 0.415], [BUCKET.brimR, 0.375], [BUCKET.brimR, BUCKET.edgeY], [BUCKET.crownBaseR, BUCKET.baseY],
  ];
}

// Convex-hull points for a hat's collider, from a (r,y) profile revolved around y.
export function revolvePoints(profile, segments = 14) {
  const pts = [];
  for (const [r, y] of profile) {
    if (r < 1e-4) { pts.push(0, y, 0); continue; }
    for (let k = 0; k < segments; k++) {
      const a = (k / segments) * Math.PI * 2;
      pts.push(r * Math.cos(a), y, r * Math.sin(a));
    }
  }
  return pts;
}

export function capOuterProfile() {
  const prof = [[0, D.capR]];
  for (const th of [0.3, 0.6, 0.9, D.capCut]) prof.push([D.capR * Math.sin(th), D.capR * Math.cos(th)]);
  prof.push([D.capR * Math.sin(D.capCut) + 0.07, D.capR * Math.cos(D.capCut) - 0.05]); // cuff
  return prof;
}

// Lowest point of each hat above its origin (a hat resting on the floor sits this far below its origin, i.e. under the floor line).
export const HAT_LOW = { cap: D.capR * Math.cos(D.capCut) - 0.05, bucket: BUCKET.edgeY };
export const HAT_HALF_WIDTH = { cap: D.capR * Math.sin(D.capCut) + 0.07, bucket: BUCKET.brimR };
