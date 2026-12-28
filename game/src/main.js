// DRIFT HOUSE — match director. Ten ends against Vera Frost; after every end
// the house slides one ring up or down the sheet, the ice changes, and the
// hammer passes to whoever did not score. You aim with the mouse, set turn
// with Q/E, charge weight with Space, and sweep by shaking the mouse or
// holding S. Stones leave frost trails the next stone can ride.

import {
  CENTER_Y, ENDS, H, HACK_X, HOG_X, HOUSE_X, SPEED_MAX, SPEED_MIN, STONES_PER_END, W,
  driftDirection, houseY, iceForEnd,
} from './config.js';
import { checkOut, collideStones, makeStone, predictPath, scoreEnd, stepStone } from './physics.js';
import { SHOT_CALLS, chooseShot } from './ai.js';
import { render } from './render.js';
import { chime, clack, ensureAudio, isMuted, release, setRumble, startRumble, stopRumble, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
canvas.width = W; canvas.height = H;
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shotMode = params.get('shot') || (params.has('demo') ? 'cover' : null);

const state = {
  phase: 'title', end: 1, score: [0, 0], endScores: [], hammer: 0, turn: 1,
  thrown: [0, 0], stones: [], frostSegs: [], frostPts: [], brushSegs: [],
  particles: [], ice: iceForEnd(1), aimAngle: 0, spin: 0.55, power: 0,
  charging: false, chargeDir: 1, sweep: 0, activeStone: null, onFrost: false,
  predicted: null, drawPower: 0.55, message: '', banner: null, counting: [],
  shotStone: null, cpuTimer: 0, cpuPlan: null, bannerTimer: 0, frozen: false,
  lastTrailPt: null, lastBrushPt: null,
};
const keys = {};
let mouse = { x: HOUSE_X, y: CENTER_Y, down: false, lastX: 0, lastY: 0, shake: 0 };

const powerToSpeed = (p) => SPEED_MIN + p * (SPEED_MAX - SPEED_MIN);
function computeDrawPower() {
  const d = Math.hypot(HOUSE_X - HACK_X, houseY(state.end) - CENTER_Y);
  const v = Math.sqrt(2 * 62 * state.ice.friction * d);
  state.drawPower = Math.max(0.05, Math.min(1, (v - SPEED_MIN) / (SPEED_MAX - SPEED_MIN)));
}
function refreshPrediction() {
  const p = state.charging || state.power > 0.02 ? state.power : state.drawPower;
  state.predicted = predictPath(HACK_X, CENTER_Y, state.aimAngle, powerToSpeed(p), state.spin, state.ice, state.frostPts);
}
function refreshCounting() {
  const r = scoreEnd(state.stones, state.end);
  state.counting = r.counting;
  state.shotStone = r.counting[0] || null;
  return r;
}
function say(msg) {
  state.message = msg;
  if (statusEl) statusEl.textContent = msg;
}

function setupEnd(end) {
  state.end = end;
  state.ice = iceForEnd(end);
  state.stones = []; state.frostSegs = []; state.frostPts = []; state.brushSegs = [];
  state.thrown = [0, 0];
  state.turn = 1 - state.hammer; // hammer throws last
  state.activeStone = null; state.banner = null; state.power = 0; state.sweep = 0;
  computeDrawPower();
  state.aimAngle = Math.atan2(houseY(end) - CENTER_Y, HOUSE_X - HACK_X);
  refreshCounting(); refreshPrediction();
  const dir = driftDirection(end);
  say(`End ${end} · ${state.ice.name} ice · house ${end === 1 ? 'starts two rings up' : 'has drifted one ring'} · ${state.hammer === 0 ? 'you have' : 'Vera has'} the hammer${dir ? '' : ''}`);
  beginTurn();
}

function beginTurn() {
  if (state.thrown[0] >= STONES_PER_END && state.thrown[1] >= STONES_PER_END) return finishEnd();
  state.power = 0; state.charging = false; state.sweep = 0;
  if (state.turn === 0) {
    state.phase = 'aim';
    refreshPrediction();
    const last = state.thrown[0] === STONES_PER_END - 1;
    say(last && state.hammer === 0 ? 'Last rock — the hammer is yours. Make it count.'
      : `Your stone ${state.thrown[0] + 1} of ${STONES_PER_END} — aim, set turn, hold Space for weight.`);
  } else {
    state.phase = 'cpu';
    state.cpuTimer = 1.15;
    state.cpuPlan = chooseShot(state);
    say(SHOT_CALLS[state.cpuPlan.kind]);
  }
}

function deliver(team, angle, power, spin) {
  const s = makeStone(team, HACK_X, CENTER_Y);
  const v = powerToSpeed(power);
  s.vx = Math.cos(angle) * v; s.vy = Math.sin(angle) * v;
  s.spin = spin; s.moving = true; s.angle = spin * 0.8;
  state.stones.push(s);
  state.thrown[team]++;
  state.activeStone = s;
  state.phase = 'slide';
  state.lastTrailPt = { x: s.x, y: s.y };
  state.lastBrushPt = null;
  state.cpuSweep = team === 1 && state.cpuPlan ? state.cpuPlan.sweep : 0;
  ensureAudio(); release(); startRumble();
  say(team === 0 ? 'Away she goes — shake the mouse or hold S to sweep!' : 'Vera delivers…');
}

function finishEnd() {
  const r = refreshCounting();
  state.endScores[state.end - 1] = { team: r.team, points: r.points };
  if (r.team !== null) {
    state.score[r.team] += r.points;
    state.hammer = 1 - r.team; // hammer passes to the team that did not score
  } // blank end: hammer retained
  const dir = driftDirection(state.end);
  const who = r.team === null ? 'BLANK END' : r.team === 0 ? `YOU SCORE ${r.points}` : `VERA SCORES ${r.points}`;
  state.banner = {
    title: who,
    sub: state.end >= ENDS ? '' :
      `House drifts ${dir > 0 ? '▼ down' : '▲ up'} one ring for end ${state.end + 1} · hammer to ${state.hammer === 0 ? 'you' : 'Vera'} · ${iceForEnd(state.end + 1).name} ice next`,
  };
  state.phase = 'endBanner';
  state.bannerTimer = 3.6;
  chime(r.team === 0);
  say(`${who}. ${state.banner.sub}`);
}

function finishMatch() {
  state.phase = 'over';
  const [a, b] = state.score;
  state.banner = {
    title: a > b ? `YOU WIN ${a}–${b}` : b > a ? `VERA WINS ${b}–${a}` : `TIED ${a}–${b}`,
    sub: a > b ? 'Champion of the drifting house. Press R for a rematch.'
      : 'The house drifted away from you. Press R for a rematch.',
  };
  chime(a > b);
  say(state.banner.title + '. ' + state.banner.sub);
}

function nextAfterBanner() {
  state.banner = null;
  if (state.end >= ENDS) return finishMatch();
  setupEnd(state.end + 1);
}

function updateSlide(dt) {
  const s = state.activeStone;
  // Sweeping: mouse shake + S key for the player; Vera sweeps her own draws.
  if (s && s.team === 0) {
    state.sweep = Math.max(0, state.sweep - dt * 1.7);
    if (keys['s']) state.sweep = Math.min(1, state.sweep + dt * 2.6);
    if (mouse.shake > 0) { state.sweep = Math.min(1, state.sweep + mouse.shake); mouse.shake = 0; }
  } else if (s && s.team === 1) {
    const sp = Math.hypot(s.vx, s.vy);
    const want = sp < 270 && sp > 30 ? state.cpuSweep || 0 : 0;
    state.sweep += (want - state.sweep) * Math.min(1, dt * 3);
  }
  const sub = 4, h = dt / sub;
  let anyMoving = false;
  for (let i = 0; i < sub; i++) {
    for (const st of state.stones) {
      if (st.out || (!st.moving && Math.hypot(st.vx, st.vy) === 0)) continue;
      const r = stepStone(st, h, {
        ice: state.ice,
        sweep: st === s ? state.sweep : 0,
        trails: st === s ? state.frostPts : null,
      });
      if (st === s) state.onFrost = r.onFrost;
      checkOut(st);
      if (!r.stopped) anyMoving = true;
    }
    const hit = collideStones(state.stones);
    if (hit > 26) { clack(Math.min(1, hit / 320)); spray(s ? s.x : 0, s ? s.y : 0, 10, '#ffffff'); }
    if (state.stones.some((st) => !st.out && Math.hypot(st.vx, st.vy) > 0)) anyMoving = true;
  }
  // Record frost trail + brush trail behind the delivered stone.
  if (s && !s.out) {
    const lp = state.lastTrailPt;
    if (lp && Math.hypot(s.x - lp.x, s.y - lp.y) > 17) {
      state.frostSegs.push({ x1: lp.x, y1: lp.y, x2: s.x, y2: s.y });
      state.frostPts.push({ x: s.x, y: s.y });
      state.lastTrailPt = { x: s.x, y: s.y };
    }
    if (state.sweep > 0.3) {
      const bp = state.lastBrushPt;
      if (bp && Math.hypot(s.x - bp.x, s.y - bp.y) > 13) {
        state.brushSegs.push({ x1: bp.x, y1: bp.y, x2: s.x, y2: s.y });
        state.lastBrushPt = { x: s.x, y: s.y };
      } else if (!bp) state.lastBrushPt = { x: s.x, y: s.y };
      spray(s.x + 14, s.y, 2, '#fff6d8');
    } else state.lastBrushPt = null;
    if (state.onFrost && Math.random() < 0.5) spray(s.x, s.y - 12, 1, '#bfe9ff');
    setRumble(Math.min(1, Math.hypot(s.vx, s.vy) / 480), state.sweep > 0.3);
  }
  if (!anyMoving) {
    stopRumble();
    // Hog-line rule: a delivered stone that stops short of the hog line
    // without touching another stone is burned and removed.
    if (s && !s.out && !s.touched && s.x < HOG_X) {
      s.out = true;
      say('Short of the hog line — that stone is burned.');
    }
    state.activeStone = null; state.sweep = 0; state.onFrost = false;
    const r = refreshCounting();
    if (r.team !== null) say(r.team === 0 ? `You are lying ${r.points}.` : `Vera is lying ${r.points}.`);
    state.turn = 1 - state.turn;
    beginTurn();
  }
}

function spray(x, y, n, color) {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x, y, vx: (Math.random() - 0.5) * 130, vy: (Math.random() - 0.7) * 110,
      r: 1.4 + Math.random() * 2.4, life: 0.55 + Math.random() * 0.4, color,
    });
  }
}

