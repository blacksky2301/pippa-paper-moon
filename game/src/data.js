// Pippa and the Paper Moon — the story data: items, scenes, hotspots,
// dialogue and the six-puzzle chain. Pure data, no logic, no drawing.

export const CONFIG = {
  width: 1280,
  height: 720,
  topBar: 46,
  sceneHeight: 538, // scene band: y 46..584
  stripTop: 584, // verb bar + inventory strip: y 584..720
  dawnSeconds: 600, // ten minutes of night
  pointsPerPuzzle: 150,
  hintCost: 50,
  dawnBonusPerMinute: 20,
  walkSpeed: 340, // px per second
  seed: 20261207,
};

export const VERBS = [
  { id: 'walk', label: 'Walk to' },
  { id: 'look', label: 'Look at' },
  { id: 'take', label: 'Take' },
  { id: 'use', label: 'Use' },
  { id: 'talk', label: 'Talk to' },
];

export const ITEMS = {
  matches: { name: 'Tin of matches', blurb: 'Dry, mostly. Two good strikes left in them.' },
  crane: { name: 'Paper crane', blurb: 'Pippa folded it this morning. It still smells of ink.' },
  pole: { name: 'Bamboo pole', blurb: 'Long, springy, with a hook of bent wire at the end.' },
  moon: { name: 'Folded paper moon', blurb: 'Creased and damp, but it glows through the folds.' },
  oil: { name: 'Flask of lamp oil', blurb: 'Smells of sesame and last winter.' },
  string: { name: 'Spool of kite string', blurb: 'Miso was fishing with it. The fish were winning.' },
  frame: { name: 'Bamboo kite frame', blurb: 'Light as a sigh, strong as a promise.' },
  kite: { name: 'Strung kite', blurb: 'Frame and string, ready for a sail.' },
  moonKite: { name: 'Moon-kite', blurb: 'The paper moon, rigged to fly home.' },
};

export const OBJECTIVES = [
  'Fish the paper moon out of the canal',
  "Light Miso's dock lantern",
  'Earn the spool of kite string',
  'Trade the crane for a kite frame',
  'Build the moon-kite',
  'Launch it from the rooftop',
];

// Hotspot rectangles live in scene space (1280 x 538). `stand` is where
// Pippa walks to before she acts. `when` hides a hotspot once its flag
// is set (taken items, opened exits stay visible).
export const SCENES = {
  dock: {
    name: 'Lantern Canal Dock',
    floorY: 492,
    hotspots: [
      { id: 'pole', label: 'bamboo pole', x: 128, y: 300, w: 60, h: 196, stand: [196, 492], goneWhen: 'tookPole' },
      { id: 'crate', label: 'oil crate', x: 238, y: 408, w: 118, h: 84, stand: [300, 492] },
      { id: 'lantern', label: "Miso's dock lantern", x: 470, y: 218, w: 92, h: 150, stand: [516, 492] },
      { id: 'miso', label: 'Miso the ferryman cat', x: 648, y: 372, w: 150, h: 120, stand: [612, 492] },
      { id: 'moon', label: 'fallen paper moon', x: 902, y: 392, w: 250, h: 108, stand: [884, 492] },
      { id: 'canal', label: 'canal water', x: 560, y: 452, w: 720, h: 86, stand: [700, 492] },
      { id: 'exitMarket', label: 'lantern market →', x: 1168, y: 250, w: 112, h: 242, stand: [1150, 492], exit: 'market' },
    ],
  },
  market: {
    name: 'Lantern Market',
    floorY: 492,
    hotspots: [
      { id: 'exitDock', label: '← canal dock', x: 0, y: 250, w: 104, h: 242, stand: [128, 492], exit: 'dock' },
      { id: 'cart', label: 'dumpling cart', x: 196, y: 300, w: 220, h: 192, stand: [300, 492] },
      { id: 'child', label: 'small kite-seller', x: 520, y: 356, w: 110, h: 136, stand: [496, 492] },
      { id: 'stall', label: 'kite stall', x: 660, y: 240, w: 300, h: 252, stand: [760, 492] },
      { id: 'well', label: 'wishing well', x: 1000, y: 380, w: 140, h: 112, stand: [1010, 492] },
      { id: 'exitRoof', label: 'roof stairs ↑', x: 1160, y: 210, w: 120, h: 282, stand: [1146, 492], exit: 'roof' },
    ],
  },
  roof: {
    name: 'Rooftop of the Kite-Maker',
    floorY: 478,
    hotspots: [
      { id: 'exitMarket2', label: '↓ market stairs', x: 0, y: 260, w: 108, h: 232, stand: [132, 478], exit: 'market' },
      { id: 'telescope', label: 'brass telescope', x: 220, y: 300, w: 150, h: 178, stand: [320, 478] },
      { id: 'brazier', label: 'signal brazier', x: 520, y: 368, w: 140, h: 110, stand: [560, 478] },
      { id: 'windmill', label: 'paper windmill', x: 780, y: 190, w: 170, h: 288, stand: [820, 478] },
      { id: 'sky', label: 'dawn wind', x: 980, y: 60, w: 300, h: 300, stand: [1010, 478] },
    ],
  },
};

