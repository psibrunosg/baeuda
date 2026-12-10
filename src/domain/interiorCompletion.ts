import { awardCoins, updateDailyStreak } from './avatarShop';
import { isMilestoneReady } from './cefrEngine';
import { upsertConceptNode } from './constellation';
import { CURRICULUM_MILESTONES } from './curriculumMap';
import { recordPedagogicalEvidence } from './learnerMemory';
import type { ConceptId, CurriculumMilestoneId, LearnerProfile, SpeechKey } from './types';

export const INTERIOR_TASK_REWARD_COINS = 20;

/** Keyed by the line each interior task says when it ends. */
export const INTERIOR_TASKS: Partial<
  Record<
    SpeechKey,
    {
      activityId: string;
      concepts: readonly ConceptId[];
      heard?: readonly ConceptId[];
      /** Neighborhood milestone this task completes, once the learner meets its readiness. */
      milestone?: CurriculumMilestoneId;
    }
  >
> = {
  bakery_done: { activityId: 'interior_bakery', concepts: ['bread', 'butter', 'croissant', 'cake'] },
  barber_done: { activityId: 'interior_barber', concepts: ['comb', 'scissors', 'beard'] },
  school_done: { activityId: 'interior_school', concepts: ['notebook', 'pencil', 'globe'] },
  family_done: { activityId: 'interior_family_home', concepts: ['bed', 'stove', 'desk'] },
  bookshop_done: {
    activityId: 'interior_bookshop',
    concepts: ['book', 'notebook', 'pen'],
    heard: ['read', 'write', 'story', 'page', 'chapter'],
  },
  pet_shop_done: {
    activityId: 'interior_pet_shop',
    concepts: ['dog', 'cat', 'feed', 'wash', 'brush', 'play'],
    heard: ['happy', 'gentle'],
  },
  post_bank_done: {
    activityId: 'interior_post_bank',
    concepts: ['send', 'letter', 'package', 'stamp', 'weight', 'coin', 'pay', 'change'],
  },
  boutique_done: {
    activityId: 'interior_boutique',
    concepts: ['coat', 'mirror', 'small', 'hat', 'scarf', 'pay'],
    heard: ['big', 'try'],
  },
  techshop_done: {
    activityId: 'interior_tech_shop',
    concepts: ['laptop', 'phone', 'screen', 'fix', 'charge', 'turn_on', 'turn_off'],
    heard: ['battery', 'broken'],
  },
  tireshop_done: {
    activityId: 'interior_tire_shop',
    concepts: ['wheel', 'tire', 'air', 'pump', 'wrench', 'tight'],
    heard: ['flat', 'ready'],
  },
  buildsite_done: {
    activityId: 'interior_construction',
    concepts: ['stone', 'brick', 'build', 'measure', 'wood', 'hammer'],
    heard: ['careful', 'tall', 'strong'],
  },
  station_done: {
    activityId: 'map_station',
    concepts: ['ticket', 'platform', 'departure', 'arrival', 'train'],
    heard: ['on_time', 'late', 'next_train'],
  },
  lighthouse_done: {
    activityId: 'map_beach_island',
    concepts: ['island', 'sand', 'wave', 'far', 'boat', 'lighthouse'],
    heard: ['near', 'safe'],
  },
  supermarket_done: {
    activityId: 'interior_supermarket',
    concepts: ['apple', 'bread', 'milk', 'water', 'pay'],
  },
  hospital_done: {
    activityId: 'interior_hospital',
    concepts: ['fever', 'head', 'cough', 'stomach', 'arm', 'rest', 'water'],
    heard: ['headache', 'hurt', 'should'],
  },
  museum_done: {
    activityId: 'museum',
    concepts: ['enormous', 'delicate', 'painting'],
    heard: ['dinosaur', 'vase', 'ancient', 'colorful', 'rare', 'lived', 'painted', 'built', 'found', 'think'],
  },
  hotel_done: {
    activityId: 'interior_hotel',
    concepts: ['key', 'elevator', 'pillow', 'towel', 'check_in', 'check_out'],
    heard: ['reservation', 'room', 'floor', 'bed'],
  },
  cavern_done: {
    activityId: 'cavern',
    concepts: ['blue', 'purple', 'green', 'red'],
    heard: ['dark', 'light', 'shine', 'glow', 'under', 'behind', 'inside', 'across', 'echo'],
  },
  observatory_done: {
    activityId: 'observatory',
    concepts: ['seed', 'water', 'leaf', 'telescope', 'planet', 'star'],
    heard: ['grow', 'discover', 'wonder', 'will', 'going_to'],
  },
  airport_done: {
    activityId: 'map_airport',
    concepts: ['passport', 'boarding_pass', 'luggage', 'window_seat', 'gate'],
    heard: ['aisle_seat', 'delayed', 'customs'],
  },
  mountain_done: {
    activityId: 'map_mountain',
    concepts: ['trail', 'climb', 'view', 'high'],
    heard: ['windy', 'cold'],
  },
  eco_park_done: {
    activityId: 'map_eco_park',
    concepts: ['recycle', 'paper', 'plastic', 'glass'],
    heard: ['energy'],
  },
  campsite_done: {
    activityId: 'map_campsite',
    concepts: ['tent', 'sleeping_bag', 'flashlight', 'campfire', 'lake'],
    heard: ['forest', 'star', 'last_night'],
  },
  sports_done: {
    activityId: 'map_sports_park',
    concepts: ['run', 'jump', 'kick', 'throw', 'strong', 'tired', 'score'],
    heard: ['practice', 'win', 'team'],
  },
  wild_done: {
    activityId: 'map_wildlife_park',
    concepts: ['giraffe', 'elephant', 'zebra', 'flamingo', 'turtle'],
    heard: ['panda', 'habitat', 'protect'],
  },
  orchard_done: {
    activityId: 'map_orchard_valley',
    // one apple tree and the colour "orange" give those two away, so ripe and juicy are only heard
    concepts: ['basket', 'sour', 'spring'],
    heard: ['harvest', 'ripe', 'juicy', 'autumn', 'pick'],
  },
  rainforest_done: {
    activityId: 'map_rainforest_canopy',
    // the climate sign has only pictures and the monkey no label: these two words are the task
    concepts: ['climate', 'endangered'],
    heard: ['rainforest', 'species', 'oxygen', 'because_of', 'protect'],
  },
  desert_done: {
    activityId: 'map_desert_oasis',
    // the water step asks for water, so thirsty is only heard
    concepts: ['map', 'compass', 'shade', 'ancient'],
    heard: ['thirsty', 'dry', 'hot', 'sand', 'explore'],
  },
  hall_done: {
    activityId: 'map_town_hall',
    concepts: ['vote', 'could'],
    heard: ['agree', 'opinion', 'however', 'actually', 'would', 'council'],
  },
  news_done: {
    activityId: 'interior_news_studio',
    // the riddles never require these words: each is only heard, after its object was found
    concepts: [],
    heard: ['headphones', 'microphone', 'camera', 'weather', 'news', 'interview', 'headline', 'live'],
  },
  services_done: {
    activityId: 'interior_city_services',
    concepts: ['broken', 'receipt', 'contract', 'key'],
    heard: ['refund', 'rent', 'appointment'],
  },
  wellness_done: {
    activityId: 'map_wellness_garden',
    // the riddles ask for places and things: the feelings are only heard
    concepts: [],
    heard: ['stressed', 'calm', 'worried', 'grateful', 'tired'],
  },
  civic_done: {
    activityId: 'civic_station_task',
    concepts: ['address', 'straight_ahead', 'turn_left', 'turn_right'],
    heard: ['lost', 'found', 'corner', 'help', 'safe'],
  },
  lake_done: {
    activityId: 'map_lakeside_park',
    concepts: ['kayak', 'paddle', 'waterfall', 'bridge'],
    heard: ['life_jacket', 'join', 'weekend', 'picnic', 'rent'],
  },
  festival_done: {
    activityId: 'map_festival',
    // the stage and the lantern are found, yesterday and tonight are chosen on the cards; the rest is only heard
    concepts: ['stage', 'lantern', 'yesterday', 'tonight'],
    heard: ['concert', 'celebrate'],
    milestone: 'a2_festival_night',
  },
  office_done: {
    activityId: 'interior_office_studio',
    // the riddles ask for objects: the work words are only heard, after their object was found
    concepts: [],
    heard: ['meeting', 'deadline', 'schedule', 'idea', 'experience', 'teamwork', 'presentation', 'agree'],
  },
  restaurant_done: {
    activityId: 'restaurant',
    concepts: ['reservation', 'menu', 'starter', 'main_course', 'dessert', 'bill', 'tip'],
    heard: ['allergic', 'delicious', 'would_you_like'],
  },
  pier_done: {
    activityId: 'map_amusement_park',
    // the ticket, the wheel, the carousel, the cart and the feeling are found or chosen; the rest is only heard
    concepts: ['ticket', 'ferris_wheel', 'carousel', 'ice_cream', 'excited'],
    heard: ['ride', 'spin', 'prize', 'scared'],
  },
  night_mia_done: {
    activityId: 'map_night_market',
    // the three foods, the mild sauce and the bag are found or chosen; the rest is only heard
    concepts: ['taco', 'mild', 'noodles', 'take_away', 'waffle'],
    heard: ['spicy', 'crunchy', 'recommend'],
  },
  flea_done: {
    activityId: 'map_flea_market',
    // the four materials and the discount are found or chosen; the price words are only heard
    concepts: ['antique', 'handmade', 'wooden', 'silver', 'discount'],
    heard: ['cheaper', 'bargain', 'worth'],
  },
  cinema_done: {
    activityId: 'cinema',
    concepts: ['ticket', 'movie', 'seat', 'row', 'popcorn'],
    // the opinion words and Sam's recommendation: the learner only hears them
    heard: ['funny', 'exciting', 'boring', 'recommend'],
  },
  harbor_done: {
    activityId: 'map_harbor',
    concepts: ['harbor', 'captain', 'north', 'south', 'east', 'west', 'sail', 'anchor', 'fish', 'fresh'],
    // the forecast is read off the board once; the boat and the weather are known from other places
    heard: ['forecast', 'boat', 'weather'],
  },
  castle_done: {
    activityId: 'map_old_castle',
    concepts: ['tower', 'bridge', 'stone', 'king', 'queen'],
    // 'castle' is only said by the guide (nothing to tap); the plaque is read once: the date and "used to" are only heard
    heard: ['castle', 'century', 'built', 'used_to'],
  },
  winter_done: {
    activityId: 'map_winter_village',
    // the scarf, the gloves, the skates and the cozy stall are found; the rest is only heard
    concepts: ['scarf', 'gloves', 'skate', 'cozy'],
    heard: ['snow', 'ice', 'freezing', 'holiday', 'memories'],
  },
};

