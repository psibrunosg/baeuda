import type { WorldMapId } from '../domain/types';

export interface AvatarPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface Aabb {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface WorldBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface ShadowFrustumSpec {
  left: number;
  right: number;
  top: number;
  bottom: number;
  far: number;
}

export interface WorldMapConfig {
  id: WorldMapId;
  icon: string;
  label: string;
  kind: 'exterior' | 'interior';
  defaultSpawn: AvatarPose;
  bounds: WorldBounds;
  cameraOffset: readonly [number, number, number];
  cameraTargetOffset: readonly [number, number, number];
  shadowFrustum: ShadowFrustumSpec;
  contactShadowScale: number;
  /** Extra camera distance on tall screens, so wide rooms keep their sides in frame. */
  portraitPullback?: number;
  /** Rooms that fit on screen in depth: the camera stays at this z and only follows sideways. */
  cameraFixedZ?: number;
  bgColor?: string;
}

export function lotBox(cx: number, cz: number, halfW = 1.45, halfD = 1.15): Aabb {
  return { minX: cx - halfW, maxX: cx + halfW, minZ: cz - halfD, maxZ: cz + halfD };
}

export function resolveObstacleCollision(
  x: number,
  z: number,
  prevX: number,
  prevZ: number,
  obstacles: readonly Aabb[],
  customBlocker?: (cx: number, cz: number) => boolean,
): [number, number] {
  if (customBlocker?.(x, z)) {
    if (!customBlocker(prevX, z)) return [prevX, z];
    if (!customBlocker(x, prevZ)) return [x, prevZ];
    return [prevX, prevZ];
  }
  for (const box of obstacles) {
    if (x > box.minX && x < box.maxX && z > box.minZ && z < box.maxZ) {
      if (prevX <= box.minX || prevX >= box.maxX) return [prevX, z];
      if (prevZ <= box.minZ || prevZ >= box.maxZ) return [x, prevZ];
      return [prevX, prevZ];
    }
  }
  return [x, z];
}

export const ACTIVE_WORLD_MAPS: readonly WorldMapId[] = [
  'town',
  'interior_house_leo',
  'farm',
  'interior_bakery',
  'interior_barber',
  'school',
  'interior_bookshop',
  'interior_pet_shop',
  'interior_post_bank',
  'interior_boutique',
  'interior_tech_shop',
  'interior_tire_shop',
  'interior_construction',
  'interior_supermarket',
  'interior_hospital',
  'museum',
  'hotel',
  'cavern',
  'observatory',
  'station',
  'airport',
  'mountain',
  'beach_island',
  'eco_park',
  'campsite',
  'wildlife_park',
  'orchard_valley',
  'town_hall',
  'news_studio',
  'city_services',
  'wellness_garden',
];

export const WORLD_MAP_REGISTRY: Record<WorldMapId, WorldMapConfig> = {
  town: {
    id: 'town',
    icon: '🏙️',
    label: 'Baeuda Town',
    kind: 'exterior',
    defaultSpawn: { x: -0.35, y: 0.06, z: -0.5, yaw: Math.PI },
    bounds: { minX: -17.8, maxX: 17.8, minZ: -11.4, maxZ: 15.0 },
    cameraOffset: [0, 11.4, 9.4],
    cameraTargetOffset: [0, 0.35, -0.35],
    shadowFrustum: { left: -22, right: 22, top: 18, bottom: -18, far: 48 },
    contactShadowScale: 42,
  },
  interior_house_leo: {
    id: 'interior_house_leo',
    icon: '🏡',
    label: "Leo's House",
    kind: 'interior',
    defaultSpawn: { x: 0, y: 0.06, z: 2.6, yaw: Math.PI },
    bounds: { minX: -5.2, maxX: 9.3, minZ: -3.6, maxZ: 3.8 },
    // Far enough, and panned half a step west, to show the whole routine from the doormat.
    cameraOffset: [-0.5, 16.2, 10.26],
    cameraTargetOffset: [-0.5, 0.35, -4.4],
    shadowFrustum: { left: -7.5, right: 10.5, top: 6.5, bottom: -7.5, far: 24 },
    contactShadowScale: 20,
    portraitPullback: 0.3,
    cameraFixedZ: 2.6,
    bgColor: '#261e1a',
  },
  interior_cafe: {
    id: 'interior_cafe',
    icon: '☕',
    label: 'Corner Café',
    kind: 'interior',
    defaultSpawn: { x: 0, y: 0.06, z: 3.2, yaw: Math.PI },
    bounds: { minX: -4.9, maxX: 4.9, minZ: -1.2, maxZ: 6.6 },
    cameraOffset: [0, 9.6, 6.6],
    cameraTargetOffset: [0, 0.6, -2.6],
    shadowFrustum: { left: -9, right: 9, top: 9, bottom: -9, far: 30 },
    contactShadowScale: 14,
    portraitPullback: 0.9,
    bgColor: '#f3e5cf',
  },
  interior_bakery: {
    id: 'interior_bakery',
    icon: '🥖',
    label: 'Artisan Bakery',
    kind: 'interior',
    defaultSpawn: { x: 0, y: 0.06, z: 2.2, yaw: Math.PI },
    bounds: { minX: -3.1, maxX: 3.1, minZ: -2.4, maxZ: 3.9 },
    cameraOffset: [0, 9.8, 5.6],
    cameraTargetOffset: [0, 0.5, -2.8],
    shadowFrustum: { left: -6, right: 6, top: 5.5, bottom: -5.5, far: 28 },
    contactShadowScale: 10,
    portraitPullback: 0.55,
    bgColor: '#2b1d16',
  },
  interior_barber: {
    id: 'interior_barber',
    icon: '💈',
    label: 'Barber Shop',
    kind: 'interior',
    defaultSpawn: { x: 0, y: 0.06, z: 2.2, yaw: Math.PI },
    bounds: { minX: -3.1, maxX: 3.1, minZ: -2.4, maxZ: 3.9 },
    cameraOffset: [0, 9.8, 5.6],
    cameraTargetOffset: [0, 0.5, -2.8],
    shadowFrustum: { left: -6, right: 6, top: 5.5, bottom: -5.5, far: 28 },
    contactShadowScale: 10,
    portraitPullback: 0.55,
    bgColor: '#1c1a22',
  },
  school: {
    id: 'school',
    icon: '🏫',
    label: 'Baeuda Academy',
    kind: 'interior',
    defaultSpawn: { x: 0, y: 0.06, z: 1.7, yaw: Math.PI },
    bounds: { minX: -3.1, maxX: 3.1, minZ: -1.9, maxZ: 3.8 },
    cameraOffset: [0, 11.8, 6.7],
    cameraTargetOffset: [0, 0.5, -1.6],
    shadowFrustum: { left: -6, right: 6, top: 5.5, bottom: -5.5, far: 28 },
    contactShadowScale: 10,
    portraitPullback: 0.25,
    bgColor: '#1f2a36',
  },
  interior_bookshop: {
    id: 'interior_bookshop',
    icon: '📚',
    label: 'Bookshop & Stationery',
    kind: 'interior',
    defaultSpawn: { x: 0, y: 0.06, z: 1.7, yaw: Math.PI },
    bounds: { minX: -3.1, maxX: 3.1, minZ: -1.9, maxZ: 3.8 },
    cameraOffset: [0, 11.8, 6.7],
    cameraTargetOffset: [0, 0.5, -1.6],
    shadowFrustum: { left: -6, right: 6, top: 5.5, bottom: -5.5, far: 28 },
    contactShadowScale: 10,
    portraitPullback: 0.25,
    bgColor: '#1f2a22',
  },
  interior_pet_shop: {
    id: 'interior_pet_shop',
    icon: '🐶',
    label: 'Pet Shop & Vet',
    kind: 'interior',
    defaultSpawn: { x: 0, y: 0.06, z: 1.7, yaw: Math.PI },
    bounds: { minX: -3.1, maxX: 3.1, minZ: -1.9, maxZ: 3.8 },
    cameraOffset: [0, 11.8, 6.7],
    cameraTargetOffset: [0, 0.5, -1.6],
    shadowFrustum: { left: -6, right: 6, top: 5.5, bottom: -5.5, far: 28 },
    contactShadowScale: 10,
    portraitPullback: 0.25,
    bgColor: '#16323a',
  },
  interior_post_bank: {
    id: 'interior_post_bank',
    icon: '📮',
    label: 'Post Office & Bank',
    kind: 'interior',
    defaultSpawn: { x: 0, y: 0.06, z: 1.7, yaw: Math.PI },
    bounds: { minX: -3.1, maxX: 3.1, minZ: -1.9, maxZ: 3.8 },
    cameraOffset: [0, 11.8, 6.7],
    cameraTargetOffset: [0, 0.5, -1.6],
    shadowFrustum: { left: -6, right: 6, top: 5.5, bottom: -5.5, far: 28 },
    contactShadowScale: 10,
    portraitPullback: 0.25,
    bgColor: '#17233f',
  },
  interior_boutique: {
    id: 'interior_boutique',
    icon: '👗',
    label: 'Boutique',
    kind: 'interior',
    defaultSpawn: { x: 0, y: 0.06, z: 1.7, yaw: Math.PI },
    bounds: { minX: -3.1, maxX: 3.1, minZ: -1.9, maxZ: 3.8 },
    cameraOffset: [0, 11.8, 6.7],
    cameraTargetOffset: [0, 0.5, -1.6],
    shadowFrustum: { left: -6, right: 6, top: 5.5, bottom: -5.5, far: 28 },
    contactShadowScale: 10,
    portraitPullback: 0.25,
    bgColor: '#3a1f2b',
  },
  interior_tech_shop: {
    id: 'interior_tech_shop',
    icon: '💻',
    label: 'Tech Shop',
    kind: 'interior',
    defaultSpawn: { x: 0, y: 0.06, z: 1.7, yaw: Math.PI },
    bounds: { minX: -3.1, maxX: 3.1, minZ: -1.9, maxZ: 3.8 },
    cameraOffset: [0, 11.8, 6.7],
    cameraTargetOffset: [0, 0.5, -1.6],
    shadowFrustum: { left: -6, right: 6, top: 5.5, bottom: -5.5, far: 28 },
    contactShadowScale: 10,
    portraitPullback: 0.25,
    bgColor: '#14243a',
  },
  interior_tire_shop: {
    id: 'interior_tire_shop',
    icon: '🔧',
    label: 'Tire Shop',
    kind: 'interior',
    defaultSpawn: { x: 0, y: 0.06, z: 1.7, yaw: Math.PI },
    bounds: { minX: -3.1, maxX: 3.1, minZ: -1.9, maxZ: 3.8 },
    cameraOffset: [0, 11.8, 6.7],
    cameraTargetOffset: [0, 0.5, -1.6],
    shadowFrustum: { left: -6, right: 6, top: 5.5, bottom: -5.5, far: 28 },
    contactShadowScale: 10,
    portraitPullback: 0.25,
    bgColor: '#231c17',
  },
  interior_construction: {
    id: 'interior_construction',
    icon: '🏗️',
    label: 'Work Site',
    kind: 'interior',
    defaultSpawn: { x: 0, y: 0.06, z: 1.7, yaw: Math.PI },
    bounds: { minX: -3.1, maxX: 3.1, minZ: -1.9, maxZ: 3.8 },
    cameraOffset: [0, 11.8, 6.7],
    cameraTargetOffset: [0, 0.5, -1.6],
    shadowFrustum: { left: -6, right: 6, top: 5.5, bottom: -5.5, far: 28 },
    contactShadowScale: 10,
    portraitPullback: 0.25,
    bgColor: '#2a2118',
  },
  interior_supermarket: {
    id: 'interior_supermarket',
    icon: '🛒',
    label: 'Supermarket',
    kind: 'interior',
    defaultSpawn: { x: 0, y: 0.06, z: 2.4, yaw: Math.PI },
    bounds: { minX: -5.6, maxX: 5.6, minZ: -3.2, maxZ: 4.2 },
    cameraOffset: [0, 13.5, 8.5],
    cameraTargetOffset: [0, 0.5, -2.95],
    shadowFrustum: { left: -9, right: 9, top: 7, bottom: -7, far: 32 },
    contactShadowScale: 14,
    portraitPullback: 2.0,
    bgColor: '#2a2420',
  },
  interior_hospital: {
    id: 'interior_hospital',
    icon: '🏥',
    label: 'Clinic',
    kind: 'interior',
    defaultSpawn: { x: 0, y: 0.06, z: 2.4, yaw: Math.PI },
    bounds: { minX: -5.6, maxX: 5.6, minZ: -3.2, maxZ: 4.2 },
    cameraOffset: [0, 13.5, 8.5],
    cameraTargetOffset: [0, 0.5, -2.95],
    shadowFrustum: { left: -9, right: 9, top: 7, bottom: -7, far: 32 },
    contactShadowScale: 14,
    portraitPullback: 2.0,
    bgColor: '#20262a',
  },
  museum: {
    id: 'museum',
    icon: '🏛️',
    label: 'Museum',
    kind: 'interior',
    defaultSpawn: { x: 0, y: 0.06, z: 2.4, yaw: Math.PI },
    bounds: { minX: -5.6, maxX: 5.6, minZ: -3.2, maxZ: 4.2 },
    cameraOffset: [0, 13.5, 8.5],
    cameraTargetOffset: [0, 0.5, -2.95],
    shadowFrustum: { left: -9, right: 9, top: 7, bottom: -7, far: 32 },
    contactShadowScale: 14,
    portraitPullback: 2.0,
    bgColor: '#262220',
  },
  hotel: {
    id: 'hotel',
    icon: '🏨',
    label: 'Harbor View Hotel',
    kind: 'interior',
    defaultSpawn: { x: 0, y: 0.06, z: 2.4, yaw: Math.PI },
    bounds: { minX: -5.6, maxX: 5.6, minZ: -3.2, maxZ: 4.2 },
    cameraOffset: [0, 13.5, 8.5],
    cameraTargetOffset: [0, 0.5, -2.95],
    shadowFrustum: { left: -9, right: 9, top: 7, bottom: -7, far: 32 },
    contactShadowScale: 14,
    portraitPullback: 2.0,
    bgColor: '#2a2220',
  },
  observatory: {
    id: 'observatory',
    icon: '🔭',
    label: 'Observatory Garden',
    kind: 'interior',
    defaultSpawn: { x: 0, y: 0.06, z: 2.4, yaw: Math.PI },
    bounds: { minX: -5.6, maxX: 5.6, minZ: -3.2, maxZ: 4.2 },
    cameraOffset: [0, 13.5, 8.5],
    cameraTargetOffset: [0, 0.5, -2.95],
    shadowFrustum: { left: -9, right: 9, top: 7, bottom: -7, far: 32 },
    contactShadowScale: 14,
    portraitPullback: 2.0,
    bgColor: '#141b33',
  },
  farm: {
    id: 'farm',
    icon: '🌾',
    label: 'Sunny Farm',
    kind: 'exterior',
    defaultSpawn: { x: 9.8, y: 0.06, z: 0.2, yaw: -Math.PI / 2 },
    bounds: { minX: -11.5, maxX: 11.5, minZ: -8.5, maxZ: 8.5 },
    cameraOffset: [0, 11.4, 9.4],
    cameraTargetOffset: [0, 0.35, -0.35],
    shadowFrustum: { left: -16, right: 16, top: 14, bottom: -14, far: 40 },
    contactShadowScale: 28,
  },
  // Reserved biome configs for upcoming phases (same WorldMapBase architecture)
  mountain: {
    id: 'mountain',
    icon: '🏔️',
    label: 'Misty Peak',
    kind: 'exterior',
    defaultSpawn: { x: 0, y: 0.06, z: 7.5, yaw: Math.PI },
    bounds: { minX: -11, maxX: 11, minZ: -9, maxZ: 9 },
    cameraOffset: [0, 11.4, 9.4],
    cameraTargetOffset: [0, 0.35, -0.35],
    shadowFrustum: { left: -16, right: 16, top: 14, bottom: -14, far: 40 },
    contactShadowScale: 28,
    portraitPullback: 0.9,
  },
  cavern: {
    id: 'cavern',
    icon: '💎',
    label: 'Echo Cavern',
    kind: 'interior',
    defaultSpawn: { x: 0, y: 0.06, z: 2.4, yaw: Math.PI },
    bounds: { minX: -5.6, maxX: 5.6, minZ: -3.2, maxZ: 4.2 },
    cameraOffset: [0, 13.5, 8.5],
    cameraTargetOffset: [0, 0.5, -2.95],
    shadowFrustum: { left: -9, right: 9, top: 7, bottom: -7, far: 32 },
    contactShadowScale: 14,
    portraitPullback: 2.0,
    cameraFixedZ: 2.4, // the whole cave stays framed while the avatar crosses to the north bank
    bgColor: '#13172b',
  },
  beach_island: {
    id: 'beach_island',
    icon: '🏖️',
    label: 'Lighthouse Island',
    kind: 'exterior',
    defaultSpawn: { x: 0, y: 0.06, z: 6.5, yaw: Math.PI },
    bounds: { minX: -10, maxX: 10, minZ: -8, maxZ: 8 },
    cameraOffset: [0, 14, 11.5],
    cameraTargetOffset: [0, 0.35, -2.3],
    shadowFrustum: { left: -15, right: 15, top: 13, bottom: -13, far: 38 },
    contactShadowScale: 26,
    portraitPullback: 0.7,
  },
  station: {
    id: 'station',
    icon: '🚉',
    label: 'Grand Station',
    kind: 'exterior',
    defaultSpawn: { x: -8, y: 0.06, z: 0, yaw: Math.PI / 2 },
    bounds: { minX: -10, maxX: 10, minZ: -7, maxZ: 7 },
    cameraOffset: [0, 11.0, 9.0],
    cameraTargetOffset: [0, 0.35, -0.35],
    shadowFrustum: { left: -15, right: 15, top: 13, bottom: -13, far: 38 },
    contactShadowScale: 26,
    portraitPullback: 0.9,
  },
  airport: {
    id: 'airport',
    icon: '🛫',
    label: 'Baeuda International Airport',
    kind: 'exterior',
    defaultSpawn: { x: -8, y: 0.06, z: 0, yaw: Math.PI / 2 },
    bounds: { minX: -10, maxX: 10, minZ: -7, maxZ: 7 },
    cameraOffset: [0, 11.0, 9.0],
    cameraTargetOffset: [0, 0.35, -0.35],
    shadowFrustum: { left: -15, right: 15, top: 13, bottom: -13, far: 38 },
    contactShadowScale: 26,
    portraitPullback: 0.9,
  },
  eco_park: {
    id: 'eco_park',
    icon: '♻️',
    label: 'Eco-Park',
    kind: 'exterior',
    defaultSpawn: { x: 0, y: 0.06, z: 5.4, yaw: Math.PI },
    bounds: { minX: -4.6, maxX: 4.6, minZ: -3.2, maxZ: 7 },
    cameraOffset: [0, 11.4, 9.4],
    cameraTargetOffset: [0, 0.35, -0.35],
    shadowFrustum: { left: -10, right: 10, top: 10, bottom: -10, far: 36 },
    contactShadowScale: 18,
    portraitPullback: 0.9,
  },
  campsite: {
    id: 'campsite',
    icon: '⛺',
    label: 'Camping & National Forest',
    kind: 'exterior',
    defaultSpawn: { x: 0, y: 0.06, z: 4.4, yaw: Math.PI },
    bounds: { minX: -4.6, maxX: 4.6, minZ: -3.2, maxZ: 7 },
    // looks 0.8 m north of the avatar, so the lake and the tent show from the trail
    cameraOffset: [0, 11.4, 8.6],
    cameraTargetOffset: [0, 0.35, -1.15],
    shadowFrustum: { left: -10, right: 10, top: 10, bottom: -10, far: 36 },
    contactShadowScale: 18,
    portraitPullback: 0.9,
  },
  wildlife_park: {
    id: 'wildlife_park',
    icon: '🦒',
    label: 'Wildlife Sanctuary',
    kind: 'exterior',
    defaultSpawn: { x: 0, y: 0.06, z: 4.4, yaw: Math.PI },
    bounds: { minX: -4.6, maxX: 4.6, minZ: -3.2, maxZ: 7 },
    cameraOffset: [0, 11.4, 8.6],
    cameraTargetOffset: [0, 0.35, -1.15],
    shadowFrustum: { left: -10, right: 10, top: 10, bottom: -10, far: 36 },
    contactShadowScale: 18,
    portraitPullback: 0.9,
  },
  orchard_valley: {
    id: 'orchard_valley',
    icon: '🍎',
    label: 'Orchard Valley',
    kind: 'exterior',
    defaultSpawn: { x: 0, y: 0.06, z: 4.4, yaw: Math.PI },
    bounds: { minX: -4.6, maxX: 4.6, minZ: -3.2, maxZ: 7 },
    cameraOffset: [0, 14, 11.5],
    cameraTargetOffset: [0, 0.35, -2.3],
    shadowFrustum: { left: -10, right: 10, top: 10, bottom: -10, far: 36 },
    contactShadowScale: 18,
    portraitPullback: 0.7,
  },
  news_studio: {
    id: 'news_studio',
    icon: '🎙️',
    label: 'Baeuda Radio & Newsroom',
    kind: 'interior',
    defaultSpawn: { x: 0, y: 0.06, z: 1.7, yaw: Math.PI },
    bounds: { minX: -3.1, maxX: 3.1, minZ: -1.9, maxZ: 3.8 },
    cameraOffset: [0, 11.8, 6.7],
    cameraTargetOffset: [0, 0.5, -1.6],
    shadowFrustum: { left: -6, right: 6, top: 5.5, bottom: -5.5, far: 28 },
    contactShadowScale: 10,
    portraitPullback: 0.25,
    bgColor: '#1a2030',
  },
  city_services: {
    id: 'city_services',
    icon: '🏢',
    label: 'City Services',
    kind: 'interior',
    defaultSpawn: { x: 0, y: 0.06, z: 1.7, yaw: Math.PI },
    bounds: { minX: -3.1, maxX: 3.1, minZ: -1.9, maxZ: 3.8 },
    cameraOffset: [0, 11.8, 6.7],
    cameraTargetOffset: [0, 0.5, -1.6],
    shadowFrustum: { left: -6, right: 6, top: 5.5, bottom: -5.5, far: 28 },
    contactShadowScale: 10,
    portraitPullback: 0.25,
    bgColor: '#12302c',
  },
  wellness_garden: {
    id: 'wellness_garden',
    icon: '🌿',
    label: 'Wellness Garden',
    kind: 'exterior',
    defaultSpawn: { x: 0, y: 0.06, z: 4.4, yaw: Math.PI },
    bounds: { minX: -4.6, maxX: 4.6, minZ: -3.2, maxZ: 7 },
    cameraOffset: [0, 14, 11.5],
    cameraTargetOffset: [0, 0.35, -2.3],
    shadowFrustum: { left: -10, right: 10, top: 10, bottom: -10, far: 36 },
    contactShadowScale: 18,
    portraitPullback: 0.7,
  },
  town_hall: {
    id: 'town_hall',
    icon: '🏛️',
    label: 'Town Hall',
    kind: 'exterior',
    defaultSpawn: { x: 0.4, y: 0.06, z: 4.6, yaw: Math.PI },
    bounds: { minX: -4.6, maxX: 4.6, minZ: -3.2, maxZ: 7 },
    cameraOffset: [0, 14.7, 12.1],
    // looks far north, so the civic clock shows below the top bar from the way in
    cameraTargetOffset: [0, 0.35, -2.7],
    shadowFrustum: { left: -10, right: 10, top: 10, bottom: -10, far: 36 },
    contactShadowScale: 18,
    portraitPullback: 0.7,
  },
  festival: {
    id: 'festival',
    icon: '🎪',
    label: 'Festival Grounds',
    kind: 'exterior',
    defaultSpawn: { x: 0, y: 0.06, z: 6.5, yaw: Math.PI },
    bounds: { minX: -10, maxX: 10, minZ: -8, maxZ: 8 },
    cameraOffset: [0, 11.4, 9.4],
    cameraTargetOffset: [0, 0.35, -0.35],
    shadowFrustum: { left: -15, right: 15, top: 13, bottom: -13, far: 38 },
    contactShadowScale: 26,
  },
};