// ---------- screenshot scenes: real game state, posed mid-action ----------
function poseStone(team, x, y, angle = 0.6) {
  const s = makeStone(team, x, y);
  s.angle = angle;
  state.stones.push(s);
  return s;
}
function frostPath(pts) {
  for (let i = 1; i < pts.length; i++) {
    state.frostSegs.push({ x1: pts[i - 1][0], y1: pts[i - 1][1], x2: pts[i][0], y2: pts[i][1] });
    state.frostPts.push({ x: pts[i][0], y: pts[i][1] });
  }
}
function brushPath(pts) {
  for (let i = 1; i < pts.length; i++) {
    state.brushSegs.push({ x1: pts[i - 1][0], y1: pts[i - 1][1], x2: pts[i][0], y2: pts[i][1] });
  }
}
function setupShot(name) {
  state.frozen = true;
  if (name === 'aim') {
    state.end = 3; state.ice = iceForEnd(3); state.score = [2, 2]; state.hammer = 1;
    state.thrown = [3, 3]; state.turn = 0;
    state.endScores = [{ team: 0, points: 2 }, { team: 1, points: 2 }];
    poseStone(1, 1004, 366, 0.4); poseStone(0, 962, 402, 1.2); poseStone(1, 1052, 398, 2.1);
    poseStone(0, 846, 344, 0.9); poseStone(1, 884, 420, 1.7); poseStone(0, 1078, 330, 2.8);
    frostPath([[152, 373], [380, 362], [610, 366], [846, 344]]);
    frostPath([[152, 373], [400, 392], [660, 404], [884, 420]]);
    state.phase = 'aim'; state.spin = 0.5; state.charging = true;
    state.aimAngle = Math.atan2(houseY(3) - CENTER_Y, HOUSE_X - HACK_X) - 0.03;
    computeDrawPower(); state.power = state.drawPower * 0.94; refreshCounting(); refreshPrediction();
    say('Your stone 4 of 8 — draw around the guard, ride the frost trail home.');
  } else if (name === 'sweep') {
    state.end = 8; state.ice = iceForEnd(8); state.score = [6, 6]; state.hammer = 0;
    state.thrown = [8, 7]; state.turn = 0;
    state.endScores = [0, 1, 0, 1, 1, 0, 1].map((t, i) => ({ team: t, points: [2, 1, 1, 2, 1, 2, 2][i] }));
    poseStone(1, 1006, 306, 0.3); poseStone(0, 968, 338, 1.1); poseStone(1, 1046, 344, 2.4);
    poseStone(0, 1058, 282, 0.8); poseStone(1, 922, 292, 1.9); poseStone(0, 884, 352, 2.9);
    const active = poseStone(0, 806, 322, 0.5);
    frostPath([[152, 373], [360, 352], [590, 330], [806, 322]]);
    brushPath([[520, 348], [600, 340], [680, 332], [752, 326], [800, 322]]);
    state.phase = 'slide'; state.activeStone = active; state.sweep = 0.92; state.onFrost = true;
    computeDrawPower(); refreshCounting();
    say('Last rock of end 8, tied 6–6 — SWEEP! Riding the frost trail to the button.');
  } else if (name === 'score') {
    state.end = 5; state.ice = iceForEnd(5); state.score = [8, 3]; state.hammer = 1;
    state.thrown = [8, 8]; state.turn = 1;
    state.endScores = [{ team: 0, points: 2 }, { team: 1, points: 1 }, { team: 0, points: 3 }, { team: 1, points: 2 }, { team: 0, points: 3 }];
    poseStone(0, 1010, 486, 0.4); poseStone(0, 972, 452, 1.3); poseStone(0, 1050, 520, 2.2);
    poseStone(1, 1082, 452, 0.9); poseStone(1, 938, 512, 1.8); poseStone(0, 892, 470, 2.7);
    poseStone(1, 862, 408, 0.2); poseStone(0, 1118, 512, 1.5);
    frostPath([[152, 373], [420, 410], [700, 452], [972, 452]]);
    brushPath([[640, 440], [760, 460], [880, 474], [964, 454]]);
    state.phase = 'endBanner';
    state.banner = { title: 'YOU SCORE 3', sub: 'House drifts ▲ up one ring for end 6 · hammer to Vera · Thaw Edge ice next' };
    computeDrawPower(); refreshCounting();
    say('You score 3. The house drifts up one ring — new target, same stones.');
  } else { // cover
    state.end = 6; state.ice = iceForEnd(6); state.score = [5, 4]; state.hammer = 0;
    state.thrown = [6, 5]; state.turn = 0;
    state.endScores = [{ team: 0, points: 2 }, { team: 1, points: 1 }, { team: 0, points: 3 }, { team: 1, points: 2 }, { team: 1, points: 1 }];
    poseStone(0, 1006, 428, 0.4); poseStone(1, 1042, 456, 1.2); poseStone(0, 964, 472, 2.0);
    poseStone(1, 978, 402, 0.8); poseStone(0, 1068, 404, 2.6); poseStone(1, 1092, 472, 1.6);
    poseStone(0, 848, 458, 0.5); poseStone(1, 886, 392, 2.9);
    const active = poseStone(0, 648, 474, 0.7);
    frostPath([[152, 373], [380, 404], [620, 440], [848, 458]]);
    frostPath([[152, 373], [400, 356], [660, 378], [886, 392]]);
    brushPath([[452, 500], [528, 490], [596, 480], [642, 474]]);
    state.phase = 'slide'; state.activeStone = active; state.sweep = 0.88;
    computeDrawPower(); refreshCounting();
    say('End 6 — the house drifted down one ring. Sweep her home, ride the frost!');
  }
}

