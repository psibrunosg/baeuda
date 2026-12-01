import { useRef } from 'react';
import { type ThreeElements } from '@react-three/fiber';
import * as THREE from 'three';
import type { devices } from '../../domain/techShopVisit';
import { useMapFrame } from '../mapVisibility';
import { ball, box, cyl, merge, once, paint, rbox, ring, toyMaterial } from '../toyKit';
import { pottedPlantGeometry } from '../toyProps';
import { TECH_SHOP_TARGETS } from '../techShopLayout';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const WHITE = '#f1f5f9';
const SILVER = '#cbd5e1';
const STEEL = '#94a3b8';
const SLATE = '#475569';
const INK = '#0f172a';
const BLUE = '#1d4ed8';
const SKY = '#0ea5e9';
const GOLD = '#d4a017';
const ORANGE = '#f97316';

export const CYAN = '#22d3ee';
const SCREEN = '#38bdf8';
const GREEN = '#4ade80';
const RED = '#ef4444';

/** The lid turns on its back edge: flat on the keyboard at 0, leaning back at `open`. */
export const LAPTOP = { hinge: [0, 0.048, -0.16] as [number, number, number], open: -1.85 };
/** Where the adapter rests, and how far it moves towards the phone once plugged in. */
export const CHARGER = { brickX: -0.12, travel: 0.14 };
export const PHONE = {
  pivot: [0, 0.05, 0] as [number, number, number],
  tilt: -0.2,
  /** Bottom of the battery level, and the share of it left when low. */
  battery: [0, 0.153, 0.031] as [number, number, number],
  low: 0.18,
};
export const ROUTER = { waves: [0, 0.24, 0] as [number, number, number], pulse: 0.1 };

const laptopBaseParts = () => [
  paint(rbox(0.66, 0.035, 0.44, 0.012), SILVER, { at: [0, 0.018, 0.06] }),
  paint(box(0.56, 0.006, 0.21), INK, { at: [0, 0.037, 0], shade: 0 }),
  ...[-0.065, 0, 0.065].flatMap((z) =>
    Array.from({ length: 8 }, (_, i) => paint(box(0.05, 0.006, 0.045), SLATE, { at: [(i - 3.5) * 0.064, 0.041, z], shade: 0 })),
  ),
  paint(box(0.18, 0.004, 0.1), STEEL, { at: [0, 0.037, 0.195], shade: 0 }),
];

/** Lid in the hinge's coordinates, closed: the screen faces down. */
const laptopLidParts = () => [
  paint(rbox(0.66, 0.025, 0.42, 0.01), STEEL, { at: [0, 0.014, 0.21] }),
  paint(box(0.62, 0.002, 0.38), INK, { at: [0, 0, 0.21], shade: 0 }),
  paint(cyl(0.035, 0.035, 0.004, 20), WHITE, { at: [0, 0.027, 0.21], shade: 0 }),
];

const laptopScreenParts = () => [paint(box(0.56, 0.002, 0.33), WHITE, { at: [0, -0.002, 0.21], shade: 0 })];

/** A thin line on the screen from one point to another, in the lid's x and z. */
const slit = (x1: number, z1: number, x2: number, z2: number, width: number) =>
  paint(box(Math.hypot(x2 - x1, z2 - z1), 0.002, width), INK, {
    rot: [0, Math.atan2(z1 - z2, x2 - x1), 0],
    at: [(x1 + x2) / 2, -0.005, (z1 + z2) / 2],
    shade: 0,
  });

/** Star-shaped crack across the screen, from the point of impact. */
function crackParts() {
  const hit = [0.07, 0.19] as const;
  const arms = [
    [[-0.08, 0.23], [-0.18, 0.17], [-0.275, 0.2]],
    [[0.15, 0.27], [0.18, 0.32], [0.275, 0.37]],
    [[0.13, 0.12], [0.22, 0.1], [0.25, 0.048]],
    [[0.0, 0.1], [-0.05, 0.048]],
    [[0.03, 0.29], [-0.06, 0.37]],
  ] as const;
  return [
    paint(cyl(0.022, 0.022, 0.002, 8), INK, { at: [hit[0], -0.005, hit[1]], shade: 0 }),
    ...arms.flatMap((arm) =>
      arm.map(([x, z], i) => {
        const [fromX, fromZ] = i ? arm[i - 1] : hit;
        return slit(fromX, fromZ, x, z, 0.016 - i * 0.004);
      }),
    ),
    slit(-0.08, 0.23, 0.03, 0.29, 0.007),
    slit(0.13, 0.12, 0.15, 0.27, 0.007),
  ];
}

