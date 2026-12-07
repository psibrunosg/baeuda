import type {
  ConceptId,
  ContrastDemoBeat,
  ContrastRound,
  CounterDemoBeat,
  DrinkChoice,
  Lesson1Script,
  PourRound,
  PropName,
  SpeechKey,
  TprRound,
} from '../domain/types';

export type {
  ContrastDemoBeat,
  ContrastRound,
  CounterDemoBeat,
  PourRound,
  TprRound,
} from '../domain/types';

export interface ConceptVisualMeta {
  id: ConceptId;
  color: string;
  position3D: readonly [number, number, number];
  iconSymbol: string;
}

export const COUNTER_DEMO_BEATS: readonly CounterDemoBeat[] = [
  { prop: 'prop_cup_empty', concept: 'cup', audioKey: 'demo_cup', leoAnim: 'present_left' },
  { prop: 'prop_jar_coffee', concept: 'coffee', audioKey: 'demo_coffee', leoAnim: 'present_right' },
  { prop: 'prop_water_cold', concept: 'water', audioKey: 'demo_water', leoAnim: 'present_right' },
];

export const TPR_ROUNDS: readonly TprRound[] = [
  {
    targetProp: 'prop_cup_empty',
    concept: 'cup',
    promptAudio: 'ask_cup',
    thanksAudio: 'thanks_cup',
    helpAudio: 'demo_cup',
  },
  {
    targetProp: 'prop_water_cold',
    concept: 'water',
    promptAudio: 'ask_water',
    thanksAudio: 'thanks_water',
    helpAudio: 'demo_water',
  },
  {
    targetProp: 'prop_jar_coffee',
    concept: 'coffee',
    promptAudio: 'ask_coffee',
    thanksAudio: 'thanks_coffee',
    helpAudio: 'demo_coffee',
  },
];

export const CONTRAST_DEMO_BEATS: readonly ContrastDemoBeat[] = [
  { prop: 'prop_cup_hot', concept: 'hot', audioKey: 'demo_hot_coffee', leoAnim: 'blow_hot' },
  { prop: 'prop_water_cold', concept: 'cold', audioKey: 'demo_cold_water', leoAnim: 'shiver_cold' },
];

export const CONTRAST_ROUNDS: readonly ContrastRound[] = [
  {
    customerMood: 'cold',
    targetProp: 'prop_cup_hot',
    concepts: ['hot', 'coffee'],
    promptAudio: 'customer_hot_coffee',
    thanksAudio: 'thanks_coffee',
    helpAudio: 'word_hot',
  },
  {
    customerMood: 'warm',
    targetProp: 'prop_water_cold',
    concepts: ['cold', 'water'],
    promptAudio: 'customer_cold_water',
    thanksAudio: 'thanks_water',
    helpAudio: 'word_cold',
  },
];

export const POUR_ROUNDS: readonly PourRound[] = [
  {
    liquid: 'coffee',
    vesselProp: 'prop_jar_coffee',
    promptAudio: 'pour_coffee_prompt',
    doneAudio: 'pour_coffee_done',
    helpAudio: 'pour_coffee_prompt',
  },
  {
    liquid: 'water',
    vesselProp: 'prop_water_cold',
    promptAudio: 'pour_water_prompt',
    doneAudio: 'pour_water_done',
    helpAudio: 'pour_coffee_prompt',
  },
];

export const DRINK_TO_CONCEPTS: Record<DrinkChoice, readonly ConceptId[]> = {
  hot_coffee: ['cup', 'coffee', 'hot'],
  cold_water: ['cup', 'water', 'cold'],
  cold_coffee: ['cup', 'coffee', 'cold'],
};

export const PROP_TO_DRINK: Partial<Record<PropName, DrinkChoice>> = {
  prop_cup_hot: 'hot_coffee',
  prop_water_cold: 'cold_water',
  prop_iced_coffee: 'cold_coffee',
};

export const PROP_RECAST_AUDIO: Partial<Record<PropName, SpeechKey>> = {
  prop_cup_empty: 'recast_cup',
  prop_jar_coffee: 'recast_coffee',
  prop_water_cold: 'recast_water',
  prop_cup_hot: 'recast_hot_coffee',
};

