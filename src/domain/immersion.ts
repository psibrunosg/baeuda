export type ImmersionTier = 'onboarding' | 'blended' | 'immersive';

export interface WorldAtmosphere {
  timeOfDay: 'day' | 'night';
  weather: 'sunny' | 'rainy';
}

/**
 * Automatically derives the neighborhood's time of day and weather from learner progression
 * (zero manual weather buttons — the city evolves organically as the learner advances):
 * - Start (0 lessons): sunny morning welcoming the learner to the Café
 * - After Lesson 1 (Market unlocked): cozy rainy afternoon (puddles + patio umbrella make real-world sense)
 * - After Lesson 2 (Plaza unlocked): warm illuminated evening (string lights + streetlamps for Plaza music)
 * - After Lesson 3 (all districts familiar): bright sunny day celebrating the full unlocked neighborhood
 */
export function resolveWorldAtmosphere(completedLessonIds: readonly string[]): WorldAtmosphere {
  const count = completedLessonIds.length;
  if (count === 1) {
    return { timeOfDay: 'day', weather: 'rainy' };
  }
  if (count === 2) {
    return { timeOfDay: 'night', weather: 'sunny' };
  }
  return { timeOfDay: 'day', weather: 'sunny' };
}

export type GuidanceContext =
  | 'map_explore'
  | 'map_locked_border'
  | 'cafe_listen'
  | 'cafe_tap_prop'
  | 'cafe_pour'
  | 'cafe_choice'
  | 'cafe_echo'
  | 'cafe_c2_food'
  | 'cafe_c3_quantity'
  | 'cafe_pre_a1_shift'
  | 'cafe_a1_spiral'
  | 'market_explore'
  | 'market_contrast'
  | 'market_basket'
  | 'plaza_explore'
  | 'plaza_rhythm'
  | 'pizzeria_kitchen'
  | 'pharmacy_counter'
  | 'bakery_task'
  | 'barber_task'
  | 'school_task'
  | 'bookshop_task'
  | 'pet_shop_task'
  | 'post_bank_task'
  | 'boutique_task'
  | 'tech_shop_task'
  | 'tire_shop_task'
  | 'construction_task'
  | 'station_task'
  | 'lighthouse_task'
  | 'airport_task'
  | 'mountain_task'
  | 'eco_park_task'
  | 'campsite_task'
  | 'sports_park_task'
  | 'wildlife_task'
  | 'orchard_task'
  | 'rainforest_task'
  | 'desert_task'
  | 'town_hall_task'
  | 'news_task'
  | 'office_task'
  | 'city_services_task'
  | 'civic_station_task'
  | 'wellness_task'
  | 'lakeside_task'
  | 'amusement_task'
  | 'night_market_task'
  | 'flea_task'
  | 'festival_task'
  | 'winter_task'
  | 'supermarket_task'
  | 'hospital_task'
  | 'museum_task'
  | 'hotel_task'
  | 'cavern_task'
  | 'observatory_task'
  | 'restaurant_task'
  | 'cinema_task'
  | 'harbor_task'
  | 'castle_task'
  | 'home_task'
  | 'constellation';

export interface GuidanceSegment {
  text: string;
  highlight?: boolean;
}

export interface GuidanceCopy {
  tier: ImmersionTier;
  tierIndex: 1 | 2 | 3;
  segments: readonly GuidanceSegment[];
  plainText: string;
}

/**
 * Resolves the learner's progressive immersion stage from their Constellation star count:
 * - 0..5 stars:  onboarding (Portuguese navigation/action commands, 100% English world audio)
 * - 6..14 stars: blended (code-switched commands introducing English action/object keywords)
 * - 15+ stars:   immersive (concise English-only commands)
 */
export function resolveImmersionTier(starCount: number): ImmersionTier {
  if (starCount <= 5) return 'onboarding';
  if (starCount <= 14) return 'blended';
  return 'immersive';
}

const TIER_INDEX: Record<ImmersionTier, 1 | 2 | 3> = {
  onboarding: 1,
  blended: 2,
  immersive: 3,
};

