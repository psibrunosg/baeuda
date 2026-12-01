import * as THREE from 'three';
import { Sign, signTexture, write } from './maps/stationSigns';
import { houseGlassMaterial, ToyRoof } from './toyBuildings';
import { box, cyl, merge, once, paint, rbox, ring, toyMaterial } from './toyKit';

const HALF = Math.PI / 2;
const CREAM = '#f6ead3';
const BRICK = '#b45f3c';
const IRON = '#27313f';
const GREEN = '#1f5c4a';
const BRASS = '#d4a017';

/** Fits the 2.6 x 1.9 lot of STATION_TOWN_OBSTACLES, front on +z. `solid` is every opaque part; `glow` is windows and clock face. */
export function stationGateGeometry() {
  return once('stationGate', () => {
    const hand = (length: number, turns: number, z: number) =>
      paint(box(0.014, length, 0.01).translate(0, length / 2, 0), IRON, { rot: [0, 0, -turns * Math.PI * 2], at: [0, 2.3, z], shade: 0 });
    const solid: THREE.BufferGeometry[] = [
      paint(rbox(2.5, 1.8, 1.8, 0.05, 2), BRICK, { at: [0, 0.9, 0], shade: 0.2 }),
      paint(rbox(2.6, 0.22, 1.9, 0.04), '#cfc0a8', { at: [0, 0.11, 0], shade: 0.3 }),
      paint(box(2.54, 0.07, 1.84), CREAM, { at: [0, 1.8, 0] }),
      // clock gable over the entrance
      paint(rbox(0.9, 0.62, 0.34, 0.04), BRICK, { at: [0, 2.2, 0.5] }),
      paint(new THREE.ConeGeometry(0.62, 0.34, 4).rotateY(Math.PI / 4).scale(1.2, 1, 0.46), GREEN, { at: [0, 2.68, 0.5] }),
      paint(ring(0.21, 0.028, Math.PI * 2, 24), CREAM, { at: [0, 2.3, 0.68] }),
      hand(0.1, (8 + 55 / 60) / 12, 0.696),
      hand(0.15, 55 / 60, 0.7),
      // arched entrance with double doors, brass knobs and steps
      paint(rbox(0.9, 1.0, 0.1, 0.02), CREAM, { at: [0, 0.58, 0.9] }),
      paint(new THREE.CylinderGeometry(0.45, 0.45, 0.1, 24, 1, false, -HALF, Math.PI).rotateX(-HALF), CREAM, { at: [0, 1.08, 0.9] }),
      ...[-0.19, 0.19].map((x) => paint(rbox(0.34, 0.86, 0.06, 0.015), GREEN, { at: [x, 0.5, 0.95] })),
      paint(new THREE.CylinderGeometry(0.38, 0.38, 0.06, 24, 1, false, -HALF, Math.PI).rotateX(-HALF), GREEN, { at: [0, 0.93, 0.95] }),
      ...[-0.05, 0.05].map((x) => paint(box(0.03, 0.03, 0.03), BRASS, { at: [x, 0.5, 0.99] })),
      paint(rbox(1.1, 0.07, 0.2, 0.02), '#d8cbb4', { at: [0, 0.035, 1.02] }),
      // sign board above the arch
      paint(rbox(1.5, 0.26, 0.07, 0.02), IRON, { at: [0, 1.68, 0.9] }),
      // lanterns beside the door
      ...[-0.65, 0.65].map((x) => paint(cyl(0.012, 0.012, 0.3, 6), IRON, { at: [x, 1.15, 0.93] })),
    ];
    const glow: THREE.BufferGeometry[] = [
      paint(cyl(0.2, 0.2, 0.02, 24), '#fffbeb', { rot: [HALF, 0, 0], at: [0, 2.3, 0.69], shade: 0 }),
      ...[-0.65, 0.65].map((x) => paint(new THREE.SphereGeometry(0.06, 10, 8), '#fff0a8', { at: [x, 1.33, 0.93], shade: 0 })),
    ];
    for (const x of [-1.0, 1.0]) {
      glow.push(paint(box(0.34, 0.6, 0.02), '#fff0a8', { at: [x, 0.85, 0.905], shade: 0.3 }));
      solid.push(
        paint(rbox(0.46, 0.07, 0.07, 0.015), CREAM, { at: [x, 1.2, 0.91] }),
        paint(rbox(0.48, 0.07, 0.1, 0.018), CREAM, { at: [x, 0.5, 0.92] }),
        paint(box(0.024, 0.6, 0.04), CREAM, { at: [x, 0.85, 0.92] }),
        ...[-1, 1].map((s) => paint(box(0.035, 0.6, 0.05), CREAM, { at: [x + s * 0.19, 0.85, 0.915] })),
      );
    }
    return { solid: merge(solid), glow: merge(glow) };
  });
}

/** Entrance of Grand Station in the north-east corner of the town; `position` is the centre of the building's footprint. */
export function StationTownGate({ position, isNight }: { position: [number, number, number]; isNight: boolean }) {
  const { solid, glow } = stationGateGeometry();
  const sign = signTexture('gate', 512, 90, (c) => {
    c.fillStyle = IRON;
    c.fillRect(0, 0, 512, 90);
    write(c, 'GRAND STATION', 256, 48, 62, '#facc15');
  });
  return (
    <group position={position}>
      <mesh geometry={solid} material={toyMaterial()} castShadow receiveShadow />
      <mesh geometry={glow} material={houseGlassMaterial(isNight)} />
      <ToyRoof position={[0, 1.93, 0]} width={2.76} depth={1.96} color="#3f6f64" />
      <Sign texture={sign} size={[1.42, 0.2]} fallback={IRON} position={[0, 1.68, 0.94]} />
    </group>
  );
}
