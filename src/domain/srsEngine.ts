import { CONCEPT_AUDIO_KEY } from '../content/audioManifest';
import { CURIOSITY_CATALOG } from './curiosityCatalog';
import type { ConceptId, ConceptNode, LearnerProfile } from './types';
import type { EvaluationPair } from './badgesAndGames';

const CONCEPT_META: Record<ConceptId, { icon: string; label: string; hint: string }> = {
  cup: { icon: '🥤', label: 'Cup', hint: 'Drink vessel' },
  coffee: { icon: '☕', label: 'Coffee', hint: 'Warm roast' },
  water: { icon: '💧', label: 'Water', hint: 'Clear drink' },
  hot: { icon: '🔥', label: 'Hot', hint: 'Steaming warm' },
  cold: { icon: '❄️', label: 'Cold', hint: 'Chilled ice' },
  pour: { icon: '💧', label: 'Pour', hint: 'Fill the cup' },
  milk: { icon: '🥛', label: 'Milk', hint: 'Creamy white' },
  sugar: { icon: '🍬', label: 'Sugar', hint: 'Sweet crystal' },
  cake: { icon: '🧁', label: 'Cake', hint: 'Bakery treat' },
  sweet: { icon: '🍯', label: 'Sweet', hint: 'Sugary taste' },
  more: { icon: '➕', label: 'More', hint: 'Extra please' },
  one: { icon: '1️⃣', label: 'One', hint: 'Single item' },
  two: { icon: '2️⃣', label: 'Two', hint: 'A pair' },
  full: { icon: '🥛', label: 'Full', hint: 'Filled up' },
  empty: { icon: '⭕', label: 'Empty', hint: 'Nothing inside' },
  plate: { icon: '🍽️', label: 'Plate', hint: 'Dish for food' },
  next_to: { icon: '↔️', label: 'Next to', hint: 'Right beside' },
  coin: { icon: '💰', label: 'Coin', hint: 'Pay at counter' },
  like: { icon: '❤️', label: 'Like', hint: 'Favorite' },
  apple: { icon: '🍎', label: 'Apple', hint: 'Crisp fruit' },
  bread: { icon: '🥖', label: 'Bread', hint: 'Baked loaf' },
  big: { icon: '🐘', label: 'Big', hint: 'Large size' },
  small: { icon: '🐭', label: 'Small', hint: 'Tiny size' },
  music: { icon: '🎵', label: 'Music', hint: 'Guitar melody' },
  bird: { icon: '🐦', label: 'Bird', hint: 'Singing wings' },
  fast: { icon: '⚡', label: 'Fast', hint: 'Quick tempo' },
  slow: { icon: '🐢', label: 'Slow', hint: 'Calm tempo' },
  butter: { icon: '🧈', label: 'Butter', hint: 'Spread on bread' },
  croissant: { icon: '🥐', label: 'Croissant', hint: 'Curved pastry' },
  notebook: { icon: '📓', label: 'Notebook', hint: 'Write in it' },
  pencil: { icon: '✏️', label: 'Pencil', hint: 'Draws a line' },
  globe: { icon: '🌍', label: 'Globe', hint: 'Round world map' },
  bed: { icon: '🛏️', label: 'Bed', hint: 'Where you sleep' },
  stove: { icon: '🍳', label: 'Stove', hint: 'Where you cook' },
  desk: { icon: '📚', label: 'Desk', hint: 'Where you study' },
  comb: { icon: '💈', label: 'Comb', hint: 'Tidies hair' },
  scissors: { icon: '✂️', label: 'Scissors', hint: 'Cuts hair' },
  beard: { icon: '🧔', label: 'Beard', hint: 'Hair on the chin' },
  book: { icon: '📖', label: 'Book', hint: 'Pages with a cover' },
  pen: { icon: '🖊️', label: 'Pen', hint: 'Full of blue ink' },
  read: { icon: '👀', label: 'Read', hint: 'Look at words' },
  write: { icon: '✍️', label: 'Write', hint: 'Make letters' },
  story: { icon: '🏰', label: 'Story', hint: 'A tale to tell' },
  page: { icon: '📄', label: 'Page', hint: 'One side of paper' },
  chapter: { icon: '🔖', label: 'Chapter', hint: 'Part of a book' },
  dog: { icon: '🐶', label: 'Dog', hint: 'Wags its tail' },
  cat: { icon: '🐱', label: 'Cat', hint: 'Soft and says meow' },
  feed: { icon: '🦴', label: 'Feed', hint: 'Give food' },
  wash: { icon: '🧼', label: 'Wash', hint: 'Soap and water' },
  brush: { icon: '🖌️', label: 'Brush', hint: 'Tidy the fur' },
  play: { icon: '🎾', label: 'Play', hint: 'Have fun' },
  happy: { icon: '😊', label: 'Happy', hint: 'Feeling good' },
  gentle: { icon: '🤲', label: 'Gentle', hint: 'Soft and careful' },
  send: { icon: '📤', label: 'Send', hint: 'Make it travel' },
  letter: { icon: '✉️', label: 'Letter', hint: 'Paper in an envelope' },
  package: { icon: '📦', label: 'Package', hint: 'A box in the mail' },
  stamp: { icon: '🎟️', label: 'Stamp', hint: 'Goes on the letter' },
  weight: { icon: '⚖️', label: 'Weight', hint: 'How heavy it is' },
  pay: { icon: '💳', label: 'Pay', hint: 'Give money' },
  change: { icon: '💵', label: 'Change', hint: 'Money you get back' },
  coat: { icon: '🧥', label: 'Coat', hint: 'Keeps you warm' },
  hat: { icon: '👒', label: 'Hat', hint: 'Goes on your head' },
  scarf: { icon: '🧣', label: 'Scarf', hint: 'Goes around your neck' },
  mirror: { icon: '🪞', label: 'Mirror', hint: 'You see yourself' },
  try: { icon: '👕', label: 'Try on', hint: 'Wear it to check' },
  phone: { icon: '📱', label: 'Phone', hint: 'You call with it' },
  laptop: { icon: '💻', label: 'Laptop', hint: 'A computer you carry' },
  battery: { icon: '🔋', label: 'Battery', hint: 'Keeps it working' },
  charge: { icon: '🔌', label: 'Charge', hint: 'Fill the battery' },
  screen: { icon: '🖥️', label: 'Screen', hint: 'You look at it' },
  broken: { icon: '💔', label: 'Broken', hint: 'It does not work' },
  fix: { icon: '🪛', label: 'Fix', hint: 'Make it work again' },
  turn_on: { icon: '💡', label: 'Turn on', hint: 'Make it start' },
  turn_off: { icon: '📴', label: 'Turn off', hint: 'Make it stop' },
  wheel: { icon: '🎡', label: 'Wheel', hint: 'It turns under the car' },
  tire: { icon: '🔘', label: 'Tire', hint: 'The rubber on the wheel' },
  air: { icon: '💨', label: 'Air', hint: 'It goes in the tire' },
  pump: { icon: '🎈', label: 'Pump', hint: 'It pushes air in' },
  wrench: { icon: '🔧', label: 'Wrench', hint: 'A tool for nuts' },
  tight: { icon: '🔩', label: 'Tight', hint: 'It does not move' },
  flat: { icon: '📉', label: 'Flat', hint: 'No air inside' },
  ready: { icon: '✅', label: 'Ready', hint: 'You can go now' },
  wood: { icon: '🌳', label: 'Wood', hint: 'It comes from trees' },
  brick: { icon: '🧱', label: 'Brick', hint: 'A red block for walls' },
  stone: { icon: '🗿', label: 'Stone', hint: 'A hard grey rock' },
  hammer: { icon: '🔨', label: 'Hammer', hint: 'It hits things' },
  build: { icon: '🏗️', label: 'Build', hint: 'Make a wall or a house' },
  measure: { icon: '📏', label: 'Measure', hint: 'Find how long it is' },
  tall: { icon: '🦒', label: 'Tall', hint: 'It goes up high' },
  strong: { icon: '💪', label: 'Strong', hint: 'It does not break' },
  careful: { icon: '⚠️', label: 'Careful', hint: 'Watch out' },
  ticket: { icon: '🎫', label: 'Ticket', hint: 'You need it for the train' },
  platform: { icon: '🚏', label: 'Platform', hint: 'Where you wait for the train' },
  departure: { icon: '🛫', label: 'Departure', hint: 'The train leaves' },
  arrival: { icon: '🛬', label: 'Arrival', hint: 'The train comes in' },
  train: { icon: '🚆', label: 'Train', hint: 'It runs on rails' },
  on_time: { icon: '⏱️', label: 'On time', hint: 'Not early, not late' },
  late: { icon: '⏰', label: 'Late', hint: 'After the right time' },
  next_train: { icon: '🚄', label: 'Next train', hint: 'The one that comes after' },
  passport: { icon: '🛂', label: 'Passport', hint: 'You show it to travel' },
  boarding_pass: { icon: '🎟️', label: 'Boarding pass', hint: 'It lets you get on the plane' },
  luggage: { icon: '🧳', label: 'Luggage', hint: 'Your bags for the trip' },
  window_seat: { icon: '🪟', label: 'Window seat', hint: 'You see the sky' },
  aisle_seat: { icon: '💺', label: 'Aisle seat', hint: 'Next to the path' },
  gate: { icon: '🚪', label: 'Gate', hint: 'Where you board the plane' },
  delayed: { icon: '⏳', label: 'Delayed', hint: 'It leaves later' },
  customs: { icon: '🛃', label: 'Customs', hint: 'They check your bags' },
  fever: { icon: '🤒', label: 'Fever', hint: 'Your body is too hot' },
  head: { icon: '👤', label: 'Head', hint: 'The top of your body' },
  cough: { icon: '😷', label: 'Cough', hint: 'You make a noise in your throat' },
  stomach: { icon: '🤢', label: 'Stomach', hint: 'Your tummy' },
  arm: { icon: '🙌', label: 'Arm', hint: 'You lift it up' },
  rest: { icon: '🛏️', label: 'Rest', hint: 'Lie down and sleep' },
  headache: { icon: '🤕', label: 'Headache', hint: 'Your head hurts' },
  hurt: { icon: '😣', label: 'Hurt', hint: 'It gives you pain' },
  should: { icon: '👉', label: 'Should', hint: 'A piece of advice' },
  dinosaur: { icon: '🦕', label: 'Dinosaur', hint: 'It lived a long time ago' },
  painting: { icon: '🖼️', label: 'Painting', hint: 'A picture on the wall' },
  vase: { icon: '🏺', label: 'Vase', hint: 'You can put flowers in it' },
  ancient: { icon: '⌛', label: 'Ancient', hint: 'Very, very old' },
  enormous: { icon: '🐘', label: 'Enormous', hint: 'Very, very big' },
  delicate: { icon: '🪶', label: 'Delicate', hint: 'It can break easily' },
  colorful: { icon: '🌈', label: 'Colorful', hint: 'It has many colors' },
  rare: { icon: '💎', label: 'Rare', hint: 'There are not many' },
  lived: { icon: '🌿', label: 'Lived', hint: 'The past of live' },
  painted: { icon: '🎨', label: 'Painted', hint: 'The past of paint' },
  built: { icon: '🏰', label: 'Built', hint: 'The past of build' },
  found: { icon: '🔎', label: 'Found', hint: 'The past of find' },
  think: { icon: '💭', label: 'Think', hint: 'You say your opinion' },
  reservation: { icon: '📋', label: 'Reservation', hint: 'A room saved for you' },
  key: { icon: '🔑', label: 'Key', hint: 'It opens your door' },
  room: { icon: '🚪', label: 'Room', hint: 'Your space in the hotel' },
  pillow: { icon: '💤', label: 'Pillow', hint: 'Your head goes on it' },
  towel: { icon: '🛁', label: 'Towel', hint: 'You dry yourself with it' },
  floor: { icon: '🔢', label: 'Floor', hint: 'First, second, third...' },
  elevator: { icon: '↕️', label: 'Elevator', hint: 'It goes up and down' },
  check_in: { icon: '🛎️', label: 'Check in', hint: 'You arrive at the hotel' },
  check_out: { icon: '👋', label: 'Check out', hint: 'You leave the hotel' },
  trail: { icon: '🥾', label: 'Trail', hint: 'A path in the hills' },
  climb: { icon: '🧗', label: 'Climb', hint: 'Go up' },
  view: { icon: '🏞️', label: 'View', hint: 'What you can see from a place' },
  high: { icon: '⬆️', label: 'High', hint: 'Far above the ground' },
  windy: { icon: '🌬️', label: 'Windy', hint: 'The air moves a lot' },
  recycle: { icon: '♻️', label: 'Recycle', hint: 'Use a thing again' },
  paper: { icon: '📰', label: 'Paper', hint: 'It comes from trees' },
  plastic: { icon: '🧴', label: 'Plastic', hint: 'Bottles are made of it' },
  glass: { icon: '🫙', label: 'Glass', hint: 'Hard, clear and easy to break' },
  energy: { icon: '⚡', label: 'Energy', hint: 'Power from the wind or the sun' },
  tent: { icon: '⛺', label: 'Tent', hint: 'A house made of cloth' },
  campfire: { icon: '🏕️', label: 'Campfire', hint: 'A fire outside at a camp' },
  sleeping_bag: { icon: '🛌', label: 'Sleeping bag', hint: 'A warm bag for sleeping' },
  flashlight: { icon: '🔆', label: 'Flashlight', hint: 'A small light in your hand' },
  forest: { icon: '🌲', label: 'Forest', hint: 'A place with many trees' },
  lake: { icon: '🛶', label: 'Lake', hint: 'Water with land around it' },
  last_night: { icon: '🌙', label: 'Last night', hint: 'The night before today' },
  giraffe: { icon: '🦒', label: 'Giraffe', hint: 'An animal with a very long neck' },
  elephant: { icon: '🐘', label: 'Elephant', hint: 'A big animal with a long nose' },
  zebra: { icon: '🦓', label: 'Zebra', hint: 'It has black and white stripes' },
  panda: { icon: '🐼', label: 'Panda', hint: 'A black and white bear' },
  turtle: { icon: '🐢', label: 'Turtle', hint: 'A slow animal with a shell' },
  flamingo: { icon: '🦩', label: 'Flamingo', hint: 'A bird with pink wings' },
  habitat: { icon: '🎋', label: 'Habitat', hint: 'The place where an animal lives' },
  protect: { icon: '🛡️', label: 'Protect', hint: 'To keep something safe' },
  harvest: { icon: '🌾', label: 'Harvest', hint: 'The time to collect fruit from the farm' },
  ripe: { icon: '🍒', label: 'Ripe', hint: 'Ready to eat' },
  sour: { icon: '🍋', label: 'Sour', hint: 'The taste of a lemon' },
  juicy: { icon: '🍉', label: 'Juicy', hint: 'Full of juice' },
  autumn: { icon: '🍂', label: 'Autumn', hint: 'The season when leaves fall' },
  spring: { icon: '🌸', label: 'Spring', hint: 'The season when flowers open' },
  pick: { icon: '🤏', label: 'Pick', hint: 'To take fruit from a tree' },
  basket: { icon: '🧺', label: 'Basket', hint: 'You carry fruit in it' },
  rainforest: { icon: '🌴', label: 'Rainforest', hint: 'A hot, wet forest with very tall trees' },
  species: { icon: '🦜', label: 'Species', hint: 'A kind of animal or plant' },
  oxygen: { icon: '🫧', label: 'Oxygen', hint: 'Trees make it, and we breathe it' },
  climate: { icon: '🌡️', label: 'Climate', hint: 'The usual weather of a place' },
  endangered: { icon: '⚠️', label: 'Endangered', hint: 'Only a few are left: it may disappear' },
  because_of: { icon: '🔗', label: 'Because of', hint: 'It gives the reason: because of the rain' },
  dry: { icon: '🏜️', label: 'Dry', hint: 'With no water, no rain' },
  thirsty: { icon: '🥵', label: 'Thirsty', hint: 'You want to drink water' },
  shade: { icon: '🌴', label: 'Shade', hint: 'A cool place out of the sun' },
  map: { icon: '🗺️', label: 'Map', hint: 'A picture that shows the way' },
  compass: { icon: '🧭', label: 'Compass', hint: 'It shows north' },
  explore: { icon: '🔭', label: 'Explore', hint: 'To travel and discover new places' },
  vote: { icon: '🗳️', label: 'Vote', hint: 'To choose an idea with everyone' },
  agree: { icon: '🤝', label: 'Agree', hint: 'To think the same as someone' },
  could: { icon: '🙏', label: 'Could', hint: 'A polite way to ask: Could we...?' },
  opinion: { icon: '💭', label: 'Opinion', hint: 'What you think about something' },
  however: { icon: '↔️', label: 'However', hint: 'It adds a different point' },
  actually: { icon: '☝️', label: 'Actually', hint: 'It adds what you really think' },
  would: { icon: '✨', label: 'Would', hint: 'A polite way to say what you want: I would like...' },
  council: { icon: '🏛️', label: 'Council', hint: 'The group that decides things for a town' },
  headphones: { icon: '🎧', label: 'Headphones', hint: 'You wear them over your ears' },
  microphone: { icon: '🎙️', label: 'Microphone', hint: 'You speak into it' },
  camera: { icon: '🎥', label: 'Camera', hint: 'It takes pictures' },
  weather: { icon: '🌦️', label: 'Weather', hint: 'Sun, rain and clouds' },
  news: { icon: '📰', label: 'News', hint: 'Information about what has just happened' },
  interview: { icon: '🗣️', label: 'Interview', hint: 'Questions and answers for a show' },
  headline: { icon: '🗞️', label: 'Headline', hint: 'The big title of a story' },
  live: { icon: '🔴', label: 'Live', hint: 'Happening on air right now' },
  receipt: { icon: '🧾', label: 'Receipt', hint: 'The paper that shows you paid' },
  refund: { icon: '💸', label: 'Refund', hint: 'You get your money back' },
  rent: { icon: '🏘️', label: 'Rent', hint: 'Money you pay every month to live in a home' },
  contract: { icon: '📝', label: 'Contract', hint: 'A paper you read and sign' },
  appointment: { icon: '📅', label: 'Appointment', hint: 'A day and time to meet someone' },
  stressed: { icon: '🤯', label: 'Stressed', hint: 'You have too much to do and cannot relax' },
  calm: { icon: '😌', label: 'Calm', hint: 'Quiet and relaxed' },
  worried: { icon: '😟', label: 'Worried', hint: 'You think something bad may happen' },
  grateful: { icon: '🙏', label: 'Grateful', hint: 'You want to say thank you' },
  tired: { icon: '🥱', label: 'Tired', hint: 'You need to sleep or rest' },
  waterfall: { icon: '🏞️', label: 'Waterfall', hint: 'Water that falls down from the rocks' },
  kayak: { icon: '🛶', label: 'Kayak', hint: 'A small boat for one or two people' },
  paddle: { icon: '🚣', label: 'Paddle', hint: 'You move a kayak with it' },
  bridge: { icon: '🌉', label: 'Bridge', hint: 'You walk over the water on it' },
  picnic: { icon: '🧺', label: 'Picnic', hint: 'A meal outside on a blanket' },
  weekend: { icon: '📅', label: 'Weekend', hint: 'Saturday and Sunday' },
  life_jacket: { icon: '🦺', label: 'Life jacket', hint: 'It keeps you safe on the water' },
  join: { icon: '🙌', label: 'Join', hint: 'To come and be with other people' },
  concert: { icon: '🎸', label: 'Concert', hint: 'A band plays music for people' },
  stage: { icon: '🎤', label: 'Stage', hint: 'The place where the band plays' },
  lantern: { icon: '🏮', label: 'Lantern', hint: 'A light you can carry or hang up' },
  celebrate: { icon: '🎉', label: 'Celebrate', hint: 'To have a party for a happy day' },
  tonight: { icon: '🌙', label: 'Tonight', hint: 'This evening, later today' },
  yesterday: { icon: '🔙', label: 'Yesterday', hint: 'The day before today' },
  snow: { icon: '❄️', label: 'Snow', hint: 'White, cold and soft: it falls in winter' },
  ice: { icon: '🧊', label: 'Ice', hint: 'Frozen water, hard and slippery' },
  skate: { icon: '⛸️', label: 'Skate', hint: 'To glide on the ice with special shoes' },
  gloves: { icon: '🧤', label: 'Gloves', hint: 'They keep your hands warm' },
  freezing: { icon: '🥶', label: 'Freezing', hint: 'So cold that you shiver' },
  cozy: { icon: '☕', label: 'Cozy', hint: 'Warm and comfortable' },
  holiday: { icon: '🎄', label: 'Holiday', hint: 'Time away from work or school' },
  memories: { icon: '📸', label: 'Memories', hint: 'Happy moments you remember' },
  lost: { icon: '🎒', label: 'Lost', hint: 'You cannot find it' },
  turn_left: { icon: '⬅️', label: 'Turn left', hint: 'Go to the left side' },
  turn_right: { icon: '➡️', label: 'Turn right', hint: 'Go to the right side' },
  straight_ahead: { icon: '⬆️', label: 'Straight ahead', hint: 'Go on, do not turn' },
  corner: { icon: '📐', label: 'Corner', hint: 'Where two streets meet' },
  help: { icon: '🆘', label: 'Help', hint: 'You say it when you need someone' },
  address: { icon: '🏠', label: 'Address', hint: 'The number and street of a home' },
  dark: { icon: '🌑', label: 'Dark', hint: 'There is no light' },
  light: { icon: '🔦', label: 'Light', hint: 'It helps you see' },
  shine: { icon: '✨', label: 'Shine', hint: 'To send out bright light' },
  glow: { icon: '🌟', label: 'Glow', hint: 'A soft light in the dark' },
  blue: { icon: '🔵', label: 'Blue', hint: 'The color of the sky' },
  green: { icon: '🟢', label: 'Green', hint: 'The color of leaves' },
  purple: { icon: '🟣', label: 'Purple', hint: 'Blue and red together' },
  red: { icon: '🔴', label: 'Red', hint: 'The color of a strawberry' },
  under: { icon: '⬇️', label: 'Under', hint: 'Below something' },
  behind: { icon: '🙈', label: 'Behind', hint: 'At the back of something' },
  inside: { icon: '📥', label: 'Inside', hint: 'In something' },
  across: { icon: '🌉', label: 'Across', hint: 'On the other side' },
  echo: { icon: '🗣️', label: 'Echo', hint: 'A sound that comes back' },
  island: { icon: '🏝️', label: 'Island', hint: 'Land with water all around' },
  boat: { icon: '⛵', label: 'Boat', hint: 'It goes on the water' },
  lighthouse: { icon: '🗼', label: 'Lighthouse', hint: 'A tall light by the sea' },
  wave: { icon: '🌊', label: 'Wave', hint: 'The sea goes up and down' },
  sand: { icon: '🏖️', label: 'Sand', hint: 'It is on the beach' },
  safe: { icon: '🛟', label: 'Safe', hint: 'Nothing bad can happen' },
  far: { icon: '🔭', label: 'Far', hint: 'A long way from here' },
  near: { icon: '📍', label: 'Near', hint: 'Close to here' },
  planet: { icon: '🪐', label: 'Planet', hint: 'It goes around a star' },
  star: { icon: '⭐', label: 'Star', hint: 'It shines at night' },
  telescope: { icon: '🔭', label: 'Telescope', hint: 'You see far with it' },
  seed: { icon: '🌰', label: 'Seed', hint: 'A plant starts here' },
  leaf: { icon: '🍃', label: 'Leaf', hint: 'Green part of a plant' },
  grow: { icon: '🌱', label: 'Grow', hint: 'To get bigger' },
  discover: { icon: '🧭', label: 'Discover', hint: 'You find something new' },
  wonder: { icon: '🤔', label: 'Wonder', hint: 'You want to know' },
  will: { icon: '🔮', label: 'Will', hint: 'It happens later' },
  going_to: { icon: '📅', label: 'Going to', hint: 'Your plan' },
  menu: { icon: '📜', label: 'Menu', hint: 'The list of food' },
  starter: { icon: '🥣', label: 'Starter', hint: 'The first, small dish' },
  main_course: { icon: '🍝', label: 'Main course', hint: 'The big dish' },
  dessert: { icon: '🍰', label: 'Dessert', hint: 'Sweet food at the end' },
  allergic: { icon: '🚫', label: 'Allergic', hint: 'This food makes you ill' },
  delicious: { icon: '😋', label: 'Delicious', hint: 'It tastes very good' },
  bill: { icon: '🧾', label: 'Bill', hint: 'You pay it at the end' },
  tip: { icon: '🪙', label: 'Tip', hint: 'Extra money for the waiter' },
  would_you_like: { icon: '🙋', label: 'Would you like', hint: 'A polite offer' },
  meeting: { icon: '👥', label: 'Meeting', hint: 'People come together to talk about work' },
  deadline: { icon: '⏰', label: 'Deadline', hint: 'The time when work must be finished' },
  schedule: { icon: '🗓️', label: 'Schedule', hint: 'A plan of days and times' },
  idea: { icon: '💡', label: 'Idea', hint: 'Something new you think of' },
  experience: { icon: '🧳', label: 'Experience', hint: 'What you have done and learned before' },
  teamwork: { icon: '🧩', label: 'Teamwork', hint: 'People working well together' },
  presentation: { icon: '📊', label: 'Presentation', hint: 'You show your work to a group' },
  run: { icon: '🏃', label: 'Run', hint: 'Move your legs very fast' },
  jump: { icon: '🦘', label: 'Jump', hint: 'Go up in the air with your legs' },
  kick: { icon: '⚽', label: 'Kick', hint: 'Hit the ball with your foot' },
  throw: { icon: '🏀', label: 'Throw', hint: 'Send the ball with your hand' },
  win: { icon: '🏆', label: 'Win', hint: 'Be the best in a game' },
  team: { icon: '👥', label: 'Team', hint: 'A group that plays together' },
  score: { icon: '🥅', label: 'Score', hint: 'The points in a game' },
  practice: { icon: '🔁', label: 'Practice', hint: 'Do it again to get better' },
  movie: { icon: '🎬', label: 'Movie', hint: 'A story you watch on a big screen' },
  seat: { icon: '💺', label: 'Seat', hint: 'The place where you sit' },
  row: { icon: '🔢', label: 'Row', hint: 'A line of seats, one next to the other' },
  popcorn: { icon: '🍿', label: 'Popcorn', hint: 'A snack you eat at the movies' },
  funny: { icon: '😂', label: 'Funny', hint: 'It makes you laugh' },
  exciting: { icon: '🤩', label: 'Exciting', hint: 'It makes your heart beat fast' },
  boring: { icon: '🥱', label: 'Boring', hint: 'Not interesting at all' },
  recommend: { icon: '👍', label: 'Recommend', hint: 'You tell a friend it is good' },
  harbor: { icon: '⚓', label: 'Harbor', hint: 'A place where boats stop' },
  captain: { icon: '🧑‍✈️', label: 'Captain', hint: 'The person who leads the boat' },
  north: { icon: '⬆️', label: 'North', hint: 'The direction at the top of a compass' },
  south: { icon: '⬇️', label: 'South', hint: 'The direction at the bottom of a compass' },
  east: { icon: '➡️', label: 'East', hint: 'The direction on the right of a compass' },
  west: { icon: '⬅️', label: 'West', hint: 'The direction on the left of a compass' },
  sail: { icon: '⛵', label: 'Sail', hint: 'To travel on a boat with the wind' },
  anchor: { icon: '⚓', label: 'Anchor', hint: 'A heavy iron hook that holds a boat in place' },
  fish: { icon: '🐟', label: 'Fish', hint: 'An animal that lives in the sea' },
  fresh: { icon: '🥬', label: 'Fresh', hint: 'Just caught or just made, not old' },
  forecast: { icon: '🌦️', label: 'Forecast', hint: 'What the weather will be like' },
  castle: { icon: '🏰', label: 'Castle', hint: 'A big old stone building where kings and queens lived' },
  tower: { icon: '🗼', label: 'Tower', hint: 'A tall narrow part of a castle' },
  king: { icon: '🤴', label: 'King', hint: 'The man who rules a country' },
  queen: { icon: '👸', label: 'Queen', hint: 'The woman who rules a country' },
  century: { icon: '📜', label: 'Century', hint: 'One hundred years' },
  used_to: { icon: '⏪', label: 'Used to', hint: 'Something that was true in the past, but not now' },
  ferris_wheel: { icon: '🎡', label: 'Ferris wheel', hint: "A very high wheel with seats that goes round" },
  carousel: { icon: '🎠', label: 'Carousel', hint: "A ride with horses that goes round and round" },
  ride: { icon: '🎢', label: 'Ride', hint: "You sit and go: Let's ride!" },
  spin: { icon: '🌀', label: 'Spin', hint: "To turn round and round" },
  prize: { icon: '🧸', label: 'Prize', hint: "You win it in a game" },
  ice_cream: { icon: '🍦', label: 'Ice cream', hint: "A cold, sweet treat in a cone" },
  excited: { icon: '😄', label: 'Excited', hint: "You feel happy and cannot wait" },
  scared: { icon: '😨', label: 'Scared', hint: "You feel afraid" },
  taco: { icon: '🌮', label: 'Taco', hint: "A tortilla with food inside: Tacos, please!" },
  noodles: { icon: '🍜', label: 'Noodles', hint: "Long, thin food in a hot soup" },
  waffle: { icon: '🧇', label: 'Waffle', hint: "A sweet, crisp breakfast with squares" },
  spicy: { icon: '🌶️', label: 'Spicy', hint: "It burns your mouth: hot, with chili" },
  mild: { icon: '🙂', label: 'Mild', hint: "Not spicy at all: soft and gentle" },
  crunchy: { icon: '🥨', label: 'Crunchy', hint: "It makes a noise when you bite it" },
  take_away: { icon: '🥡', label: 'Take away', hint: "You take the food with you, in a bag" },
  antique: { icon: '🕰️', label: 'Antique', hint: 'Very old, and worth keeping' },
  handmade: { icon: '🏺', label: 'Handmade', hint: 'Made by a person with their hands, not by a machine' },
  wooden: { icon: '🪵', label: 'Wooden', hint: 'Made of wood' },
  silver: { icon: '🥈', label: 'Silver', hint: 'Shiny and grey, like a coin' },
  discount: { icon: '🏷️', label: 'Discount', hint: 'A lower price: you pay less' },
  cheaper: { icon: '💸', label: 'Cheaper', hint: 'Costs less than before' },
  bargain: { icon: '🛍️', label: 'Bargain', hint: 'A very good price' },
  worth: { icon: '💎', label: 'Worth', hint: 'Good for the money you pay' },
};

