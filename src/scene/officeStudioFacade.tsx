import { OFFICE_TOWN_BUILDING } from './officeStudioLayout';
import { Sign, signTexture, write } from './maps/stationSigns';
import { houseGlassMaterial } from './toyBuildings';
import { box, merge, once, paint, rbox, toyMaterial } from './toyKit';

const BRICK = '#b65a3c';
const DARK = '#2a2420';
const STEEL = '#4b5563';

/**
 * Fits the half-box of OFFICE_TOWN_OBSTACLES (0.85 x 0.75), front on +z, origin at the centre of the footprint.
 * The glass door is centred, facing OFFICE_TOWN_DOOR.
 */
export function officeStudioFacadeGeometry() {
  return once('officeStudioFacade', () => ({
    solid: merge([
      paint(rbox(1.7, 0.12, 1.5, 0.03), '#cbd5e1', { at: [0, 0.06, 0], shade: 0.3 }),
      paint(box(1.6, 1.5, 1.38), BRICK, { at: [0, 0.87, 0], shade: 0.2 }),
      paint(box(1.7, 0.09, 1.48), DARK, { at: [0, 1.665, 0] }),
      // steel frames of the door and the two loft windows
      paint(rbox(0.5, 0.86, 0.04, 0.012), STEEL, { at: [0, 0.55, 0.69] }),
      ...[-0.55, 0.55].map((x) => paint(box(0.42, 0.56, 0.04), STEEL, { at: [x, 0.78, 0.69] })),
    ]),
    glow: merge([
      paint(box(0.4, 0.74, 0.015), '#e6f6ff', { at: [0, 0.53, 0.715], shade: 0.2 }),
      ...[-0.55, 0.55].map((x) => paint(box(0.34, 0.48, 0.015), '#e6f6ff', { at: [x, 0.78, 0.715], shade: 0.3 })),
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
      <Sign texture={sign} size={[1.3, 0.25]} fallback={DARK} position={[0, 1.36, 0.705]} />
    </group>
  );
}
