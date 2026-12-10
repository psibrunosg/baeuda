import type { BakerySpeechKey } from '../content/speech/bakery';
import type { NpcChatSpeechKey } from '../content/speech/npcChat';
import type { BarberSpeechKey } from '../content/speech/barber';
import type { SchoolSpeechKey } from '../content/speech/school';
import type { FamilyHomeSpeechKey } from '../content/speech/familyHome';
import type { BookshopSpeechKey } from '../content/speech/bookshop';
import type { PetShopSpeechKey } from '../content/speech/petShop';
import type { PostBankSpeechKey } from '../content/speech/postBank';
import type { BoutiqueSpeechKey } from '../content/speech/boutique';
import type { TechShopSpeechKey } from '../content/speech/techShop';
import type { TireShopSpeechKey } from '../content/speech/tireShop';
import type { ConstructionSpeechKey } from '../content/speech/construction';
import type { StationSpeechKey } from '../content/speech/station';
import type { LighthouseSpeechKey } from '../content/speech/lighthouse';
import type { AirportSpeechKey } from '../content/speech/airport';
import type { MountainSpeechKey } from '../content/speech/mountain';
import type { EcoParkSpeechKey } from '../content/speech/ecoPark';
import type { CampsiteSpeechKey } from '../content/speech/campsite';
import type { SportsSpeechKey } from '../content/speech/sports';
import type { WildlifeSpeechKey } from '../content/speech/wildlife';
import type { OrchardSpeechKey } from '../content/speech/orchard';
import type { DesertSpeechKey } from '../content/speech/desert';
import type { HallSpeechKey } from '../content/speech/townHall';
import type { RainforestSpeechKey } from '../content/speech/rainforest';
import type { NewsSpeechKey } from '../content/speech/news';
import type { OfficeSpeechKey } from '../content/speech/office';
import type { CityServicesSpeechKey } from '../content/speech/cityServices'
import type { CivicSpeechKey } from '../content/speech/civicStation';
import type { WellnessSpeechKey } from '../content/speech/wellness';
import type { LakeSpeechKey } from '../content/speech/lakeside';
import type { SupermarketSpeechKey } from '../content/speech/supermarket';
import type { HospitalSpeechKey } from '../content/speech/hospital';
import type { MuseumSpeechKey } from '../content/speech/museum';
import type { HotelSpeechKey } from '../content/speech/hotel';
import type { CavernSpeechKey } from '../content/speech/cavern';
import type { ObservatorySpeechKey } from '../content/speech/observatory';
import type { RestaurantSpeechKey } from '../content/speech/restaurant';
import type { FestivalSpeechKey } from '../content/speech/festival';
import type { WinterSpeechKey } from '../content/speech/winterVillage';
import type { CinemaSpeechKey } from '../content/speech/cinema';
import type { HarborSpeechKey } from '../content/speech/harbor';
import type { CastleSpeechKey } from '../content/speech/castle';
import type { AmusementSpeechKey } from '../content/speech/amusement';
import type { NightMarketSpeechKey } from '../content/speech/nightMarket'
import type { FleaSpeechKey } from '../content/speech/fleaMarket';
export type ConceptId =
  | 'cup'
  | 'coffee'
  | 'water'
  | 'hot'
  | 'cold'
  | 'pour'
  | 'milk'
  | 'sugar'
  | 'cake'
  | 'sweet'
  | 'more'
  | 'one'
  | 'two'
  | 'full'
  | 'empty'
  | 'plate'
  | 'next_to'
  | 'coin'
  | 'like'
  | 'apple'
  | 'bread'
  | 'big'
  | 'small'
  | 'music'
  | 'bird'
  | 'fast'
  | 'slow'
  | 'butter'
  | 'croissant'
  | 'notebook'
  | 'pencil'
  | 'globe'
  | 'bed'
  | 'stove'
  | 'desk'
  | 'comb'
  | 'scissors'
  | 'beard'
  | 'book'
  | 'pen'
  | 'read'
  | 'write'
  | 'story'
  | 'page'
  | 'chapter'
  | 'dog'
  | 'cat'
  | 'feed'
  | 'wash'
  | 'brush'
  | 'play'
  | 'happy'
  | 'gentle'
  | 'send'
  | 'letter'
  | 'package'
  | 'stamp'
  | 'weight'
  | 'pay'
  | 'change'
  | 'coat'
  | 'hat'
  | 'scarf'
  | 'mirror'
  | 'try'
  | 'phone'
  | 'laptop'
  | 'battery'
  | 'charge'
  | 'screen'
  | 'broken'
  | 'fix'
  | 'turn_on'
  | 'turn_off'
  | 'wheel'
  | 'tire'
  | 'air'
  | 'pump'
  | 'wrench'
  | 'tight'
  | 'flat'
  | 'ready'
  | 'wood'
  | 'brick'
  | 'stone'
  | 'hammer'
  | 'build'
  | 'measure'
  | 'tall'
  | 'strong'
  | 'careful'
  | 'ticket'
  | 'platform'
  | 'departure'
  | 'arrival'
  | 'train'
  | 'on_time'
  | 'late'
  | 'next_train'
  | 'passport'
  | 'boarding_pass'
  | 'luggage'
  | 'window_seat'
  | 'aisle_seat'
  | 'gate'
  | 'delayed'
  | 'customs'
  | 'trail'
  | 'climb'
  | 'view'
  | 'high'
  | 'windy'
  | 'fever'
  | 'head'
  | 'cough'
  | 'stomach'
  | 'arm'
  | 'rest'
  | 'headache'
  | 'hurt'
  | 'should'
  | 'dinosaur'
  | 'painting'
  | 'vase'
  | 'ancient'
  | 'enormous'
  | 'delicate'
  | 'colorful'
  | 'rare'
  | 'lived'
  | 'painted'
  | 'built'
  | 'found'
  | 'think'
  | 'reservation'
  | 'key'
  | 'room'
  | 'pillow'
  | 'towel'
  | 'floor'
  | 'elevator'
  | 'check_in'
  | 'check_out'
  | 'dark'
  | 'light'
  | 'shine'
  | 'glow'
  | 'blue'
  | 'green'
  | 'purple'
  | 'red'
  | 'under'
  | 'behind'
  | 'inside'
  | 'across'
  | 'echo'
  | 'island'
  | 'boat'
  | 'lighthouse'
  | 'wave'
  | 'sand'
  | 'safe'
  | 'far'
  | 'near'
  | 'planet'
  | 'star'
  | 'telescope'
  | 'seed'
  | 'leaf'
  | 'grow'
  | 'discover'
  | 'wonder'
  | 'will'
  | 'going_to'
  | 'recycle'
  | 'paper'
  | 'plastic'
  | 'glass'
  | 'energy'
  | 'tent'
  | 'campfire'
  | 'sleeping_bag'
  | 'flashlight'
  | 'forest'
  | 'lake'
  | 'last_night'
  | 'giraffe'
  | 'elephant'
  | 'zebra'
  | 'panda'
  | 'turtle'
  | 'flamingo'
  | 'habitat'
  | 'protect'
  | 'harvest'
  | 'ripe'
  | 'sour'
  | 'juicy'
  | 'autumn'
  | 'spring'
  | 'pick'
  | 'basket'
  | 'rainforest'
  | 'species'
  | 'oxygen'
  | 'climate'
  | 'endangered'
  | 'because_of'
  | 'vote'
  | 'agree'
  | 'could'
  | 'opinion'
  | 'however'
  | 'actually'
  | 'would'
  | 'council'
  | 'headphones'
  | 'microphone'
  | 'camera'
  | 'weather'
  | 'news'
  | 'interview'
  | 'headline'
  | 'live'
  | 'meeting'
  | 'deadline'
  | 'schedule'
  | 'idea'
  | 'experience'
  | 'teamwork'
  | 'presentation'
  | 'concert'
  | 'stage'
  | 'lantern'
  | 'celebrate'
  | 'tonight'
  | 'yesterday'
  | 'run'
  | 'jump'
  | 'kick'
  | 'throw'
  | 'win'
  | 'team'
  | 'score'
  | 'practice'
  | 'receipt'
  | 'refund'
  | 'rent'
  | 'contract'
  | 'appointment'
  | 'stressed'
  | 'calm'
  | 'worried'
  | 'grateful'
  | 'tired'
  | 'waterfall'
  | 'kayak'
  | 'paddle'
  | 'bridge'
  | 'picnic'
  | 'weekend'
  | 'life_jacket'
  | 'join'
  | 'lost'
  | 'turn_left'
  | 'turn_right'
  | 'straight_ahead'
  | 'corner'
  | 'help'
  | 'address'
  | 'dry'
  | 'thirsty'
  | 'shade'
  | 'map'
  | 'compass'
  | 'explore'
  | 'menu'
  | 'starter'
  | 'main_course'
  | 'dessert'
  | 'allergic'
  | 'delicious'
  | 'bill'
  | 'tip'
  | 'would_you_like'
  | 'movie'
  | 'seat'
  | 'row'
  | 'popcorn'
  | 'funny'
  | 'exciting'
  | 'boring'
  | 'recommend'
  | 'harbor'
  | 'captain'
  | 'north'
  | 'south'
  | 'east'
  | 'west'
  | 'sail'
  | 'anchor'
  | 'fish'
  | 'fresh'
  | 'forecast'
  | 'castle'
  | 'tower'
  | 'king'
  | 'queen'
  | 'century'
  | 'used_to'
  | 'ferris_wheel'
  | 'carousel'
  | 'ride'
  | 'spin'
  | 'prize'
  | 'ice_cream'
  | 'excited'
  | 'scared'
  | 'taco'
  | 'noodles'
  | 'waffle'
  | 'spicy'
  | 'mild'
  | 'crunchy'
  | 'take_away'
  | 'antique'
  | 'handmade'
  | 'wooden'
  | 'silver'
  | 'discount'
  | 'cheaper'
  | 'bargain'
  | 'worth'
  | 'snow'
  | 'ice'
  | 'skate'
  | 'gloves'
  | 'freezing'
  | 'cozy'
  | 'holiday'
  | 'memories';

