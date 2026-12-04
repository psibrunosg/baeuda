import * as THREE from 'three';
import { Sign, signTexture, write } from './maps/stationSigns';
import { houseGlassMaterial } from './toyBuildings';
import { ball, box, cyl, merge, once, paint, rbox, ring, toyMaterial } from './toyKit';

const IRON = '#2f6b4f';
const STONE = '#cbd5e1';
const METAL = '#94a3b8';
const GRASS = '#6b9a5e';
const NAVY = '#141b33';
const HALF = Math.PI / 2;

/**
 * Fits the 1.8 x 1.5 footprint of OBSERVATORY_TOWN_OBSTACLES, front on +z, origin at its centre.
 * `solid` and `glow` stay inside the footprint; `front` is the path in front of the door (z up to 1.07).
 */
export function observatoryFacadeGeometry() {
  return once('observatoryFacade', () => {
    const solid: THREE.BufferGeometry[] = [
      // low hill
      paint(cyl(0.7, 0.74, 0.28, 24), GRASS, { scale: [1.2, 1, 1], at: [0, 0.14, 0], shade: 0.3 }),
      // dome drum, metal dome, open slit and the telescope peeking out
      paint(cyl(0.42, 0.44, 0.42, 20), STONE, { at: [0.36, 0.49, -0.12] }),
      paint(new THREE.SphereGeometry(0.44, 20, 10, 0, Math.PI * 2, 0, HALF), METAL, { at: [0.36, 0.7, -0.12] }),
      paint(ring(0.43, 0.04, HALF, 14), NAVY, { rot: [0, -HALF, 0], at: [0.36, 0.7, -0.12], shade: 0 }),
      paint(cyl(0.05, 0.07, 0.4, 10), '#d4a017', { rot: [0.8, 0, 0], at: [0.36, 1.12, 0.24], shade: 0 }),
      // greenhouse frame: posts, ridge and rafters
      ...[-0.78, -0.12].flatMap((x) => [-0.42, 0.32].map((z) => paint(box(0.04, 0.5, 0.04), IRON, { at: [x, 0.52, z] }))),
      ...[-0.42, -0.05, 0.32].map((z) => paint(ring(0.33, 0.022, Math.PI, 14), IRON, { at: [-0.45, 0.77, z] })),
      paint(box(0.04, 0.04, 0.78), IRON, { at: [-0.45, 1.1, -0.05] }),
      // door under the dome
      paint(rbox(0.34, 0.5, 0.08, 0.02), IRON, { at: [0.36, 0.4, 0.5] }),
      paint(ball(0.016, 8, 6), '#d4a017', { at: [0.45, 0.4, 0.55], shade: 0 }),
    ];
    const glow: THREE.BufferGeometry[] = [
      paint(box(0.62, 0.44, 0.7), '#cdeee0', { at: [-0.45, 0.52, -0.05], shade: 0.3 }),
      paint(cyl(0.3, 0.3, 0.68, 16), '#cdeee0', { rot: [HALF, 0, 0], at: [-0.45, 0.74, -0.05], shade: 0.2 }),
      paint(box(0.2, 0.3, 0.02), '#e6f6ff', { at: [0.36, 0.45, 0.55], shade: 0.2 }),
    ];
    const front: THREE.BufferGeometry[] = [paint(box(0.4, 0.012, 0.35), STONE, { at: [0.36, 0.006, 0.89], shade: 0 })];
    return { solid: merge(solid), glow: merge(glow), front: merge(front) };
  });
}

/** Greenhouse and dome on a low hill; `position` is the centre of the footprint. */
export function ObservatoryTownGate({ position, isNight }: { position: [number, number, number]; isNight: boolean }) {
  const { solid, glow, front } = observatoryFacadeGeometry();
  const sign = signTexture('observatory', 512, 100, (c) => {
    c.fillStyle = NAVY;
    c.fillRect(0, 0, 512, 100);
    write(c, 'OBSERVATORY', 256, 54, 64, '#fbbf24');
  });
  return (
    <group position={position}>
      <mesh geometry={solid} material={toyMaterial()} castShadow receiveShadow />
      <mesh geometry={glow} material={houseGlassMaterial(isNight)} />
      <mesh geometry={front} material={toyMaterial()} receiveShadow />
      <Sign texture={sign} size={[0.9, 0.18]} fallback={NAVY} position={[-0.36, 0.2, 0.745]} />
    </group>
  );
}