const GUIDANCE_TABLE: Record<GuidanceContext, Record<ImmersionTier, readonly GuidanceSegment[]>> = {
  map_explore: {
    onboarding: [{ text: 'Clique no chão para andar · Toque nos objetos ou entre no café' }],
    blended: [
      { text: 'Ande pela rua · Toque em ' },
      { text: 'tree', highlight: true },
      { text: ', ' },
      { text: 'light', highlight: true },
      { text: ' ou entre no ' },
      { text: 'café', highlight: true },
    ],
    immersive: [
      { text: 'Walk around · Tap ' },
      { text: 'objects', highlight: true },
      { text: ' or enter the ' },
      { text: 'café', highlight: true },
    ],
  },
  map_locked_border: {
    onboarding: [{ text: 'Área sob névoa · Conclua o café para liberar este quarteirão' }],
    blended: [
      { text: 'Sob névoa · Complete o ' },
      { text: 'café', highlight: true },
      { text: ' para abrir o ' },
      { text: 'market', highlight: true },
    ],
    immersive: [
      { text: 'Finish the ' },
      { text: 'café', highlight: true },
      { text: ' to clear the fog' },
    ],
  },
  cafe_listen: {
    onboarding: [{ text: 'Ouça o Leo e observe os objetos no balcão' }],
    blended: [
      { text: 'Ouça o Leo · Observe ' },
      { text: 'cup', highlight: true },
      { text: ', ' },
      { text: 'coffee', highlight: true },
      { text: ' e ' },
      { text: 'water', highlight: true },
    ],
    immersive: [{ text: 'Listen and watch the counter' }],
  },
  cafe_tap_prop: {
    onboarding: [{ text: 'Toque no objeto que o Leo pediu' }],
    blended: [
      { text: 'Toque no objeto pedido · Use ' },
      { text: '?', highlight: true },
      { text: ' para ouvir de novo' },
    ],
    immersive: [{ text: 'Tap the requested item' }],
  },
  cafe_pour: {
    onboarding: [{ text: 'Segure o botão ou a jarra para servir' }],
    blended: [
      { text: 'Segure para ' },
      { text: 'pour', highlight: true },
    ],
    immersive: [
      { text: 'Hold to ' },
      { text: 'pour', highlight: true },
    ],
  },
  cafe_choice: {
    onboarding: [{ text: 'Escolha a bebida que você prefere no balcão' }],
    blended: [
      { text: 'Escolha: ' },
      { text: 'hot coffee', highlight: true },
      { text: ', ' },
      { text: 'cold coffee', highlight: true },
      { text: ' ou ' },
      { text: 'cold water', highlight: true },
    ],
    immersive: [
      { text: 'Pick ' },
      { text: 'hot coffee', highlight: true },
      { text: ', ' },
      { text: 'cold coffee', highlight: true },
      { text: ' or ' },
      { text: 'cold water', highlight: true },
    ],
  },
  cafe_echo: {
    onboarding: [{ text: 'Tente falar no microfone ou toque em 👋 para seguir em silêncio' }],
    blended: [
      { text: 'Fale no ' },
      { text: 'mic', highlight: true },
      { text: ' ou toque em 👋 para seguir' },
    ],
    immersive: [{ text: 'Speak into the mic or wave 👋 to continue' }],
  },
  cafe_c2_food: {
    onboarding: [{ text: 'Ciclo 2 · Toque no leite, açúcar e bolo no balcão do Leo' }],
    blended: [
      { text: 'Ciclo 2 · Explore ' },
      { text: 'milk', highlight: true },
      { text: ', ' },
      { text: 'sugar', highlight: true },
      { text: ' e ' },
      { text: 'cake', highlight: true },
    ],
    immersive: [
      { text: 'Explore ' },
      { text: 'milk', highlight: true },
      { text: ', ' },
      { text: 'sugar', highlight: true },
      { text: ' and ' },
      { text: 'cake', highlight: true },
    ],
  },
  cafe_c3_quantity: {
    onboarding: [{ text: 'Ciclo 3 · Compare grande/pequeno, 1/2 xícaras e cheio/vazio' }],
    blended: [
      { text: 'Ciclo 3 · Compare ' },
      { text: 'one/two', highlight: true },
      { text: ' e ' },
      { text: 'full/empty', highlight: true },
    ],
    immersive: [
      { text: 'Compare ' },
      { text: 'one/two', highlight: true },
      { text: ' and ' },
      { text: 'full/empty', highlight: true },
    ],
  },
  cafe_pre_a1_shift: {
    onboarding: [{ text: 'Turno Pre-A1 · Atenda os 3 clientes combinando o que aprendeu' }],
    blended: [
      { text: 'Turno ' },
      { text: 'Pre-A1', highlight: true },
      { text: ' · Sirva os pedidos combinados' },
    ],
    immersive: [
      { text: 'Pre-A1 Shift · Serve the combined ' },
      { text: 'orders', highlight: true },
    ],
  },
  cafe_a1_spiral: {
    onboarding: [{ text: 'Retorno A1 ao Café · Coloque o bolo ao lado da xícara e pague com moedas' }],
    blended: [
      { text: 'Café ' },
      { text: 'A1', highlight: true },
      { text: ' · Use ' },
      { text: 'next to', highlight: true },
      { text: ' e ' },
      { text: 'coins', highlight: true },
    ],
    immersive: [
      { text: 'A1 Café · Place ' },
      { text: 'next to', highlight: true },
      { text: ' the cup & pay ' },
      { text: 'coins', highlight: true },
    ],
  },
  market_explore: {
    onboarding: [{ text: 'Toque na maçã e no pão na barraca da Maya' }],
    blended: [
      { text: 'Toque em ' },
      { text: 'apple', highlight: true },
      { text: ' e ' },
      { text: 'bread', highlight: true },
      { text: ' no mercado' },
    ],
    immersive: [
      { text: 'Tap ' },
      { text: 'apple', highlight: true },
      { text: ' and ' },
      { text: 'bread', highlight: true },
    ],
  },
  market_contrast: {
    onboarding: [{ text: 'Compare a maçã grande e a pequena · Toque na que a Maya pedir' }],
    blended: [
      { text: 'Compare ' },
      { text: 'big', highlight: true },
      { text: ' e ' },
      { text: 'small', highlight: true },
      { text: ' · Toque no pedido' },
    ],
    immersive: [
      { text: 'Pick ' },
      { text: 'big', highlight: true },
      { text: ' or ' },
      { text: 'small', highlight: true },
    ],
  },
  market_basket: {
    onboarding: [{ text: 'Toque na cesta de vime para guardar as compras' }],
    blended: [
      { text: 'Guarde tudo na ' },
      { text: 'basket', highlight: true },
    ],
    immersive: [
      { text: 'Tap the ' },
      { text: 'basket', highlight: true },
      { text: ' to pack' },
    ],
  },
  plaza_explore: {
    onboarding: [{ text: 'Toque no violão do Sam e no passarinho azul na fonte' }],
    blended: [
      { text: 'Toque em ' },
      { text: 'music', highlight: true },
      { text: ' e ' },
      { text: 'bird', highlight: true },
      { text: ' na praça' },
    ],
    immersive: [
      { text: 'Tap ' },
      { text: 'music', highlight: true },
      { text: ' and ' },
      { text: 'bird', highlight: true },
    ],
  },
  plaza_rhythm: {
    onboarding: [{ text: 'Experimente tocar rápido e devagar com o Sam' }],
    blended: [
      { text: 'Toque no ritmo ' },
      { text: 'fast', highlight: true },
      { text: ' e ' },
      { text: 'slow', highlight: true },
    ],
    immersive: [
      { text: 'Play ' },
      { text: 'fast', highlight: true },
      { text: ' and ' },
      { text: 'slow', highlight: true },
    ],
  },
  pizzeria_kitchen: {
    onboarding: [{ text: 'Toque nos ingredientes na bancada para montar a pizza' }],
    blended: [
      { text: 'Monte a pizza: ' },
      { text: 'dough', highlight: true },
      { text: ' · ' },
      { text: 'sauce', highlight: true },
      { text: ' · ' },
      { text: 'cheese', highlight: true },
      { text: ' · ' },
      { text: 'pepperoni', highlight: true },
    ],
    immersive: [
      { text: 'Build the pizza: tap ' },
      { text: 'dough', highlight: true },
      { text: ', ' },
      { text: 'sauce', highlight: true },
      { text: ', ' },
      { text: 'cheese', highlight: true },
      { text: ' & ' },
      { text: 'toppings', highlight: true },
    ],
  },
  pharmacy_counter: {
    onboarding: [{ text: 'Toque nos itens de cuidado na farmácia: termômetro, curativo e remédio' }],
    blended: [
      { text: 'Prepare o kit: ' },
      { text: 'thermometer', highlight: true },
      { text: ' · ' },
      { text: 'band-aid', highlight: true },
      { text: ' · ' },
      { text: 'medicine', highlight: true },
    ],
    immersive: [
      { text: 'Prepare the care tray: ' },
      { text: 'thermometer', highlight: true },
      { text: ', ' },
      { text: 'band-aid', highlight: true },
      { text: ' & ' },
      { text: 'medicine', highlight: true },
    ],
  },
  bakery_task: {
    onboarding: [{ text: 'Toque no que o padeiro pedir · toque no padeiro para ouvir de novo' }],
    blended: [
      { text: 'Toque no que o ' },
      { text: 'baker', highlight: true },
      { text: ' pedir · toque nele para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what the ' },
      { text: 'baker', highlight: true },
      { text: ' asks for · tap the baker to listen again' },
    ],
  },
  barber_task: {
    onboarding: [{ text: 'Toque no que o barbeiro pedir · toque nele para ouvir de novo e, no fim, conversar' }],
    blended: [
      { text: 'Toque no que o ' },
      { text: 'barber', highlight: true },
      { text: ' pedir · no fim, toque nele para ' },
      { text: 'talk', highlight: true },
    ],
    immersive: [
      { text: 'Tap what the ' },
      { text: 'barber', highlight: true },
      { text: ' asks for · when done, tap him to talk' },
    ],
  },
  school_task: {
    onboarding: [{ text: 'Toque no que a professora pedir · toque nela para ouvir de novo' }],
    blended: [
      { text: 'Toque no que a ' },
      { text: 'teacher', highlight: true },
      { text: ' pedir · toque nela para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what the ' },
      { text: 'teacher', highlight: true },
      { text: ' asks for · tap the teacher to listen again' },
    ],
  },
  bookshop_task: {
    onboarding: [{ text: 'Toque no que a bibliotecária pedir · toque nela para ouvir de novo' }],
    blended: [
      { text: 'Toque no que a ' },
      { text: 'librarian', highlight: true },
      { text: ' pedir · toque nela para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what the ' },
      { text: 'librarian', highlight: true },
      { text: ' asks for · tap the librarian to listen again' },
    ],
  },
  pet_shop_task: {
    onboarding: [{ text: 'Toque no que a veterinária pedir · toque nela para ouvir de novo' }],
    blended: [
      { text: 'Toque no que a ' },
      { text: 'vet', highlight: true },
      { text: ' pedir · toque nela para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what the ' },
      { text: 'vet', highlight: true },
      { text: ' asks for · tap the vet to listen again' },
    ],
  },
  post_bank_task: {
    onboarding: [{ text: 'Toque no que o atendente pedir · toque nele para ouvir de novo' }],
    blended: [
      { text: 'Toque no que o ' },
      { text: 'clerk', highlight: true },
      { text: ' pedir · toque nele para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what the ' },
      { text: 'clerk', highlight: true },
      { text: ' asks for · tap the clerk to listen again' },
    ],
  },
  boutique_task: {
    onboarding: [{ text: 'Toque no que a dona da loja pedir · toque nela para ouvir de novo' }],
    blended: [
      { text: 'Toque no que a ' },
      { text: 'owner', highlight: true },
      { text: ' pedir · toque nela para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what the ' },
      { text: 'owner', highlight: true },
      { text: ' asks for · tap the owner to listen again' },
    ],
  },
  tech_shop_task: {
    onboarding: [{ text: 'Toque no que o técnico pedir · toque nele para ouvir de novo' }],
    blended: [
      { text: 'Toque no que o ' },
      { text: 'technician', highlight: true },
      { text: ' pedir · toque nele para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what the ' },
      { text: 'technician', highlight: true },
      { text: ' asks for · tap the technician to listen again' },
    ],
  },
  tire_shop_task: {
    onboarding: [{ text: 'Toque no que o mecânico pedir · toque nele para ouvir de novo' }],
    blended: [
      { text: 'Toque no que o ' },
      { text: 'mechanic', highlight: true },
      { text: ' pedir · toque nele para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what the ' },
      { text: 'mechanic', highlight: true },
      { text: ' asks for · tap the mechanic to listen again' },
    ],
  },
  construction_task: {
    onboarding: [{ text: 'Toque no que o mestre pedir · toque nele para ouvir de novo' }],
    blended: [
      { text: 'Toque no que o ' },
      { text: 'builder', highlight: true },
      { text: ' pedir · toque nele para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what the ' },
      { text: 'builder', highlight: true },
      { text: ' asks for · tap the builder to listen again' },
    ],
  },
  station_task: {
    onboarding: [{ text: 'Toque no que o chefe da estação pedir · toque nele para ouvir de novo' }],
    blended: [
      { text: 'Toque no que o ' },
      { text: 'stationmaster', highlight: true },
      { text: ' pedir · toque nele para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what the ' },
      { text: 'stationmaster', highlight: true },
      { text: ' asks for · tap the stationmaster to listen again' },
    ],
  },
  lighthouse_task: {
    onboarding: [{ text: 'Toque no que o faroleiro pedir · toque nele para ouvir de novo' }],
    blended: [
      { text: 'Toque no que o ' },
      { text: 'keeper', highlight: true },
      { text: ' pedir · toque nele para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what the ' },
      { text: 'keeper', highlight: true },
      { text: ' asks for · tap the keeper to listen again' },
    ],
  },
  supermarket_task: {
    onboarding: [{ text: 'Toque no que o operador de caixa pedir · toque nele para ouvir de novo' }],
    blended: [
      { text: 'Toque no que o ' },
      { text: 'cashier', highlight: true },
      { text: ' pedir · toque nele para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what the ' },
      { text: 'cashier', highlight: true },
      { text: ' asks for · tap the cashier to listen again' },
    ],
  },
  hospital_task: {
    onboarding: [{ text: 'Toque no que a médica pedir · toque nela para ouvir de novo' }],
    blended: [
      { text: 'Toque no que a ' },
      { text: 'doctor', highlight: true },
      { text: ' pedir · toque nela para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what the ' },
      { text: 'doctor', highlight: true },
      { text: ' asks for · tap her to listen again' },
    ],
  },
  museum_task: {
    onboarding: [{ text: 'Toque no que o audioguia pedir · toque na curadora para ouvir de novo' }],
    blended: [
      { text: 'Toque no que o ' },
      { text: 'audio guide', highlight: true },
      { text: ' pedir · toque na curadora para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what the ' },
      { text: 'audio guide', highlight: true },
      { text: ' asks for · tap the curator to listen again' },
    ],
  },
  observatory_task: {
    onboarding: [{ text: 'Toque no que a astrônoma pedir · toque nela para ouvir de novo' }],
    blended: [
      { text: 'Toque no que a ' },
      { text: 'astronomer', highlight: true },
      { text: ' pedir · toque nela para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what the ' },
      { text: 'astronomer', highlight: true },
      { text: ' asks for · tap her to listen again' },
    ],
  },
  restaurant_task: {
    onboarding: [{ text: 'Toque no que o garçom oferecer · toque nele para ouvir de novo' }],
    blended: [
      { text: 'Toque no que o ' },
      { text: 'waiter', highlight: true },
      { text: ' oferecer · toque nele para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what the ' },
      { text: 'waiter', highlight: true },
      { text: ' offers · tap him to listen again' },
    ],
  },
  cinema_task: {
    onboarding: [{ text: 'Toque no que o lanterninha pedir · toque nele para ouvir de novo' }],
    blended: [
      { text: 'Toque no que o ' },
      { text: 'usher', highlight: true },
      { text: ' pedir · toque nele para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what the ' },
      { text: 'usher', highlight: true },
      { text: ' asks for · tap him to listen again' },
    ],
  },
  harbor_task: {
    onboarding: [{ text: 'Toque no que a capitã pedir · toque nela para ouvir de novo' }],
    blended: [
      { text: 'Toque no que a ' },
      { text: 'captain', highlight: true },
      { text: ' pedir · toque nela para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what the ' },
      { text: 'captain', highlight: true },
      { text: ' asks for · tap her to listen again' },
    ],
  },
  castle_task: {
    onboarding: [{ text: 'Toque no que o guia pedir · toque nele para ouvir de novo' }],
    blended: [
      { text: 'Toque no que o ' },
      { text: 'guide', highlight: true },
      { text: ' pedir · toque nele para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what the ' },
      { text: 'guide', highlight: true },
      { text: ' asks for · tap him to listen again' },
    ],
  },
  hotel_task: {
    onboarding: [{ text: 'Toque no que o recepcionista pedir · toque nele para ouvir de novo' }],
    blended: [
      { text: 'Toque no que o ' },
      { text: 'receptionist', highlight: true },
      { text: ' pedir · toque nele para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what the ' },
      { text: 'receptionist', highlight: true },
      { text: ' asks for · tap him to listen again' },
    ],
  },
  cavern_task: {
    onboarding: [{ text: 'Toque no que a geóloga pedir · toque nela para ouvir de novo' }],
    blended: [
      { text: 'Toque no que a ' },
      { text: 'geologist', highlight: true },
      { text: ' pedir · toque nela para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what the ' },
      { text: 'geologist', highlight: true },
      { text: ' asks for · tap her to listen again' },
    ],
  },
  airport_task: {
    onboarding: [{ text: 'Toque no que a atendente do aeroporto pedir · toque nela para ouvir de novo' }],
    blended: [
      { text: 'Toque no que a ' },
      { text: 'attendant', highlight: true },
      { text: ' pedir · toque nela para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what the ' },
      { text: 'attendant', highlight: true },
      { text: ' asks for · tap the attendant to listen again' },
    ],
  },
  mountain_task: {
    onboarding: [{ text: 'Toque no que o guarda-florestal pedir · toque nele para ouvir de novo' }],
    blended: [
      { text: 'Toque no que o ' },
      { text: 'ranger', highlight: true },
      { text: ' pedir · toque nele para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what the ' },
      { text: 'ranger', highlight: true },
      { text: ' asks for · tap the ranger to listen again' },
    ],
  },
  campsite_task: {
    onboarding: [{ text: 'Toque no que o guia da floresta pedir · toque nele para ouvir de novo' }],
    blended: [
      { text: 'Toque no que o ' },
      { text: 'guide', highlight: true },
      { text: ' pedir · toque nele para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what the ' },
      { text: 'guide', highlight: true },
      { text: ' asks for · tap the guide to listen again' },
    ],
  },
  sports_park_task: {
    onboarding: [{ text: 'Faça o que o treinador pedir · toque nele para ouvir de novo' }],
    blended: [
      { text: 'Faça o que o ' },
      { text: 'coach', highlight: true },
      { text: ' pedir · toque nele para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Do what the ' },
      { text: 'coach', highlight: true },
      { text: ' asks · tap the coach to listen again' },
    ],
  },
  wildlife_task: {
    onboarding: [{ text: 'Toque no que o guarda pedir · toque nele para ouvir de novo' }],
    blended: [
      { text: 'Toque no que o ' },
      { text: 'ranger', highlight: true },
      { text: ' pedir · toque nele para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what the ' },
      { text: 'ranger', highlight: true },
      { text: ' asks for · tap the ranger to listen again' },
    ],
  },
  orchard_task: {
    onboarding: [{ text: 'Toque no que a fazendeira pedir · toque nela para ouvir de novo' }],
    blended: [
      { text: 'Toque no que a ' },
      { text: 'farmer', highlight: true },
      { text: ' pedir · toque nela para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what the ' },
      { text: 'farmer', highlight: true },
      { text: ' asks for · tap the farmer to listen again' },
    ],
  },
  desert_task: {
    onboarding: [{ text: 'Toque no que a guia pedir · toque nela para ouvir de novo' }],
    blended: [
      { text: 'Toque no que a ' },
      { text: 'guide', highlight: true },
      { text: ' pedir · toque nela para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what the ' },
      { text: 'guide', highlight: true },
      { text: ' asks for · tap the guide to listen again' },
    ],
  },
  rainforest_task: {
    onboarding: [{ text: 'Toque no que a pesquisadora pedir · toque nela para ouvir de novo' }],
    blended: [
      { text: 'Toque no que a ' },
      { text: 'researcher', highlight: true },
      { text: ' pedir · toque nela para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what the ' },
      { text: 'researcher', highlight: true },
      { text: ' asks for · tap her to listen again' },
    ],
  },
  town_hall_task: {
    onboarding: [{ text: 'Fale com a prefeita · ouça os moradores · vote · peça com educação' }],
    blended: [
      { text: 'Fale com a ' },
      { text: 'mayor', highlight: true },
      { text: ' · ouça cada ' },
      { text: 'opinion', highlight: true },
      { text: ' · ' },
      { text: 'vote', highlight: true },
      { text: ' · peça com ' },
      { text: 'Could we…?', highlight: true },
    ],
    immersive: [
      { text: 'Talk to the ' },
      { text: 'mayor', highlight: true },
      { text: ' · hear each ' },
      { text: 'opinion', highlight: true },
      { text: ' · ' },
      { text: 'vote', highlight: true },
      { text: ' · ask politely' },
    ],
  },
  news_task: {
    onboarding: [{ text: 'Faça o que a apresentadora pedir · toque nela para ouvir de novo' }],
    blended: [
      { text: 'Faça o que a ' },
      { text: 'radio host', highlight: true },
      { text: ' pedir · toque nela para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Do what the ' },
      { text: 'radio host', highlight: true },
      { text: ' asks · tap the host to listen again' },
    ],
  },
  office_task: {
    onboarding: [{ text: 'Faça o que a Maya pedir · toque nela para ouvir de novo' }],
    blended: [
      { text: 'Faça o que a ' },
      { text: 'team lead', highlight: true },
      { text: ' pedir · toque nela para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Do what the ' },
      { text: 'team lead', highlight: true },
      { text: ' asks · tap Maya to listen again' },
    ],
  },
  city_services_task: {
    onboarding: [{ text: 'Toque no que a atendente pedir · toque nela para ouvir de novo' }],
    blended: [
      { text: 'Toque no que a ' },
      { text: 'attendant', highlight: true },
      { text: ' pedir · toque nela para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what the ' },
      { text: 'attendant', highlight: true },
      { text: ' asks for · tap the attendant to listen again' },
    ],
  },
  civic_station_task: {
    onboarding: [{ text: 'Toque no que o policial ou a bombeira pedir · toque neles para ouvir de novo' }],
    blended: [
      { text: 'Toque no que o ' },
      { text: 'officer', highlight: true },
      { text: ' ou a ' },
      { text: 'firefighter', highlight: true },
      { text: ' pedir · toque neles para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Help the ' },
      { text: 'officer', highlight: true },
      { text: ' and the firefighter · tap them to listen again' },
    ],
  },
  wellness_task: {
    onboarding: [{ text: 'Toque no que Robin pedir · toque em Robin para ouvir de novo' }],
    blended: [
      { text: 'Toque no que Robin pedir · toque em Robin para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what ' },
      { text: 'Robin', highlight: true },
      { text: ' asks for · tap Robin to listen again' },
    ],
  },
  lakeside_task: {
    onboarding: [{ text: 'Fale com a treinadora · toque no que a Rita pede · toque nela para ouvir de novo' }],
    blended: [
      { text: 'Toque no que a ' },
      { text: 'coach', highlight: true },
      { text: ' pedir · toque nela para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what ' },
      { text: 'Rita', highlight: true },
      { text: ' asks for · tap Rita to listen again' },
    ],
  },
  amusement_task: {
    onboarding: [{ text: 'Fale com o operador · toque no que o Joe pede · toque nele para ouvir de novo' }],
    blended: [
      { text: 'Toque no que o ' },
      { text: 'operator', highlight: true },
      { text: ' pedir · toque nele para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what ' },
      { text: 'Joe', highlight: true },
      { text: ' asks for · tap Joe to listen again' },
    ],
  },
  night_market_task: {
    onboarding: [{ text: 'Fale com a Mia · toque no que ela e os cozinheiros pedem · toque neles para ouvir de novo' }],
    blended: [
      { text: 'Toque no que a ' },
      { text: 'Mia', highlight: true },
      { text: ' e o ' },
      { text: 'chef', highlight: true },
      { text: ' pedirem · toque neles para ouvir' },
    ],
    immersive: [
      { text: 'Tap what ' },
      { text: 'Mia', highlight: true },
      { text: ' and the ' },
      { text: 'chefs', highlight: true },
      { text: ' ask for · tap them to listen again' },
    ],
  },
  flea_task: {
    onboarding: [{ text: 'Fale com o colecionador · toque no que o Gus pede · toque nele para ouvir de novo' }],
    blended: [
      { text: 'Toque no que o ' },
      { text: 'seller', highlight: true },
      { text: ' pedir · toque nele para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what ' },
      { text: 'Gus', highlight: true },
      { text: ' asks for · tap Gus to listen again' },
    ],
  },
  festival_task: {
    onboarding: [{ text: 'Fale com a apresentadora · toque no que a Nina pede · toque nela para ouvir de novo' }],
    blended: [
      { text: 'Toque no que a ' },
      { text: 'host', highlight: true },
      { text: ' pedir · toque nela para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what ' },
      { text: 'Nina', highlight: true },
      { text: ' asks for · tap Nina to listen again' },
    ],
  },
  winter_task: {
    onboarding: [{ text: 'Fale com a guia · toque no que a Greta pede · toque nela para ouvir de novo' }],
    blended: [
      { text: 'Toque no que a ' },
      { text: 'guide', highlight: true },
      { text: ' pedir · toque nela para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [
      { text: 'Tap what ' },
      { text: 'Greta', highlight: true },
      { text: ' asks for · tap Greta to listen again' },
    ],
  },
  eco_park_task: {
    onboarding: [{ text: 'Fale com a educadora · separe o lixo · turbina ou painel · regue a horta' }],
    blended: [
      { text: 'Fale com a educadora · ' },
      { text: 'recycle', highlight: true },
      { text: ' o lixo · toque na ' },
      { text: 'turbine', highlight: true },
      { text: ' · regue o ' },
      { text: 'garden', highlight: true },
    ],
    immersive: [
      { text: 'Talk to the educator · ' },
      { text: 'recycle', highlight: true },
      { text: ' · touch the ' },
      { text: 'turbine', highlight: true },
      { text: ' · water the ' },
      { text: 'garden', highlight: true },
    ],
  },
  home_task: {
    onboarding: [{ text: 'Toque na Mom para ajudar · depois no que a família faz' }],
    blended: [
      { text: 'Toque na ' },
      { text: 'Mom', highlight: true },
      { text: ' para ajudar · depois no que a ' },
      { text: 'family', highlight: true },
      { text: ' faz' },
    ],
    immersive: [
      { text: 'Tap ' },
      { text: 'Mom', highlight: true },
      { text: ' to help · then tap what the ' },
      { text: 'family', highlight: true },
      { text: ' does' },
    ],
  },
  constellation: {
    onboarding: [{ text: 'Toque em qualquer estrela para ouvir novamente' }],
    blended: [
      { text: 'Toque em uma estrela para ' },
      { text: 'listen', highlight: true },
    ],
    immersive: [{ text: 'Tap any star to listen again' }],
  },
};

export function getGuidanceCopy(context: GuidanceContext, starCount: number): GuidanceCopy {
  const tier = resolveImmersionTier(starCount);
  const segments = GUIDANCE_TABLE[context][tier];
  return {
    tier,
    tierIndex: TIER_INDEX[tier],
    segments,
    plainText: segments.map((s) => s.text).join(''),
  };
}