export type CefrLevel = 'pre_a1' | 'a1' | 'a2' | 'b1';

export type CefrLabel = 'Pre-A1' | 'A1' | 'A2' | 'B1';

export type CafeCycleId =
  | 'cafe_c1_drinks'
  | 'cafe_c2_food'
  | 'cafe_c3_quantity'
  | 'cafe_pre_a1_shift'
  | 'cafe_a1_spiral';

export type AcquisitionStage = 'seed' | 'root' | 'voice' | 'fluent';

export type DrinkChoice = 'hot_coffee' | 'cold_water' | 'cold_coffee';

export type OralComfort = 'unknown' | 'silent' | 'vocal';

export type LocationId = 'cafe' | 'market' | 'plaza';

export type InteriorId = 'cafe' | 'market' | 'plaza' | 'pizzeria' | 'pharmacy';

export type PedagogicalMode =
  | 'interior_3d'
  | 'street'
  | 'practice'
  | 'story'
  | 'talk'
  | 'srs';

export type SessionBucket = 'spiral' | 'retention' | 'application';

export interface PedagogicalEvidence {
  mode: PedagogicalMode;
  /** Unique context identifier (e.g. 'cafe_c1_drinks', 'pizzeria', 'unit_1_cafe', 'story_missing_cake', 'talk_cafe', 'srs_review') */
  contextId: string;
  /** Concepts exercised during this interaction */
  concepts: readonly ConceptId[];
  /** Whether the learner succeeded (default: true) */
  succeeded?: boolean;
  /** Whether the learner needed a hint or recast (default: false) */
  neededHint?: boolean;
  /** Whether the learner produced active output (speaking, sentence building, dialogue reply) */
  producedOutput?: boolean;
  /** Optional session rhythm bucket; inferred from `mode` if omitted */
  bucket?: SessionBucket;
  /** Optional interior completed during this interaction */
  interiorId?: InteriorId;
  /** Optional activity/lesson ID to add to `completedLessonIds` */
  completedActivityId?: string;
  /** Optional dialogue scenario ID to add to `completedDialogueIds` */
  completedDialogueId?: string;
  /** Optional neighborhood milestone ID to add to `completedMilestoneIds` */
  completedMilestoneId?: string;
  /** Optional origin location fallback for newly created ConceptNodes */
  originLocation?: LocationId;
  /** ISO timestamp of the evidence */
  nowIso: string;
}

