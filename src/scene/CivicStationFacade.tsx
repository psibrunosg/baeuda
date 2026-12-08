import * as THREE from 'three';
import { Sign, signTexture, write } from './maps/stationSigns';
import { houseGlassMaterial } from './toyBuildings';
import { box, cyl, merge, once, paint, rbox, toyMaterial } from './toyKit';

const BRICK = '#b4533a';
const MORTAR = '#e7d3c0';
const RED = '#dc2626';
const NAVY = '#1e3a8a';
const GOLD = '#facc15';
const SLATE = '#334155';

/** Half disc standing in the x-y plane, flat side down: the top of an arch. */
const arch = (r: number, depth: number) => new THREE.CylinderGeometry(r, r, depth, 18, 1, false, -Math.PI / 2, Math.PI);

/** Fits the 1.6 x 1.1 lot of CIVIC_TOWN_OBSTACLES, front on +z, origin at the centre of the footprint. */
export function civicFacadeGeometry() {
  return once('civicFacade', () => {
    const solid: THREE.BufferGeometry[] = [
      paint(box(1.58, 0.1, 1.08), '#a8a29e', { at: [0, 0.05, 0] }),
      paint(rbox(1.5, 1.4, 0.96, 0.04, 2), BRICK, { at: [0, 0.8, -0.04], shade: 0.2 }),
      // mortar courses on the front
      ...[0.3, 0.55, 0.8, 1.05, 1.3].map((y) => paint(box(1.5, 0.02, 0.02), MORTAR, { at: [0, y, 0.45], shade: 0 })),
      paint(rbox(1.58, 0.14, 1.0, 0.03), SLATE, { at: [0, 1.56, -0.04] }),
      // red arched garage door with its white frame
      paint(box(0.7, 0.5, 0.05), RED, { at: [0, 0.35, 0.46] }),
      paint(arch(0.35, 0.05), RED, { rot: [-Math.PI / 2, 0, 0], at: [0, 0.6, 0.46] }),
      paint(arch(0.39, 0.03), '#f8fafc', { rot: [-Math.PI / 2, 0, 0], at: [0, 0.6, 0.445] }),
      ...[-0.37, 0.37].map((x) => paint(box(0.06, 0.5, 0.04), '#f8fafc', { at: [x, 0.35, 0.455] })),
      ...[0.22, 0.36, 0.5].map((y) => paint(box(0.68, 0.015, 0.02), '#991b1b', { at: [0, y, 0.49], shade: 0 })),
      // civic emblem: a gold star on a navy shield
      paint(cyl(0.13, 0.13, 0.03, 6), NAVY, { rot: [Math.PI / 2, 0, 0], at: [0, 1.12, 0.455] }),
      paint(cyl(0.08, 0.08, 0.02, 5), GOLD, { rot: [Math.PI / 2, 0, 0], at: [0, 1.12, 0.475] }),
      // red and blue lamps by the door
      ...[-0.58, 0.58].map((x) => paint(box(0.1, 0.16, 0.06), SLATE, { at: [x, 0.95, 0.46] })),
      // sign board above the door
      paint(rbox(1.4, 0.2, 0.04, 0.015), SLATE, { at: [0, 1.38, 0.46] }),
    ];
    const glow = [
      paint(box(0.06, 0.1, 0.02), RED, { at: [-0.58, 0.95, 0.5], shade: 0 }),
      paint(box(0.06, 0.1, 0.02), '#3b82f6', { at: [0.58, 0.95, 0.5], shade: 0 }),
      ...[-0.58, 0.58].map((x) => paint(box(0.22, 0.26, 0.02), '#fff0a8', { at: [x, 0.5, 0.47], shade: 0.3 })),
    ];
    return { solid: merge(solid), glow: merge(glow) };
  });
}

/** Community Fire & Police Station on the north row, east of the top of West Street; `position` is the centre of the footprint. */
export function CivicStationTownGate({ position, isNight }: { position: [number, number, number]; isNight: boolean }) {
  const { solid, glow } = civicFacadeGeometry();
  const sign = signTexture('civic:facade', 512, 80, (c) => {
    c.fillStyle = SLATE;
    c.fillRect(0, 0, 512, 80);
    write(c, 'FIRE & POLICE', 256, 42, 50, GOLD);
  });
  return (
    <group position={position}>
      <mesh geometry={solid} material={toyMaterial()} castShadow receiveShadow />
      <mesh geometry={glow} material={houseGlassMaterial(isNight)} />
      <Sign texture={sign} size={[1.32, 0.18]} fallback={SLATE} position={[0, 1.38, 0.485]} />
    </group>
  );
}
