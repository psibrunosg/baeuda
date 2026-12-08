import * as THREE from 'three';
import { Sign, signTexture, write } from './maps/stationSigns';
import { houseGlassMaterial } from './toyBuildings';
import { ball, box, merge, once, paint, toyMaterial } from './toyKit';

const STUCCO = '#f1e4c8';
const DEEP_RED = '#7f1d1d';
const GOLD = '#d4a017';
const BULB = '#fef08a';

/**
 * Fits the 0.9 x 1.2 footprint of CINEMA_TOWN_OBSTACLES, front on +z, origin at its centre.
 * `solid`, `glow` and `bulbs` stay inside the footprint; `front` is the red carpet before the door.
 */
export function cinemaFacadeGeometry() {
  return once('cinemaFacade', () => {
    const solid: THREE.BufferGeometry[] = [
      // narrow art-deco block on a red plinth, with a stepped crown
      paint(box(0.88, 0.12, 1.14), DEEP_RED, { at: [0, 0.06, -0.03] }),
      paint(box(0.86, 1.3, 0.95), STUCCO, { at: [0, 0.77, -0.12] }),
      paint(box(0.88, 0.05, 0.95), GOLD, { at: [0, 1.44, -0.12] }),
      paint(box(0.6, 0.18, 0.7), STUCCO, { at: [0, 1.55, -0.2] }),
      paint(box(0.36, 0.16, 0.5), STUCCO, { at: [0, 1.72, -0.25] }),
      paint(box(0.38, 0.03, 0.52), GOLD, { at: [0, 1.81, -0.25] }),
      // gold pilasters, a dark red double door with brass handles
      ...[-0.4, -0.22, 0.22, 0.4].map((x) => paint(box(0.04, 1.2, 0.03), GOLD, { at: [x, 0.78, 0.365] })),
      paint(box(0.34, 0.56, 0.04), DEEP_RED, { at: [0, 0.4, 0.37] }),
      paint(box(0.012, 0.56, 0.045), GOLD, { at: [0, 0.4, 0.372] }),
      ...[-0.035, 0.035].map((x) => paint(ball(0.014, 8, 6), GOLD, { at: [x, 0.4, 0.398] })),
      // the marquee: canopy and the frame of its sign
      paint(box(0.86, 0.05, 0.24), DEEP_RED, { at: [0, 0.72, 0.47] }),
      paint(box(0.84, 0.18, 0.03), GOLD, { at: [0, 0.84, 0.57] }),
      // the blade sign standing on the canopy
      paint(box(0.2, 0.62, 0.05), DEEP_RED, { at: [0, 1.2, 0.395] }),
    ];
    const glow: THREE.BufferGeometry[] = [
      // two lit poster cases either side of the door
      ...[-0.31, 0.31].map((x, i) => paint(box(0.13, 0.32, 0.02), i ? '#7dd3fc' : '#fde047', { at: [x, 0.42, 0.37], shade: 0.1 })),
    ];
    const bulbs: THREE.BufferGeometry[] = [
      ...Array.from({ length: 11 }, (_, i) => -0.38 + i * 0.076).flatMap((x) => [0.94, 0.745].map((y) => paint(ball(0.016, 8, 6), BULB, { at: [x, y, 0.575], shade: 0 }))),
      ...[0.95, 1.1, 1.25, 1.4].flatMap((y) => [-0.085, 0.085].map((x) => paint(ball(0.014, 8, 6), BULB, { at: [x, y, 0.42], shade: 0 }))),
    ];
    const front: THREE.BufferGeometry[] = [paint(box(0.36, 0.012, 0.5), '#b91c1c', { at: [0, 0.006, 0.85], shade: 0 })];
    return { solid: merge(solid), glow: merge(glow), bulbs: merge(bulbs), front: merge(front) };
  });
}

/** Baeuda Cinema squeezed between the east-centre street and the river; `position` is the centre of the footprint. */
export function CinemaTownGate({ position, isNight }: { position: [number, number, number]; isNight: boolean }) {
  const { solid, glow, bulbs, front } = cinemaFacadeGeometry();
  const marquee = signTexture('cinema-marquee', 512, 100, (c) => {
    c.fillStyle = '#1f1418';
    c.fillRect(0, 0, 512, 100);
    write(c, 'BAEUDA CINEMA', 256, 54, 60, '#fde68a');
  });
  const blade = signTexture('cinema-blade', 64, 256, (c) => {
    c.fillStyle = DEEP_RED;
    c.fillRect(0, 0, 64, 256);
    'MOVIE'.split('').forEach((ch, i) => write(c, ch, 32, 30 + i * 49, 44, '#fde68a'));
  });
  return (
    <group position={position}>
      <mesh geometry={solid} material={toyMaterial()} castShadow receiveShadow />
      <mesh geometry={glow} material={houseGlassMaterial(isNight)} />
      <mesh geometry={bulbs} material={toyMaterial('glow')} />
      <mesh geometry={front} material={toyMaterial()} receiveShadow />
      <Sign texture={marquee} size={[0.78, 0.14]} fallback="#1f1418" position={[0, 0.84, 0.587]} />
      <Sign texture={blade} size={[0.14, 0.56]} fallback={DEEP_RED} position={[0, 1.2, 0.422]} />
    </group>
  );
}