export type NextStepActionTarget =
  | { kind: 'enter_interior'; interiorId: InteriorId; cafeCycleId?: CafeCycleId }
  | { kind: 'open_practice'; unitId?: string; mistakesOnly?: boolean }
  | { kind: 'open_srs' }
  | { kind: 'open_story'; storyId?: string }
  | { kind: 'open_talk'; scenarioId?: string }
  | { kind: 'explore_street'; minDiscoveries?: number };

export interface NextStepRecommendation {
  id: string;
  bucket: SessionBucket;
  title: string;
  subtitle: string;
  reason: string;
  cefrLevel: CefrLevel;
  target: NextStepActionTarget;
  /** Deterministic urgency/priority score (0-100) */
  priority: number;
}

export type CurriculumMilestoneId =
  | 'pre_a1_graduation_shift'
  | 'a1_market_fair_day'
  | 'a2_festival_night'
  | 'b1_neighborhood_assembly';

export interface CurriculumMilestone {
  id: CurriculumMilestoneId;
  level: CefrLevel;
  title: string;
  englishTitle: string;
  summary: string;
  status: 'playable' | 'planned_phase_2' | 'planned_phase_3';
  primaryMode: PedagogicalMode;
  primaryInteriorId?: InteriorId;
  /** Cycle, lesson, or milestone completion key */
  completionKey: string;
  readinessCriteria: {
    minConceptsAtLeastRoot: number;
    minConceptsAtLeastVoice?: number;
    minConceptsFluent?: number;
    requiredInteriors?: readonly InteriorId[];
    requiredCafeCycles?: readonly CafeCycleId[];
    minStreetDiscoveries?: number;
  };
}