export const START = {
  scene: 'dock',
  x: 420,
  y: 492,
  inventory: ['matches', 'crane'],
};

// Every spoken line in the game, keyed by the moment that says it.
export const LINES = {
  intro: [
    ['Pippa', 'The moon fell in the canal again. And dawn is in ten minutes.'],
    ['Pippa', 'Right. Fish it out, rig it up, fly it home. Click a verb, click a thing.'],
  ],
  lookMoon: [['Pippa', 'There it is — folded, soggy, still glowing. Too far to reach by hand. I need something long with a hook.']],
  lookCanal: [['Pippa', 'The canal holds every lantern in town, upside down.']],
  takeMoonByHand: [['Pippa', 'Too far out. I would only fall in and become part of the scenery.']],
  usePoleMoon: [
    ['Pippa', 'Hook the fold… easy… GOT IT.'],
    ['Pippa', 'One folded paper moon, slightly damp. Now it needs a way back up.'],
  ],
  takePole: [['Pippa', 'A bamboo pole with a wire hook. Canal-fishing standard issue.']],
  lookPole: [['Pippa', 'Bamboo, springy, hook on the end. Made for fishing things out of canals.']],
  takeOil: [['Pippa', 'Lamp oil. Miso will want this in his lantern, not on my shoes.']],
  lookCrate: [['Pippa', 'Crates of lamp oil, stencilled with a cat. Miso runs a tight dock.']],
  crateEmpty: [['Pippa', 'Empty now. The one flask was the whole stock, apparently.']],
  lookLanternDark: [['Pippa', "Miso's lantern. Cold and dry — it wants oil first, then a match."]],
  lookLanternLit: [['Pippa', 'Warm as a held hand. The whole dock looks friendlier already.']],
  oilLantern: [['Pippa', 'Oil in. Now it just wants a light.']],
  matchLanternDry: [['Pippa', 'A match on a dry wick just makes smoke and regrets. Oil first.']],
  lightLantern: [
    ['Miso', 'Ahh. There she is. A lantern lit is a promise kept.'],
    ['Pippa', 'You owe me a favour, old cat.'],
  ],
  talkMisoDark: [
    ['Miso', 'Evening, Pippa. No light, no ferry, no favours. House rules.'],
    ['Pippa', 'Your lantern is dry, Miso.'],
    ['Miso', 'Then somebody small with matches should fix that. Oil is in the crate.'],
  ],
  talkMisoLit: [
    ['Miso', 'You lit my lantern. A favour, then. You are after string, I can smell it.'],
    ['Miso', 'Take my spool. The fish were winning anyway.'],
    ['Pippa', 'Kite string. Perfect. The moon is going home tonight.'],
  ],
  talkMisoAfter: [['Miso', 'Fly it well, little keeper. I will watch from the boat.']],
  lookMiso: [['Pippa', 'Miso. Ferryman, fisherman, philosopher. Mostly asleep.']],
  lookCart: [['Pippa', 'Dumplings steaming in bamboo baskets. Focus, Pippa. Moon first.']],
  takeDumpling: [['Pippa', 'No time to eat. Dawn waits for no dumpling.']],
  talkChild: [
    ['Wren', 'Kites! Frames! Best bamboo in the market!'],
    ['Wren', 'No coin? Then trade me something with a story.'],
  ],
  lookChild: [['Pippa', 'Wren, the smallest kite-seller in town. Sharp as a paper edge.']],
  giveCrane: [
    ['Wren', 'A paper crane! With ink still on its wing!'],
    ['Wren', 'Deal. One kite frame, best bamboo. Fly something wonderful.'],
    ['Pippa', 'That is exactly the plan.'],
  ],
  talkChildAfter: [['Wren', 'The crane says the wind is turning. Roof stairs, quick!']],
  lookStall: [['Pippa', 'Kites shaped like carp, bats and one very confident teapot.']],
  takeFrame: [['Wren', 'Oi! Trade or coin, keeper. The crane in your pocket would do.']],
  lookWell: [['Pippa', 'A wishing well. I wish for ten more minutes of night.']],
  lookTelescope: [['Pippa', 'Through the telescope: an empty patch of sky where the moon should be. Not for long.']],
  lookBrazierCold: [['Pippa', 'A signal brazier, full of dry shavings. Lit, it would throw a column of warm air straight up.']],
  lookBrazierLit: [['Pippa', 'Warm air rising like a lift. Anything light would ride that column to the sky.']],
  lightBrazier: [['Pippa', 'There. A chimney of warm air, exactly where I need it.']],
  lookWindmill: [['Pippa', 'The paper windmill turns whenever the dawn wind breathes. It is breathing now.']],
  lookSky: [['Pippa', 'The dawn wind, coming over the chimneys. It wants something to carry.']],
  launchNoKite: [['Pippa', 'I need the moon rigged on a kite first. Frame, string, moon — in that order.']],
  launchCold: [['Pippa', 'The kite would just flop onto the tiles. Light the brazier first — warm air does the lifting.']],
  launch: [
    ['Pippa', 'Up you go. Mind the chimneys.'],
    ['Miso', 'There she goes! The keeper flies the moon home!'],
    ['Wren', 'Best kite I ever sold!'],
  ],
  combineKite: [['Pippa', 'String on frame. A kite, waiting for its sail.']],
  combineMoonKite: [['Pippa', 'The moon, rigged as a sail. It is already pulling at the string.']],
  combineFail: [['Pippa', 'Those two have nothing to say to each other.']],
  useFail: [['Pippa', 'That does not work. The night is too short for that.']],
  takeFail: [['Pippa', 'I cannot take that. It is attached to the town.']],
  talkFail: [['Pippa', 'It is not much of a conversationalist.']],
  dawnLose: [
    ['Pippa', 'Oh no. Dawn.'],
    ['Pippa', 'The moon will have to spend the day in the canal. The fish will be insufferable.'],
  ],
};

// Contextual hints, one per objective, in order.
export const HINTS = [
  'Take the bamboo pole by the post, then Use it on the fallen moon.',
  'Take the oil flask from the crate, Use it on the lantern, then Use the matches on the lantern.',
  'Talk to Miso now that his lantern is lit.',
  'In the market, Use the paper crane on Wren, the kite-seller.',
  'In your inventory: combine string + frame, then moon + kite.',
  'On the rooftop: light the brazier with the matches, then Use the moon-kite on the dawn wind.',
];
