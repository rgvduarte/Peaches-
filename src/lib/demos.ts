/**
 * Animated exercise demos, drawn in code (no video files, no external hosting: nothing to break or buffer).
 * A figure is posed by joint angles and the animation eases between keyframes.
 *
 * Angle convention (degrees): 0 = pointing down, 90 = forward (to the right), 180 = up, -90 = back.
 * Side view faces right. Front view uses the same convention, with +x being the figure's left on screen-right.
 */

export type Limb = [number, number] | [number, number, number]; // upper, lower, (foot)

export interface SidePose {
  t: number; // torso: hip to shoulder
  h?: number; // head tilt relative to torso
  an: Limb; // near arm
  af: Limb; // far arm
  ln: Limb; // near leg (thigh, shin, foot)
  lf: Limb; // far leg
}

export interface FrontPose {
  t: number;
  h?: number;
  ar: Limb;
  al: Limb;
  lr: Limb;
  ll: Limb;
}

export type Joint =
  | 'hip'
  | 'shoulder'
  | 'head'
  | 'elbowN'
  | 'wristN'
  | 'elbowF'
  | 'wristF'
  | 'kneeN'
  | 'ankleN'
  | 'toeN'
  | 'kneeF'
  | 'ankleF'
  | 'toeF';

export type Prop =
  | { k: 'kb'; at: Joint }
  | { k: 'band'; a: Joint; b: Joint }
  | { k: 'bandFix'; at: Joint; x: number; y: number }
  | { k: 'box'; under: Joint; w: number; dx?: number }
  | { k: 'wall'; x: number }
  | { k: 'treadmill' };

export interface Demo {
  view: 'side' | 'front';
  frames: (SidePose | FrontPose)[];
  ms: number; // one full cycle
  anchor?: Joint; // joint kept at a fixed x
  pinY?: number; // if set, the anchor's y is pinned this far above the ground (else the lowest point touches the ground)
  props?: Prop[];
}

// ---------- building blocks ----------
const S0: SidePose = { t: 180, an: [-4, 4], af: [4, -4], ln: [0, 0], lf: [0, 0] };
const side = (p: Partial<SidePose>): SidePose => ({ ...S0, ...p });

const F0: FrontPose = { t: 180, ar: [10, 6], al: [-10, -6], lr: [4, 2], ll: [-4, -2] };
const front = (p: Partial<FrontPose>): FrontPose => ({ ...F0, ...p });

// Squat
const SQ = side({ t: 145, an: [85, 90], af: [80, 88], ln: [75, -20], lf: [72, -22] });
const SQ_TOP = side({ an: [35, 60], af: [30, 55] });
// Hinge
const HINGE = side({ t: 100, h: 10, an: [0, 0], af: [2, 2], ln: [18, -6], lf: [16, -7] });
const HINGE_TOP = side({ an: [0, 0], af: [2, 2] });
// Goblet hold
const GOB_TOP = side({ an: [25, 165], af: [20, 165] });
const GOB_BOT = side({ ...SQ, an: [60, 175], af: [55, 175] });
// Reverse lunge (near leg in front)
const LUNGE = side({ t: 178, an: [-5, 5], af: [5, -5], ln: [82, 2], lf: [-10, -95, 20] });
// Supine (head to the left)
const SUP = side({ t: -90, an: [90, 90], af: [90, 90], ln: [140, 12], lf: [140, 12] });
const BRIDGE = side({ t: -115, h: 28, an: [95, 95], af: [95, 95], ln: [100, 5], lf: [100, 5] });
// Planks
const HP = side({ t: 123, h: -10, an: [0, 0], af: [0, 0], ln: [-57, -57, 0], lf: [-57, -57, 0] });
const FP = side({ t: 110, h: -10, an: [0, 90], af: [0, 90], ln: [-70, -70, 0], lf: [-70, -70, 0] });
// Quadruped
const Q = side({ t: 105, h: -15, an: [0, 0], af: [0, 0], ln: [0, -90, -90], lf: [0, -90, -90] });
// Prone (head to the right)
const PRONE = side({ t: 90, h: 0, an: [95, 95], af: [95, 95], ln: [-90, -90, -90], lf: [-90, -90, -90] });

const kbN: Prop[] = [{ k: 'kb', at: 'wristN' }];