/** Precision screwdriver lying on the mat, turned a little towards the customer. */
const screwdriverParts = () =>
  [
    paint(cyl(0.05, 0.05, 0.22, 16), ORANGE, { rot: [0, 0, HALF], at: [-0.12, 0.054, 0] }),
    ...[-0.18, -0.14, -0.1].map((x) => paint(cyl(0.053, 0.053, 0.018, 16), INK, { rot: [0, 0, HALF], at: [x, 0.054, 0] })),
    paint(cyl(0.036, 0.036, 0.04, 16), SLATE, { rot: [0, 0, HALF], at: [-0.25, 0.054, 0] }),
    paint(cyl(0.024, 0.032, 0.05, 12), STEEL, { rot: [0, 0, HALF], at: [0.012, 0.054, 0] }),
    paint(cyl(0.014, 0.014, 0.2, 10), SILVER, { rot: [0, 0, HALF], at: [0.135, 0.054, 0] }),
    paint(box(0.03, 0.012, 0.022), INK, { at: [0.248, 0.054, 0], shade: 0 }),
  ].map((part) => part.rotateY(0.28));

/** Power adapter, centred on its own x. */
const chargerBrickParts = () => [
  paint(rbox(0.2, 0.11, 0.17, 0.025), WHITE, { at: [0, 0.057, 0] }),
  ...[-0.035, 0.035].map((z) => paint(box(0.045, 0.014, 0.016), GOLD, { at: [-0.118, 0.065, z], shade: 0 })),
  paint(box(0.006, 0.035, 0.06), INK, { at: [0.101, 0.055, 0], shade: 0 }),
  paint(box(0.022, 0.004, 0.075), ORANGE, { rot: [0, 0.5, 0], at: [-0.012, 0.114, -0.02], shade: 0 }),
  paint(box(0.022, 0.004, 0.075), ORANGE, { rot: [0, 0.5, 0], at: [0.012, 0.114, 0.025], shade: 0 }),
];

/** The cable wound up beside the adapter while it is not in use. */
const coilParts = () => [
  paint(box(0.09, 0.018, 0.018), INK, { at: [0.01, 0.016, 0] }),
  ...[0, 1].map((i) => paint(ring(0.085 - i * 0.012, 0.013, Math.PI * 2, 24), INK, { rot: [HALF, 0, 0], at: [0.14, 0.015 + i * 0.024, 0] })),
  paint(box(0.06, 0.03, 0.035), SILVER, { at: [0.235, 0.025, 0.05] }),
];

