import * as THREE from 'three';
import { Sign, signTexture, write } from './maps/stationSigns';
import { houseGlassMaterial, ToyAwning } from './toyBuildings';
import { box, cyl, merge, once, paint, rbox, toyMaterial } from './toyKit';

const HALF = Math.PI / 2;
const MINT = '#e6f7f3';
const TEAL = '#0d9488';
const RED = '#dc2626';
const STEEL = '#94a3b8';
const AWNING = [TEAL, '#f8fafc', TEAL, '#f8fafc', TEAL, '#f8fafc', TEAL] as const;

/**
 * Fits the 2.5 x 2.0 half-boxes of HOSPITAL_TOWN_OBSTACLES, front on +z, origin at the centre of the footprint.
 * `solid` and `glow` stay inside the footprint; `front` is the mat, the bench and the toy ambulance in front of it (z up to 1.3).
 */
export function hospitalFacadeGeometry() {
  return once('hospitalFacade', () => {
    const solid: THREE.BufferGeometry[] = [
      paint(rbox(2.4, 0.16, 1.8, 0.03), '#cbd5e1', { at: [0, 0.08, 0], shade: 0.3 }),
      paint(rbox(2.3, 1.5, 1.7, 0.05, 2), MINT, { at: [0, 0.91, 0], shade: 0.2 }),
      paint(box(2.34, 0.32, 1.74), '#5eead4', { at: [0, 1.5, 0], shade: 0.15 }),
      paint(box(2.4, 0.1, 1.8), '#e2e8f0', { at: [0, 1.71, 0] }),
      // glass door frame and two window frames
      paint(rbox(0.94, 0.98, 0.05, 0.015), '#f8fafc', { at: [0, 0.66, 0.86] }),
      ...[-0.8, 0.8].flatMap((x) => [
        paint(rbox(0.7, 0.7, 0.05, 0.015), '#f8fafc', { at: [x, 0.78, 0.86] }),
        paint(rbox(0.76, 0.06, 0.1, 0.015), '#cbd5e1', { at: [x, 0.4, 0.88] }),
      ]),
      // roof sign: a red cross on a white plate, held by two posts
      paint(rbox(0.6, 0.6, 0.08, 0.03, 2), '#f8fafc', { at: [0, 2.08, 0.1] }),
      paint(box(0.4, 0.13, 0.03), RED, { at: [0, 2.08, 0.15], shade: 0 }),
      paint(box(0.13, 0.4, 0.03), RED, { at: [0, 2.08, 0.15], shade: 0 }),
      ...[-0.2, 0.2].map((x) => paint(box(0.04, 0.12, 0.04), STEEL, { at: [x, 1.8, 0.1], shade: 0 })),
    ];
    const glow: THREE.BufferGeometry[] = [
      paint(box(0.38, 0.86, 0.02), '#e6f6ff', { at: [-0.2, 0.66, 0.9], shade: 0.2 }),
      paint(box(0.38, 0.86, 0.02), '#e6f6ff', { at: [0.2, 0.66, 0.9], shade: 0.2 }),
      ...[-0.8, 0.8].map((x) => paint(box(0.62, 0.62, 0.02), '#e6f6ff', { at: [x, 0.78, 0.9], shade: 0.3 })),
    ];
    // door mat, a bench on the west side and a small toy ambulance on the east
    const front: THREE.BufferGeometry[] = [
      paint(box(1.0, 0.012, 0.4), '#334155', { at: [0, 0.006, 1.05], shade: 0 }),
      paint(box(0.5, 0.04, 0.2), '#a16207', { at: [-0.95, 0.3, 1.1] }),
      paint(box(0.5, 0.2, 0.03), TEAL, { at: [-0.95, 0.42, 1.0] }),
      ...[-0.2, 0.2].flatMap((x) => [1.02, 1.18].map((z) => paint(box(0.03, 0.28, 0.03), STEEL, { at: [-0.95 + x, 0.14, z], shade: 0 }))),
      paint(rbox(0.42, 0.17, 0.2, 0.03, 2), '#f8fafc', { at: [0.95, 0.2, 1.1] }),
      paint(rbox(0.16, 0.13, 0.2, 0.03, 2), '#f8fafc', { at: [1.06, 0.31, 1.1] }),
      paint(box(0.43, 0.035, 0.205), RED, { at: [0.95, 0.19, 1.1], shade: 0 }),
      paint(box(0.05, 0.016, 0.205), '#2563eb', { at: [0.91, 0.3, 1.1], shade: 0 }),
      paint(box(0.04, 0.012, 0.012), RED, { at: [0.88, 0.25, 1.206], shade: 0 }),
      paint(box(0.012, 0.04, 0.012), RED, { at: [0.88, 0.25, 1.206], shade: 0 }),
      ...[-0.14, 0.14].flatMap((x) => [1.0, 1.2].map((z) => paint(cyl(0.04, 0.04, 0.03, 10), '#1f2937', { rot: [HALF, 0, 0], at: [0.95 + x, 0.04, z + (z > 1.1 ? 0.012 : -0.012)], shade: 0 }))),
    ];
    return { solid: merge(solid), glow: merge(glow), front: merge(front) };
  });
}

/** Clinic in the north park; `position` is the centre of the building's footprint. */
export function HospitalTownGate({ position, isNight }: { position: [number, number, number]; isNight: boolean }) {
  const { solid, glow, front } = hospitalFacadeGeometry();
  const sign = signTexture('hospital', 512, 90, (c) => {
    c.fillStyle = TEAL;
    c.fillRect(0, 0, 512, 90);
    write(c, 'Clinic', 256, 48, 62, '#ffffff');
  });
  return (
    <group position={position}>
      <mesh geometry={solid} material={toyMaterial()} castShadow receiveShadow />
      <mesh geometry={glow} material={houseGlassMaterial(isNight)} />
      <mesh geometry={front} material={toyMaterial()} castShadow receiveShadow />
      <group position={[0, 1.2, 1.1]}>
        <ToyAwning colors={AWNING} stripe={0.33} depth={0.5} front={1} />
      </group>
      <Sign texture={sign} size={[1.7, 0.28]} fallback={TEAL} position={[0, 1.5, 0.875]} />
    </group>
  );
}
