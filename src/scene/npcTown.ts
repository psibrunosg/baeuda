import { BAKERY_TOWN_DOOR } from './bakeryLayout';
import { BARBER_TOWN_DOOR } from './barberLayout';
import { BOOKSHOP_TOWN_DOOR } from './bookshopLayout';
import { BOUTIQUE_TOWN_DOOR } from './boutiqueLayout';
import { CONSTRUCTION_TOWN_DOOR } from './constructionLayout';
import { HOSPITAL_TOWN_DOOR } from './hospitalLayout';
import { MUSEUM_TOWN_DOOR } from './museumLayout';
import { HOTEL_TOWN_DOOR } from './hotelLayout';
import { OBSERVATORY_TOWN_DOOR } from './observatoryLayout';
import { PET_SHOP_TOWN_DOOR } from './petShopLayout';
import { RESTAURANT_TOWN_DOOR } from './restaurantLayout';
import { CINEMA_TOWN_DOOR } from './cinemaLayout';
import { POST_BANK_TOWN_DOOR } from './postBankLayout';
import { SCHOOL_TOWN_DOOR } from './schoolLayout';
import { STATION_TOWN_DOOR } from './stationLayout';
import { SUPERMARKET_TOWN_DOOR } from './supermarketLayout';
import { TECH_SHOP_TOWN_DOOR } from './techShopLayout';
import { TIRE_SHOP_TOWN_DOOR } from './tireShopLayout';
import { HOUSE_TOWN_DOOR } from './familyHomeLayout';
import { buildNavGrid, type NavGrid, type RoadSpec, snapToFree } from './npcNav';
import { TOWN_OBSTACLES, isWaterBlocked } from './townObstacles';

/** What a place is for: shapes who likes it and when it is open. */
export const KIND = { food: 0, shop: 1, service: 2, outdoor: 3, home: 4 } as const;
/** Visitors who drive in: their "home" is the car park. */
export function visitorSpec(i: number): NpcSpec {
  const t = [0.9, 0.3, 0.6, 0.5, 0.2, 0.7][i % 6];
  return { home: POIS.findIndex((p) => p.id === 'carpark'), taste: [t, 1 - t, 0.5, 0.4, 0.5], speed: 0.85 + (i % 3) * 0.1 };
}

export const N_KINDS = 5;
export type PoiKind = (typeof KIND)[keyof typeof KIND];

export interface Poi {
  id: string;
  kind: PoiKind;
  x: number;
  z: number;
  /** Opening hours [from, to) in game hours; homes and outdoor places are always open. */
  open: readonly [number, number];
}

const door = (d: { position: readonly [number, number, number] }) => ({ x: d.position[0], z: d.position[2] });
const ALWAYS = [0, 24] as const;