export interface CurriculumLevelSpec {
  level: CefrLevel;
  label: CefrLabel;
  order: number;
  cognitiveStage: string;
  cognitiveStageEn: string;
  communicativeActs: readonly string[];
  focusOnForm: readonly string[];
  interiors: readonly InteriorId[];
  shops: readonly string[];
  cafeCycles: readonly CafeCycleId[];
  coreConcepts: readonly ConceptId[];
  practiceUnitIds: readonly string[];
  storyIds: readonly string[];
  dialogueScenarioIds: readonly string[];
  milestone: CurriculumMilestone;
}

export type BiomeMapId =
  | 'town'
  | 'farm'
  | 'mountain'
  | 'cavern'
  | 'beach_island'
  | 'station'
  | 'airport'
  | 'festival'
  | 'winter_village'
  | 'eco_park'
  | 'campsite'
  | 'sports_park'
  | 'wildlife_park'
  | 'orchard_valley'
  | 'desert_oasis'
  | 'town_hall'
  | 'rainforest_canopy'
  | 'wellness_garden'
  | 'lakeside_park'
  | 'harbor'
  | 'amusement_park'
  | 'night_market'
  | 'flea_market'
  | 'old_castle';

export type InteriorMapId = 'interior_house_leo' | 'interior_cafe' | 'interior_bakery' | 'interior_barber' | 'school' | 'interior_bookshop' | 'interior_pet_shop' | 'interior_post_bank' | 'interior_boutique' | 'interior_tech_shop' | 'interior_tire_shop' | 'interior_construction' | 'interior_supermarket' | 'interior_hospital' | 'museum' | 'hotel' | 'observatory'
  | 'city_services'
  | 'civic_station'
  | 'news_studio'
  | 'office_studio'
  | 'restaurant'
  | 'cinema';

export type WorldMapId = BiomeMapId | InteriorMapId;

export type LocationStatus = 'unexplored' | 'discovered' | 'familiar';

export interface ConceptNode {
  id: ConceptId;
  stage: AcquisitionStage;
  originLocation: LocationId;
  neededHint: boolean;
  lastContactAt: string;
  reviewCount?: number;
  intervalHours?: number;
  /** Distinct pedagogical contexts where this concept was successfully used */
  contextsSeen?: string[];
  /** Last pedagogical mode in which this concept was exercised */
  lastMode?: PedagogicalMode;
}

