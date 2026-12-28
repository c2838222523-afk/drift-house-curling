// All drawing for DRIFT HOUSE: the arena, pebbled ice, the sliding house with
// its ghost positions and drift arrow, frost and brush trails, granite stones
// with handles and shadows, sweepers, and the broadcast HUD (end, hammer,
// score, ice condition, stones remaining, end-by-end board).
// The drift must read at a glance in a still screenshot: ghost houses, rails,
// ring ticks and the red arrow all say where the target goes next end.

import {
  BACK_X, CENTER_Y, DRIFT_RINGS, ENDS, H, HACK_X, HOG_X, HOUSE_X, RINGS, RING_STEP,
  SHEET, STONES_PER_END, STONE_R, TEAMS, W, driftDirection, houseY,
} from './config.js';

const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
let icePattern = null;

function makeIcePattern() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#dceef7'); grad.addColorStop(0.5, '#cfe6f2'); grad.addColorStop(1, '#d9edf6');
  g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
  let seed = 1234567;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let i = 0; i < 2600; i++) { // pebble: the frozen droplets stones ride on
    const x = rnd() * 256, y = rnd() * 256, r = 0.6 + rnd() * 1.5;
    g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(140,180,205,0.35)';
    g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill();
  }
  for (let i = 0; i < 26; i++) { // faint skate scratches
    g.strokeStyle = 'rgba(255,255,255,0.20)';
    g.lineWidth = 1;
    const x = rnd() * 256, y = rnd() * 256, a = rnd() * 6.28, l = 18 + rnd() * 46;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  return c;
}

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
function text(g, str, x, y, size, color, align = 'left', weight = 700, spacing = 0) {
  g.fillStyle = color;
  g.font = `${weight} ${size}px ${FONT}`;
  g.textAlign = align; g.textBaseline = 'middle';
  if (spacing && 'letterSpacing' in g) g.letterSpacing = spacing + 'px';
  g.fillText(str, x, y);
  if ('letterSpacing' in g) g.letterSpacing = '0px';
}

function drawArena(g, t) {
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0a1626'); bg.addColorStop(0.55, '#0e2138'); bg.addColorStop(1, '#081120');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // Aurora wash over the arena roof — the club plays under northern lights.
  for (let i = 0; i < 3; i++) {
    const yBase = 26 + i * 22;
    g.beginPath();
    for (let x = 0; x <= W; x += 32) {
      const y = yBase + Math.sin(x / 210 + t * 0.35 + i * 1.7) * 13;
      x === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
    }
    g.strokeStyle = ['rgba(64,224,170,0.20)', 'rgba(84,160,255,0.16)', 'rgba(190,110,255,0.12)'][i];
    g.lineWidth = 15 - i * 3; g.lineCap = 'round'; g.stroke();
  }
  // Crowd dots in the dark stands.
  let seed = 987654;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let i = 0; i < 340; i++) {
    const x = rnd() * W, y = 84 + rnd() * 26;
    g.fillStyle = `rgba(${170 + rnd() * 70},${185 + rnd() * 55},${205 + rnd() * 45},${0.25 + rnd() * 0.5})`;
    g.beginPath(); g.arc(x, y, 1.7, 0, 6.29); g.fill();
  }
}

const BOARDS = ['DRIFT HOUSE', 'FROST COLA', 'AURORA AIR', 'GRANITE & SONS', 'SWEEP HARD', 'BUTTON BANK'];
function drawBoards(g) {
  const y = SHEET.y - 30;
  BOARDS.forEach((label, i) => {
    const w = SHEET.w / BOARDS.length;
    const x = SHEET.x + i * w;
    g.fillStyle = ['#123a5e', '#5e1730', '#0d4d3a', '#3a2a5e', '#5e4212', '#123a5e'][i];
    rr(g, x + 3, y, w - 6, 24, 4); g.fill();
    text(g, label, x + w / 2, y + 12.5, 13, 'rgba(255,255,255,0.92)', 'center', 800, 2);
  });
}