/** Every place an NPC may head for. Points are snapped to free ground when the nav grid is built. */
export const POIS: readonly Poi[] = [
  { id: 'market', kind: KIND.food, x: -3.6, z: -2.1, open: [8, 19] },
  { id: 'cafe', kind: KIND.food, x: 0, z: -2.15, open: [7, 21] },
  { id: 'bakery', kind: KIND.food, ...door(BAKERY_TOWN_DOOR), open: [6, 18] },
  { id: 'pizzeria', kind: KIND.food, x: -3.6, z: 2.1, open: [11, 23] },
  { id: 'supermarket', kind: KIND.food, ...door(SUPERMARKET_TOWN_DOOR), open: [8, 21] },
  { id: 'pharmacy', kind: KIND.service, x: 0, z: 2.1, open: [8, 20] },
  { id: 'petshop', kind: KIND.shop, ...door(PET_SHOP_TOWN_DOOR), open: [9, 19] },
  { id: 'bookshop', kind: KIND.shop, ...door(BOOKSHOP_TOWN_DOOR), open: [9, 19] },
  { id: 'boutique', kind: KIND.shop, ...door(BOUTIQUE_TOWN_DOOR), open: [10, 20] },
  { id: 'tech', kind: KIND.shop, ...door(TECH_SHOP_TOWN_DOOR), open: [9, 19] },
  { id: 'barber', kind: KIND.service, ...door(BARBER_TOWN_DOOR), open: [9, 18] },
  { id: 'tires', kind: KIND.service, ...door(TIRE_SHOP_TOWN_DOOR), open: [8, 18] },
  { id: 'construction', kind: KIND.service, ...door(CONSTRUCTION_TOWN_DOOR), open: [7, 17] },
  { id: 'post', kind: KIND.service, ...door(POST_BANK_TOWN_DOOR), open: [9, 17] },
  { id: 'school', kind: KIND.service, ...door(SCHOOL_TOWN_DOOR), open: [7, 17] },
  { id: 'hospital', kind: KIND.service, ...door(HOSPITAL_TOWN_DOOR), open: ALWAYS },
  { id: 'museum', kind: KIND.service, ...door(MUSEUM_TOWN_DOOR), open: [10, 18] },
  { id: 'hotel', kind: KIND.service, ...door(HOTEL_TOWN_DOOR), open: ALWAYS },
  { id: 'observatory', kind: KIND.service, ...door(OBSERVATORY_TOWN_DOOR), open: [10, 22] },
  { id: 'station', kind: KIND.service, ...door(STATION_TOWN_DOOR), open: [5, 24] },
  { id: 'restaurant', kind: KIND.food, ...door(RESTAURANT_TOWN_DOOR), open: [12, 23] },
  { id: 'cinema', kind: KIND.shop, ...door(CINEMA_TOWN_DOOR), open: [13, 24] },
  { id: 'plaza', kind: KIND.outdoor, x: -1.5, z: -5.8, open: ALWAYS },
  { id: 'lakeside', kind: KIND.outdoor, x: 4.2, z: -5.3, open: ALWAYS },
  { id: 'busstop', kind: KIND.outdoor, x: -4.0, z: 8.3, open: ALWAYS },
  { id: 'promenade', kind: KIND.outdoor, x: 4.2, z: 10.4, open: ALWAYS },
  { id: 'carpark', kind: KIND.home, x: -15.6, z: 8.0, open: ALWAYS },
  { id: 'home-leo', kind: KIND.home, ...door(HOUSE_TOWN_DOOR), open: ALWAYS },
  { id: 'home-ana', kind: KIND.home, x: -12.2, z: -6.7, open: ALWAYS },
  { id: 'home-baker', kind: KIND.home, x: -9.2, z: -6.7, open: ALWAYS },
  { id: 'home-music', kind: KIND.home, x: -13.8, z: 2.0, open: ALWAYS },
  { id: 'home-family', kind: KIND.home, x: -9.8, z: 2.0, open: ALWAYS },
];

export const isOpen = (p: Poi, hour: number) => (p.open[0] <= hour && hour < p.open[1]) || p.open === ALWAYS;
export const isNightHour = (h: number) => h >= 21 || h < 6;

/** Seconds of play per game hour. */
export const SECS_PER_HOUR = 60;

/** Game hour for the scene's day/night flag: the day loops 7-20h, the "night" is an evening, 19-22h, so the town stays awake. The game and the tests share it. */
export const gameHour = (t: number, night: boolean) => {
  const h = (t / SECS_PER_HOUR) % (night ? 3 : 13);
  return night ? 19 + h : 7 + h;
};

/** Roads, zebra crossings and the stretches walkers may not cross (the main avenue, except on zebras). */
export const TOWN_ROADS: RoadSpec = {
  roads: [
    [-18.5, 18.5, -1.7, 0.7], // main avenue
    [-18.5, 18.5, 5.3, 7.7], // south avenue
    [-7.6, -5.6, -10.8, 9.8], // west street
    [6.4, 8.4, -5.4, 9.8], // east-centre street
    [-18, -7, -6.6, -5.0], // residential lane
  ],
  noCross: [[-18.5, 8.4, -1.7, 0.7]],
  // a little wider than the painted stripes, so walkers have room to wobble without touching the kerb
  zebras: [-4, 0, 4].map((cx) => [cx - 1.0, cx + 1.0, -1.7, 0.7] as const),
  water: isWaterBlocked,
};

