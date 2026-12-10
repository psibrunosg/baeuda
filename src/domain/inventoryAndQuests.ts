import type { SpeechKey } from './types';

export interface InventoryItem {
  id: string;
  icon: string;
  label: string;
  speechKey: SpeechKey;
}

export const INVENTORY_CATALOG: Record<string, InventoryItem> = {
  bread: { id: 'bread', icon: '🥖', label: 'Bread', speechKey: 'world_bakery_bread' },
  cake: { id: 'cake', icon: '🎂', label: 'Cake', speechKey: 'world_bakery_cake' },
  shoes: { id: 'shoes', icon: '👟', label: 'Shoes', speechKey: 'world_clothes_shoes' },
  headphones: { id: 'headphones', icon: '🎧', label: 'Headphones', speechKey: 'world_tech_headphones' },
  bandaid: { id: 'bandaid', icon: '🩹', label: 'Band-aid', speechKey: 'world_pharmacy_bandaid' },
  medicine: { id: 'medicine', icon: '💊', label: 'Medicine', speechKey: 'world_pharmacy_medicine' },
  petfood: { id: 'petfood', icon: '🦴', label: 'Pet food', speechKey: 'world_pet_food' },
  scissors: { id: 'scissors', icon: '✂️', label: 'Scissors', speechKey: 'world_barber_scissors' },
  book: { id: 'book', icon: '📖', label: 'Book', speechKey: 'world_book_read' },
  pizza: { id: 'pizza', icon: '🍕', label: 'Pizza', speechKey: 'world_pizza_slice' },
  package: { id: 'package', icon: '📦', label: 'Package', speechKey: 'world_post_package' },
  notebook: { id: 'notebook', icon: '📓', label: 'Notebook', speechKey: 'school_that_notebook' },
  apple: { id: 'apple', icon: '🍎', label: 'Apple', speechKey: 'market_apple' },
  banana: { id: 'banana', icon: '🍌', label: 'Banana', speechKey: 'fruit_banana' },
  orange: { id: 'orange', icon: '🍊', label: 'Orange', speechKey: 'fruit_orange' },
  strawberry: { id: 'strawberry', icon: '🍓', label: 'Strawberry', speechKey: 'fruit_strawberry' },
  grapes: { id: 'grapes', icon: '🍇', label: 'Grapes', speechKey: 'fruit_grapes' },
  watermelon: { id: 'watermelon', icon: '🍉', label: 'Watermelon', speechKey: 'fruit_watermelon' },
  cookie: { id: 'cookie', icon: '🍪', label: 'Cookie', speechKey: 'family_cookie' },
  scarf: { id: 'scarf', icon: '🧣', label: 'Scarf', speechKey: 'boutique_word_scarf' },
  wrench: { id: 'wrench', icon: '🔧', label: 'Wrench', speechKey: 'tireshop_word_wrench' },
  hammer: { id: 'hammer', icon: '🔨', label: 'Hammer', speechKey: 'buildsite_word_hammer' },
  train_ticket: { id: 'train_ticket', icon: '🎫', label: 'Train ticket', speechKey: 'station_word_ticket' },
  shopping_bag: { id: 'shopping_bag', icon: '🛍️', label: 'Shopping bag', speechKey: 'supermarket_word_bag' },
  thermometer: { id: 'thermometer', icon: '🌡️', label: 'Thermometer', speechKey: 'hospital_word_thermometer' },
  postcard: { id: 'postcard', icon: '🖼️', label: 'Postcard', speechKey: 'museum_word_postcard' },
  hotel_key: { id: 'hotel_key', icon: '🔑', label: 'Hotel key', speechKey: 'hotel_word_key' },
  crystal: { id: 'crystal', icon: '💎', label: 'Crystal', speechKey: 'cavern_word_crystal' },
  star_chart: { id: 'star_chart', icon: '🗺️', label: 'Star map', speechKey: 'observatory_word_star' },
  boarding_pass: { id: 'boarding_pass', icon: '🎟️', label: 'Boarding pass', speechKey: 'airport_word_boarding_pass' },
  trail_badge: { id: 'trail_badge', icon: '🏅', label: 'Trail badge', speechKey: 'mountain_word_badge' },
  seashell: { id: 'seashell', icon: '🐚', label: 'Seashell', speechKey: 'lighthouse_word_shell' },
  seedling: { id: 'seedling', icon: '🌱', label: 'Seedling', speechKey: 'eco_word_seedling' },
  flashlight: { id: 'flashlight', icon: '🔦', label: 'Flashlight', speechKey: 'camp_word_flashlight' },
  turtle_badge: { id: 'turtle_badge', icon: '🐢', label: 'Turtle badge', speechKey: 'wild_word_turtle' },
  harvest_basket: { id: 'harvest_basket', icon: '🧺', label: 'Harvest basket', speechKey: 'orchard_word_basket' },
  field_binoculars: { id: 'field_binoculars', icon: '🔭', label: 'Field binoculars', speechKey: 'rainforest_that_binoculars' },
  compass: { id: 'compass', icon: '🧭', label: 'Compass', speechKey: 'desert_word_compass' },
  council_badge: { id: 'council_badge', icon: '🗳️', label: 'Council badge', speechKey: 'hall_word_vote' },
  press_pass: { id: 'press_pass', icon: '🪪', label: 'Press pass', speechKey: 'news_word_news' },
  house_key: { id: 'house_key', icon: '🔑', label: 'House key', speechKey: 'hotel_word_key' },
  mint_tea: { id: 'mint_tea', icon: '🍵', label: 'Mint tea', speechKey: 'wellness_word_tea' },
  life_jacket: { id: 'life_jacket', icon: '🦺', label: 'Life jacket', speechKey: 'lake_word_life_jacket' },
  paper_lantern: { id: 'paper_lantern', icon: '🏮', label: 'Paper lantern', speechKey: 'festival_word_paper_lantern' },
  safety_badge: { id: 'safety_badge', icon: '🛡️', label: 'Safety badge', speechKey: 'civic_word_help' },
  dinner_voucher: { id: 'dinner_voucher', icon: '🍽️', label: 'Dinner voucher', speechKey: 'restaurant_voucher' },
  work_badge: { id: 'work_badge', icon: '📛', label: 'Work badge', speechKey: 'office_word_teamwork' },
  trophy: { id: 'trophy', icon: '🏆', label: 'Trophy', speechKey: 'sports_word_win' },
  fresh_fish: { id: 'fresh_fish', icon: '🐟', label: 'Fresh fish', speechKey: 'harbor_word_fish' },
  castle_key: { id: 'castle_key', icon: '🗝️', label: 'Old castle key', speechKey: 'castle_word_castle' },
  silver_camera: { id: 'silver_camera', icon: '📷', label: 'Silver camera', speechKey: 'flea_camera' },
  teddy_prize: { id: 'teddy_prize', icon: '🧸', label: 'Teddy bear prize', speechKey: 'pier_prize' },
  hot_chocolate: { id: 'hot_chocolate', icon: '☕', label: 'Hot chocolate', speechKey: 'winter_word_hot_chocolate' },
  food_box: { id: 'food_box', icon: '🥡', label: 'Street food box', speechKey: 'night_box' },
  movie_stub: { id: 'movie_stub', icon: '🎟️', label: 'Movie ticket stub', speechKey: 'cinema_stub' },
};