function drawSheet(g, state) {
  const { x, y, w, h } = SHEET;
  // Apron + shadow
  g.fillStyle = 'rgba(0,0,0,0.45)'; rr(g, x - 12, y - 8, w + 24, h + 26, 14); g.fill();
  g.fillStyle = '#274b66'; rr(g, x - 10, y - 10, w + 20, h + 20, 12); g.fill();
  if (!icePattern) icePattern = makeIcePattern();
  g.save();
  rr(g, x, y, w, h, 8); g.clip();
  g.fillStyle = g.createPattern(icePattern, 'repeat');
  g.fillRect(x, y, w, h);
  const sheen = g.createLinearGradient(x, y, x + w, y + h);
  sheen.addColorStop(0, 'rgba(255,255,255,0.20)');
  sheen.addColorStop(0.45, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(90,150,195,0.16)');
  g.fillStyle = sheen; g.fillRect(x, y, w, h);

  // Painted lines: centre line (the house has drifted off it!), hog, tee, back.
  g.strokeStyle = 'rgba(38,90,140,0.55)'; g.lineWidth = 3;
  g.setLineDash([16, 10]);
  g.beginPath(); g.moveTo(x + 8, CENTER_Y); g.lineTo(x + w - 8, CENTER_Y); g.stroke();
  g.setLineDash([]);
  text(g, 'CENTRE LINE', 372, CENTER_Y - 14, 10, 'rgba(38,90,140,0.75)', 'left', 800, 2);
  g.fillStyle = 'rgba(230,59,46,0.75)';
  g.fillRect(HOG_X - 3, y + 6, 6, h - 12);
  text(g, 'HOG', HOG_X, y + h - 16, 10, 'rgba(160,40,30,0.8)', 'center', 800, 2);
  g.strokeStyle = 'rgba(38,90,140,0.4)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(BACK_X, y + 8); g.lineTo(BACK_X, y + h - 8); g.stroke();
  text(g, 'BACK LINE', x + w - 12, y + 18, 10, 'rgba(38,90,140,0.7)', 'right', 800, 2);

  // The hack: rubber footholds the delivery pushes from.
  g.fillStyle = '#1c2b38'; rr(g, HACK_X - 26, CENTER_Y - 34, 16, 26, 4); g.fill();
  rr(g, HACK_X - 26, CENTER_Y + 8, 16, 26, 4); g.fill();
  text(g, 'HACK', HACK_X - 18, CENTER_Y + 56, 10, 'rgba(38,90,140,0.75)', 'center', 800, 2);

  drawDriftTrack(g, state);
  drawTrails(g, state);
  g.restore();
  g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2;
  rr(g, x, y, w, h, 8); g.stroke();
}

// The sliding plate the house sits on: rails, ghost houses where it has been
// and where it goes next, and a fat arrow for next end's drift.
function drawDriftTrack(g, state) {
  const hy = houseY(state.end);
  const top = CENTER_Y - 2 * RING_STEP, bot = CENTER_Y + 2 * RING_STEP;
  g.fillStyle = 'rgba(70,120,165,0.13)';
  rr(g, HOUSE_X - RINGS[0] - 26, top - RINGS[0] - 8, (RINGS[0] + 26) * 2, (bot - top) + (RINGS[0] + 8) * 2, 26);
  g.fill();
  g.strokeStyle = 'rgba(70,120,165,0.35)'; g.lineWidth = 2; g.setLineDash([7, 7]);
  rr(g, HOUSE_X - RINGS[0] - 26, top - RINGS[0] - 8, (RINGS[0] + 26) * 2, (bot - top) + (RINGS[0] + 8) * 2, 26);
  g.stroke(); g.setLineDash([]);
  // Rails + ring ticks
  for (const dx of [-RINGS[0] - 14, RINGS[0] + 14]) {
    g.strokeStyle = 'rgba(60,105,150,0.5)'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(HOUSE_X + dx, top - RINGS[0] + 6); g.lineTo(HOUSE_X + dx, bot + RINGS[0] - 6); g.stroke();
  }
  for (let r = -2; r <= 2; r++) {
    const ty = CENTER_Y + r * RING_STEP;
    g.fillStyle = r * RING_STEP === hy - CENTER_Y ? '#e63b2e' : 'rgba(60,105,150,0.55)';
    g.beginPath(); g.arc(HOUSE_X - RINGS[0] - 14, ty, 4.5, 0, 6.29); g.fill();
    g.beginPath(); g.arc(HOUSE_X + RINGS[0] + 14, ty, 4.5, 0, 6.29); g.fill();
  }
  // Ghost houses: last end's (faded) and next end's (dashed outline).
  const ghost = (gy, label, dashed) => {
    g.save();
    g.globalAlpha = dashed ? 0.85 : 0.4;
    for (const [i, r] of RINGS.entries()) {
      g.strokeStyle = i % 2 ? 'rgba(31,127,209,0.65)' : 'rgba(230,59,46,0.6)';
      g.lineWidth = 2.5;
      if (dashed) g.setLineDash([8, 7]);
      g.beginPath(); g.arc(HOUSE_X, gy, r, 0, 6.29); g.stroke();
    }
    g.setLineDash([]);
    text(g, label, HOUSE_X, Math.max(SHEET.y + 16, gy - RINGS[0] - 13), 11, 'rgba(30,75,120,0.95)', 'center', 800, 2);
    g.restore();
  };
  if (state.end > 1) ghost(houseY(state.end - 1), 'LAST END', false);
  const dir = driftDirection(state.end);
  if (dir !== 0) {
    const ny = houseY(state.end + 1);
    ghost(ny, 'NEXT END', true);
    // Fat drift arrow from this house to the next.
    const ax = HOUSE_X + RINGS[0] + 44;
    g.strokeStyle = '#e63b2e'; g.fillStyle = '#e63b2e'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(ax, hy + dir * 18); g.lineTo(ax, ny - dir * 26); g.stroke();
    g.beginPath();
    g.moveTo(ax - 13, ny - dir * 30); g.lineTo(ax + 13, ny - dir * 30); g.lineTo(ax, ny - dir * 4);
    g.closePath(); g.fill();
    g.save();
    g.translate(ax + 24, (hy + ny) / 2);
    g.rotate(dir > 0 ? Math.PI / 2 : -Math.PI / 2);
    text(g, 'HOUSE DRIFTS ONE RING', 0, 0, 12, '#b02a1e', 'center', 800, 2);
    g.restore();
  }
  drawHouse(g, HOUSE_X, hy);
}

function drawHouse(g, cx, cy) {
  const fills = ['#2f7fc4', '#f4f9fc', '#e63b2e', '#f4f9fc'];
  for (let i = 0; i < RINGS.length; i++) {
    g.beginPath(); g.arc(cx, cy, RINGS[i], 0, 6.29);
    g.fillStyle = fills[i]; g.globalAlpha = i === 1 || i === 3 ? 0.92 : 0.88; g.fill();
    g.globalAlpha = 1;
    g.strokeStyle = 'rgba(20,60,100,0.35)'; g.lineWidth = 1.5; g.stroke();
  }
  // Tee lines through the button + the button itself.
  g.strokeStyle = 'rgba(20,60,100,0.4)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(cx - RINGS[0], cy); g.lineTo(cx + RINGS[0], cy); g.stroke();
  g.beginPath(); g.moveTo(cx, cy - RINGS[0]); g.lineTo(cx, cy + RINGS[0]); g.stroke();
  g.beginPath(); g.arc(cx, cy, 6, 0, 6.29); g.fillStyle = '#123a5e'; g.fill();
  g.beginPath(); g.arc(cx - 2, cy - 2, 2.2, 0, 6.29); g.fillStyle = 'rgba(255,255,255,0.85)'; g.fill();
}

function drawTrails(g, state) {
  // Frost trails: glossy ribbons earlier stones left; ride one and you carry.
  for (const seg of state.frostSegs) {
    g.strokeStyle = 'rgba(255,255,255,0.48)';
    g.lineWidth = 12; g.lineCap = 'round';
    g.beginPath(); g.moveTo(seg.x1, seg.y1); g.lineTo(seg.x2, seg.y2); g.stroke();
    g.strokeStyle = 'rgba(170,220,250,0.5)';
    g.lineWidth = 6;
    g.beginPath(); g.moveTo(seg.x1, seg.y1); g.lineTo(seg.x2, seg.y2); g.stroke();
  }
  // Brush trail: the polished streak sweeping leaves, with hatch marks.
  for (const seg of state.brushSegs) {
    g.strokeStyle = 'rgba(255,252,230,0.75)';
    g.lineWidth = 24; g.lineCap = 'round';
    g.beginPath(); g.moveTo(seg.x1, seg.y1); g.lineTo(seg.x2, seg.y2); g.stroke();
    g.strokeStyle = 'rgba(240,200,90,0.55)';
    g.lineWidth = 2;
    const dx = seg.x2 - seg.x1, dy = seg.y2 - seg.y1, d = Math.hypot(dx, dy) || 1;
    const nx = -dy / d, ny = dx / d;
    for (let k = -2; k <= 2; k++) {
      g.beginPath();
      g.moveTo(seg.x1 + nx * k * 5, seg.y1 + ny * k * 5);
      g.lineTo(seg.x2 + nx * k * 5, seg.y2 + ny * k * 5);
      g.stroke();
    }
  }
}

export function drawStone(g, s, opts = {}) {
  const team = TEAMS[s.team];
  // Shadow
  g.beginPath(); g.ellipse(s.x + 4, s.y + 6, STONE_R, STONE_R * 0.82, 0, 0, 6.29);
  g.fillStyle = 'rgba(20,50,80,0.35)'; g.fill();
  // Granite body
  const grad = g.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, STONE_R + 2);
  grad.addColorStop(0, '#aeb9c2'); grad.addColorStop(0.55, '#77828d'); grad.addColorStop(1, '#454f59');
  g.beginPath(); g.arc(s.x, s.y, STONE_R, 0, 6.29); g.fillStyle = grad; g.fill();
  g.strokeStyle = 'rgba(25,35,45,0.6)'; g.lineWidth = 1.5; g.stroke();
  // Running band (the polished ring that touches the ice)
  g.beginPath(); g.arc(s.x, s.y, STONE_R - 3.5, 0, 6.29);
  g.strokeStyle = 'rgba(230,240,248,0.55)'; g.lineWidth = 2.5; g.stroke();
  // Coloured top + handle, rotated by the stone's spin angle
  g.beginPath(); g.arc(s.x, s.y, STONE_R - 6.5, 0, 6.29);
  const tg = g.createRadialGradient(s.x - 4, s.y - 5, 2, s.x, s.y, STONE_R - 5);
  tg.addColorStop(0, team.light); tg.addColorStop(1, team.dark);
  g.fillStyle = tg; g.fill();
  g.save();
  g.translate(s.x, s.y); g.rotate(s.angle);
  g.fillStyle = 'rgba(15,25,35,0.85)';
  rr(g, -9, -3.2, 18, 6.4, 3); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.35)';
  rr(g, -9, -3.2, 18, 2.4, 1.2); g.fill();
  g.restore();
  // Specular highlight
  g.beginPath(); g.ellipse(s.x - 6.5, s.y - 8, 5.5, 3.4, -0.6, 0, 6.29);
  g.fillStyle = 'rgba(255,255,255,0.65)'; g.fill();
  if (opts.counting) {
    g.beginPath(); g.arc(s.x, s.y, STONE_R + 6 + Math.sin(opts.t * 5) * 1.6, 0, 6.29);
    g.strokeStyle = '#ffd23e'; g.lineWidth = 3.5; g.stroke();
  }
  if (opts.shot) {
    text(g, 'SHOT', s.x, s.y - STONE_R - 13, 10, '#8a6d00', 'center', 800, 1.5);
  }
}

