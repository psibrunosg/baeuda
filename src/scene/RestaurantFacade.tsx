import * as THREE from 'three';
import { Sign, signTexture, write } from './maps/stationSigns';
import { houseGlassMaterial } from './toyBuildings';
import { ball, box, cyl, merge, once, paint, rbox, toyMaterial } from './toyKit';

const BRICK = '#8c3b2e';
const WINE = '#7f1d1d';
const DARK_WOOD = '#4a2c1d';
const CREAM = '#f6f1e4';
const BRASS = '#d4a017';

/**
 * Fits the 1.2 x 1.5 footprint of RESTAURANT_TOWN_OBSTACLES, front on +z, origin at its centre.
 * `solid` and `glow` stay inside the footprint; `front` is the step in front of the door (z up to 1.3).
 */
export function restaurantFacadeGeometry() {
  return once('restaurantFacade', () => {
    const solid: THREE.BufferGeometry[] = [
      // narrow brick house with a cream cornice and a dark roof
      paint(box(1.16, 1.2, 1.2), BRICK, { at: [0, 0.6, -0.14] }),
      paint(box(1.18, 0.08, 1.22), CREAM, { at: [0, 1.24, -0.13] }),
      paint(box(1.1, 0.22, 1.1), '#3f3f46', { at: [0, 1.39, -0.2] }),
      // door with brass handle, in the middle
      paint(rbox(0.32, 0.6, 0.05, 0.015), DARK_WOOD, { at: [0, 0.3, 0.46] }),
      paint(ball(0.018, 8, 6), BRASS, { at: [0.11, 0.3, 0.49] }),
      // window frames either side
      ...[-0.38, 0.38].map((x) => paint(box(0.3, 0.36, 0.03), CREAM, { at: [x, 0.52, 0.455] })),
      // wine-red awning, short of the footprint's front edge
      paint(box(1.14, 0.035, 0.28), WINE, { rot: [0.35, 0, 0], at: [0, 0.86, 0.59] }),
      ...[-0.5, -0.25, 0, 0.25, 0.5].map((x) => paint(box(0.12, 0.05, 0.012), CREAM, { at: [x, 0.8, 0.725] })),
      // two little lanterns beside the door
      ...[-0.22, 0.22].map((x) => paint(cyl(0.025, 0.025, 0.02, 8), '#1f2937', { at: [x, 0.66, 0.48] })),
    ];
    const glow: THREE.BufferGeometry[] = [
      ...[-0.38, 0.38].map((x) => paint(box(0.24, 0.3, 0.02), '#ffd9a0', { at: [x, 0.52, 0.47], shade: 0.2 })),
      paint(box(0.18, 0.16, 0.02), '#ffd9a0', { at: [0, 0.46, 0.488], shade: 0.2 }),
      ...[-0.22, 0.22].map((x) => paint(box(0.04, 0.06, 0.04), '#fde68a', { at: [x, 0.62, 0.48], shade: 0 })),
    ];
    const front: THREE.BufferGeometry[] = [paint(box(0.5, 0.012, 0.5), '#cbd5e1', { at: [0, 0.006, 1.0], shade: 0 })];
    return { solid: merge(solid), glow: merge(glow), front: merge(front) };
  });
}

/** Cozy Bistro squeezed between two houses; `position` is the centre of the footprint. */
export function RestaurantTownGate({ position, isNight }: { position: [number, number, number]; isNight: boolean }) {
  const { solid, glow, front } = restaurantFacadeGeometry();
  const sign = signTexture('restaurant', 512, 100, (c) => {
    c.fillStyle = WINE;
    c.fillRect(0, 0, 512, 100);
    write(c, 'BISTRO', 256, 54, 64, '#fde68a');
  });
  return (
    <group position={position}>
      <mesh geometry={solid} material={toyMaterial()} castShadow receiveShadow />
      <mesh geometry={glow} material={houseGlassMaterial(isNight)} />
      <mesh geometry={front} material={toyMaterial()} receiveShadow />
      <Sign texture={sign} size={[0.9, 0.18]} fallback={WINE} position={[0, 1.07, 0.455]} />
    </group>
  );
}