// ---------- input ----------
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
}
canvas.addEventListener('mousemove', (e) => {
  const p = toGame(e);
  const dx = p.x - mouse.lastX, dy = p.y - mouse.lastY;
  if (state.phase === 'slide') mouse.shake += Math.min(0.14, Math.hypot(dx, dy) / 900);
  mouse.lastX = p.x; mouse.lastY = p.y;
  mouse.x = p.x; mouse.y = p.y;
  if (state.phase === 'aim' && !state.frozen) {
    const a = Math.atan2(p.y - CENTER_Y, Math.max(60, p.x - HACK_X));
    state.aimAngle = Math.max(-0.17, Math.min(0.17, a));
    refreshPrediction();
  }
});
canvas.addEventListener('mousedown', (e) => {
  ensureAudio();
  mouse.down = true;
  pressAction();
});
window.addEventListener('mouseup', () => { mouse.down = false; releaseAction(); });
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (e.repeat) return;
  keys[k] = true;
  ensureAudio();
  if (k === 'm') { toggleMute(); say(isMuted() ? 'Sound off.' : 'Sound on.'); }
  if (k === 'r' && (state.phase === 'over' || state.phase === 'title')) startMatch();
  if (k === 'enter' && state.phase === 'title') startMatch();
  if (k === ' ') { e.preventDefault(); pressAction(); }
  if (state.phase === 'aim' && !state.frozen) {
    if (k === 'q') state.spin = Math.max(-1, state.spin - 0.15);
    if (k === 'e') state.spin = Math.min(1, state.spin + 0.15);
    if (k === 'arrowleft' || k === 'a') state.aimAngle -= 0.0022;
    if (k === 'arrowright' || k === 'd') state.aimAngle += 0.0022;
    refreshPrediction();
  }
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  keys[k] = false;
  if (k === ' ') releaseAction();
});

