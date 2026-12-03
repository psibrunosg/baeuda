import * as THREE from 'three';
import { Sign, signTexture, write } from './maps/stationSigns';
import { houseGlassMaterial } from './toyBuildings';
import { box, cyl, merge, once, paint, rbox, toyMaterial } from './toyKit';

const STONE = '#efe6d2';
const TRIM = '#d6c7a5';
const WINE = '#9f1239';
const BRASS = '#c9a227';

/**
 * Fits the 2.5 x 2.0 half-boxes of MUSEUM_TOWN_OBSTACLES, front on +z, origin at the centre of the footprint.
 * `solid` and `glow` stay inside the footprint; `front` is the mat and the rope posts (z up to 1.3).
 */
export function museumFacadeGeometry() {
  return once('museumFacade', () => {
    const pediment = new THREE.Shape([new THREE.Vector2(-1.2, 0), new THREE.Vector2(1.2, 0), new THREE.Vector2(0, 0.55)]);
    const solid: THREE.BufferGeometry[] = [
      paint(box(2.46, 0.08, 1.98), '#b8b0a0', { at: [0, 0.04, 0] }),
      paint(box(2.36, 0.08, 1.9), TRIM, { at: [0, 0.12, 0] }),
      paint(rbox(2.2, 1.4, 1.4, 0.03, 2), STONE, { at: [0, 0.86, -0.2], shade: 0.2 }),
      paint(box(2.4, 0.18, 1.9), TRIM, { at: [0, 1.65, 0] }),
      paint(new THREE.ExtrudeGeometry(pediment, { depth: 1.84, bevelEnabled: false }), STONE, { at: [0, 1.74, -0.92], shade: 0.1 }),
      ...[-0.98, -0.42, 0.42, 0.98].flatMap((x) => [
        paint(cyl(0.085, 0.1, 1.3, 14), '#f8f4ea', { at: [x, 0.86, 0.72], shade: 0.2 }),
        paint(box(0.26, 0.08, 0.26), TRIM, { at: [x, 0.2, 0.72] }),
        paint(box(0.26, 0.08, 0.26), TRIM, { at: [x, 1.52, 0.72] }),
      ]),
      paint(box(0.62, 1.02, 0.05), '#5a3827', { at: [0, 0.67, 0.51] }),
      paint(cyl(0.03, 0.03, 0.03, 8), BRASS, { rot: [Math.PI / 2, 0, 0], at: [0.1, 0.65, 0.55] }),
      // banners between the outer columns
      ...[-0.7, 0.7].map((x) => paint(box(0.26, 0.8, 0.02), WINE, { at: [x, 0.98, 0.52], shade: 0.1 })),
    ];
    const glow: THREE.BufferGeometry[] = [
      paint(box(0.5, 0.18, 0.02), '#fff1c7', { at: [0, 1.29, 0.51], shade: 0.1 }),
      ...[-0.7, 0.7].map((x) => paint(box(0.14, 0.14, 0.01), '#fde68a', { rot: [0, 0, Math.PI / 4], at: [x, 1.0, 0.535], shade: 0 })),
    ];
    const front: THREE.BufferGeometry[] = [
      paint(box(0.8, 0.012, 0.3), WINE, { at: [0, 0.006, 1.12], shade: 0 }),
      ...[-0.55, 0.55].flatMap((x) => [
        paint(cyl(0.025, 0.025, 0.4, 8), BRASS, { at: [x, 0.2, 1.18] }),
        paint(cyl(0.07, 0.08, 0.03, 12), BRASS, { at: [x, 0.015, 1.18] }),
      ]),
    ];
    return { solid: merge(solid), glow: merge(glow), front: merge(front) };
  });
}

/** Museum on the south promenade; `position` is the centre of the building's footprint. */
export function MuseumTownGate({ position, isNight }: { position: [number, number, number]; isNight: boolean }) {
  const { solid, glow, front } = museumFacadeGeometry();
  const sign = signTexture('museum', 512, 80, (c) => {
    c.fillStyle = WINE;
    c.fillRect(0, 0, 512, 80);
    write(c, 'MUSEUM', 256, 43, 56, '#fef3c7');
  });
  return (
    <group position={position}>
      <mesh geometry={solid} material={toyMaterial()} castShadow receiveShadow />
      <mesh geometry={glow} material={houseGlassMaterial(isNight)} />
      <mesh geometry={front} material={toyMaterial()} castShadow receiveShadow />
      <Sign texture={sign} size={[1.3, 0.2]} fallback={WINE} position={[0, 1.65, 0.96]} />
    </group>
  );
}
