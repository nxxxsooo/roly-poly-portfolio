// Tunable feel parameters. These are the shipped defaults; the ?tune panel edits them live.
// Units: world units (the bust is ~2.9 high), seconds, rad. Masses are relative (head 0.35).
export const DEFAULTS = {
  // world
  gravity: -24,
  // carrying: damped spring from the pointer to the grabbed point (mass-normalised, so a block and the bust follow alike)
  grabFreq: 30,        // spring stiffness as natural frequency, rad/s
  grabDamp: 0.85,      // damping ratio (1 = critical; a little under keeps some weight and overshoot)
  grabMaxAccel: 220,   // cap on the pull at the grabbed point, units/s^2 (limits how violently a fast pointer yanks)
  grabSwing: 2.0,      // angular damping while held: lower = the figure swings more freely from the point it hangs
  grabGrip: 0.5,       // share of the pull applied at the grabbed point (1 = pure pendulum, 0 = pulled by the centre)
  grabCarry: 1.0,      // share of the figure's weight the hand carries (1 = hangs level, 0 = sags like a rubber band)
  // throwing
  throwWindow: 90,     // ms of pointer history used for the release velocity
  throwScale: 1.0,     // multiplier on that velocity
  throwCap: 26,        // max release speed, units/s
  // the roly-poly itself
  baseMass: 16,         // lead weight in the belly
  comHeight: 0.48,     // how far below the belly centre the weight sits (lower = rights itself harder)
  rockDamp: 12,        // extra rocking damping while the base is on the floor, 1/s (wobble count and settle time)
  headSpring: 60,      // torsional neck spring, N*m/rad
  headDamp: 1.0,       // torsional neck damping
  neckStiff: 420,      // neck spring joint: how firmly the head is held to the neck
  neckDamp: 6,
  // materials
  restitution: 0.22,   // bounce of the belly
  ballFriction: 0.02,  // belly on floor: near-ice, so it rocks in place instead of rolling into obstacles
  propRestitution: 0.3,
  propFriction: 0.65,
  blockMass: 3.0,
  coinMass: 1.2,
  rescue: 1,           // 1 = the one rescue helper on (wobble kick when resting tilted on an obstacle); 0 = pure physics
  // hover reaction
  hoverPerk: 1.0,
  // coming to rest over the hero text: after this pause it rocks and scoots back towards its own side
  returnPause: 1.4,    // seconds at rest over the text before it starts back
  returnSpeed: 4.5,    // maximum homeward speed during the self-powered return, units/s
  returnRock: 1.2,     // how far each scoot rocks it, rad/s of tilt
  returnPeriod: 0.65,  // minimum seconds between hops (the next one waits for a landing)
  returnHop: 8.5,      // hop take-off speed: clears loose toys instead of pushing a pile
  returnBalance: 100,  // active balance during return/recovery only, never while dragging
  // sitting tilted or lifted on something loose that the wobble kicks could not shift
  perchTime: 1.8,      // seconds before the loose thing is squeezed out from under it
  perchClearance: 0.02, // even a nearly flattened hat must not become a permanent support
  squeezeSpeed: 5,     // how fast it is squeezed out, units/s
};

// Slider schema for the ?tune panel: [key, label, min, max, step, group]
export const SCHEMA = [
  ['grabFreq', 'Grab stiffness (rad/s)', 8, 60, 1, 'Carry'],
  ['grabDamp', 'Grab damping ratio', 0.3, 1.5, 0.01, 'Carry'],
  ['grabMaxAccel', 'Grab max pull', 60, 600, 5, 'Carry'],
  ['grabSwing', 'Swing freedom (low = swings)', 0, 6, 0.05, 'Carry'],
  ['grabGrip', 'Grip at grabbed point', 0, 1, 0.05, 'Carry'],
  ['grabCarry', 'Hand carries weight', 0, 1, 0.05, 'Carry'],
  ['throwWindow', 'Throw window (ms)', 40, 200, 5, 'Throw'],
  ['throwScale', 'Throw velocity scale', 0.2, 2, 0.05, 'Throw'],
  ['throwCap', 'Throw speed cap', 8, 40, 1, 'Throw'],
  ['gravity', 'Gravity', -50, -8, 0.5, 'World'],
  ['baseMass', 'Base weight', 3, 24, 0.5, 'Roly-poly'],
  ['comHeight', 'Weight depth (COM height)', 0.2, 0.48, 0.01, 'Roly-poly'],
  ['rockDamp', 'Wobble damping', 0, 20, 0.5, 'Roly-poly'],
  ['headSpring', 'Head spring', 10, 120, 1, 'Roly-poly'],
  ['headDamp', 'Head damping', 0, 4, 0.05, 'Roly-poly'],
  ['neckStiff', 'Neck firmness', 100, 900, 10, 'Roly-poly'],
  ['neckDamp', 'Neck joint damping', 0, 20, 0.5, 'Roly-poly'],
  ['restitution', 'Belly bounce', 0, 0.9, 0.01, 'Materials'],
  ['ballFriction', 'Belly friction', 0, 1, 0.01, 'Materials'],
  ['propRestitution', 'Prop bounce', 0, 0.9, 0.01, 'Materials'],
  ['propFriction', 'Prop friction', 0, 1.2, 0.01, 'Materials'],
  ['blockMass', 'Block mass', 0.4, 8, 0.1, 'Materials'],
  ['coinMass', 'Coin mass', 0.2, 4, 0.1, 'Materials'],
  ['hoverPerk', 'Hover reaction', 0, 2, 0.05, 'Hover'],
  ['rescue', 'Lean-kick and squeeze helpers (1 on, 0 off)', 0, 1, 1, 'Safety'],
  ['perchTime', 'Perched: seconds before squeeze-out', 1, 6, 0.1, 'Safety'],
  ['perchClearance', 'Perch clearance above floor', 0.005, 0.1, 0.005, 'Safety'],
  ['squeezeSpeed', 'Squeeze-out speed', 2, 10, 0.5, 'Safety'],
  ['returnPause', 'Over text: pause before returning (s)', 0.3, 4, 0.1, 'Return to side'],
  ['returnSpeed', 'Return scoot speed', 1.5, 9, 0.1, 'Return to side'],
  ['returnRock', 'Return rock', 0, 3, 0.1, 'Return to side'],
  ['returnPeriod', 'Return scoot period (s)', 0.3, 1.5, 0.05, 'Return to side'],
  ['returnHop', 'Return hop take-off speed', 3, 12, 0.5, 'Return to side'],
  ['returnBalance', 'Return balance stiffness', 40, 180, 5, 'Return to side'],
];