/**
 * Records a finished interior task. Returns the same profile when `key` ends no task or the
 * task was already recorded: the done line repeats (tapping the NPC again), so it cannot pay twice.
 * shortcut: replays add no new evidence; give them spaced-review credit when interiors get a revisit task.
 */
export function recordInteriorCompletion(
  profile: LearnerProfile,
  key: SpeechKey,
  nowIso: string,
): LearnerProfile {
  const task = INTERIOR_TASKS[key];
  if (!task) return profile;
  // Judged on the learner as they arrive: the milestone crowns readiness already built elsewhere.
  const milestone =
    task.milestone &&
    !(profile.completedMilestoneIds ?? []).includes(task.milestone) &&
    isMilestoneReady(profile, CURRICULUM_MILESTONES[task.milestone])
      ? task.milestone
      : undefined;
  if (profile.completedLessonIds.includes(task.activityId)) {
    // done before the learner was ready: a replay once ready completes the milestone (and pays for it)
    if (!milestone) return profile;
    const crowned = recordPedagogicalEvidence(profile, {
      mode: 'interior_3d',
      contextId: task.activityId,
      concepts: [],
      completedMilestoneId: milestone,
      bucket: 'spiral',
      nowIso,
    });
    return updateDailyStreak(awardCoins(crowned, INTERIOR_TASK_REWARD_COINS), nowIso.slice(0, 10));
  }
  const recorded = recordPedagogicalEvidence(profile, {
    mode: 'interior_3d',
    contextId: task.activityId,
    concepts: task.concepts,
    completedActivityId: task.activityId,
    completedMilestoneId: milestone,
    bucket: 'spiral',
    nowIso,
  });
  // Words only heard in the task lines are a first contact (seed), not recall (PEDAGOGY §3.2).
  const constellation = (task.heard ?? []).reduce(
    (nodes, id) =>
      // hearing a word again proves nothing: it must not promote it or shorten its review interval
      nodes[id]
        ? nodes
        : upsertConceptNode(nodes, id, 'seed', false, 'cafe', nowIso, {
            contextId: task.activityId,
            mode: 'interior_3d',
            intervalHours: 4,
          }),
    recorded.constellation,
  );
  return updateDailyStreak(
    awardCoins({ ...recorded, constellation }, INTERIOR_TASK_REWARD_COINS),
    nowIso.slice(0, 10),
  );
}
