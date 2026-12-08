import { OFFICE_TOWN_BUILDING } from './officeStudioLayout';
import { Sign, signTexture, write } from './maps/stationSigns';
import { houseGlassMaterial } from './toyBuildings';
import { box, merge, once, paint, rbox, toyMaterial } from './toyKit';

const BRICK = '#b65a3c';
const DARK = '#2a2420';
const STEEL = '#4b5563';

/**
 * Fits the half-box of OFFICE_TOWN_OBSTACLES (0.45 x 0.5), front on +z, origin at the centre of the footprint.
 * The glass door is centred, facing OFFICE_TOWN_DOOR.
 */
export function officeStudioFacadeGeometry() {
  return once('officeStudioFacade', () => ({
    solid: merge([
      paint(rbox(0.9, 0.1, 1.0, 0.03), '#cbd5e1', { at: [0, 0.05, 0], shade: 0.3 }),
      paint(box(0.84, 1.15, 0.92), BRICK, { at: [0, 0.675, 0], shade: 0.2 }),
      paint(box(0.9, 0.07, 0.98), DARK, { at: [0, 1.285, 0] }),
      // steel frames of the door and the two loft windows
      paint(rbox(0.3, 0.6, 0.04, 0.012), STEEL, { at: [0, 0.4, 0.47] }),
      ...[-0.28, 0.28].map((x) => paint(box(0.2, 0.34, 0.04), STEEL, { at: [x, 0.62, 0.47] })),
    ]),
    glow: merge([
      paint(box(0.24, 0.52, 0.015), '#e6f6ff', { at: [0, 0.38, 0.495], shade: 0.2 }),
      ...[-0.28, 0.28].map((x) => paint(box(0.16, 0.28, 0.015), '#e6f6ff', { at: [x, 0.62, 0.495], shade: 0.3 })),
    ]),
  }));
}

/** Co-working studio building in town. */
export function OfficeStudioGate({ isNight }: { isNight: boolean }) {
  const { solid, glow } = officeStudioFacadeGeometry();
  const sign = signTexture('office:town', 512, 96, (c) => {
    c.fillStyle = DARK;
    c.fillRect(0, 0, 512, 96);
    write(c, 'CO-WORK 💼', 256, 50, 56, '#ffffff');
  });
  return (
    <group position={[OFFICE_TOWN_BUILDING[0], 0, OFFICE_TOWN_BUILDING[1]]}>
      <mesh geometry={solid} material={toyMaterial()} castShadow receiveShadow />
      <mesh geometry={glow} material={houseGlassMaterial(isNight)} />
      <Sign texture={sign} size={[0.8, 0.15]} fallback={DARK} position={[0, 1.0, 0.485]} />
    </group>
  );
}
