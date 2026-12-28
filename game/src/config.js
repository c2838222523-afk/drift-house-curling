// DRIFT HOUSE — match constants, the drifting house, and the 12 ice conditions.
// The house is painted on a sliding plate: after every end it moves exactly one
// ring (60 px) up or down the sheet, so the target you learned last end is gone.

export const W = 1280;
export const H = 720;

export const SHEET = { x: 56, y: 118, w: 1168, h: 510 };
export const CENTER_Y = SHEET.y + SHEET.h / 2; // 373, the sheet's painted centre line
export const HACK_X = 152;                     // where every stone is delivered from
export const HOUSE_X = 1012;                   // house centre, x (it only drifts in y)
export const RINGS = [118, 78, 40, 15];        // 12ft, 8ft, 4ft, button (scaled)
export const RING_STEP = 60;                   // one ring of drift, in px
export const STONE_R = 17;
export const HOG_X = 338;
export const BACK_X = HOUSE_X + 152;

export const ENDS = 10;          // a full championship match
export const STONES_PER_END = 8; // per team: 10 ends x 16 stones = 160 stones

// House offset from the centre line for each end, in rings. Consecutive ends
// always differ by exactly one ring — that is the whole game.
export const DRIFT_RINGS = [-2, -1, 0, 1, 2, 1, 0, -1, -2, -1];
export const houseY = (end) => CENTER_Y + DRIFT_RINGS[end - 1] * RING_STEP;
export const driftDirection = (end) =>
  end >= ENDS ? 0 : Math.sign(DRIFT_RINGS[end] - DRIFT_RINGS[end - 1]);

export const TEAMS = [
  { id: 'you', name: 'YOU', skip: 'You (skip)', color: '#e63b2e', dark: '#8f1d14', light: '#ff8a76' },
  { id: 'cpu', name: 'CPU', skip: 'Vera Frost (skip)', color: '#1f7fd1', dark: '#0d4a7d', light: '#7cc4ff' },
];

// Twelve named ice conditions, one per end in rotation. friction scales the
// deceleration, curl scales how hard a spinning stone bends.
export const ICE_CONDITIONS = [
  { name: 'Aurora Glass', friction: 0.82, curl: 1.25, note: 'fast, big curl' },
  { name: 'Heavy Pebble', friction: 1.18, curl: 0.8, note: 'slow, straightens late' },
  { name: 'Club Night', friction: 1.0, curl: 1.0, note: 'honest club ice' },
  { name: 'Morning Frost', friction: 1.1, curl: 0.9, note: 'frosty, grabby' },
  { name: 'Championship Keen', friction: 0.9, curl: 1.15, note: 'keen and swingy' },
  { name: 'Thaw Edge', friction: 1.24, curl: 0.7, note: 'soft, stones die' },
  { name: 'Black Ice', friction: 0.78, curl: 1.35, note: 'quickest sheet of the match' },
  { name: 'Fresh Scrape', friction: 0.95, curl: 1.05, note: 'freshly scraped, true' },
  { name: 'Old Granite Dust', friction: 1.14, curl: 0.85, note: 'dusty, drags' },
  { name: 'Finals Ice', friction: 0.88, curl: 1.2, note: 'arena ice, lots of swing' },
  { name: 'Cold Snap', friction: 0.92, curl: 1.1, note: 'hard and fast' },
  { name: 'Last Rock Melt', friction: 1.2, curl: 0.75, note: 'wet top, heavy going' },
];
export const iceForEnd = (end) => ICE_CONDITIONS[(end - 1) % ICE_CONDITIONS.length];

// Delivery speeds: power 0..1 maps onto this range. Draw weight to the button
// sits near the middle, takeout weight near the top.
export const SPEED_MIN = 185;
export const SPEED_MAX = 575;
export const BASE_FRICTION = 62; // px/s^2 on Club Night ice
