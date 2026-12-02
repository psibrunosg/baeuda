/** A small car park south-west of the school: cars pull in one at a time, stay a while, then leave. Pure logic, seeded. */
export const AISLE_X = -15.6;
export const ENTRY_Z = 7.9;
const SPEED = 1.5;

export interface Bay {
  x: number;
  z: number;
}

export const BAYS: readonly Bay[] = [-1, 1].flatMap((side) => [8.7, 9.9, 11.1].map((z) => ({ x: AISLE_X + side * 1.5, z })));

export type SpotState = 'empty' | 'arriving' | 'parked' | 'leaving';

export interface Spot {
  state: SpotState;
  /** Seconds left before an empty bay gets a car, or a parked car leaves. */
  wait: number;
  /** A driver is out shopping: the car stays until released. */
  hold: boolean;
  /** Distance driven along the bay's path. */
  d: number;
  x: number;
  z: number;
  yaw: number;
}

const path = (b: Bay) => [
  { x: AISLE_X, z: ENTRY_Z },
  { x: AISLE_X, z: b.z },
  { x: b.x, z: b.z },
];
const pathLen = (b: Bay) => Math.abs(b.z - ENTRY_Z) + Math.abs(b.x - AISLE_X);

/** The bays plus the lot-wide pause between two manoeuvres (so cars never come and go in bursts). */
export type Lot = Spot[] & { cool: number };

export function makeSpots(rand: () => number): Lot {
  // start with a few cars already parked so the lot is never empty on arrival
  const spots = BAYS.map((b, i) => ({ state: i % 2 ? 'empty' : 'parked', wait: 5 + rand() * 40, hold: false, d: pathLen(b), x: b.x, z: b.z, yaw: 0 })) as Spot[];
  return Object.assign(spots, { cool: 3 + rand() * 8 });
}

function place(s: Spot, b: Bay, d: number, outward: boolean): void {
  const [p0, p1, p2] = path(b);
  const l1 = Math.abs(p1.z - p0.z);
  const [a, c, f] = d <= l1 ? [p0, p1, d / (l1 || 1)] : [p1, p2, (d - l1) / (Math.abs(p2.x - p1.x) || 1)];
  s.x = a.x + (c.x - a.x) * f;
  s.z = a.z + (c.z - a.z) * f;
  let hx = c.x - a.x;
  let hz = c.z - a.z;
  const n = Math.hypot(hx, hz) || 1;
  hx /= n;
  hz /= n;
  if (outward) [hx, hz] = [-hx, -hz];
  s.yaw = Math.atan2(-hz, hx);
}

/**
 * Advances the lot. Only one car moves through the aisle at a time, a random pause follows every manoeuvre, and
 * the next one is picked at random among the bays that are due (not in index order).
 */
export function stepParking(spots: Lot, dt: number, rand: () => number): boolean {
  let busy = false;
  spots.forEach((s, i) => {
    const b = BAYS[i];
    const len = pathLen(b);
    if (s.state === 'arriving') {
      s.d = Math.min(len, s.d + SPEED * dt);
      place(s, b, s.d, false);
      if (s.d >= len) {
        s.state = 'parked';
        s.wait = 25 + rand() * 45;
        spots.cool = 6 + rand() * 24;
      }
    } else if (s.state === 'leaving') {
      s.d = Math.max(0, s.d - SPEED * dt);
      place(s, b, s.d, true);
      if (s.d <= 0) {
        s.state = 'empty';
        s.hold = false;
        s.wait = 10 + rand() * 30;
        spots.cool = 6 + rand() * 24;
      }
    } else {
      s.wait -= dt;
      if (s.state === 'parked') place(s, b, len, false);
    }
    if (s.state === 'arriving' || s.state === 'leaving') busy = true;
  });
  spots.cool -= dt;
  if (!busy && spots.cool <= 0) {
    const due = spots.map((_, i) => i).filter((i) => spots[i].wait <= 0 && !(spots[i].state === 'parked' && spots[i].hold));
    if (due.length) {
      const i = due[Math.floor(rand() * due.length)];
      const s = spots[i];
      busy = true;
      if (s.state === 'empty') {
        s.state = 'arriving';
        s.d = 0;
        place(s, BAYS[i], 0, false);
      } else {
        s.state = 'leaving';
        place(s, BAYS[i], s.d, true);
      }
    }
  }
  return busy;
}
