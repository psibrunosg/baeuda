import * as THREE from 'three';
import { Sign, signTexture, write } from './maps/stationSigns';
import { houseGlassMaterial } from './toyBuildings';
import { box, cyl, merge, once, paint, rbox, toyMaterial } from './toyKit';

const WALL = '#e7ecf2';
const TEAL = '#0f766e';
const SLATE = '#334155';
const WOOD = '#8a5a3b';

/** Fits the 1.6 x 1.4 lot of CITY_SERVICES_TOWN_OBSTACLES, front on +z, origin at the centre of the footprint. */
export function cityServicesFacadeGeometry() {
  return once('cityServicesFacade', () => {
    const solid: THREE.BufferGeometry[] = [
      paint(box(1.58, 0.1, 1.38), '#b8b0a0', { at: [0, 0.05, 0] }),
      paint(rbox(1.5, 1.5, 1.26, 0.05, 2), WALL, { at: [0, 0.85, -0.03], shade: 0.2 }),
      paint(rbox(1.58, 0.16, 1.36, 0.04), TEAL, { at: [0, 1.66, -0.02] }),
      paint(box(0.7, 0.12, 0.5), SLATE, { at: [0.2, 1.8, -0.2] }),
      // door with its canopy and handle
      paint(box(0.44, 0.72, 0.04), WOOD, { at: [0, 0.46, 0.61] }),
      paint(cyl(0.022, 0.022, 0.03, 8), '#facc15', { rot: [Math.PI / 2, 0, 0], at: [0.13, 0.46, 0.645] }),
      paint(box(0.62, 0.06, 0.12), TEAL, { at: [0, 0.88, 0.63] }),
      // window frames
      ...[-0.5, 0.5].flatMap((x) => [
        paint(box(0.38, 0.05, 0.08), SLATE, { at: [x, 0.35, 0.62] }),
        paint(box(0.38, 0.05, 0.06), SLATE, { at: [x, 0.85, 0.61] }),
        ...[-0.17, 0, 0.17].map((dx) => paint(box(0.025, 0.5, 0.04), SLATE, { at: [x + dx, 0.6, 0.62] })),
      ]),
      // sign board
      paint(rbox(1.4, 0.34, 0.06, 0.02), SLATE, { at: [0, 1.25, 0.62] }),
    ];
    const glow = [-0.5, 0.5].map((x) => paint(box(0.34, 0.46, 0.02), '#fff0a8', { at: [x, 0.6, 0.6], shade: 0.3 }));
    return { solid: merge(solid), glow: merge(glow) };
  });
}

/** City Services & Real Estate on the south promenade; `position` is the centre of the building's footprint. */
export function CityServicesTownGate({ position, isNight }: { position: [number, number, number]; isNight: boolean }) {
  const { solid, glow } = cityServicesFacadeGeometry();
  const sign = signTexture('cityServices:facade', 512, 110, (c) => {
    c.fillStyle = SLATE;
    c.fillRect(0, 0, 512, 110);
    write(c, 'CITY SERVICES', 256, 40, 54, '#facc15');
    write(c, 'REAL ESTATE', 256, 86, 34, '#f8fafc');
  });
  return (
    <group position={position}>
      <mesh geometry={solid} material={toyMaterial()} castShadow receiveShadow />
      <mesh geometry={glow} material={houseGlassMaterial(isNight)} />
      <Sign texture={sign} size={[1.32, 0.28]} fallback={SLATE} position={[0, 1.25, 0.655]} />
    </group>
  );
}