export const URGENT_REVIEW_THRESHOLD = 35;

export interface RetentionStatus {
  hasUrgentSrs: boolean;
  urgentConceptIds: ConceptId[];
  maxUrgency: number;
  mistakeCount: number;
  hasMistakes: boolean;
  needsRetention: boolean;
}

// A saved profile may hold concepts this version does not know (e.g. after a rollback).
function knownNodes(profile: LearnerProfile): ConceptNode[] {
  return Object.values(profile.constellation).filter(
    (n): n is ConceptNode => Boolean(n) && Object.hasOwn(CONCEPT_META, n!.id),
  );
}

/**
 * Computes SRS urgency score for a concept node:
 * higher score = more urgent to review (neededHint, lower stage, older lastContactAt).
 * `'fluent'` concepts carry the lowest base urgency and a longer default interval,
 * but still surface for long-term refresh after extended elapsed time.
 */
export function computeReviewUrgency(node: ConceptNode, nowMs: number): number {
  const stagePenalty =
    node.stage === 'seed'
      ? 40
      : node.stage === 'root'
        ? 20
        : node.stage === 'voice'
          ? 5
          : 0;
  const hintBonus = node.neededHint ? 25 : 0;
  const lastMs = Date.parse(node.lastContactAt);
  const ageHours = Number.isFinite(lastMs) ? Math.max(0, (nowMs - lastMs) / 3_600_000) : 24;
  const defaultIntervalHours = node.stage === 'fluent' ? 168 : 8;
  const intervalHours = Math.max(4, node.intervalHours ?? defaultIntervalHours);
  const overdueScore = Math.min(60, (ageHours / intervalHours) * 16);
  return stagePenalty + hintBonus + overdueScore;
}