/** From the moved adapter to the phone dock, in the charger target's coordinates. */
function cableParts() {
  const phone = TECH_SHOP_TARGETS.phone.at[0] - TECH_SHOP_TARGETS.charger.at[0];
  const curve = new THREE.CatmullRomCurve3(
    [
      [CHARGER.brickX + CHARGER.travel + 0.1, 0.055, 0],
      [0.24, 0.026, 0.11],
      [phone - 0.28, 0.026, 0.15],
      [phone - 0.12, 0.03, 0.06],
    ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
  );
  return [
    paint(new THREE.TubeGeometry(curve, 32, 0.016, 8), INK, { shade: 0 }),
    paint(box(0.06, 0.03, 0.035), SILVER, { rot: [0, 0.9, 0], at: [phone - 0.12, 0.03, 0.06] }),
  ];
}

/** Upright phone on its dock, with an empty battery outline on the dark screen. */
function phoneParts() {
  const body = [
    paint(rbox(0.3, 0.52, 0.045, 0.02), SILVER, { at: [0, 0.27, 0] }),
    paint(box(0.27, 0.48, 0.004), INK, { at: [0, 0.27, 0.023], shade: 0 }),
    paint(ball(0.01, 8, 6), SLATE, { at: [0, 0.485, 0.026], shade: 0 }),
    ...[-0.08, 0.08].map((x) => paint(box(0.014, 0.274, 0.005), WHITE, { at: [x, 0.27, 0.028], shade: 0 })),
    ...[0.14, 0.4].map((y) => paint(box(0.174, 0.014, 0.005), WHITE, { at: [0, y, 0.028], shade: 0 })),
    paint(box(0.065, 0.022, 0.005), WHITE, { at: [0, 0.418, 0.028], shade: 0 }),
  ];
  return [
    paint(cyl(0.14, 0.16, 0.05, 24), SLATE, { at: [0, 0.025, 0] }),
    ...body.map((part) => part.rotateX(PHONE.tilt).translate(...PHONE.pivot)),
  ];
}

/** Battery level, standing on its own bottom edge. */
const batteryParts = () => [paint(box(0.125, 0.234, 0.004), WHITE, { at: [0, 0.117, 0], shade: 0 })];

const routerParts = () => [
  paint(rbox(0.5, 0.12, 0.28, 0.03), WHITE, { at: [0, 0.08, 0] }),
  ...[-0.18, 0.18].map((x) => paint(box(0.07, 0.024, 0.2), INK, { at: [x, 0.012, 0] })),
  paint(box(0.38, 0.05, 0.004), INK, { at: [0, 0.08, 0.142], shade: 0 }),
  ...[-1, 1].flatMap((s) => [
    paint(cyl(0.015, 0.02, 0.28, 10), SLATE, { rot: [0, 0, -s * 0.14], at: [s * 0.22, 0.26, -0.09] }),
    paint(ball(0.022, 10, 8), SLATE, { at: [s * 0.24, 0.4, -0.09] }),
  ]),
];

const routerLedParts = () =>
  [-0.12, -0.04, 0.04, 0.12].map((x) => paint(box(0.036, 0.022, 0.006), WHITE, { at: [x, 0.08, 0.146], shade: 0 }));

/** Wi-Fi sign: a dot and three arcs, around the dot. */
const wifiParts = () => [
  paint(ball(0.03, 10, 8), WHITE, { shade: 0 }),
  ...[0.08, 0.15, 0.22].map((r) => paint(ring(r, 0.017, HALF, 16), WHITE, { rot: [0, 0, HALF / 2], shade: 0 })),
];

const headphonesParts = () => [
  paint(ring(0.2, 0.028, Math.PI, 28), SKY, { at: [0, 0.72, 0] }),
  paint(ring(0.2, 0.034, Math.PI * 0.4, 16), INK, { rot: [0, 0, Math.PI * 0.3], at: [0, 0.72, 0] }),
  ...[-1, 1].flatMap((s) => [
    paint(box(0.035, 0.09, 0.035), SLATE, { at: [s * 0.2, 0.69, 0] }),
    paint(cyl(0.1, 0.1, 0.07, 24), SKY, { rot: [0, 0, HALF], at: [s * 0.205, 0.62, 0] }),
    paint(cyl(0.085, 0.085, 0.045, 24), INK, { rot: [0, 0, HALF], at: [s * 0.155, 0.62, 0] }),
    paint(cyl(0.04, 0.04, 0.012, 16), WHITE, { rot: [0, 0, HALF], at: [s * 0.244, 0.62, 0] }),
  ]),
];

/** Everything that never moves: counter, technical bench with its antistatic mat, stand, shelves and boxes. */
function furnitureParts() {
  const { headphones } = TECH_SHOP_TARGETS;
  const [hx, , hz] = headphones.at;
  return [
    // back counter
    paint(box(2.84, 0.55, 0.5), WHITE, { at: [0.92, 0.275, -1.7] }),
    paint(rbox(2.9, 0.05, 0.56, 0.015), SLATE, { at: [0.92, 0.575, -1.7] }),
    ...[-0.02, 0.92, 1.86].flatMap((x) => [
      paint(box(0.86, 0.38, 0.012), SILVER, { at: [x, 0.28, -1.446] }),
      paint(box(0.22, 0.025, 0.02), SLATE, { at: [x, 0.4, -1.434] }),
    ]),
    // technical bench with a lower shelf
    ...[-0.96, 1.06].flatMap((x) => [-0.5, 0.1].map((z) => paint(box(0.07, 0.5, 0.07), STEEL, { at: [x, 0.25, z] }))),
    paint(box(2.04, 0.03, 0.62), SILVER, { at: [0.05, 0.19, -0.2] }),
    ...(
      [
        [-0.65, 0.42, 0.14, ORANGE],
        [-0.1, 0.36, 0.2, SLATE],
        [0.55, 0.5, 0.1, BLUE],
      ] as const
    ).map(([x, w, h, color]) => paint(rbox(w, h, 0.3, 0.025), color, { at: [x, 0.205 + h / 2, -0.2] })),
    paint(rbox(2.2, 0.05, 0.76, 0.015), WHITE, { at: [0.05, 0.525, -0.2] }),
    // antistatic mat with its grounding snap and a few screws
    paint(box(2.06, 0.016, 0.68), '#60a5fa', { at: [0.05, 0.556, -0.2], shade: 0 }),
    paint(box(1.98, 0.008, 0.62), BLUE, { at: [0.05, 0.566, -0.2], shade: 0 }),
    paint(cyl(0.028, 0.032, 0.016, 14), GOLD, { at: [1.0, 0.576, 0.04] }),
    ...[0.92, 0.98, 1.02].map((x, i) => paint(cyl(0.012, 0.012, 0.012, 8), SILVER, { at: [x, 0.574, -0.4 + i * 0.05] })),
    // headphones stand
    paint(cyl(0.2, 0.23, 0.05, 24), SLATE, { at: [hx, 0.025, hz] }),
    paint(cyl(0.024, 0.03, 0.88, 12), STEEL, { at: [hx, 0.47, hz] }),
    paint(rbox(0.14, 0.035, 0.08, 0.012), SLATE, { at: [hx, 0.902, hz] }),
    // stacked product boxes by the door
    ...(
      [
        [-2.15, 0, 1.5, 0.7, 0.3, WHITE],
        [-2.18, 0.3, 1.48, 0.52, 0.24, SKY],
        [-2.12, 0.54, 1.5, 0.36, 0.2, SILVER],
      ] as const
    ).flatMap(([x, y, z, w, h, color]) => [
      paint(rbox(w, h, w * 0.7, 0.02), color, { at: [x, y + h / 2, z] }),
      paint(box(w * 0.5, h * 0.18, 0.01), INK, { at: [x, y + h / 2, z + w * 0.35] }),
    ]),
    // plant stand
    paint(cyl(0.2, 0.2, 0.04, 20), SLATE, { at: [2.15, 0.02, 1.5] }),
    // shelf with spare devices on the left of the wall
    paint(box(1.3, 0.04, 0.2), SILVER, { at: [-1.75, 1.65, -2.1] }),
    ...[-2.15, -1.9, -1.65].map((x, i) => paint(rbox(0.16, 0.3 - i * 0.04, 0.03, 0.012), [INK, SLATE, BLUE][i], { at: [x, 1.82 - i * 0.02, -2.1] })),
    paint(rbox(0.26, 0.18, 0.14, 0.025), WHITE, { at: [-1.3, 1.76, -2.1] }),
  ];
}

/** Light panels on the back wall: thin strips and a frame behind the counter. */
const panelParts = () => {
  const strip = (x: number, y: number, w: number, h: number) =>
    paint(box(w, h, 0.02), WHITE, { at: [x, y, -2.19], shade: 0 });
  return [
    strip(0, 2.38, 5.9, 0.035),
    ...[-2.95, -2.75, 2.75, 2.95].map((x) => strip(x, 1.3, 0.05, 1.5)),
    ...[1.52, 2.12].map((y) => strip(0.92, y, 2.2, 0.028)),
    ...[-0.18, 2.02].map((x) => strip(x, 1.82, 0.028, 0.628)),
  ];
};

/** Every merged, vertex-painted geometry of the shop, by name. */
export const TECH_SHOP_GEOMETRY = {
  furniture: furnitureParts,
  panels: panelParts,
  laptopBase: laptopBaseParts,
  laptopLid: laptopLidParts,
  laptopScreen: laptopScreenParts,
  crack: crackParts,
  screwdriver: screwdriverParts,
  chargerBrick: chargerBrickParts,
  coil: coilParts,
  cable: cableParts,
  phone: phoneParts,
  battery: batteryParts,
  router: routerParts,
  routerLeds: routerLedParts,
  wifi: wifiParts,
  headphones: headphonesParts,
};

/** Above the Bloom threshold (1.08): only the wall panels, screens and LEDs use this. */
export const GLOW_LUMINANCE = 1.25;

/** Unlit colour pushed to GLOW_LUMINANCE, whatever its hue. */
export function glowMaterial(color: string) {
  return once(`techShop:glow:${color}`, () => {
    const c = new THREE.Color(color);
    const luminance = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
    return new THREE.MeshBasicMaterial({ color: c.multiplyScalar(GLOW_LUMINANCE / luminance) });
  });
}

/** Switched-off screens and LEDs. */
const darkMaterial = () => once('techShop:dark', () => new THREE.MeshStandardMaterial({ color: INK, roughness: 0.25 }));

/** One merged mesh, built once. Props never take taps: their Target's hit box does. */
export function TechShopProp({ kind, ...props }: { kind: keyof typeof TECH_SHOP_GEOMETRY } & ThreeElements['mesh']) {
  const geometry = once(`techShop:${kind}`, () => merge(TECH_SHOP_GEOMETRY[kind]()));
  return <mesh geometry={geometry} material={toyMaterial()} castShadow receiveShadow raycast={noRaycast} {...props} />;
}

const glowing = (color: string) => ({ material: glowMaterial(color), castShadow: false, receiveShadow: false });

export function Plant({ position }: { position: [number, number, number] }) {
  return <mesh geometry={pottedPlantGeometry()} material={toyMaterial()} position={position} castShadow raycast={noRaycast} />;
}

/** Closed and dark when off; the lid opens on a lit screen, cracked until fixed. */
export function Laptop({ state }: { state: ReturnType<typeof devices>['laptop'] }) {
  const lid = useRef<THREE.Group>(null);
  useMapFrame((_, delta) => {
    if (!lid.current) return;
    const goal = state === 'off' ? 0 : LAPTOP.open;
    lid.current.rotation.x = THREE.MathUtils.damp(lid.current.rotation.x, goal, 6, Math.min(delta, 0.05));
  });
  return (
    <>
      <TechShopProp kind="laptopBase" material={toyMaterial('gloss')} />
      <group ref={lid} position={LAPTOP.hinge}>
        <TechShopProp kind="laptopLid" material={toyMaterial('gloss')} />
        <TechShopProp kind="laptopScreen" {...(state === 'off' ? { material: darkMaterial() } : glowing(SCREEN))} />
        <TechShopProp kind="crack" visible={state === 'broken'} />
      </group>
    </>
  );
}

/** The adapter leaves its place towards the phone and the cable appears. */
export function Charger({ pluggedIn }: { pluggedIn: boolean }) {
  const brick = useRef<THREE.Group>(null);
  useMapFrame((_, delta) => {
    if (!brick.current) return;
    const goal = CHARGER.brickX + (pluggedIn ? CHARGER.travel : 0);
    brick.current.position.x = THREE.MathUtils.damp(brick.current.position.x, goal, 6, Math.min(delta, 0.05));
  });
  return (
    <>
      <group ref={brick} position={[CHARGER.brickX, 0, 0]}>
        <TechShopProp kind="chargerBrick" />
      </group>
      <TechShopProp kind="coil" visible={!pluggedIn} />
      <TechShopProp kind="cable" visible={pluggedIn} />
    </>
  );
}

/** A red sliver of battery that fills up green. */
export function Phone({ charged }: { charged: boolean }) {
  const level = useRef<THREE.Group>(null);
  useMapFrame((_, delta) => {
    if (!level.current) return;
    level.current.scale.y = THREE.MathUtils.damp(level.current.scale.y, charged ? 1 : PHONE.low, 3, Math.min(delta, 0.05));
  });
  return (
    <>
      <TechShopProp kind="phone" material={toyMaterial('gloss')} />
      <group position={PHONE.pivot} rotation={[PHONE.tilt, 0, 0]}>
        <group ref={level} position={PHONE.battery} scale-y={PHONE.low}>
          <TechShopProp kind="battery" {...glowing(charged ? GREEN : RED)} />
        </group>
      </group>
    </>
  );
}

/** Dark LEDs until switched on; then they light up and the Wi-Fi sign pulses. */
export function Router({ on }: { on: boolean }) {
  const waves = useRef<THREE.Group>(null);
  useMapFrame(({ clock }) => waves.current?.scale.setScalar(1 + Math.sin(clock.elapsedTime * 4) * ROUTER.pulse));
  return (
    <>
      <TechShopProp kind="router" material={toyMaterial('gloss')} />
      <TechShopProp kind="routerLeds" {...(on ? glowing(GREEN) : { material: darkMaterial() })} />
      <group ref={waves} position={ROUTER.waves} visible={on}>
        <TechShopProp kind="wifi" {...glowing(CYAN)} />
      </group>
    </>
  );
}

export function LightPanels() {
  return <TechShopProp kind="panels" {...glowing(CYAN)} />;
}
