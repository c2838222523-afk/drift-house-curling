// Stone physics: friction, curl from rotation, frost trails, sweeping and
// stone-on-stone collisions. Pure functions over plain stone objects so the
// aim predictor and the AI can simulate with the exact same rules.

import { BASE_FRICTION, HOUSE_X, RINGS, SHEET, STONE_R, houseY } from './config.js';

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, angle: Math.random() * 6.28, moving: false, out: false, touched: false };
}

const speed = (s) => Math.hypot(s.vx, s.vy);

/**
 * Advance one stone by dt seconds.
 * opts: { ice, sweep (0..1, only for the delivered stone), frost (bool: riding
 * an old frost trail), trails } — returns events { stopped, onFrost }.
 */
export function stepStone(s, dt, opts) {
  const sp = speed(s);
  if (sp <= 0) return { stopped: true, onFrost: false };
  const onFrost = opts.trails ? ridingFrost(s, opts.trails) : false;

  let friction = BASE_FRICTION * opts.ice.friction;
  if (onFrost) friction *= 0.68;                    // frost trails carry the next stone
  if (opts.sweep) friction *= 1 - 0.44 * opts.sweep; // sweeping polishes the path

  // Curl: a rotating stone bends sideways, most as it slows. Sweeping holds it straighter.
  const curlAccel = s.spin * 16 * opts.ice.curl * Math.min(1, sp / 260) * (1 - 0.55 * (opts.sweep || 0));
  const px = -s.vy / sp, py = s.vx / sp; // left-hand perpendicular
  s.vx += px * curlAccel * dt;
  s.vy += py * curlAccel * dt;

  const decel = friction * dt;
  const sp2 = speed(s);
  if (sp2 <= decel || sp2 < 4) {
    s.vx = 0; s.vy = 0; s.moving = false;
    return { stopped: true, onFrost };
  }
  const k = (sp2 - decel) / sp2;
  s.vx *= k; s.vy *= k;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.angle += s.spin * dt * 1.6;
  s.spin *= Math.pow(0.82, dt); // rotation bleeds off
  return { stopped: false, onFrost };
}

// Is this stone currently riding a frost trail left by an earlier stone?
export function ridingFrost(s, trails) {
  for (const t of trails) {
    const dx = s.x - t.x, dy = s.y - t.y;
    if (dx * dx + dy * dy < 21 * 21) return true;
  }
  return false;
}

// Equal-mass elastic collisions with a little energy loss; returns hit strength.
export function collideStones(stones) {
  let hardest = 0;
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (a.out) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (b.out) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d2 = dx * dx + dy * dy, min = STONE_R * 2;
      if (d2 >= min * min || d2 === 0) continue;
      const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
      const overlap = (min - d) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rel <= 0) continue;
      const e = 0.94;
      const impulse = ((1 + e) / 2) * rel;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      a.moving = b.moving = true;
      a.touched = b.touched = true;
      b.spin += a.spin * 0.25;
      hardest = Math.max(hardest, rel);
    }
  }
  return hardest;
}

// A stone that leaves the sheet sideways or past the back line is burned.
export function checkOut(s) {
  if (s.y < SHEET.y + 6 || s.y > SHEET.y + SHEET.h - 6 || s.x > SHEET.x + SHEET.w - 8) s.out = true;
  return s.out;
}

export const distToButton = (s, end) => Math.hypot(s.x - HOUSE_X, s.y - houseY(end));
export const inHouse = (s, end) => !s.out && distToButton(s, end) <= RINGS[0] + STONE_R * 0.4;

/**
 * End scoring: only the team with the stone closest to the button scores,
 * one point per stone closer than the opponent's best.
 */
export function scoreEnd(stones, end) {
  const live = stones.filter((s) => inHouse(s, end))
    .map((s) => ({ s, d: distToButton(s, end) }))
    .sort((a, b) => a.d - b.d);
  if (!live.length) return { team: null, points: 0, counting: [] };
  const winner = live[0].s.team;
  const counting = [];
  for (const e of live) {
    if (e.s.team !== winner) break;
    counting.push(e.s);
  }
  return { team: winner, points: counting.length, counting };
}

/**
 * Simulate a delivery for the aim predictor: same friction/curl/frost rules,
 * no collisions. Returns path points and where the stone would stop.
 */
export function predictPath(x, y, angle, power, spin, ice, trails) {
  const s = makeStone(0, x, y);
  const v = power;
  s.vx = Math.cos(angle) * v; s.vy = Math.sin(angle) * v; s.spin = spin; s.moving = true;
  const pts = [{ x, y }];
  for (let i = 0; i < 900; i++) {
    const r = stepStone(s, 1 / 60, { ice, sweep: 0, trails });
    if (i % 6 === 0) pts.push({ x: s.x, y: s.y });
    if (r.stopped || s.x > SHEET.x + SHEET.w) break;
  }
  pts.push({ x: s.x, y: s.y });
  return pts;
}
