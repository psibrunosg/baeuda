import { NEWS_TOWN_BUILDING } from './newsStudioLayout';
import { Sign, signTexture, write } from './maps/stationSigns';
import { houseGlassMaterial } from './toyBuildings';
import { ball, box, cyl, merge, once, paint, rbox, ring, toyMaterial } from './toyKit';

const HALF = Math.PI / 2;
const NAVY = '#1e3a5f';
const CREAM = '#f3ead8';
const METAL = '#aab4c0';

/**
 * Fits the half-box of NEWS_TOWN_OBSTACLES (0.85 x 0.7), front on +z, origin at the centre of the footprint.
 * The door sits 0.2 west of the centre, where NEWS_TOWN_DOOR is.
 */
export function newsStudioFacadeGeometry() {
  return once('newsStudioFacade', () => ({
    solid: merge([
      paint(rbox(1.7, 0.12, 1.4, 0.03), '#cbd5e1', { at: [0, 0.06, 0], shade: 0.3 }),
      paint(rbox(1.6, 1.16, 1.28, 0.05, 2), CREAM, { at: [0, 0.7, 0], shade: 0.2 }),
      paint(box(1.64, 0.28, 1.32), NAVY, { at: [0, 1.17, 0], shade: 0.15 }),
      paint(box(1.7, 0.09, 1.38), '#e2e8f0', { at: [0, 1.355, 0] }),
      // door and window frames
      paint(rbox(0.5, 0.82, 0.04, 0.012), NAVY, { at: [-0.2, 0.53, 0.645] }),
      paint(rbox(0.46, 0.5, 0.04, 0.012), '#f8fafc', { at: [0.42, 0.66, 0.645] }),
      // antenna mast on the roof, with its waves and a red lamp
      paint(cyl(0.12, 0.16, 0.08, 12), NAVY, { at: [0.35, 1.44, -0.15] }),
      paint(cyl(0.018, 0.035, 0.9, 8), METAL, { at: [0.35, 1.9, -0.15] }),
      ...[0.13, 0.22].map((r) => paint(ring(r, 0.014, HALF, 12), '#38bdf8', { rot: [0, 0, Math.PI / 4], at: [0.35, 2.28, -0.15], shade: 0 })),
      ...[0.13, 0.22].map((r) => paint(ring(r, 0.014, HALF, 12), '#38bdf8', { rot: [0, 0, Math.PI * 1.25], at: [0.35, 2.28, -0.15], shade: 0 })),
      paint(ball(0.055, 10, 8), '#dc2626', { at: [0.35, 2.36, -0.15], shade: 0 }),
      // satellite dish
      paint(cyl(0.2, 0.08, 0.07, 18), '#f8fafc', { rot: [0.7, 0, 0.25], at: [-0.4, 1.56, -0.1] }),
      paint(cyl(0.025, 0.025, 0.16, 8), METAL, { at: [-0.4, 1.46, -0.1] }),
    ]),
    glow: merge([
      paint(box(0.38, 0.68, 0.015), '#e6f6ff', { at: [-0.2, 0.52, 0.672], shade: 0.2 }),
      paint(box(0.38, 0.42, 0.015), '#e6f6ff', { at: [0.42, 0.66, 0.672], shade: 0.3 }),
    ]),
  }));
}

/** Radio & Newsroom building in town. */
export function NewsStudioGate({ isNight }: { isNight: boolean }) {
  const { solid, glow } = newsStudioFacadeGeometry();
  const sign = signTexture('news:town', 512, 96, (c) => {
    c.fillStyle = NAVY;
    c.fillRect(0, 0, 512, 96);
    write(c, 'RADIO 🎙️', 256, 50, 62, '#ffffff');
  });
  return (
    <group position={[NEWS_TOWN_BUILDING[0], 0, NEWS_TOWN_BUILDING[1]]}>
      <mesh geometry={solid} material={toyMaterial()} castShadow receiveShadow />
      <mesh geometry={glow} material={houseGlassMaterial(isNight)} />
      <Sign texture={sign} size={[1.3, 0.25]} fallback={NAVY} position={[0, 1.17, 0.672]} />
    </group>
  );
}