export interface NpcQuest {
  id: string;
  npcIcon: string;
  npcName: string;
  prompt: string;
  targetItemId: string;
  targetIcon: string;
  askSpeechKey: SpeechKey;
  doneSpeechKey: SpeechKey;
  npcPosition?: { x: number; z: number; yaw: number };
}

export const CITY_QUESTS: readonly NpcQuest[] = [
  {
    id: 'quest_leo_bread',
    npcIcon: '☕',
    npcName: 'Barista Leo',
    prompt: 'Bring me fresh bread from the bakery!',
    targetItemId: 'bread',
    targetIcon: '🥖',
    askSpeechKey: 'quest_leo_bread_ask',
    doneSpeechKey: 'quest_leo_bread_done',
    npcPosition: { x: 0.5, z: -1.4, yaw: Math.PI },
  },
  {
    id: 'quest_vet_petfood',
    npcIcon: '🩺',
    npcName: 'Vet',
    prompt: 'Bring me pet food for the puppy!',
    targetItemId: 'petfood',
    targetIcon: '🦴',
    askSpeechKey: 'world_pet_food',
    doneSpeechKey: 'world_pet_dog',
    npcPosition: { x: 3.8, z: 5.7, yaw: Math.PI },
  },
  {
    id: 'quest_librarian_book',
    npcIcon: '📚',
    npcName: 'Librarian',
    prompt: 'Bring me a good book from the bookshop!',
    targetItemId: 'book',
    targetIcon: '📖',
    askSpeechKey: 'world_book_read',
    doneSpeechKey: 'job_librarian',
    npcPosition: { x: -13.8, z: -1.4, yaw: Math.PI },
  },
  {
    id: 'quest_chef_pizza',
    npcIcon: '👨‍🍳',
    npcName: 'Chef',
    prompt: 'Bring me a hot pizza from the pizzeria!',
    targetItemId: 'pizza',
    targetIcon: '🍕',
    askSpeechKey: 'world_pizza_slice',
    doneSpeechKey: 'job_chef',
    npcPosition: { x: -3.6, z: 5.7, yaw: Math.PI },
  },
  {
    id: 'quest_pharmacist_medicine',
    npcIcon: '💊',
    npcName: 'Pharmacist',
    prompt: 'Prepare medicine at the pharmacy counter!',
    targetItemId: 'medicine',
    targetIcon: '💊',
    askSpeechKey: 'world_pharmacy_medicine',
    doneSpeechKey: 'pharm_step_done',
    npcPosition: { x: 0.0, z: 5.7, yaw: Math.PI },
  },
  {
    id: 'quest_barber_scissors',
    npcIcon: '💈',
    npcName: 'Barber',
    prompt: 'Bring me clean scissors from the barber shop!',
    targetItemId: 'scissors',
    targetIcon: '✂️',
    askSpeechKey: 'world_barber_scissors',
    doneSpeechKey: 'job_barber',
    npcPosition: { x: 13.5, z: -1.4, yaw: Math.PI },
  },
  {
    id: 'quest_postal_package',
    npcIcon: '📮',
    npcName: 'Postal Worker',
    prompt: 'Bring me a package for the post office!',
    targetItemId: 'package',
    targetIcon: '📦',
    askSpeechKey: 'world_post_package',
    doneSpeechKey: 'job_postal',
    npcPosition: { x: 0.0, z: 10.7, yaw: Math.PI },
  },
  // Last on purpose: the market only opens after Pre-A1 (see neighborhoodGraph.ts).
  {
    id: 'quest_mechanic_banana',
    npcIcon: '🔧',
    npcName: 'Mechanic',
    prompt: 'Bring me a yellow banana from the market!',
    targetItemId: 'banana',
    targetIcon: '🍌',
    askSpeechKey: 'quest_mechanic_banana_ask',
    doneSpeechKey: 'quest_mechanic_banana_done',
    npcPosition: { x: 13.5, z: 5.7, yaw: Math.PI },
  },
];

export function getActiveQuest(completedQuestIds: readonly string[]): NpcQuest | null {
  return CITY_QUESTS.find((q) => !completedQuestIds.includes(q.id)) ?? null;
}

export function canDeliverQuest(quest: NpcQuest | null, inventoryIds: readonly string[]): boolean {
  if (!quest) return false;
  return inventoryIds.includes(quest.targetItemId);
}