// A sweeper figure skating beside the moving stone, broom down when sweeping.
function drawSweeper(g, x, y, team, sweeping, t, flip) {
  g.save();
  g.translate(x, y);
  if (flip) g.scale(1, -1);
  const bob = Math.sin(t * (sweeping ? 16 : 7)) * (sweeping ? 2.4 : 1.2);
  g.beginPath(); g.ellipse(3, 16, 15, 5, 0, 0, 6.29);
  g.fillStyle = 'rgba(20,50,80,0.3)'; g.fill();
  // Legs in stride
  g.strokeStyle = '#22303e'; g.lineWidth = 6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, 2); g.lineTo(-11, 15 + bob); g.stroke();
  g.beginPath(); g.moveTo(0, 2); g.lineTo(12, 14 - bob); g.stroke();
  // Jacket
  g.beginPath(); g.arc(0, -6 + bob * 0.4, 11, 0, 6.29);
  g.fillStyle = TEAMS[team].color; g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1.5; g.stroke();
  // Head + hat
  g.beginPath(); g.arc(3, -19 + bob * 0.4, 7, 0, 6.29); g.fillStyle = '#f2c49b'; g.fill();
  g.beginPath(); g.arc(3, -21 + bob * 0.4, 7.2, Math.PI, 6.29); g.fillStyle = TEAMS[team].dark; g.fill();
  // Arms + broom down to the ice in front of the stone
  const sway = sweeping ? Math.sin(t * 22) * 7 : 0;
  g.strokeStyle = TEAMS[team].dark; g.lineWidth = 5;
  g.beginPath(); g.moveTo(2, -8); g.lineTo(20, 4 + sway * 0.4); g.stroke();
  g.strokeStyle = '#7a5a34'; g.lineWidth = 3.5;
  g.beginPath(); g.moveTo(14, -2 + sway * 0.4); g.lineTo(30, 17 + sway); g.stroke();
  g.fillStyle = sweeping ? '#ffd23e' : '#c8a24a';
  rr(g, 24, 14 + sway, 15, 7, 2); g.fill();
  g.restore();
}