function pressAction() {
  if (state.frozen) return;
  if (state.phase === 'title') return startMatch();
  if (state.phase === 'endBanner') return nextAfterBanner();
  if (state.phase === 'aim' && state.turn === 0 && !state.charging) {
    state.charging = true; state.power = 0.04; state.chargeDir = 1;
  }
}
function releaseAction() {
  if (state.frozen) return;
  if (state.phase === 'aim' && state.charging) {
    state.charging = false;
    deliver(0, state.aimAngle, Math.max(0.06, state.power), state.spin);
  }
}
function startMatch() {
  state.score = [0, 0]; state.endScores = []; state.hammer = 0; state.banner = null;
  setupEnd(1);
}

// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  if (!state.frozen) {
    if (state.phase === 'aim' && state.charging) {
      state.power += state.chargeDir * dt * 0.85;
      if (state.power >= 1) { state.power = 1; state.chargeDir = -1; }
      if (state.power <= 0.03) { state.power = 0.03; state.chargeDir = 1; }
      refreshPrediction();
    }
    if (state.phase === 'cpu') {
      state.cpuTimer -= dt;
      if (state.cpuTimer <= 0 && state.cpuPlan) {
        const p = state.cpuPlan;
        deliver(1, p.angle, p.power, p.spin);
      }
    }
    if (state.phase === 'slide') updateSlide(dt);
    if (state.phase === 'endBanner') {
      state.bannerTimer -= dt;
      if (state.bannerTimer <= 0) nextAfterBanner();
    }
  }
  for (const p of state.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt * 1.6;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  render(g, state, t);
  requestAnimationFrame(frame);
}

if (shotMode) setupShot(shotMode);
else { computeDrawPower(); refreshPrediction(); say('DRIFT HOUSE — click or press Enter to play.'); }
requestAnimationFrame(frame);