export const DEMOS: Record<string, Demo> = {
  // ---- standing, side view ----
  march: {
    view: 'side',
    anchor: 'hip',
    ms: 1400,
    frames: [side({ ln: [70, -10], an: [-25, 10], af: [30, 70] }), S0, side({ lf: [70, -10], an: [30, 70], af: [-25, 10] }), S0],
  },
  highKnees: {
    view: 'side',
    anchor: 'hip',
    ms: 800,
    frames: [side({ ln: [95, -5], an: [-30, 20], af: [45, 120] }), S0, side({ lf: [95, -5], an: [45, 120], af: [-30, 20] }), S0],
  },
  stepKnee: {
    view: 'side',
    anchor: 'ankleF',
    pinY: 1.5,
    ms: 1300,
    frames: [S0, side({ t: 170, ln: [-25, -50, 40], an: [40, 80], af: [-20, 0] }), S0, side({ ln: [95, -5], an: [-25, 10], af: [40, 90] })],
  },
  squat: { view: 'side', anchor: 'ankleN', ms: 2400, frames: [SQ_TOP, SQ] },
  squatReach: { view: 'side', anchor: 'ankleN', ms: 2600, frames: [side({ an: [175, 178], af: [172, 176] }), side({ ...SQ, an: [70, 60], af: [65, 55] })] },
  squatJump: { view: 'side', anchor: 'ankleN', ms: 1300, frames: [side({ t: 182, an: [170, 175], af: [168, 172], ln: [0, 0, 40], lf: [0, 0, 40] }), side({ ...SQ, an: [-30, -20], af: [-35, -25] })] },
  goblet: { view: 'side', anchor: 'ankleN', ms: 2600, frames: [GOB_TOP, GOB_BOT], props: kbN },
  wallSit: { view: 'side', anchor: 'ankleN', ms: 3000, frames: [side({ t: 180, an: [80, 85], af: [78, 83], ln: [90, 0], lf: [88, 0] }), side({ t: 180, an: [85, 88], af: [82, 86], ln: [90, 0], lf: [88, 0] })], props: [{ k: 'wall', x: 47 }] },
  calf: { view: 'side', anchor: 'toeN', ms: 1800, frames: [S0, side({ ln: [0, 0, 45], lf: [0, 0, 45] })] },
  hinge: { view: 'side', anchor: 'ankleN', ms: 2800, frames: [HINGE_TOP, HINGE] },
  hingeKb: { view: 'side', anchor: 'ankleN', ms: 2800, frames: [HINGE_TOP, side({ ...HINGE, t: 105, ln: [25, -10], lf: [23, -11] })], props: kbN },
  goodMorning: { view: 'side', anchor: 'ankleN', ms: 2800, frames: [side({ an: [150, -40], af: [150, -40] }), side({ ...HINGE, an: [80, -150], af: [80, -150] })] },
  swing: {
    view: 'side',
    anchor: 'ankleN',
    ms: 1500,
    frames: [side({ t: 105, h: 10, an: [-25, -25], af: [-25, -25], ln: [24, -9], lf: [22, -9] }), side({ t: 183, an: [95, 95], af: [95, 95] })],
    props: kbN,
  },
  singleLegRdl: {
    view: 'side',
    anchor: 'ankleN',
    pinY: 1.5,
    ms: 3000,
    frames: [side({ lf: [-10, -20, 60] }), side({ t: 92, h: 5, an: [0, 0], af: [0, 0], ln: [8, -4], lf: [-88, -88, 0] })],
  },
  lunge: { view: 'side', anchor: 'ankleN', pinY: 1.5, ms: 2600, frames: [side({ lf: [-8, -20, 60] }), LUNGE] },
  lungeKb: { view: 'side', anchor: 'ankleN', pinY: 1.5, ms: 2800, frames: [side({ ...GOB_TOP, lf: [-8, -20, 60] }), side({ ...LUNGE, an: [25, 165], af: [20, 165] })], props: kbN },
  lungeReach: { view: 'side', anchor: 'ankleN', pinY: 1.5, ms: 2800, frames: [side({ lf: [-8, -20, 60] }), side({ ...LUNGE, an: [175, 178], af: [100, 100] })] },
  bulgarian: {
    view: 'side',
    anchor: 'ankleN',
    pinY: 1.5,
    ms: 2800,
    frames: [side({ t: 176, ln: [8, -4], lf: [-30, -95, 0] }), side({ t: 170, ln: [80, -5], lf: [-5, -75, 0] })],
    props: [{ k: 'box', under: 'ankleF', w: 22, dx: -6 }],
  },
  punches: {
    view: 'side',
    anchor: 'ankleN',
    ms: 900,
    frames: [
      side({ t: 175, an: [92, 92], af: [60, 165], ln: [12, -10], lf: [-14, -12] }),
      side({ t: 175, an: [60, 165], af: [92, 92], ln: [12, -10], lf: [-14, -12] }),
    ],
  },
  burpee: {
    view: 'side',
    anchor: 'wristN',
    ms: 3600,
    frames: [
      side({ an: [100, 120], af: [95, 115] }),
      side({ t: 120, an: [10, 0], af: [10, 0], ln: [105, -40], lf: [100, -42] }),
      HP,
      side({ t: 120, an: [10, 0], af: [10, 0], ln: [105, -40], lf: [100, -42] }),
    ],
  },
  curlBand: { view: 'side', anchor: 'ankleN', ms: 2200, frames: [side({ an: [0, 0], af: [3, 3] }), side({ an: [5, 165], af: [8, 165] })], props: [{ k: 'band', a: 'toeN', b: 'wristN' }] },
  tricepsBand: { view: 'side', anchor: 'ankleN', ms: 2200, frames: [side({ an: [172, -15], af: [170, -18] }), side({ an: [172, 178], af: [170, 176] })] },
  rowBand: { view: 'side', anchor: 'ankleN', ms: 2200, frames: [side({ t: 176, an: [88, 90], af: [86, 88], ln: [8, -6], lf: [6, -7] }), side({ t: 176, an: [-40, 90], af: [-42, 88], ln: [8, -6], lf: [6, -7] })], props: [{ k: 'bandFix', at: 'wristN', x: 120, y: 52 }] },
  pallof: { view: 'side', anchor: 'ankleN', ms: 2400, frames: [side({ t: 178, an: [40, 165], af: [38, 165], ln: [10, -8], lf: [-10, -8] }), side({ t: 178, an: [88, 90], af: [86, 90], ln: [10, -8], lf: [-10, -8] })], props: [{ k: 'bandFix', at: 'wristN', x: 128, y: 50 }] },
  kbRow: {
    view: 'side',
    anchor: 'ankleN',
    ms: 2400,
    frames: [side({ t: 100, h: 10, an: [0, 0], af: [40, 15], ln: [20, -6], lf: [-15, -2] }), side({ t: 100, h: 10, an: [-150, 10], af: [40, 15], ln: [20, -6], lf: [-15, -2] })],
    props: [{ k: 'kb', at: 'wristN' }, { k: 'box', under: 'wristF', w: 20 }],
  },
  standKick: { view: 'side', anchor: 'ankleN', pinY: 1.5, ms: 1800, frames: [side({ an: [80, 90] }), side({ t: 170, an: [85, 95], lf: [-40, -25, 60] })], props: [{ k: 'band', a: 'ankleN', b: 'ankleF' }, { k: 'wall', x: 104 }] },
  chestStretch: { view: 'side', anchor: 'ankleN', ms: 4000, frames: [side({ an: [-80, 180], af: [5, 0] }), side({ t: 177, an: [-85, 180], af: [5, 0] })], props: [{ k: 'wall', x: 50 }] },

  // ---- floor, side view ----
  bridge: { view: 'side', anchor: 'ankleN', ms: 2400, frames: [SUP, BRIDGE] },
  bridgeKb: { view: 'side', anchor: 'ankleN', ms: 2600, frames: [side({ ...SUP, an: [125, 15], af: [125, 15] }), side({ ...BRIDGE, an: [140, 60], af: [140, 60] })], props: [{ k: 'kb', at: 'hip' }] },
  bridgeBand: { view: 'side', anchor: 'ankleN', ms: 2400, frames: [SUP, BRIDGE], props: [{ k: 'band', a: 'kneeN', b: 'kneeF' }] },
  bridgeSingle: { view: 'side', anchor: 'ankleF', ms: 2600, frames: [side({ ...SUP, ln: [120, 120] }), side({ ...BRIDGE, ln: [112, 112] })] },
  plank: { view: 'side', anchor: 'toeN', ms: 4000, frames: [FP, side({ ...FP, t: 112, ln: [-68, -68, 0], lf: [-68, -68, 0] })] },
  shoulderTap: { view: 'side', anchor: 'toeN', ms: 1600, frames: [HP, side({ ...HP, an: [110, -150] }), HP, side({ ...HP, af: [110, -150] })] },
  climbers: { view: 'side', anchor: 'wristN', ms: 900, frames: [side({ ...HP, ln: [35, -70, 0] }), side({ ...HP, lf: [35, -70, 0] })] },
  pushKnees: {
    view: 'side',
    anchor: 'wristN',
    ms: 2400,
    frames: [
      side({ t: 118, h: -10, an: [0, 0], af: [0, 0], ln: [-62, -100, -150], lf: [-62, -100, -150] }),
      side({ t: 100, h: -5, an: [-60, 25], af: [-60, 25], ln: [-78, -110, -150], lf: [-78, -110, -150] }),
    ],
  },
  pushIncline: {
    view: 'side',
    anchor: 'toeN',
    ms: 2400,
    frames: [side({ t: 135, h: -10, an: [20, 20], af: [20, 20], ln: [-45, -45, 10], lf: [-45, -45, 10] }), side({ t: 130, h: -10, an: [-45, 55], af: [-45, 55], ln: [-50, -50, 10], lf: [-50, -50, 10] })],
    props: [{ k: 'box', under: 'wristN', w: 26 }],
  },
  dips: {
    view: 'side',
    anchor: 'wristN',
    ms: 2400,
    frames: [side({ t: 180, an: [-12, -12], af: [-12, -12], ln: [88, 10], lf: [88, 10] }), side({ t: 178, an: [-75, 0], af: [-75, 0], ln: [70, 25], lf: [70, 25] })],
    props: [{ k: 'box', under: 'wristN', w: 22, dx: -9 }],
  },
  floorPress: { view: 'side', anchor: 'ankleN', ms: 2400, frames: [side({ ...SUP, an: [90, 180], af: [90, 90] }), side({ ...SUP, an: [180, 180], af: [90, 90] })], props: kbN },
  downDog: { view: 'side', anchor: 'toeN', ms: 2400, frames: [side({ t: 48, h: 20, an: [48, 48], af: [48, 48], ln: [-38, -38, 60], lf: [-38, -38, 60] }), side({ t: 48, h: 20, an: [48, 48], af: [48, 48], ln: [-38, -55, 10], lf: [-38, -38, 80] })] },
  quadKick: { view: 'side', anchor: 'wristN', ms: 1800, frames: [Q, side({ ...Q, lf: [-95, 175, 90] })] },
  quadHydrant: { view: 'side', anchor: 'wristN', ms: 1800, frames: [Q, side({ ...Q, lf: [-40, -120, -120] })] },
  birdDog: { view: 'side', anchor: 'kneeN', ms: 3200, frames: [Q, side({ ...Q, an: [100, 100], lf: [-95, -95, -95] }), Q, side({ ...Q, af: [100, 100], ln: [-95, -95, -95] })] },
  catCow: { view: 'side', anchor: 'wristN', ms: 3600, frames: [side({ ...Q, t: 100, h: 35 }), side({ ...Q, t: 112, h: -55 })] },
  child: { view: 'side', anchor: 'kneeN', ms: 4000, frames: [side({ t: 60, h: 10, an: [100, 95], af: [100, 95], ln: [100, -90, -90], lf: [100, -90, -90] }), side({ t: 64, h: 10, an: [100, 95], af: [100, 95], ln: [100, -90, -90], lf: [100, -90, -90] })] },
  deadBug: {
    view: 'side',
    anchor: 'hip',
    ms: 3000,
    frames: [
      side({ t: -90, an: [180, 180], af: [180, 180], ln: [180, 90], lf: [180, 90] }),
      side({ t: -90, an: [-100, -100], af: [180, 180], ln: [180, 90], lf: [100, 100] }),
      side({ t: -90, an: [180, 180], af: [180, 180], ln: [180, 90], lf: [180, 90] }),
      side({ t: -90, an: [180, 180], af: [-100, -100], ln: [100, 100], lf: [180, 90] }),
    ],
  },
  hollow: { view: 'side', anchor: 'hip', ms: 3000, frames: [side({ t: -103, h: 15, an: [-105, -105], af: [-105, -105], ln: [102, 102], lf: [102, 102] }), side({ t: -100, h: 15, an: [-100, -100], af: [-100, -100], ln: [99, 99], lf: [99, 99] })] },
  heelTaps: { view: 'side', anchor: 'ankleN', ms: 1400, frames: [side({ ...SUP, t: -108, h: 20, an: [95, 95], af: [80, 80] }), side({ ...SUP, t: -108, h: 20, an: [80, 80], af: [95, 95] })] },
  reverseCrunch: { view: 'side', anchor: 'shoulder', ms: 2400, frames: [side({ t: -90, an: [90, 90], af: [90, 90], ln: [180, 90], lf: [180, 90] }), side({ t: -80, an: [90, 90], af: [90, 90], ln: [-150, 120], lf: [-150, 120] })] },
  twist: { view: 'side', anchor: 'hip', ms: 1600, frames: [side({ t: -145, h: 20, an: [55, 100], af: [70, 110], ln: [140, 100], lf: [140, 100] }), side({ t: -145, h: 20, an: [100, 150], af: [110, 160], ln: [140, 100], lf: [140, 100] })] },
  hamstring: { view: 'side', anchor: 'hip', ms: 4000, frames: [side({ t: -90, an: [150, 175], af: [90, 90], ln: [172, 172], lf: [90, 90] }), side({ t: -90, an: [155, 180], af: [90, 90], ln: [165, 165], lf: [90, 90] })] },
  figure4: { view: 'side', anchor: 'hip', ms: 4000, frames: [side({ t: -90, an: [150, 120], af: [150, 120], ln: [150, 60], lf: [-170, 100] }), side({ t: -90, an: [155, 125], af: [155, 125], ln: [150, 60], lf: [-160, 105] })] },
  supineTwist: { view: 'side', anchor: 'hip', ms: 4000, frames: [side({ ...SUP, ln: [120, 40], lf: [115, 45] }), side({ ...SUP, ln: [112, 50], lf: [108, 55] })] },
  breathe: { view: 'side', anchor: 'hip', ms: 6000, frames: [side({ ...SUP, an: [110, 160], af: [110, 160] }), side({ ...SUP, t: -92, an: [114, 162], af: [114, 162] })] },
  yRaise: { view: 'side', anchor: 'hip', ms: 2200, frames: [PRONE, side({ ...PRONE, t: 86, h: 0, an: [112, 112], af: [112, 112] })] },
  cobra: { view: 'side', anchor: 'hip', ms: 3200, frames: [side({ ...PRONE, an: [0, 90], af: [0, 90] }), side({ ...PRONE, t: 122, h: -20, an: [-15, 90], af: [-15, 90] })] },
  ninety: { view: 'side', anchor: 'hip', ms: 2600, frames: [side({ t: 175, an: [20, 20], af: [-20, -20], ln: [95, 175, 90], lf: [-95, -170, -90] }), side({ t: 175, an: [20, 20], af: [-20, -20], ln: [95, 150, 90], lf: [-95, -150, -90] })] },
  pigeon: { view: 'side', anchor: 'hip', ms: 4000, frames: [side({ t: 170, an: [5, 5], af: [5, 5], ln: [95, 110, 90], lf: [-92, -92, -92] }), side({ t: 125, an: [70, 70], af: [70, 70], ln: [95, 110, 90], lf: [-92, -92, -92] })] },
  hipFlexor: { view: 'side', anchor: 'ankleN', pinY: 1.5, ms: 4000, frames: [side({ ...LUNGE, ln: [70, 5] }), side({ ...LUNGE, t: 183, ln: [88, 12], lf: [-25, -95, 20], an: [175, 178] })] },
  worldGreatest: { view: 'side', anchor: 'ankleN', pinY: 1.5, ms: 3200, frames: [side({ ...LUNGE, t: 125, ln: [95, 15], an: [12, 5], af: [10, 5] }), side({ ...LUNGE, t: 128, ln: [95, 15], an: [178, 178], af: [10, 5] })] },
  clam: { view: 'side', anchor: 'hip', ms: 2000, frames: [side({ t: -90, h: -60, an: [-170, -110], af: [100, 100], ln: [130, 40], lf: [128, 42] }), side({ t: -90, h: -60, an: [-170, -110], af: [100, 100], ln: [165, 70], lf: [128, 42] })] },

  // ---- treadmill ----
  tmWalk: {
    view: 'side',
    anchor: 'hip',
    ms: 1300,
    frames: [side({ an: [-25, -10], af: [25, 40], ln: [22, 0, 70], lf: [-20, -20, 110] }), side({ an: [25, 40], af: [-25, -10], ln: [-20, -20, 110], lf: [22, 0, 70] })],
    props: [{ k: 'treadmill' }],
  },
  tmIncline: {
    view: 'side',
    anchor: 'hip',
    ms: 1500,
    frames: [side({ t: 172, an: [-25, -10], af: [25, 40], ln: [30, -5, 70], lf: [-15, -20, 110] }), side({ t: 172, an: [25, 40], af: [-25, -10], ln: [-15, -20, 110], lf: [30, -5, 70] })],
    props: [{ k: 'treadmill' }],
  },
  tmRun: {
    view: 'side',
    anchor: 'hip',
    ms: 700,
    frames: [side({ t: 172, an: [-40, 60], af: [40, 140], ln: [45, -10, 80], lf: [-30, -110, 140] }), side({ t: 172, an: [40, 140], af: [-40, 60], ln: [-30, -110, 140], lf: [45, -10, 80] })],
    props: [{ k: 'treadmill' }],
  },

  // ---- front view ----
  jacks: { view: 'front', anchor: 'hip', ms: 900, frames: [F0, front({ ar: [160, 170], al: [-160, -170], lr: [24, 24], ll: [-24, -24] })] },
  stepJacks: {
    view: 'front',
    anchor: 'hip',
    ms: 1800,
    frames: [F0, front({ ar: [150, 165], al: [-150, -165], lr: [28, 28] }), F0, front({ ar: [150, 165], al: [-150, -165], ll: [-28, -28] })],
  },
  lateralLunge: { view: 'front', anchor: 'hip', ms: 2800, frames: [front({ lr: [18, 18], ll: [-18, -18], ar: [60, 120], al: [-60, -120] }), front({ t: 178, lr: [65, -10], ll: [-38, -38], ar: [60, 120], al: [-60, -120] })] },
  skaters: { view: 'front', anchor: 'hip', ms: 1400, frames: [front({ t: 165, lr: [30, -5], ll: [20, -40], ar: [-40, -30], al: [40, 60] }), front({ t: 195, ll: [-30, 5], lr: [-20, 40], al: [40, 30], ar: [-40, -60] })] },
  bandWalk: { view: 'front', anchor: 'hip', ms: 1600, frames: [front({ lr: [30, -12], ll: [-18, 8], ar: [40, 120], al: [-40, -120] }), front({ lr: [18, -8], ll: [-30, 12], ar: [40, 120], al: [-40, -120] })], props: [{ k: 'band', a: 'kneeN', b: 'kneeF' }] },
  kneesOut: { view: 'front', anchor: 'hip', ms: 1600, frames: [front({ lr: [20, -18], ll: [-20, 18], ar: [40, 120], al: [-40, -120] }), front({ lr: [38, -8], ll: [-38, 8], ar: [40, 120], al: [-40, -120] })], props: [{ k: 'band', a: 'kneeN', b: 'kneeF' }] },
  bandSquat: { view: 'front', anchor: 'hip', ms: 2400, frames: [front({ lr: [12, 8], ll: [-12, -8], ar: [10, 40], al: [-10, -40] }), front({ lr: [60, -20], ll: [-60, 20], ar: [60, 120], al: [-60, -120] })], props: [{ k: 'band', a: 'kneeN', b: 'kneeF' }] },
  hipCircles: { view: 'front', anchor: 'ankleN', ms: 2400, frames: [front({ t: 172, ar: [40, 120], al: [-40, -120], lr: [14, 14], ll: [-6, -6] }), front({ t: 188, ar: [40, 120], al: [-40, -120], lr: [6, 6], ll: [-14, -14] })] },
  rotate: { view: 'front', anchor: 'hip', ms: 2600, frames: [front({ ar: [90, 90], al: [-60, -60], lr: [12, 12], ll: [-12, -12] }), front({ ar: [60, 60], al: [-90, -90], lr: [12, 12], ll: [-12, -12] })] },
  pressBand: { view: 'front', anchor: 'hip', ms: 2200, frames: [front({ ar: [80, 175], al: [-80, -175], lr: [8, 8], ll: [-8, -8] }), front({ ar: [168, 175], al: [-168, -175], lr: [8, 8], ll: [-8, -8] })], props: [{ k: 'band', a: 'toeN', b: 'wristN' }, { k: 'band', a: 'toeF', b: 'wristF' }] },
  pullApart: { view: 'front', anchor: 'hip', ms: 2000, frames: [front({ ar: [120, 120], al: [-120, -120], lr: [8, 8], ll: [-8, -8] }), front({ ar: [92, 92], al: [-92, -92], lr: [8, 8], ll: [-8, -8] })], props: [{ k: 'band', a: 'wristN', b: 'wristF' }] },
  sidePlank: {
    view: 'front',
    anchor: 'hip',
    ms: 3400,
    frames: [front({ t: -105, h: 0, al: [0, -90], ar: [170, 170], lr: [76, 76], ll: [74, 74] }), front({ t: -112, h: 0, al: [0, -90], ar: [178, 178], lr: [70, 70], ll: [68, 68] })],
  },
};