function drawAim(g, state) {
  const hy = houseY(state.end);
  const pts = state.predicted;
  if (pts && pts.length > 1) {
    g.save();
    for (let i = 0; i < pts.length; i += 2) {
      const a = 0.9 - (i / pts.length) * 0.55;
      g.beginPath(); g.arc(pts[i].x, pts[i].y, 3.4, 0, 6.29);
      g.fillStyle = `rgba(230,59,46,${a})`; g.fill();
    }
    const end = pts[pts.length - 1];
    g.beginPath(); g.arc(end.x, end.y, STONE_R, 0, 6.29);
    g.strokeStyle = 'rgba(230,59,46,0.9)'; g.lineWidth = 2.5; g.setLineDash([6, 5]); g.stroke();
    g.setLineDash([]);
    text(g, 'STOPS HERE', end.x, end.y - STONE_R - 14, 11, '#b02a1e', 'center', 800, 1.5);
    g.restore();
  }
  // Broom target where the skip is holding the brush.
  const tx = HACK_X + Math.cos(state.aimAngle) * 760;
  const ty = CENTER_Y + Math.sin(state.aimAngle) * 760;
  g.strokeStyle = '#b02a1e'; g.lineWidth = 3;
  g.beginPath(); g.arc(tx, ty, 13, 0, 6.29); g.stroke();
  g.beginPath();
  g.moveTo(tx - 19, ty); g.lineTo(tx - 6, ty); g.moveTo(tx + 6, ty); g.lineTo(tx + 19, ty);
  g.moveTo(tx, ty - 19); g.lineTo(tx, ty - 6); g.moveTo(tx, ty + 6); g.lineTo(tx, ty + 19);
  g.stroke();
}

