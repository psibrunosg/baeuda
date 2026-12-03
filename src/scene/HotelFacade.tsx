import * as THREE from 'three';
import { Sign, signTexture, write } from './maps/stationSigns';
import { houseGlassMaterial, ToyAwning } from './toyBuildings';
import { box, cyl, merge, once, paint, rbox, toyMaterial } from './toyKit';

const NAVY = '#1e3a5f';
const CREAM = '#fdf6e3';
const SAND = '#f2d9a8';
const BRASS = '#d4a017';
const AWNING = [NAVY, CREAM, NAVY, CREAM, NAVY] as const;

/**
 * Fits the 2.0 x 1.8 footprint of HOTEL_TOWN_OBSTACLES, front on +z (the sea), origin at its centre.
 * `solid` and `glow` stay inside the footprint; `front` is the mat in front of the door (z up to 1.15).
 */
export function hotelFacadeGeometry() {
  return once('hotelFacade', () => {
    const solid: THREE.BufferGeometry[] = [
      paint(rbox(1.96, 0.16, 1.72, 0.03), '#cbd5e1', { at: [0, 0.08, 0], shade: 0.3 }),
      paint(rbox(1.86, 2.3, 1.6, 0.05, 2), SAND, { at: [0, 1.3, -0.02], shade: 0.2 }),
      paint(box(1.92, 0.08, 1.66), CREAM, { at: [0, 1.36, -0.02] }),
      paint(box(1.96, 0.14, 1.72), NAVY, { at: [0, 2.5, -0.02] }),
      paint(rbox(1.3, 0.2, 1.1, 0.04), NAVY, { at: [0, 2.66, -0.02] }),
      // door frame, ground-floor window frames
      paint(rbox(0.66, 0.98, 0.05, 0.015), CREAM, { at: [0, 0.65, 0.79] }),
      ...[-0.66, 0.66].map((x) => paint(rbox(0.42, 0.6, 0.05, 0.015), CREAM, { at: [x, 0.74, 0.79] })),
      // upper windows and the little balcony in the middle
      ...[-0.62, 0, 0.62].map((x) => paint(rbox(0.4, 0.56, 0.05, 0.015), CREAM, { at: [x, 1.9, 0.79] })),
      paint(box(0.7, 0.05, 0.14), CREAM, { at: [0, 1.58, 0.83] }),
      paint(box(0.7, 0.03, 0.03), NAVY, { at: [0, 1.78, 0.88], shade: 0 }),
      ...Array.from({ length: 7 }, (_, i) => paint(box(0.018, 0.18, 0.018), NAVY, { at: [-0.33 + i * 0.11, 1.69, 0.88], shade: 0 })),
      paint(cyl(0.018, 0.018, 0.06, 8), BRASS, { at: [0.14, 0.65, 0.88], shade: 0 }),
    ];
    const glow: THREE.BufferGeometry[] = [
      paint(box(0.54, 0.86, 0.02), '#e6f6ff', { at: [0, 0.64, 0.83], shade: 0.2 }),
      ...[-0.66, 0.66].map((x) => paint(box(0.34, 0.52, 0.02), '#e6f6ff', { at: [x, 0.74, 0.83], shade: 0.3 })),
      ...[-0.62, 0, 0.62].map((x) => paint(box(0.32, 0.48, 0.02), '#e6f6ff', { at: [x, 1.9, 0.83], shade: 0.3 })),
    ];
    const front: THREE.BufferGeometry[] = [paint(box(0.8, 0.012, 0.3), NAVY, { at: [0, 0.006, 1.0], shade: 0 })];
    return { solid: merge(solid), glow: merge(glow), front: merge(front) };
  });
}

/** Harbor View Hotel south of the south avenue; `position` is the centre of the building's footprint. */
export function HotelTownGate({ position, isNight }: { position: [number, number, number]; isNight: boolean }) {
  const { solid, glow, front } = hotelFacadeGeometry();
  const sign = signTexture('hotel', 512, 100, (c) => {
    c.fillStyle = NAVY;
    c.fillRect(0, 0, 512, 100);
    write(c, 'HOTEL', 256, 54, 72, '#fbbf24');
  });
  return (
    <group position={position}>
      <mesh geometry={solid} material={toyMaterial()} castShadow receiveShadow />
      <mesh geometry={glow} material={houseGlassMaterial(isNight)} />
      <mesh geometry={front} material={toyMaterial()} receiveShadow />
      <group position={[0, 1.2, 0.98]}>
        <ToyAwning colors={AWNING} stripe={0.2} depth={0.4} front={1} />
      </group>
      <Sign texture={sign} size={[1.2, 0.24]} fallback={NAVY} position={[0, 2.34, 0.81]} />
    </group>
  );
}