export interface Town {
  grid: NavGrid;
  pois: ReadonlyArray<Poi & { sx: number; sz: number }>;
}

let cached: Town | null = null;

/** Nav grid + POIs snapped to free ground (built once, ~14k cells). */
export function buildTown(): Town {
  if (cached) return cached;
  const grid = buildNavGrid(TOWN_OBSTACLES, TOWN_ROADS);
  const pois = POIS.map((p) => {
    const s = snapToFree(grid, p.x, p.z, 3) ?? { x: p.x, z: p.z };
    return { ...p, sx: s.x, sz: s.z };
  });
  return (cached = { grid, pois });
}

// ---------------------------------------------------------------- who goes where

export interface NpcSpec {
  home: number; // index into POIS
  /** How much this person likes each PoiKind, 0..1. */
  taste: readonly number[];
  speed: number;
}

const homeIdx = (id: string) => POIS.findIndex((p) => p.id === id);

/** Ten residents; the first four keep the looks and tastes of the original walkers. */
export const NPC_SPECS: readonly NpcSpec[] = [
  { home: homeIdx('home-leo'), taste: [0.9, 0.3, 0.2, 0.6, 0.5], speed: 0.9 },
  { home: homeIdx('home-ana'), taste: [0.4, 0.9, 0.3, 0.8, 0.5], speed: 0.75 },
  { home: homeIdx('home-baker'), taste: [0.8, 0.2, 0.5, 0.3, 0.6], speed: 1.0 },
  { home: homeIdx('home-music'), taste: [0.3, 0.6, 0.2, 0.9, 0.4], speed: 0.85 },
  { home: homeIdx('home-family'), taste: [0.6, 0.5, 0.7, 0.5, 0.7], speed: 0.8 },
  { home: homeIdx('home-leo'), taste: [0.5, 0.8, 0.4, 0.4, 0.4], speed: 0.95 },
  { home: homeIdx('home-ana'), taste: [0.7, 0.4, 0.8, 0.2, 0.6], speed: 0.7 },
  { home: homeIdx('home-baker'), taste: [0.2, 0.7, 0.6, 0.7, 0.3], speed: 1.05 },
  { home: homeIdx('home-music'), taste: [0.6, 0.3, 0.3, 0.9, 0.5], speed: 0.8 },
  { home: homeIdx('home-family'), taste: [0.5, 0.9, 0.5, 0.3, 0.5], speed: 0.9 },
];

// ---------------------------------------------------------------- destination utility

export interface ChoiceCtx {
  hour: number;
  rain: boolean;
  kind: PoiKind;
  /** Straight-line distance in metres. */
  dist: number;
  taste: number;
  /** Game hours since the last visit (large = never). */
  since: number;
}

/** How much a resident wants to go to one open place right now. Walkers sample softmax over these. */
export function placeUtility(c: ChoiceCtx): number {
  const night = isNightHour(c.hour);
  let u: number;
  if (c.kind === KIND.home) {
    u = 0.9 + (night ? 2.4 : 0) + (c.rain ? 0.4 : 0) + (c.hour > 19 ? 1 : 0);
  } else {
    u = 0.3 + c.taste;
    if (c.kind === KIND.outdoor) u -= (c.rain ? 1.4 : 0) + (night ? 1.5 : 0);
    if (night) u -= 1.5;
    const meal = (c.hour >= 7 && c.hour < 9) || (c.hour >= 12 && c.hour < 14) || (c.hour >= 18 && c.hour < 20);
    if (c.kind === KIND.food && meal) u += 0.6;
  }
  return u - (c.dist / 30) * 2.4 - (1 - Math.min(c.since, 6) / 6) * 1.0;
}