export const CONCEPT_VISUALS: Record<ConceptId, ConceptVisualMeta> = {
  cup: { id: 'cup', color: '#f4d9b0', position3D: [-1.1, 0.25, 0.2], iconSymbol: '☕' },
  coffee: { id: 'coffee', color: '#9c5a2d', position3D: [-0.25, 0.95, -0.35], iconSymbol: '🫘' },
  water: { id: 'water', color: '#6ec5e9', position3D: [0.95, 0.85, -0.2], iconSymbol: '💧' },
  hot: { id: 'hot', color: '#f97316', position3D: [-1.25, 1.35, -0.75], iconSymbol: '🔥' },
  cold: { id: 'cold', color: '#38bdf8', position3D: [1.35, 1.35, -0.75], iconSymbol: '❄️' },
  pour: { id: 'pour', color: '#eab308', position3D: [0.1, -0.35, 0.45], iconSymbol: '💧' },
  // Café Pre-A1 Cycles 2 & 3 + A1 Spiral Return (inner halo around Café core)
  milk: { id: 'milk', color: '#f8fafc', position3D: [-0.65, 1.55, -0.5], iconSymbol: '🥛' },
  sugar: { id: 'sugar', color: '#fde68a', position3D: [0.05, 1.7, -0.55], iconSymbol: '🧂' },
  cake: { id: 'cake', color: '#f472b6', position3D: [-0.95, -0.55, 0.45], iconSymbol: '🍰' },
  sweet: { id: 'sweet', color: '#fb7185', position3D: [-0.35, -0.95, 0.6], iconSymbol: '✨' },
  more: { id: 'more', color: '#fbbf24', position3D: [0.65, 1.6, -0.5], iconSymbol: '➕' },
  one: { id: 'one', color: '#a78bfa', position3D: [-1.55, 0.75, 0.05], iconSymbol: '1️⃣' },
  two: { id: 'two', color: '#818cf8', position3D: [-1.55, -0.25, 0.25], iconSymbol: '2️⃣' },
  full: { id: 'full', color: '#0ea5e9', position3D: [0.85, -0.65, 0.45], iconSymbol: '🥃' },
  empty: { id: 'empty', color: '#cbd5e1', position3D: [1.4, -0.3, 0.35], iconSymbol: '⭕' },
  plate: { id: 'plate', color: '#f5ebd8', position3D: [-0.6, 0.45, 0.65], iconSymbol: '🍽️' },
  next_to: { id: 'next_to', color: '#2dd4bf', position3D: [0.55, 0.35, 0.65], iconSymbol: '↔️' },
  coin: { id: 'coin', color: '#facc15', position3D: [0.0, -1.15, 0.35], iconSymbol: '🪙' },
  like: { id: 'like', color: '#fb7185', position3D: [0.65, -1.15, 0.2], iconSymbol: '💛' },
  // Lesson 2: Local Market cluster (left wing)
  apple: { id: 'apple', color: '#ef4444', position3D: [-2.15, 0.1, 0.35], iconSymbol: '🍎' },
  bread: { id: 'bread', color: '#d97706', position3D: [-2.35, -0.7, 0.65], iconSymbol: '🥖' },
  big: { id: 'big', color: '#fb7185', position3D: [-2.55, 0.95, -0.2], iconSymbol: '🟠' },
  small: { id: 'small', color: '#fde047', position3D: [-1.9, -0.85, 0.15], iconSymbol: '🔸' },
  // Lesson 3: Central Plaza cluster (right wing)
  bird: { id: 'bird', color: '#60a5fa', position3D: [2.1, 0.2, 0.3], iconSymbol: '🐦' },
  music: { id: 'music', color: '#a855f7', position3D: [2.35, -0.65, 0.55], iconSymbol: '🎵' },
  fast: { id: 'fast', color: '#f43f5e', position3D: [2.5, 0.95, -0.25], iconSymbol: '⚡' },
  slow: { id: 'slow', color: '#34d399', position3D: [1.85, -0.85, 0.15], iconSymbol: '🍃' },
  // Interior tasks: bakery, school, family home, barber (bottom row)
  butter: { id: 'butter', color: '#fcd34d', position3D: [-1.5, -1.5, 0.2], iconSymbol: '🧈' },
  croissant: { id: 'croissant', color: '#f59e0b', position3D: [-1.2, -1.5, 0.2], iconSymbol: '🥐' },
  notebook: { id: 'notebook', color: '#8b5cf6', position3D: [-0.9, -1.5, 0.2], iconSymbol: '📓' },
  pencil: { id: 'pencil', color: '#facc15', position3D: [-0.6, -1.5, 0.2], iconSymbol: '✏️' },
  globe: { id: 'globe', color: '#3b82f6', position3D: [-0.3, -1.5, 0.2], iconSymbol: '🌍' },
  bed: { id: 'bed', color: '#10b981', position3D: [0.0, -1.5, 0.2], iconSymbol: '🛏️' },
  stove: { id: 'stove', color: '#ef4444', position3D: [0.3, -1.5, 0.2], iconSymbol: '🍳' },
  desk: { id: 'desk', color: '#a16207', position3D: [0.6, -1.5, 0.2], iconSymbol: '📚' },
  comb: { id: 'comb', color: '#14b8a6', position3D: [0.9, -1.5, 0.2], iconSymbol: '💈' },
  scissors: { id: 'scissors', color: '#94a3b8', position3D: [1.2, -1.5, 0.2], iconSymbol: '✂️' },
  beard: { id: 'beard', color: '#92400e', position3D: [1.5, -1.5, 0.2], iconSymbol: '🧔' },
  // Bookshop task (second bottom row)
  book: { id: 'book', color: '#dc2626', position3D: [-0.9, -1.85, 0.2], iconSymbol: '📖' },
  pen: { id: 'pen', color: '#2563eb', position3D: [-0.6, -1.85, 0.2], iconSymbol: '🖊️' },
  read: { id: 'read', color: '#16a34a', position3D: [-0.3, -1.85, 0.2], iconSymbol: '👀' },
  write: { id: 'write', color: '#0891b2', position3D: [0.0, -1.85, 0.2], iconSymbol: '✍️' },
  story: { id: 'story', color: '#c026d3', position3D: [0.3, -1.85, 0.2], iconSymbol: '🏰' },
  page: { id: 'page', color: '#e2e8f0', position3D: [0.6, -1.85, 0.2], iconSymbol: '📄' },
  chapter: { id: 'chapter', color: '#ea580c', position3D: [0.9, -1.85, 0.2], iconSymbol: '🔖' },
  // Pet shop task (third bottom row)
  dog: { id: 'dog', color: '#c08a52', position3D: [-1.05, -2.2, 0.2], iconSymbol: '🐶' },
  cat: { id: 'cat', color: '#fb923c', position3D: [-0.75, -2.2, 0.2], iconSymbol: '🐱' },
  feed: { id: 'feed', color: '#b45309', position3D: [-0.45, -2.2, 0.2], iconSymbol: '🦴' },
  wash: { id: 'wash', color: '#7dd3fc', position3D: [-0.15, -2.2, 0.2], iconSymbol: '🧼' },
  brush: { id: 'brush', color: '#db2777', position3D: [0.15, -2.2, 0.2], iconSymbol: '🖌️' },
  play: { id: 'play', color: '#ef4444', position3D: [0.45, -2.2, 0.2], iconSymbol: '🎾' },
  happy: { id: 'happy', color: '#fde047', position3D: [0.75, -2.2, 0.2], iconSymbol: '😊' },
  gentle: { id: 'gentle', color: '#c4b5fd', position3D: [1.05, -2.2, 0.2], iconSymbol: '🤲' },
  // Post office task (fourth bottom row)
  send: { id: 'send', color: '#1d4ed8', position3D: [-0.9, -2.55, 0.2], iconSymbol: '📤' },
  letter: { id: 'letter', color: '#fef3c7', position3D: [-0.6, -2.55, 0.2], iconSymbol: '✉️' },
  package: { id: 'package', color: '#c28b5b', position3D: [-0.3, -2.55, 0.2], iconSymbol: '📦' },
  stamp: { id: 'stamp', color: '#b91c1c', position3D: [0.0, -2.55, 0.2], iconSymbol: '🎟️' },
  weight: { id: 'weight', color: '#0f766e', position3D: [0.3, -2.55, 0.2], iconSymbol: '⚖️' },
  pay: { id: 'pay', color: '#22c55e', position3D: [0.6, -2.55, 0.2], iconSymbol: '💳' },
  change: { id: 'change', color: '#86efac', position3D: [0.9, -2.55, 0.2], iconSymbol: '💵' },
  // Boutique task (fifth bottom row)
  coat: { id: 'coat', color: '#2563eb', position3D: [-0.6, -2.9, 0.2], iconSymbol: '🧥' },
  hat: { id: 'hat', color: '#facc15', position3D: [-0.3, -2.9, 0.2], iconSymbol: '👒' },
  scarf: { id: 'scarf', color: '#e11d48', position3D: [0.0, -2.9, 0.2], iconSymbol: '🧣' },
  mirror: { id: 'mirror', color: '#bae6fd', position3D: [0.3, -2.9, 0.2], iconSymbol: '🪞' },
  try: { id: 'try', color: '#a78bfa', position3D: [0.6, -2.9, 0.2], iconSymbol: '👕' },
  // Tech shop task (sixth bottom row)
  phone: { id: 'phone', color: '#0ea5e9', position3D: [-1.2, -3.25, 0.2], iconSymbol: '📱' },
  laptop: { id: 'laptop', color: '#94a3b8', position3D: [-0.9, -3.25, 0.2], iconSymbol: '💻' },
  battery: { id: 'battery', color: '#22c55e', position3D: [-0.6, -3.25, 0.2], iconSymbol: '🔋' },
  charge: { id: 'charge', color: '#f59e0b', position3D: [-0.3, -3.25, 0.2], iconSymbol: '🔌' },
  screen: { id: 'screen', color: '#38bdf8', position3D: [0.0, -3.25, 0.2], iconSymbol: '🖥️' },
  broken: { id: 'broken', color: '#ef4444', position3D: [0.3, -3.25, 0.2], iconSymbol: '💔' },
  fix: { id: 'fix', color: '#f97316', position3D: [0.6, -3.25, 0.2], iconSymbol: '🪛' },
  turn_on: { id: 'turn_on', color: '#fde047', position3D: [0.9, -3.25, 0.2], iconSymbol: '💡' },
  turn_off: { id: 'turn_off', color: '#64748b', position3D: [1.2, -3.25, 0.2], iconSymbol: '📴' },
  // Tire shop task (seventh bottom row)
  wheel: { id: 'wheel', color: '#94a3b8', position3D: [-1.2, -3.6, 0.2], iconSymbol: '🎡' },
  tire: { id: 'tire', color: '#334155', position3D: [-0.9, -3.6, 0.2], iconSymbol: '🔘' },
  air: { id: 'air', color: '#bae6fd', position3D: [-0.6, -3.6, 0.2], iconSymbol: '💨' },
  pump: { id: 'pump', color: '#dc2626', position3D: [-0.3, -3.6, 0.2], iconSymbol: '🎈' },
  wrench: { id: 'wrench', color: '#cbd5e1', position3D: [0.0, -3.6, 0.2], iconSymbol: '🔧' },
  tight: { id: 'tight', color: '#f59e0b', position3D: [0.3, -3.6, 0.2], iconSymbol: '🔩' },
  flat: { id: 'flat', color: '#a16207', position3D: [0.6, -3.6, 0.2], iconSymbol: '📉' },
  ready: { id: 'ready', color: '#22c55e', position3D: [0.9, -3.6, 0.2], iconSymbol: '✅' },
  // Work site task (eighth bottom row)
  wood: { id: 'wood', color: '#b47b4e', position3D: [-1.2, -3.95, 0.2], iconSymbol: '🌳' },
  brick: { id: 'brick', color: '#c2410c', position3D: [-0.9, -3.95, 0.2], iconSymbol: '🧱' },
  stone: { id: 'stone', color: '#9ca3af', position3D: [-0.6, -3.95, 0.2], iconSymbol: '🗿' },
  hammer: { id: 'hammer', color: '#a16207', position3D: [-0.3, -3.95, 0.2], iconSymbol: '🔨' },
  build: { id: 'build', color: '#f97316', position3D: [0.0, -3.95, 0.2], iconSymbol: '🏗️' },
  measure: { id: 'measure', color: '#fde047', position3D: [0.3, -3.95, 0.2], iconSymbol: '📏' },
  tall: { id: 'tall', color: '#38bdf8', position3D: [0.6, -3.95, 0.2], iconSymbol: '🦒' },
  strong: { id: 'strong', color: '#dc2626', position3D: [0.9, -3.95, 0.2], iconSymbol: '💪' },
  careful: { id: 'careful', color: '#facc15', position3D: [1.2, -3.95, 0.2], iconSymbol: '⚠️' },
  // Station task (ninth bottom row)
  ticket: { id: 'ticket', color: '#fbbf24', position3D: [-1.2, -4.3, 0.2], iconSymbol: '🎫' },
  platform: { id: 'platform', color: '#64748b', position3D: [-0.9, -4.3, 0.2], iconSymbol: '🚏' },
  departure: { id: 'departure', color: '#38bdf8', position3D: [-0.6, -4.3, 0.2], iconSymbol: '🛫' },
  arrival: { id: 'arrival', color: '#22c55e', position3D: [-0.3, -4.3, 0.2], iconSymbol: '🛬' },
  train: { id: 'train', color: '#1d4ed8', position3D: [0.0, -4.3, 0.2], iconSymbol: '🚆' },
  on_time: { id: 'on_time', color: '#4ade80', position3D: [0.3, -4.3, 0.2], iconSymbol: '⏱️' },
  late: { id: 'late', color: '#ef4444', position3D: [0.6, -4.3, 0.2], iconSymbol: '⏰' },
  next_train: { id: 'next_train', color: '#a78bfa', position3D: [0.9, -4.3, 0.2], iconSymbol: '🚄' },
  // Airport task (tenth bottom row)
  passport: { id: 'passport', color: '#1e3a8a', position3D: [-1.2, -4.65, 0.2], iconSymbol: '🛂' },
  boarding_pass: { id: 'boarding_pass', color: '#38bdf8', position3D: [-0.9, -4.65, 0.2], iconSymbol: '🎟️' },
  luggage: { id: 'luggage', color: '#9a5b32', position3D: [-0.6, -4.65, 0.2], iconSymbol: '🧳' },
  window_seat: { id: 'window_seat', color: '#7dd3fc', position3D: [-0.3, -4.65, 0.2], iconSymbol: '🪟' },
  aisle_seat: { id: 'aisle_seat', color: '#a78bfa', position3D: [0.0, -4.65, 0.2], iconSymbol: '💺' },
  gate: { id: 'gate', color: '#f59e0b', position3D: [0.3, -4.65, 0.2], iconSymbol: '🚪' },
  delayed: { id: 'delayed', color: '#ef4444', position3D: [0.6, -4.65, 0.2], iconSymbol: '⏳' },
  customs: { id: 'customs', color: '#16a34a', position3D: [0.9, -4.65, 0.2], iconSymbol: '🛃' },
  // Clinic task (twelfth bottom row)
  fever: { id: 'fever', color: '#ef4444', position3D: [-1.2, -5.0, 0.2], iconSymbol: '🤒' },
  head: { id: 'head', color: '#fbbf24', position3D: [-0.9, -5.0, 0.2], iconSymbol: '👤' },
  cough: { id: 'cough', color: '#a3a3a3', position3D: [-0.6, -5.0, 0.2], iconSymbol: '😷' },
  stomach: { id: 'stomach', color: '#84cc16', position3D: [-0.3, -5.0, 0.2], iconSymbol: '🤢' },
  arm: { id: 'arm', color: '#fb923c', position3D: [0.0, -5.0, 0.2], iconSymbol: '🙌' },
  rest: { id: 'rest', color: '#a78bfa', position3D: [0.3, -5.0, 0.2], iconSymbol: '🛏️' },
  headache: { id: 'headache', color: '#f97316', position3D: [0.6, -5.0, 0.2], iconSymbol: '🤕' },
  hurt: { id: 'hurt', color: '#dc2626', position3D: [0.9, -5.0, 0.2], iconSymbol: '😣' },
  should: { id: 'should', color: '#38bdf8', position3D: [1.2, -5.0, 0.2], iconSymbol: '👉' },
  // Museum visit (two more bottom rows)
  dinosaur: { id: 'dinosaur', color: '#84cc16', position3D: [-1.2, -5.35, 0.2], iconSymbol: '🦕' },
  painting: { id: 'painting', color: '#f59e0b', position3D: [-0.9, -5.35, 0.2], iconSymbol: '🖼️' },
  vase: { id: 'vase', color: '#c2653a', position3D: [-0.6, -5.35, 0.2], iconSymbol: '🏺' },
  ancient: { id: 'ancient', color: '#a8a29e', position3D: [-0.3, -5.35, 0.2], iconSymbol: '⌛' },
  enormous: { id: 'enormous', color: '#64748b', position3D: [0.0, -5.35, 0.2], iconSymbol: '🐘' },
  delicate: { id: 'delicate', color: '#f9a8d4', position3D: [0.3, -5.35, 0.2], iconSymbol: '🪶' },
  colorful: { id: 'colorful', color: '#38bdf8', position3D: [0.6, -5.35, 0.2], iconSymbol: '🌈' },
  rare: { id: 'rare', color: '#a78bfa', position3D: [0.9, -5.35, 0.2], iconSymbol: '💎' },
  lived: { id: 'lived', color: '#22c55e', position3D: [1.2, -5.35, 0.2], iconSymbol: '🌿' },
  painted: { id: 'painted', color: '#ec4899', position3D: [-1.2, -5.7, 0.2], iconSymbol: '🎨' },
  built: { id: 'built', color: '#d6d3d1', position3D: [-0.9, -5.7, 0.2], iconSymbol: '🏰' },
  found: { id: 'found', color: '#fbbf24', position3D: [-0.6, -5.7, 0.2], iconSymbol: '🔎' },
  think: { id: 'think', color: '#bae6fd', position3D: [-0.3, -5.7, 0.2], iconSymbol: '💭' },
  // Hotel task (one more bottom row)
  reservation: { id: 'reservation', color: '#38bdf8', position3D: [-1.2, -6.05, 0.2], iconSymbol: '📋' },
  key: { id: 'key', color: '#eab308', position3D: [-0.9, -6.05, 0.2], iconSymbol: '🔑' },
  room: { id: 'room', color: '#a16207', position3D: [-0.6, -6.05, 0.2], iconSymbol: '🚪' },
  pillow: { id: 'pillow', color: '#e2e8f0', position3D: [-0.3, -6.05, 0.2], iconSymbol: '💤' },
  towel: { id: 'towel', color: '#7dd3fc', position3D: [0.0, -6.05, 0.2], iconSymbol: '🛁' },
  floor: { id: 'floor', color: '#a3a3a3', position3D: [0.3, -6.05, 0.2], iconSymbol: '🔢' },
  elevator: { id: 'elevator', color: '#c9a24b', position3D: [0.6, -6.05, 0.2], iconSymbol: '↕️' },
  check_in: { id: 'check_in', color: '#4ade80', position3D: [0.9, -6.05, 0.2], iconSymbol: '🛎️' },
  check_out: { id: 'check_out', color: '#fb923c', position3D: [1.2, -6.05, 0.2], iconSymbol: '👋' },
  // Mountain trail (one more bottom row)
  trail: { id: 'trail', color: '#a16207', position3D: [-1.2, -6.4, 0.2], iconSymbol: '🥾' },
  climb: { id: 'climb', color: '#f97316', position3D: [-0.9, -6.4, 0.2], iconSymbol: '🧗' },
  view: { id: 'view', color: '#38bdf8', position3D: [-0.6, -6.4, 0.2], iconSymbol: '🏞️' },
  high: { id: 'high', color: '#a78bfa', position3D: [-0.3, -6.4, 0.2], iconSymbol: '⬆️' },
  windy: { id: 'windy', color: '#bae6fd', position3D: [0.0, -6.4, 0.2], iconSymbol: '🌬️' },
  // Eco-Park (own bottom row)
  recycle: { id: 'recycle', color: '#22c55e', position3D: [-1.2, -8.15, 0.2], iconSymbol: '♻️' },
  paper: { id: 'paper', color: '#2563eb', position3D: [-0.9, -8.15, 0.2], iconSymbol: '📰' },
  plastic: { id: 'plastic', color: '#dc2626', position3D: [-0.6, -8.15, 0.2], iconSymbol: '🧴' },
  glass: { id: 'glass', color: '#5eead4', position3D: [-0.3, -8.15, 0.2], iconSymbol: '🫙' },
  energy: { id: 'energy', color: '#facc15', position3D: [0.0, -8.15, 0.2], iconSymbol: '⚡' },
  // Camping & National Forest (own bottom row)
  tent: { id: 'tent', color: '#d97706', position3D: [-1.2, -8.5, 0.2], iconSymbol: '⛺' },
  campfire: { id: 'campfire', color: '#f97316', position3D: [-0.9, -8.5, 0.2], iconSymbol: '🏕️' },
  sleeping_bag: { id: 'sleeping_bag', color: '#2563eb', position3D: [-0.6, -8.5, 0.2], iconSymbol: '🛌' },
  flashlight: { id: 'flashlight', color: '#fef08a', position3D: [-0.3, -8.5, 0.2], iconSymbol: '🔦' },
  forest: { id: 'forest', color: '#15803d', position3D: [0.0, -8.5, 0.2], iconSymbol: '🌲' },
  lake: { id: 'lake', color: '#38bdf8', position3D: [0.3, -8.5, 0.2], iconSymbol: '🛶' },
  last_night: { id: 'last_night', color: '#6366f1', position3D: [0.6, -8.5, 0.2], iconSymbol: '🌙' },
  // Wildlife Sanctuary (own bottom row)
  giraffe: { id: 'giraffe', color: '#f59e0b', position3D: [-1.2, -8.85, 0.2], iconSymbol: '🦒' },
  elephant: { id: 'elephant', color: '#94a3b8', position3D: [-0.9, -8.85, 0.2], iconSymbol: '🐘' },
  zebra: { id: 'zebra', color: '#e5e7eb', position3D: [-0.6, -8.85, 0.2], iconSymbol: '🦓' },
  panda: { id: 'panda', color: '#334155', position3D: [-0.3, -8.85, 0.2], iconSymbol: '🐼' },
  turtle: { id: 'turtle', color: '#16a34a', position3D: [0.0, -8.85, 0.2], iconSymbol: '🐢' },
  flamingo: { id: 'flamingo', color: '#f472b6', position3D: [0.3, -8.85, 0.2], iconSymbol: '🦩' },
  habitat: { id: 'habitat', color: '#65a30d', position3D: [0.6, -8.85, 0.2], iconSymbol: '🎋' },
  protect: { id: 'protect', color: '#0ea5e9', position3D: [0.9, -8.85, 0.2], iconSymbol: '🛡️' },
  // Orchard Valley (own bottom row)
  harvest: { id: 'harvest', color: '#eab308', position3D: [-1.2, -9.2, 0.2], iconSymbol: '🌾' },
  ripe: { id: 'ripe', color: '#dc2626', position3D: [-0.9, -9.2, 0.2], iconSymbol: '🍒' },
  sour: { id: 'sour', color: '#fde047', position3D: [-0.6, -9.2, 0.2], iconSymbol: '🍋' },
  juicy: { id: 'juicy', color: '#fb923c', position3D: [-0.3, -9.2, 0.2], iconSymbol: '🍉' },
  autumn: { id: 'autumn', color: '#c2410c', position3D: [0.0, -9.2, 0.2], iconSymbol: '🍂' },
  spring: { id: 'spring', color: '#f9a8d4', position3D: [0.3, -9.2, 0.2], iconSymbol: '🌸' },
  pick: { id: 'pick', color: '#84cc16', position3D: [0.6, -9.2, 0.2], iconSymbol: '🤏' },
  basket: { id: 'basket', color: '#9a6534', position3D: [0.9, -9.2, 0.2], iconSymbol: '🧺' },
  // Rainforest Canopy Walk (own bottom row)
  rainforest: { id: 'rainforest', color: '#15803d', position3D: [-1.2, -11.65, 0.2], iconSymbol: '🌴' },
  species: { id: 'species', color: '#f97316', position3D: [-0.9, -11.65, 0.2], iconSymbol: '🦜' },
  oxygen: { id: 'oxygen', color: '#38bdf8', position3D: [-0.6, -11.65, 0.2], iconSymbol: '🫧' },
  climate: { id: 'climate', color: '#f59e0b', position3D: [-0.3, -11.65, 0.2], iconSymbol: '🌡️' },
  endangered: { id: 'endangered', color: '#dc2626', position3D: [0.0, -11.65, 0.2], iconSymbol: '⚠️' },
  because_of: { id: 'because_of', color: '#8b5cf6', position3D: [0.3, -11.65, 0.2], iconSymbol: '🔗' },
  // Town Hall (own bottom row)
  vote: { id: 'vote', color: '#1d4ed8', position3D: [-1.2, -10.6, 0.2], iconSymbol: '🗳️' },
  agree: { id: 'agree', color: '#16a34a', position3D: [-0.9, -10.6, 0.2], iconSymbol: '🤝' },
  could: { id: 'could', color: '#d97706', position3D: [-0.6, -10.6, 0.2], iconSymbol: '🙏' },
  opinion: { id: 'opinion', color: '#a855f7', position3D: [-0.3, -10.6, 0.2], iconSymbol: '💭' },
  however: { id: 'however', color: '#64748b', position3D: [0.0, -10.6, 0.2], iconSymbol: '↔️' },
  actually: { id: 'actually', color: '#0ea5e9', position3D: [0.3, -10.6, 0.2], iconSymbol: '☝️' },
  would: { id: 'would', color: '#f472b6', position3D: [0.6, -10.6, 0.2], iconSymbol: '✨' },
  council: { id: 'council', color: '#b45309', position3D: [0.9, -10.6, 0.2], iconSymbol: '🏛️' },
  // Radio & Newsroom (own bottom row)
  headphones: { id: 'headphones', color: '#f97316', position3D: [-1.2, -10.25, 0.2], iconSymbol: '🎧' },
  microphone: { id: 'microphone', color: '#334155', position3D: [-0.9, -10.25, 0.2], iconSymbol: '🎙️' },
  camera: { id: 'camera', color: '#475569', position3D: [-0.6, -10.25, 0.2], iconSymbol: '🎥' },
  weather: { id: 'weather', color: '#38bdf8', position3D: [-0.3, -10.25, 0.2], iconSymbol: '🌦️' },
  news: { id: 'news', color: '#e2e8f0', position3D: [0.0, -10.25, 0.2], iconSymbol: '📰' },
  interview: { id: 'interview', color: '#a78bfa', position3D: [0.3, -10.25, 0.2], iconSymbol: '🗣️' },
  headline: { id: 'headline', color: '#facc15', position3D: [0.6, -10.25, 0.2], iconSymbol: '🗞️' },
  live: { id: 'live', color: '#dc2626', position3D: [0.9, -10.25, 0.2], iconSymbol: '🔴' },
  // City Services (own bottom row)
  receipt: { id: 'receipt', color: '#e2e8f0', position3D: [-1.2, -9.9, 0.2], iconSymbol: '🧾' },
  refund: { id: 'refund', color: '#16a34a', position3D: [-0.9, -9.9, 0.2], iconSymbol: '💸' },
  rent: { id: 'rent', color: '#0f766e', position3D: [-0.6, -9.9, 0.2], iconSymbol: '🏘️' },
  contract: { id: 'contract', color: '#64748b', position3D: [-0.3, -9.9, 0.2], iconSymbol: '📝' },
  appointment: { id: 'appointment', color: '#f59e0b', position3D: [0.0, -9.9, 0.2], iconSymbol: '📅' },
  // Wellness Garden (own bottom row)
  stressed: { id: 'stressed', color: '#f87171', position3D: [-1.2, -9.55, 0.2], iconSymbol: '🤯' },
  calm: { id: 'calm', color: '#67e8f9', position3D: [-0.9, -9.55, 0.2], iconSymbol: '😌' },
  worried: { id: 'worried', color: '#a78bfa', position3D: [-0.6, -9.55, 0.2], iconSymbol: '😟' },
  grateful: { id: 'grateful', color: '#fbbf24', position3D: [-0.3, -9.55, 0.2], iconSymbol: '🙏' },
  tired: { id: 'tired', color: '#94a3b8', position3D: [0.0, -9.55, 0.2], iconSymbol: '🥱' },
  // Cavern visit (two more bottom rows)
  dark: { id: 'dark', color: '#334155', position3D: [-1.2, -6.75, 0.2], iconSymbol: '🌑' },
  light: { id: 'light', color: '#fde68a', position3D: [-0.9, -6.75, 0.2], iconSymbol: '🔆' },
  shine: { id: 'shine', color: '#fef9c3', position3D: [-0.6, -6.75, 0.2], iconSymbol: '✨' },
  glow: { id: 'glow', color: '#a7f3d0', position3D: [-0.3, -6.75, 0.2], iconSymbol: '🌟' },
  blue: { id: 'blue', color: '#3b82f6', position3D: [0.0, -6.75, 0.2], iconSymbol: '🔵' },
  green: { id: 'green', color: '#22c55e', position3D: [0.3, -6.75, 0.2], iconSymbol: '🟢' },
  purple: { id: 'purple', color: '#a855f7', position3D: [0.6, -6.75, 0.2], iconSymbol: '🟣' },
  red: { id: 'red', color: '#ef4444', position3D: [0.9, -6.75, 0.2], iconSymbol: '🔴' },
  under: { id: 'under', color: '#94a3b8', position3D: [1.2, -6.75, 0.2], iconSymbol: '⬇️' },
  behind: { id: 'behind', color: '#a8a29e', position3D: [-1.2, -7.1, 0.2], iconSymbol: '🙈' },
  inside: { id: 'inside', color: '#d97706', position3D: [-0.9, -7.1, 0.2], iconSymbol: '📥' },
  across: { id: 'across', color: '#38bdf8', position3D: [-0.6, -7.1, 0.2], iconSymbol: '🌉' },
  echo: { id: 'echo', color: '#c4b5fd', position3D: [-0.3, -7.1, 0.2], iconSymbol: '🗣️' },
  // Lighthouse Island task
  island: { id: 'island', color: '#84cc16', position3D: [-1.05, -7.45, 0.2], iconSymbol: '🏝️' },
  boat: { id: 'boat', color: '#ef4444', position3D: [-0.75, -7.45, 0.2], iconSymbol: '⛵' },
  lighthouse: { id: 'lighthouse', color: '#f8fafc', position3D: [-0.45, -7.45, 0.2], iconSymbol: '🗼' },
  wave: { id: 'wave', color: '#22d3ee', position3D: [-0.15, -7.45, 0.2], iconSymbol: '🌊' },
  sand: { id: 'sand', color: '#f2d9a2', position3D: [0.15, -7.45, 0.2], iconSymbol: '🏖️' },
  safe: { id: 'safe', color: '#4ade80', position3D: [0.45, -7.45, 0.2], iconSymbol: '🛟' },
  far: { id: 'far', color: '#818cf8', position3D: [0.75, -7.45, 0.2], iconSymbol: '🔭' },
  near: { id: 'near', color: '#f59e0b', position3D: [1.05, -7.45, 0.2], iconSymbol: '📍' },
  // Observatory task
  planet: { id: 'planet', color: '#f97316', position3D: [-1.35, -7.8, 0.2], iconSymbol: '🪐' },
  star: { id: 'star', color: '#fde047', position3D: [-1.05, -7.8, 0.2], iconSymbol: '⭐' },
  telescope: { id: 'telescope', color: '#b45309', position3D: [-0.75, -7.8, 0.2], iconSymbol: '🔭' },
  seed: { id: 'seed', color: '#a3744a', position3D: [-0.45, -7.8, 0.2], iconSymbol: '🌰' },
  leaf: { id: 'leaf', color: '#22c55e', position3D: [-0.15, -7.8, 0.2], iconSymbol: '🍃' },
  grow: { id: 'grow', color: '#84cc16', position3D: [0.15, -7.8, 0.2], iconSymbol: '🌱' },
  discover: { id: 'discover', color: '#06b6d4', position3D: [0.45, -7.8, 0.2], iconSymbol: '🧭' },
  wonder: { id: 'wonder', color: '#a78bfa', position3D: [0.75, -7.8, 0.2], iconSymbol: '🤔' },
  will: { id: 'will', color: '#818cf8', position3D: [1.05, -7.8, 0.2], iconSymbol: '🔮' },
  going_to: { id: 'going_to', color: '#f472b6', position3D: [1.35, -7.8, 0.2], iconSymbol: '📅' },
};

export const LESSON1_CAFE_SCRIPT: Lesson1Script = {
  counterDemoBeats: COUNTER_DEMO_BEATS,
  tprRounds: TPR_ROUNDS,
  contrastDemoBeats: CONTRAST_DEMO_BEATS,
  contrastRounds: CONTRAST_ROUNDS,
  pourRounds: POUR_ROUNDS,
  drinkToConcepts: DRINK_TO_CONCEPTS,
  propToDrink: PROP_TO_DRINK,
  propRecastAudio: PROP_RECAST_AUDIO,
};