function drawHUD(g, state) {
  // Top broadcast bar
  g.fillStyle = 'rgba(6,18,32,0.88)'; rr(g, 18, 12, W - 36, 64, 12); g.fill();
  g.strokeStyle = 'rgba(120,190,240,0.35)'; g.lineWidth = 1.5; rr(g, 18, 12, W - 36, 64, 12); g.stroke();
  text(g, 'DRIFT HOUSE', 38, 36, 27, '#ffffff', 'left', 900, 1);
  text(g, 'the house slides one ring every end', 39, 60, 12.5, '#9fd0f2', 'left', 600);

  // Score: YOU n — n CPU, hammer badge on whoever throws last
  const cx = W / 2;
  text(g, 'YOU', cx - 118, 30, 14, TEAMS[0].light, 'center', 800, 2);
  text(g, 'CPU · VERA', cx + 118, 30, 14, TEAMS[1].light, 'center', 800, 2);
  text(g, `${state.score[0]}`, cx - 118, 58, 34, '#ffffff', 'center', 900);
  text(g, `${state.score[1]}`, cx + 118, 58, 34, '#ffffff', 'center', 900);
  text(g, '—', cx, 58, 26, '#7fa8c8', 'center', 700);
  const hammerX = (state.hammer === 0 ? cx - 118 : cx + 118) + 90;
  g.fillStyle = '#ffd23e'; rr(g, hammerX - 42, 21, 84, 18, 9); g.fill();
  text(g, '⚒ HAMMER', hammerX, 30.5, 11, '#4a3600', 'center', 900, 1);

  // End + ice condition, right side
  text(g, `END ${state.end} / ${ENDS}`, W - 40, 33, 22, '#ffffff', 'right', 900, 1);
  const dir = driftDirection(state.end);
  const driftTxt = dir === 0 ? 'final end — no more drift' : `house drifts ${dir > 0 ? '▼ down' : '▲ up'} one ring next end`;
  text(g, `ICE: ${state.ice.name} · ${state.ice.note}`, W - 40, 56, 13, '#9fd0f2', 'right', 700);
  text(g, driftTxt, W - 40, 71, 11.5, '#ffd23e', 'right', 700);

  // Bottom bar: stones remaining, power/spin, hint, end-by-end board
  g.fillStyle = 'rgba(6,18,32,0.88)'; rr(g, 18, H - 76, W - 36, 62, 12); g.fill();
  g.strokeStyle = 'rgba(120,190,240,0.35)'; rr(g, 18, H - 76, W - 36, 62, 12); g.stroke();
  for (let team = 0; team < 2; team++) {
    const y = H - 58 + team * 26;
    text(g, TEAMS[team].name, 38, y, 12, TEAMS[team].light, 'left', 800, 1);
    for (let i = 0; i < STONES_PER_END; i++) {
      const x = 92 + i * 24;
      const left = i >= state.thrown[team];
      g.beginPath(); g.arc(x, y, 8.5, 0, 6.29);
      g.fillStyle = left ? TEAMS[team].color : 'rgba(255,255,255,0.14)';
      g.fill();
      g.beginPath(); g.arc(x - 2.5, y - 3, 2.6, 0, 6.29);
      g.fillStyle = left ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.1)'; g.fill();
    }
    if (state.turn === team && state.phase !== 'over') {
      text(g, '▶', 70, y, 12, '#ffd23e', 'center', 900);
    }
  }
  // Power meter
  const px = 330, pw = 330;
  text(g, 'WEIGHT', px, H - 62, 11, '#9fd0f2', 'left', 800, 2);
  g.fillStyle = 'rgba(255,255,255,0.14)'; rr(g, px, H - 50, pw, 16, 8); g.fill();
  const pgrad = g.createLinearGradient(px, 0, px + pw, 0);
  pgrad.addColorStop(0, '#37c978'); pgrad.addColorStop(0.62, '#ffd23e'); pgrad.addColorStop(1, '#e63b2e');
  g.fillStyle = pgrad;
  if (state.power > 0.01) { rr(g, px, H - 50, pw * state.power, 16, 8); g.fill(); }
  // Draw-weight tick
  const drawX = px + pw * state.drawPower;
  g.fillStyle = '#ffffff'; g.fillRect(drawX - 1.5, H - 54, 3, 24);
  text(g, 'DRAW', drawX, H - 24, 9.5, '#cfe8fa', 'center', 800, 1);
  text(g, 'TAKEOUT →', px + pw, H - 24, 9.5, '#ffb3a6', 'right', 800, 1);
  // Spin indicator
  const sx = 700;
  text(g, 'TURN', sx, H - 62, 11, '#9fd0f2', 'left', 800, 2);
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2;
  g.beginPath(); g.arc(sx + 26, H - 38, 15, 0, 6.29); g.stroke();
  const sa = state.spin * 2.2 - Math.PI / 2;
  g.strokeStyle = '#ffd23e'; g.lineWidth = 3.5; g.lineCap = 'round';
  g.beginPath(); g.arc(sx + 26, H - 38, 15, -Math.PI / 2, sa, state.spin < 0); g.stroke();
  text(g, state.spin < -0.05 ? '◀ in-turn' : state.spin > 0.05 ? 'out-turn ▶' : 'no turn', sx + 52, H - 38, 12.5, '#ffffff', 'left', 700);
  // Sweep meter while a stone slides
  if (state.phase === 'slide') {
    text(g, 'SWEEP!', sx + 140, H - 62, 11, '#ffd23e', 'left', 800, 2);
    g.fillStyle = 'rgba(255,255,255,0.14)'; rr(g, sx + 140, H - 50, 104, 16, 8); g.fill();
    g.fillStyle = '#ffd23e';
    if (state.sweep > 0.01) { rr(g, sx + 140, H - 50, 104 * state.sweep, 16, 8); g.fill(); }
  }
  // End-by-end board
  const bx = W - 40 - ENDS * 27;
  text(g, 'ENDS', bx - 8, H - 45, 10, '#9fd0f2', 'right', 800, 1.5);
  for (let e = 1; e <= ENDS; e++) {
    const x = bx + (e - 1) * 27;
    const res = state.endScores[e - 1];
    g.fillStyle = e === state.end ? 'rgba(255,210,62,0.28)' : 'rgba(255,255,255,0.08)';
    rr(g, x, H - 66, 24, 42, 5); g.fill();
    text(g, `${e}`, x + 12, H - 57, 10, '#9fd0f2', 'center', 800);
    if (res) {
      text(g, res.team === null ? '0' : `${res.points}`, x + 12, H - 38,
        15, res.team === null ? '#8aa6ba' : TEAMS[res.team].light, 'center', 900);
    }
  }
  // Message line above the bottom bar
  if (state.message) {
    g.fillStyle = 'rgba(6,18,32,0.82)';
    const wpx = Math.max(300, state.message.length * 9.4 + 44);
    rr(g, W / 2 - wpx / 2, SHEET.y + SHEET.h - 42, wpx, 30, 15); g.fill();
    text(g, state.message, W / 2, SHEET.y + SHEET.h - 27, 15.5, '#ffffff', 'center', 700);
  }
}

