// Vera Frost, the CPU skip. She reads the house the way a skip does: take out
// the shot stone when she is lying second, draw to the button when the house is
// hers or empty, and put a guard up when she is protecting a lead late.

import { CENTER_Y, HACK_X, HOUSE_X, SPEED_MAX, SPEED_MIN, STONES_PER_END, houseY } from './config.js';
import { distToButton, inHouse, scoreEnd } from './physics.js';

const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; // ~N(0, 0.4)

// Speed needed to stop at distance d on this ice (before sweeping).
function drawSpeed(d, ice) {
  return Math.sqrt(2 * 62 * ice.friction * d);
}
const toPower = (v) => Math.max(0.05, Math.min(1, (v - SPEED_MIN) / (SPEED_MAX - SPEED_MIN)));

export function chooseShot(state) {
  const { end, stones, ice, thrown, score } = state;
  const hy = houseY(end);
  const mine = stones.filter((s) => s.team === 1 && inHouse(s, end));
  const theirs = stones.filter((s) => s.team === 0 && inHouse(s, end))
    .sort((a, b) => distToButton(a, end) - distToButton(b, end));
  const myBest = mine.length ? Math.min(...mine.map((s) => distToButton(s, end))) : 1e9;
  const stonesLeft = STONES_PER_END - thrown[1];
  const protecting = score[1] > score[0] && end >= 8;

  let target, speed, kind;
  const lying = scoreEnd(stones, end);
  if (theirs.length && distToButton(theirs[0], end) < myBest && stonesLeft > 1 && (lying.points >= 2 || Math.random() < 0.55)) {
    // Takeout: hit the shot stone with pace to spare.
    target = { x: theirs[0].x, y: theirs[0].y };
    speed = drawSpeed(Math.hypot(target.x - HACK_X, target.y - CENTER_Y), ice) * 1.5;
    kind = 'takeout';
  } else if (protecting && mine.length && Math.random() < 0.7) {
    // Guard: park one in front of the house on the centre line of the drift.
    target = { x: HOUSE_X - 185, y: hy + gauss() * 26 };
    speed = drawSpeed(Math.hypot(target.x - HACK_X, target.y - CENTER_Y), ice);
    kind = 'guard';
  } else {
    // Draw: to the button, or freeze onto her own shot stone.
    const freeze = mine.length && myBest < 46 && Math.random() < 0.5;
    target = freeze
      ? { x: HOUSE_X - 30, y: hy + gauss() * 18 }
      : { x: HOUSE_X + gauss() * 22, y: hy + gauss() * 22 };
    speed = drawSpeed(Math.hypot(target.x - HACK_X, target.y - CENTER_Y), ice) * (1 + gauss() * 0.018);
    kind = freeze ? 'freeze' : 'draw';
  }

  const spin = (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.45);
  // Aim off for the curl she expects, then add human error.
  let angle = Math.atan2(target.y - CENTER_Y, target.x - HACK_X) - spin * 0.052 * ice.curl;
  angle += gauss() * 0.0055;
  const power = toPower(speed * (1 + gauss() * 0.02));
  return { angle, power, spin, kind, sweep: kind === 'draw' || kind === 'freeze' ? 0.55 + Math.random() * 0.4 : 0.15 };
}

export const SHOT_CALLS = {
  draw: 'Vera calls the draw…',
  takeout: 'Vera calls the takeout!',
  guard: 'Vera puts a guard up.',
  freeze: 'Vera freezes onto her own.',
};
