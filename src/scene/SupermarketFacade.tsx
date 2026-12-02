import * as THREE from 'three';
import { Sign, signTexture, write } from './maps/stationSigns';
import { houseGlassMaterial, ToyAwning } from './toyBuildings';
import { box, cyl, merge, once, paint, rbox, ring, toyMaterial } from './toyKit';

const HALF = Math.PI / 2;
const CREAM = '#f3ead8';
const GREEN = '#16a34a';
const RED = '#dc2626';
const STEEL = '#94a3b8';
const AWNING = [GREEN, '#f8fafc', GREEN, '#f8fafc', GREEN, '#f8fafc', GREEN] as const;

/**
 * Fits the 2.5 x 2.0 half-boxes of SUPERMARKET_TOWN_OBSTACLES, front on +z, origin at the centre of the footprint.
 * `solid` and `glow` stay inside the footprint; `front` is the cart, the baskets and the mat in front of it (z up to 1.35).
 */
export function supermarketFacadeGeometry() {
  return once('supermarketFacade', () => {
    const solid: THREE.BufferGeometry[] = [
      paint(rbox(2.4, 0.16, 1.8, 0.03), '#cbd5e1', { at: [0, 0.08, 0], shade: 0.3 }),
      paint(rbox(2.3, 1.5, 1.7, 0.05, 2), CREAM, { at: [0, 0.91, 0], shade: 0.2 }),
      paint(box(2.34, 0.32, 1.74), GREEN, { at: [0, 1.5, 0], shade: 0.15 }),
      paint(box(2.4, 0.1, 1.8), '#e2e8f0', { at: [0, 1.71, 0] }),
      // sliding door frame and two window frames
      paint(rbox(0.94, 0.98, 0.05, 0.015), '#f8fafc', { at: [0, 0.66, 0.86] }),
      ...[-0.8, 0.8].flatMap((x) => [
        paint(rbox(0.7, 0.7, 0.05, 0.015), '#f8fafc', { at: [x, 0.78, 0.86] }),
        paint(rbox(0.76, 0.06, 0.1, 0.015), '#cbd5e1', { at: [x, 0.4, 0.88] }),
      ]),
      // iconic roof sign: a red basket with an apple and a green fruit, handle over it
      paint(rbox(0.52, 0.2, 0.34, 0.04, 2), RED, { at: [0, 1.86, 0.1] }),
      paint(ring(0.2, 0.015, Math.PI, 16), RED, { at: [0, 1.95, 0.1], shade: 0 }),
      paint(new THREE.SphereGeometry(0.085, 10, 8), '#ef4444', { at: [-0.1, 2.0, 0.1] }),
      paint(new THREE.SphereGeometry(0.075, 10, 8), '#84cc16', { at: [0.1, 1.99, 0.1] }),
    ];
    const glow: THREE.BufferGeometry[] = [
      paint(box(0.38, 0.86, 0.02), '#e6f6ff', { at: [-0.2, 0.66, 0.9], shade: 0.2 }),
      paint(box(0.38, 0.86, 0.02), '#e6f6ff', { at: [0.2, 0.66, 0.9], shade: 0.2 }),
      ...[-0.8, 0.8].map((x) => paint(box(0.62, 0.62, 0.02), '#e6f6ff', { at: [x, 0.78, 0.9], shade: 0.3 })),
    ];
    // door mat, a mini cart on the east side and the stack of hand baskets on the west
    const front: THREE.BufferGeometry[] = [
      paint(box(1.0, 0.012, 0.4), '#374151', { at: [0, 0.006, 1.05], shade: 0 }),
      paint(box(0.3, 0.02, 0.45), STEEL, { at: [0.95, 0.25, 1.1], shade: 0.1 }),
      ...[-0.15, 0.15].map((x) => paint(box(0.015, 0.2, 0.45), STEEL, { at: [0.95 + x, 0.36, 1.1], shade: 0 })),
      ...[-0.225, 0.225].map((z) => paint(box(0.3, 0.2, 0.015), STEEL, { at: [0.95, 0.36, 1.1 + z], shade: 0 })),
      paint(cyl(0.015, 0.015, 0.32, 8), RED, { rot: [0, 0, HALF], at: [0.95, 0.62, 1.32], shade: 0 }),
      ...[-0.15, 0.15].map((x) => paint(box(0.015, 0.28, 0.015), RED, { at: [0.95 + x, 0.47, 1.32], shade: 0 })),
      ...[-0.12, 0.12].flatMap((x) => [-0.18, 0.18].map((z) => paint(cyl(0.04, 0.04, 0.03, 10), '#1f2937', { rot: [0, 0, HALF], at: [0.95 + x, 0.04, 1.1 + z], shade: 0 }))),
      ...[0, 0.07].map((y) => paint(rbox(0.4, 0.16, 0.28, 0.02), RED, { at: [-0.95, 0.09 + y, 1.05], shade: 0.15 })),
    ];
    return { solid: merge(solid), glow: merge(glow), front: merge(front) };
  });
}

/** Supermarket on the east bank; `position` is the centre of the building's footprint. */
export function SupermarketTownGate({ position, isNight }: { position: [number, number, number]; isNight: boolean }) {
  const { solid, glow, front } = supermarketFacadeGeometry();
  const sign = signTexture('supermarket', 512, 90, (c) => {
    c.fillStyle = GREEN;
    c.fillRect(0, 0, 512, 90);
    write(c, 'Supermarket', 256, 48, 62, '#ffffff');
  });
  return (
    <group position={position}>
      <mesh geometry={solid} material={toyMaterial()} castShadow receiveShadow />
      <mesh geometry={glow} material={houseGlassMaterial(isNight)} />
      <mesh geometry={front} material={toyMaterial()} castShadow receiveShadow />
      <group position={[0, 1.2, 1.1]}>
        <ToyAwning colors={AWNING} stripe={0.33} depth={0.5} front={1} />
      </group>
      <Sign texture={sign} size={[1.7, 0.28]} fallback={GREEN} position={[0, 1.5, 0.875]} />
    </group>
  );
}