/** Exercise id -> demo key */
export const DEMO_FOR: Record<string, string> = {
  marcha: 'march',
  'circulos-anca': 'hipCircles',
  'gato-vaca': 'catCow',
  'agachamento-bracos': 'squatReach',
  'rotacao-toracica': 'rotate',
  'jacks-sem-salto': 'stepJacks',
  'ponte-ativa': 'bridge',
  'lunge-alcance': 'lungeReach',
  ponte: 'bridge',
  'ponte-unilateral': 'bridgeSingle',
  'hip-thrust-pausa': 'bridge',
  'abducao-banda': 'kneesOut',
  'passo-lateral-banda': 'bandWalk',
  kickback: 'quadKick',
  'fire-hydrant': 'quadHydrant',
  clamshell: 'clam',
  'kb-rdl': 'hingeKb',
  'rdl-uma-perna': 'singleLegRdl',
  'good-morning': 'goodMorning',
  agachamento: 'squat',
  'agachamento-sumo': 'squat',
  'kb-goblet': 'goblet',
  'agachamento-pausa': 'squat',
  'afundo-reverso': 'lunge',
  'afundo-lateral': 'lateralLunge',
  bulgaro: 'bulgarian',
  'cadeira-parede': 'wallSit',
  gemeos: 'calf',
  curtsy: 'lunge',
  'dead-bug': 'deadBug',
  prancha: 'plank',
  'prancha-lateral': 'sidePlank',
  'bird-dog': 'birdDog',
  hollow: 'hollow',
  'toque-ombros': 'shoulderTap',
  'heel-taps': 'heelTaps',
  'russian-twist': 'twist',
  pallof: 'pallof',
  'reverse-crunch': 'reverseCrunch',
  'flexao-inclinada': 'pushIncline',
  'flexao-joelhos': 'pushKnees',
  'kb-row': 'kbRow',
  'remada-banda': 'rowBand',
  'press-banda': 'pressBand',
  'biceps-banda': 'curlBand',
  'triceps-banda': 'tricepsBand',
  'kb-floor-press': 'floorPress',
  'triceps-cadeira': 'dips',
  'y-raise': 'yRaise',
  'pull-apart': 'pullApart',
  'anjos-parede': 'pressBand',
  'jumping-jacks': 'jacks',
  skaters: 'skaters',
  'skaters-baixo': 'skaters',
  'mountain-climbers': 'climbers',
  'agachamento-salto': 'squatJump',
  'joelhos-altos': 'highKnees',
  boxe: 'punches',
  'step-joelho': 'stepKnee',
  'burpee-baixo': 'burpee',
  'world-greatest': 'worldGreatest',
  '90-90': 'ninety',
  'cao-baixo': 'downDog',
  crianca: 'child',
  pombo: 'pigeon',
  'figura-4': 'figure4',
  isquios: 'hamstring',
  'flexor-anca': 'hipFlexor',
  torcao: 'supineTwist',
  'peito-porta': 'chestStretch',
  cobra: 'cobra',
  respiracao: 'breathe',
  'kb-deadlift': 'hingeKb',
  'kb-sumo': 'hingeKb',
  'kb-swing': 'swing',
  'kb-bridge': 'bridgeKb',
  'kb-lunge': 'lungeKb',
  'kb-march': 'march',
  'agachamento-banda': 'bandSquat',
  'ponte-banda': 'bridgeBand',
  'coice-banda': 'standKick',
  'tm-aquecer': 'tmWalk',
  'tm-recuperar': 'tmWalk',
  'tm-inclinada': 'tmIncline',
  'tm-trote': 'tmRun',
  'tm-corrida': 'tmRun',
};