export type ConstellationEdgeKind = 'situational' | 'contrast' | 'narrative';

export interface ConstellationEdge {
  from: ConceptId;
  to: ConceptId;
  kind: ConstellationEdgeKind;
}

export interface AvatarStyle {
  coatColor: string;
  hatColor: string;
  hairColor: string;
}

export interface DailyStreak {
  count: number;
  lastDate: string;
}

export interface DailyQuestState {
  date: string;
  practiceCompleted: number;
  discoveriesCount: number;
  dialoguesOrStories: number;
  chestClaimed: boolean;
}

export interface LearnerProfile {
  schemaVersion: 1;
  preferredDrink: DrinkChoice | null;
  oralComfort: OralComfort;
  immersionSeconds: number;
  coins?: number;
  avatarStyle?: AvatarStyle;
  unlockedStyleIds?: string[];
  dailyStreak?: DailyStreak;
  completedLessonIds: string[];
  completedCafeCycles?: CafeCycleId[];
  streetDiscoveries?: string[];
  inventoryIds?: string[];
  completedQuestIds?: string[];
  mistakeExerciseIds?: string[];
  completedPracticeUnitIds?: string[];
  completedStoryIds?: string[];
  completedDialogueIds?: string[];
  completedInteriors?: InteriorId[];
  completedMilestoneIds?: string[];
  recentSessionBuckets?: SessionBucket[];
  dailyQuests?: DailyQuestState;
  currentMapId?: WorldMapId;
  visitedMapIds?: WorldMapId[];
  locations: Record<LocationId, LocationStatus>;
  constellation: Partial<Record<ConceptId, ConceptNode>>;
}

export type VisemeId = 'viseme_aa' | 'viseme_ee' | 'viseme_oo' | 'viseme_fv' | 'viseme_mbp';

export interface VisemeCue {
  at: number;
  viseme: VisemeId | null;
}

export type PropName =
  | 'prop_cafe_door'
  | 'prop_cup_empty'
  | 'prop_cup_hot'
  | 'prop_jar_coffee'
  | 'prop_water_cold'
  | 'prop_iced_coffee'
  | 'prop_box_mystery';

export type LeoAnimation =
  | 'idle_breathe'
  | 'wave_hi'
  | 'present_left'
  | 'present_right'
  | 'ask_palm'
  | 'blow_hot'
  | 'shiver_cold'
  | 'nod_thanks'
  | 'surprised_happy'
  | 'farewell_box';

export type CameraAnchorId =
  | 'cam_mapa'
  | 'cam_balcao'
  | 'cam_contraste'
  | 'cam_despejo'
  | 'cam_caixa'
  | 'cam_constelacao'
  | 'cam_mercado'
  | 'cam_praca';