function drawBanner(g, state) {
  if (!state.banner) return;
  const { title, sub } = state.banner;
  g.fillStyle = 'rgba(5,14,26,0.55)'; g.fillRect(0, 210, W, 190);
  text(g, title, W / 2, 282, 58, '#ffffff', 'center', 900, 1);
  if (sub) text(g, sub, W / 2, 338, 20, '#cfe8fa', 'center', 600);
}

function drawTitle(g, state, t) {
  g.fillStyle = 'rgba(5,14,26,0.62)'; g.fillRect(0, 0, W, H);
  const pw = 760, ph = 470, px = (W - pw) / 2, py = (H - ph) / 2;
  g.fillStyle = 'rgba(8,24,42,0.96)'; rr(g, px, py, pw, ph, 20); g.fill();
  g.strokeStyle = 'rgba(120,190,240,0.5)'; g.lineWidth = 2; rr(g, px, py, pw, ph, 20); g.stroke();
  text(g, 'DRIFT HOUSE', W / 2, py + 66, 64, '#ffffff', 'center', 900, 2);
  text(g, 'The house slides one ring every end.', W / 2, py + 112, 22, '#ffd23e', 'center', 700);
  text(g, '10 ends · 160 stones · 12 ice conditions · frost trails your next stone rides',
    W / 2, py + 142, 15.5, '#9fd0f2', 'center', 600);
  const lines = [
    'MOUSE aim the broom      Q / E set the turn (curl)',
    'HOLD SPACE or mouse to charge weight, release to deliver',
    'While it slides: shake the mouse or hold S to SWEEP —',
    'sweeping carries the stone farther and holds it straighter.',
    'Stones leave frost trails: ride an old trail and you carry.',
    'Closest stone to the button scores. Last stone is the hammer.',
    'Watch the ghost house: next end the target moves one ring.',
  ];
  lines.forEach((l, i) => text(g, l, W / 2, py + 192 + i * 30, 16.5, '#e6f2fb', 'center', 600));
  const pulse = 0.75 + Math.sin(t * 4) * 0.25;
  g.globalAlpha = pulse;
  text(g, 'CLICK OR PRESS ENTER TO PLAY', W / 2, py + ph - 42, 20, '#ffd23e', 'center', 900, 2);
  g.globalAlpha = 1;
}