/**
 * Evaluates whether the learner currently has urgent SRS reviews or pending Mistakes Lab items.
 */
export function getRetentionStatus(
  profile: LearnerProfile,
  nowMs = Date.now(),
  urgencyThreshold = URGENT_REVIEW_THRESHOLD,
): RetentionStatus {
  const nodes = knownNodes(profile);
  const scored = nodes
    .map((node) => ({ id: node.id, urgency: computeReviewUrgency(node, nowMs) }))
    .sort((a, b) => b.urgency - a.urgency);

  const urgentConceptIds = scored
    .filter((entry) => entry.urgency >= urgencyThreshold)
    .map((entry) => entry.id);
  const maxUrgency = scored.length > 0 ? scored[0].urgency : 0;
  const mistakeCount = (profile.mistakeExerciseIds ?? []).length;
  const hasUrgentSrs = urgentConceptIds.length > 0;
  const hasMistakes = mistakeCount > 0;

  return {
    hasUrgentSrs,
    urgentConceptIds,
    maxUrgency,
    mistakeCount,
    hasMistakes,
    needsRetention: hasMistakes || hasUrgentSrs,
  };
}

/**
 * Selects up to `limit` most urgent concepts from the learner's profile for spaced repetition,
 * also mixing in discovered city shop/fruit vocabulary from `CURIOSITY_CATALOG` and falling back
 * to core Pre-A1 foundations if needed.
 */