export type SpeechKey =
  | 'hi_leo'
  | 'demo_cup'
  | 'demo_coffee'
  | 'demo_water'
  | 'word_hot'
  | 'word_cold'
  | 'ask_cup'
  | 'ask_water'
  | 'ask_coffee'
  | 'thanks_cup'
  | 'thanks_water'
  | 'thanks_coffee'
  | 'recast_cup'
  | 'recast_coffee'
  | 'recast_water'
  | 'recast_hot_coffee'
  | 'recast_cold_water'
  | 'demo_hot_coffee'
  | 'demo_cold_water'
  | 'customer_hot_coffee'
  | 'customer_cold_water'
  | 'pour_coffee_prompt'
  | 'pour_coffee_done'
  | 'pour_water_prompt'
  | 'pour_water_done'
  | 'choice_prompt'
  | 'choice_confirm_hot_coffee'
  | 'choice_confirm_cold_water'
  | 'choice_cold_coffee_nice'
  | 'echo_prompt_hot_coffee'
  | 'echo_prompt_cold_water'
  | 'echo_prompt_cold_coffee'
  | 'echo_vocal_hot_coffee'
  | 'echo_vocal_cold_water'
  | 'echo_vocal_cold_coffee'
  | 'echo_silent_hot_coffee'
  | 'echo_silent_cold_water'
  | 'echo_silent_cold_coffee'
  | 'farewell_see_you'
  | 'world_tree'
  | 'world_bicycle'
  | 'world_flowers'
  | 'world_light'
  | 'world_light_on'
  | 'world_light_off'
  | 'world_water_flowers'
  | 'world_day_sun'
  | 'world_night_light'
  | 'world_cat_water'
  | 'world_mailbox_open'
  | 'world_mailbox_close'
  | 'world_apple_return'
  | 'world_umbrella_open'
  | 'world_umbrella_close'
  | 'world_table'
  | 'world_water_fountain'
  | 'market_hi_maya'
  | 'market_apple'
  | 'market_bread'
  | 'market_big'
  | 'market_small'
  | 'market_ask_big_apple'
  | 'market_ask_small_apple'
  | 'market_basket_prompt'
  | 'market_basket_done'
  | 'plaza_hi_sam'
  | 'plaza_music'
  | 'plaza_bird'
  | 'plaza_fast'
  | 'plaza_slow'
  | 'plaza_ask_fast'
  | 'plaza_ask_slow'
  | 'plaza_celebrate'
  | 'cafe_c2_intro'
  | 'cafe_c2_milk'
  | 'cafe_c2_sugar'
  | 'cafe_c2_cake'
  | 'cafe_c2_sweet'
  | 'cafe_c2_more_milk'
  | 'cafe_c2_done'
  | 'cafe_c3_intro'
  | 'cafe_c3_one_big'
  | 'cafe_c3_two_small'
  | 'cafe_c3_full_empty'
  | 'cafe_c3_done'
  | 'cafe_shift_intro'
  | 'cafe_shift_order_1'
  | 'cafe_shift_order_2'
  | 'cafe_shift_order_3'
  | 'cafe_shift_graduate'
  | 'cafe_a1_intro'
  | 'cafe_a1_next_to'
  | 'cafe_a1_coins'
  | 'cafe_a1_like_done'
  | 'world_bakery_bread'
  | 'world_bakery_oven'
  | 'world_bakery_bell'
  | 'world_tire_pump'
  | 'world_tire_wheel'
  | 'world_tire_fix'
  | 'world_clothes_shirt'
  | 'world_clothes_dress'
  | 'world_clothes_hat'
  | 'world_tech_laptop'
  | 'world_tech_phone'
  | 'world_tech_wifi'
  | 'world_construction_mixer'
  | 'world_construction_bricks'
  | 'world_construction_helmet'
  | 'job_barista'
  | 'job_baker'
  | 'job_mechanic'
  | 'job_shopkeeper'
  | 'job_technician'
  | 'job_builder'
  | 'fruit_banana'
  | 'fruit_orange'
  | 'fruit_strawberry'
  | 'fruit_grapes'
  | 'fruit_watermelon'
  | 'world_bench_sit'
  | 'world_bus_stop'
  | 'world_parked_car'
  | 'quest_leo_bread_ask'
  | 'quest_leo_bread_done'
  | 'quest_mechanic_banana_ask'
  | 'quest_mechanic_banana_done'
  | 'world_bakery_cake'
  | 'world_tire_oil'
  | 'world_clothes_shoes'
  | 'world_tech_headphones'
  | 'world_construction_ladder'
  | 'job_pharmacist'
  | 'world_pharmacy_medicine'
  | 'world_pharmacy_bandaid'
  | 'world_pharmacy_thermometer'
  | 'job_vet'
  | 'world_pet_dog'
  | 'world_pet_food'
  | 'world_pet_toy'
  | 'job_barber'
  | 'world_barber_pole'
  | 'world_barber_chair'
  | 'world_barber_scissors'
  | 'job_librarian'
  | 'world_book_read'
  | 'world_book_pencil'
  | 'world_book_backpack'
  | 'job_chef'
  | 'world_pizza_slice'
  | 'world_pizza_menu'
  | 'world_pizza_plate'
  | 'job_postal'
  | 'world_post_package'
  | 'world_post_letter'
  | 'world_bank_atm'
  | 'pizza_kitchen_intro'
  | 'pizza_step_dough'
  | 'pizza_step_sauce'
  | 'pizza_step_cheese'
  | 'pizza_step_done'
  | 'pharm_intro'
  | 'pharm_step_thermo'
  | 'pharm_step_bandaid'
  | 'pharm_step_done'
  | 'a2_turn_left'
  | 'a2_turn_right'
  | 'a2_go_straight'
  | 'a2_yesterday_went'
  | 'a2_bought_bread'
  | 'a2_asked_help'
  | 'cafe_guest_coffee'
  | 'cafe_guest_cake'
  | 'cafe_guest_book'
  | 'cafe_door_welcome'
  | BakerySpeechKey
  | NpcChatSpeechKey
  | BookshopSpeechKey
  | PetShopSpeechKey
  | PostBankSpeechKey
  | BoutiqueSpeechKey
  | TechShopSpeechKey
  | TireShopSpeechKey
  | ConstructionSpeechKey
  | StationSpeechKey
  | LighthouseSpeechKey
  | AirportSpeechKey
  | MountainSpeechKey
  | EcoParkSpeechKey
  | CampsiteSpeechKey
  | SportsSpeechKey
  | WildlifeSpeechKey
  | OrchardSpeechKey
  | DesertSpeechKey
  | HallSpeechKey
  | RainforestSpeechKey
  | NewsSpeechKey
  | OfficeSpeechKey
  | CityServicesSpeechKey
  | CivicSpeechKey
  | WellnessSpeechKey
  | LakeSpeechKey
  | SupermarketSpeechKey
  | HospitalSpeechKey
  | MuseumSpeechKey
  | HotelSpeechKey
  | CavernSpeechKey
  | BarberSpeechKey
  | SchoolSpeechKey
  | FamilyHomeSpeechKey
  | HomeSpeechKey
  | FarmSpeechKey
  | ObservatorySpeechKey
  | RestaurantSpeechKey
  | FestivalSpeechKey
  | CinemaSpeechKey
  | HarborSpeechKey
  | CastleSpeechKey
  | WinterSpeechKey
  | AmusementSpeechKey
  | NightMarketSpeechKey
  | FleaSpeechKey;