export function render(g, state, t) {
  drawArena(g, t);
  drawBoards(g);
  drawSheet(g, state);
  // Counting stones get gold rings; the shot stone is labelled.
  const counting = new Set(state.counting || []);
  for (const s of state.stones) {
    if (s.out) continue;
    drawStone(g, s, { counting: counting.has(s), shot: state.shotStone === s, t });
  }
  if (state.phase === 'aim' && state.turn === 0) {
    drawAim(g, state);
    drawStone(g, { team: 0, x: HACK_X, y: CENTER_Y, angle: state.spin * 0.8 }, {});
  }
  if (state.phase === 'slide' && state.activeStone && !state.activeStone.out) {
    const s = state.activeStone;
    drawSweeper(g, s.x - 6, s.y - 44, s.team, state.sweep > 0.25, t, false);
    drawSweeper(g, s.x - 6, s.y + 44, s.team, state.sweep > 0.25, t + 0.4, true);
    if (state.onFrost) text(g, 'RIDING FROST!', s.x, s.y - 74, 13, '#0d6e8c', 'center', 900, 1.5);
  }
  // Particles (ice spray while sweeping, sparkle on frost)
  for (const p of state.particles) {
    g.globalAlpha = Math.max(0, p.life);
    g.fillStyle = p.color;
    g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.29); g.fill();
  }
  g.globalAlpha = 1;
  drawHUD(g, state);
  drawBanner(g, state);
  if (state.phase === 'title') drawTitle(g, state, t);
  if (state.phase === 'over') drawBanner(g, state);
}