export function buildSrsReviewPairs(
  profile: LearnerProfile,
  limit = 6,
  nowMs = Date.now(),
): EvaluationPair[] {
  const nodes = knownNodes(profile);
  const sorted = [...nodes].sort(
    (a, b) => computeReviewUrgency(b, nowMs) - computeReviewUrgency(a, nowMs),
  );

  const pairs: EvaluationPair[] = [];
  const usedLabels = new Set<string>();

  for (const node of sorted) {
    if (pairs.length >= limit) break;
    const meta = CONCEPT_META[node.id];
    pairs.push({
      id: `srs_${node.id}`,
      icon: meta.icon,
      label: meta.label,
      hint: meta.hint,
      speechKey: CONCEPT_AUDIO_KEY[node.id],
    });
    usedLabels.add(meta.label.toLowerCase());
  }

  // Mix in discovered city curiosity vocabulary (shops, fruits, everyday objects)
  const discoveries = new Set(profile.streetDiscoveries ?? []);
  if (pairs.length < limit && discoveries.size > 0) {
    for (const item of Object.values(CURIOSITY_CATALOG)) {
      if (pairs.length >= limit) break;
      if (!discoveries.has(item.discoveryKey)) continue;
      const lower = item.canonicalAnswer.toLowerCase();
      if (usedLabels.has(lower)) continue;
      pairs.push({
        id: `srs_city_${item.id}`,
        icon: item.icon,
        label: item.canonicalAnswer.charAt(0).toUpperCase() + item.canonicalAnswer.slice(1),
        hint: item.question,
        speechKey: item.speechKey,
      });
      usedLabels.add(lower);
    }
  }

  const defaults: ConceptId[] = ['coffee', 'water', 'hot', 'cold', 'cup', 'bread'];
  for (const fallbackId of defaults) {
    if (pairs.length >= limit) break;
    const meta = CONCEPT_META[fallbackId];
    if (usedLabels.has(meta.label.toLowerCase())) continue;
    pairs.push({
      id: `srs_${fallbackId}`,
      icon: meta.icon,
      label: meta.label,
      hint: meta.hint,
      speechKey: CONCEPT_AUDIO_KEY[fallbackId],
    });
    usedLabels.add(meta.label.toLowerCase());
  }

  return pairs;
}
