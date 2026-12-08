import { line, type SpeechLine } from './line';

/**
 * What a resident says when they stop to chat: where they are really going, or a greeting for the hour.
 * Keys start with `npc_` (not `world_`) so hearing one records no discovery and gives no item.
 */
const PHRASES = {
  npc_morning: 'Good morning!',
  npc_afternoon: 'Good afternoon!',
  npc_evening: 'Good evening!',
  npc_go_home: "I'm going home.",
  npc_go_car: "I'm going to my car.",
  npc_go_walk: "I'm going for a walk.",
  npc_go_market: "I'm going to the market.",
  npc_go_cafe: "I'm going to the café.",
  npc_go_bakery: "I'm going to the bakery.",
  npc_go_pizzeria: "I'm going to the pizzeria.",
  npc_go_supermarket: "I'm going to the supermarket.",
  npc_go_pharmacy: "I'm going to the pharmacy.",
  npc_go_petshop: "I'm going to the pet shop.",
  npc_go_bookshop: "I'm going to the bookshop.",
  npc_go_boutique: "I'm going to the clothes shop.",
  npc_go_tech: "I'm going to the phone shop.",
  npc_go_barber: "I'm going to the barber.",
  npc_go_tires: "I'm going to the tire shop.",
  npc_go_construction: "I'm going to the building site.",
  npc_go_post: "I'm going to the post office.",
  npc_go_school: "I'm going to the school.",
  npc_go_hospital: "I'm going to the hospital.",
  npc_go_museum: "I'm going to the museum.",
  npc_go_hotel: "I'm going to the hotel.",
  npc_go_observatory: "I'm going to the observatory.",
  npc_go_restaurant: "I'm going to the restaurant.",
  npc_go_cinema: "I'm going to the cinema.",
  npc_go_station: "I'm going to the station.",
  npc_go_plaza: "I'm going to the square.",
  npc_go_lakeside: "I'm going to the lake.",
  npc_go_busstop: "I'm going to the bus stop.",
} as const;

export type NpcChatSpeechKey = keyof typeof PHRASES;

export const NPC_CHAT_AUDIO_LINES = Object.fromEntries(
  Object.entries(PHRASES).map(([k, phrase]) => {
    const key = k as NpcChatSpeechKey;
    const ms = 600 + phrase.length * 55;
    return [key, line(key, phrase, ms, [{ at: 0, viseme: 'viseme_aa' }, { at: ms / 1000 - 0.15, viseme: null }])];
  }),
) as Record<NpcChatSpeechKey, SpeechLine>;

/** `goal` is the POI id the walker is heading to, or null when they are just standing around. */
export function npcChatKey(goal: string | null, hour: number): NpcChatSpeechKey {
  if (goal === null) return hour < 12 ? 'npc_morning' : hour < 18 ? 'npc_afternoon' : 'npc_evening';
  if (goal.startsWith('home-')) return 'npc_go_home';
  if (goal === 'carpark') return 'npc_go_car';
  const key = `npc_go_${goal}`;
  return key in PHRASES ? (key as NpcChatSpeechKey) : 'npc_go_walk';
}
