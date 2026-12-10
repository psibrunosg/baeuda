import type { NpcQuest } from './inventoryAndQuests';
import type { CefrLevel, WorldMapId } from './types';

export type PlaceId = WorldMapId | 'cafe' | 'market' | 'plaza' | 'pizzeria' | 'pharmacy';

export interface Place {
  /** Only where the docs or the map issue state one; the others are still undecided. */
  level?: CefrLevel;
  /** What must be done before the place opens. Absent: open from the start. */
  requires?: 'pre_a1_complete' | 'market';
  /** Backpack items obtainable there. */
  grants: readonly string[];
}

/** `town` also stands for what the street facades hand out without going inside. */
export const PLACES: Partial<Record<PlaceId, Place>> = {
  town: {
    grants: ['bread', 'medicine', 'petfood', 'scissors', 'package', 'cake', 'shoes', 'headphones', 'bandaid', 'book', 'pizza'],
  },
  cafe: { level: 'pre_a1', grants: [] },
  market: {
    level: 'a1',
    requires: 'pre_a1_complete',
    grants: ['apple', 'banana', 'orange', 'strawberry', 'grapes', 'watermelon'],
  },
  plaza: { level: 'a1', requires: 'market', grants: [] },
  pizzeria: { level: 'a1', grants: ['pizza'] },
  pharmacy: { level: 'a1', grants: ['medicine'] },
  interior_house_leo: { level: 'a1', grants: ['cookie'] },
  farm: { grants: [] },
  interior_bakery: { level: 'pre_a1', grants: ['bread'] },
  interior_barber: { grants: ['scissors'] },
  school: { grants: ['notebook'] },
  interior_bookshop: { grants: ['book'] },
  interior_pet_shop: { level: 'pre_a1', grants: ['petfood'] },
  interior_post_bank: { grants: ['package'] },
  interior_boutique: { level: 'pre_a1', grants: ['scarf'] },
  interior_tech_shop: { grants: ['headphones'] },
  interior_tire_shop: { grants: ['wrench'] },
  interior_construction: { grants: ['hammer'] },
  interior_supermarket: { grants: ['shopping_bag'] },
  interior_hospital: { grants: ['thermometer'] },
  museum: { grants: ['postcard'] },
  hotel: { grants: ['hotel_key'] },
  cavern: { grants: ['crystal'] },
  observatory: { level: 'a2', grants: ['star_chart'] },
  station: { grants: ['train_ticket'] },
  airport: { grants: ['boarding_pass'] },
  mountain: { grants: ['trail_badge'] },
  beach_island: { grants: ['seashell'] },
  eco_park: { grants: ['seedling'] },
  campsite: { grants: ['flashlight'] },
  sports_park: { grants: ['trophy'] },
  wildlife_park: { grants: ['turtle_badge'] },
  orchard_valley: { grants: ['harvest_basket'] },
  rainforest_canopy: { level: 'a2', grants: ['field_binoculars'] },
  desert_oasis: { grants: ['compass'] },
  town_hall: { grants: ['council_badge'] },
  news_studio: { level: 'b1', grants: ['press_pass'] },
  city_services: { level: 'a2', grants: ['house_key'] },
  wellness_garden: { grants: ['mint_tea'] },
  lakeside_park: { grants: ['life_jacket'] },
  festival: { level: 'a2', grants: ['paper_lantern'] },
  civic_station: { level: 'a2', grants: ['safety_badge'] },
  restaurant: { level: 'a2', grants: ['dinner_voucher'] },
  office_studio: { level: 'b1', grants: ['work_badge'] },
  flea_market: { level: 'a2', grants: ['silver_camera'] },
  amusement_park: { level: 'a2', grants: ['teddy_prize'] },
  night_market: { level: 'a2', grants: ['food_box'] },
  cinema: { level: 'a2', grants: ['movie_stub'] },
  harbor: { level: 'a2', grants: ['fresh_fish'] },
  old_castle: { level: 'a2', grants: ['castle_key'] },
  winter_village: { level: 'a2', grants: ['hot_chocolate'] },
};

/**
 * Quests are served one at a time, so one whose item sits behind a gate must not hold back
 * the ones the learner could already do. Returns the problems; empty means the queue is fine.
 */
export function questQueueProblems(quests: readonly NpcQuest[]): string[] {
  const problems: string[] = [];
  let gated: string | undefined;
  for (const quest of quests) {
    const sources = Object.values(PLACES).filter((p) => p.grants.includes(quest.targetItemId));
    if (sources.length === 0) problems.push(`${quest.id}: nowhere gives ${quest.targetItemId}`);
    else if (sources.every((p) => p.requires)) gated ??= quest.id;
    else if (gated) problems.push(`${quest.id}: open quest stuck behind gated ${gated}`);
  }
  return problems;
}