export type HomeSpeechKey =
  | 'home_sofa'
  | 'home_lamp_on'
  | 'home_lamp_off'
  | 'home_fridge'
  | 'home_kettle'
  | 'home_bed'
  | 'home_bookshelf'
  | 'home_wardrobe';

export type FarmSpeechKey =
  | 'farm_cow'
  | 'farm_chicken'
  | 'farm_horse'
  | 'farm_water_crop'
  | 'farm_harvest'
  | 'farm_tractor'
  | 'farm_barn';

export interface CounterDemoBeat {
  prop: PropName;
  concept: ConceptId;
  audioKey: SpeechKey;
  leoAnim: LeoAnimation;
}

export interface TprRound {
  targetProp: PropName;
  concept: ConceptId;
  promptAudio: SpeechKey;
  thanksAudio: SpeechKey;
  helpAudio: SpeechKey;
}

export interface ContrastDemoBeat {
  prop: PropName;
  concept: ConceptId;
  audioKey: SpeechKey;
  leoAnim: LeoAnimation;
}

export interface ContrastRound {
  customerMood: 'cold' | 'warm';
  targetProp: PropName;
  concepts: readonly ConceptId[];
  promptAudio: SpeechKey;
  thanksAudio: SpeechKey;
  helpAudio: SpeechKey;
}

export interface PourRound {
  liquid: 'coffee' | 'water';
  vesselProp: PropName;
  promptAudio: SpeechKey;
  doneAudio: SpeechKey;
  helpAudio: SpeechKey;
}

export interface Lesson1Script {
  counterDemoBeats: readonly CounterDemoBeat[];
  tprRounds: readonly TprRound[];
  contrastDemoBeats: readonly ContrastDemoBeat[];
  contrastRounds: readonly ContrastRound[];
  pourRounds: readonly PourRound[];
  drinkToConcepts: Record<DrinkChoice, readonly ConceptId[]>;
  propToDrink: Partial<Record<PropName, DrinkChoice>>;
  propRecastAudio: Partial<Record<PropName, SpeechKey>>;
}
