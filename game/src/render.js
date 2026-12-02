// RUNE FORGE — render: everything the player sees, drawn on one canvas.
// The draw pass also fills `layout` with the hit boxes input.js clicks on.
import { COLOURS, ELEMENTS, PLAYER_MAX_HP, RACK_SIZE, VIEW } from './config.js';

const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "system-ui, -apple-system, 'Segoe UI', sans-serif";

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, font, colour, align = 'center') {
  ctx.font = font;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function elementShape(ctx, key, cx, cy, size) {
  const colour = ELEMENTS[key].colour;
  ctx.fillStyle = colour;
  ctx.beginPath();
  if (key === 'ember') {
    ctx.moveTo(cx, cy - size);
    ctx.lineTo(cx + size, cy + size * 0.8);
    ctx.lineTo(cx - size, cy + size * 0.8);
  } else if (key === 'frost') {
    ctx.moveTo(cx, cy - size);
    ctx.lineTo(cx + size, cy);
    ctx.lineTo(cx, cy + size);
    ctx.lineTo(cx - size, cy);
  } else {
    ctx.arc(cx, cy, size, 0, Math.PI * 2);
  }
  ctx.closePath();
  ctx.fill();
}

function drawTile(ctx, tile, x, y, size, ghost) {
  const el = ELEMENTS[tile.element];
  ctx.save();
  if (ghost) ctx.globalAlpha = 0.55;
  rr(ctx, x, y, size, size, 10);
  ctx.fillStyle = '#f7ecd2';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = el.colour;
  ctx.stroke();
  text(ctx, tile.letter, x + size / 2, y + size / 2 - 4, `bold ${Math.round(size * 0.52)}px ${SERIF}`, COLOURS.ink);
  text(ctx, String(tile.points), x + size - 10, y + size - 12, `bold ${Math.round(size * 0.2)}px ${SANS}`, COLOURS.inkSoft, 'right');
  elementShape(ctx, tile.element, x + 14, y + 14, 7);
  ctx.restore();
}

function drawMonster(ctx, monster, cx, cy, scale) {
  const body = monster.body;
  const belly = monster.belly;
  const horn = monster.horn;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  // Horns / spikes.
  ctx.fillStyle = horn;
  ctx.beginPath();
  ctx.moveTo(-95, -55); ctx.lineTo(-125, -115); ctx.lineTo(-70, -80);
  ctx.moveTo(95, -55); ctx.lineTo(125, -115); ctx.lineTo(70, -80);
  ctx.moveTo(-30, -85); ctx.lineTo(-15, -130); ctx.lineTo(5, -85);
  ctx.moveTo(30, -85); ctx.lineTo(15, -130); ctx.lineTo(-5, -85);
  ctx.closePath();
  ctx.fill();
  // Body.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 0, 130, 95, 0, 0, Math.PI * 2);
  ctx.fill();
  // Belly.
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(0, 35, 85, 55, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eyes.
  for (const ex of [-48, 48]) {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(ex, -25, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c1410';
    ctx.beginPath();
    ctx.arc(ex, -22, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(ex + 4, -26, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Mouth: a grin full of teeth.
  ctx.fillStyle = '#3a1c12';
  ctx.beginPath();
  ctx.moveTo(-55, 25);
  ctx.quadraticCurveTo(0, 70, 55, 25);
  ctx.quadraticCurveTo(0, 45, -55, 25);
  ctx.fill();
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 5; i += 1) {
    const tx = -40 + i * 20;
    ctx.beginPath();
    ctx.moveTo(tx, 30);
    ctx.lineTo(tx + 10, 30);
    ctx.lineTo(tx + 5, 44);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function hpBar(ctx, x, y, w, h, fraction, colour) {
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = '#241a10';
  ctx.fill();
  if (fraction > 0) {
    rr(ctx, x + 2, y + 2, Math.max(h - 4, (w - 4) * fraction), h - 4, (h - 4) / 2);
    ctx.fillStyle = colour;
    ctx.fill();
  }
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#8a6d3b';
  rr(ctx, x, y, w, h, h / 2);
  ctx.stroke();
}

function drawHeader(ctx, world) {
  text(ctx, 'RUNE FORGE', 32, 34, `bold 26px ${SERIF}`, COLOURS.gold, 'left');
  text(ctx, `Monster ${world.monsterIndex + 1} of 3`, VIEW.width / 2, 34, `bold 22px ${SANS}`, '#f3e6c8');
  text(ctx, `SCORE ${world.score}`, VIEW.width - 260, 34, `bold 22px ${SANS}`, '#f3e6c8', 'right');
  text(ctx, 'HP', 1050, 34, `bold 18px ${SANS}`, '#cbb37e', 'left');
  hpBar(ctx, 1080, 25, 130, 16, world.playerHp / PLAYER_MAX_HP, '#7ec850');
  text(ctx, `${world.playerHp}/${PLAYER_MAX_HP}`, 1222, 34, `bold 18px ${SANS}`, '#f3e6c8', 'left');
}

function drawPlay(ctx, world, layout) {
  const m = world.monster;
  drawHeader(ctx, world);
  // Monster panel.
  rr(ctx, 240, 76, 800, 250, 18);
  ctx.fillStyle = '#2b2118';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#8a6d3b';
  ctx.stroke();
  text(ctx, `${m.name} — ${m.title}`, 640, 104, `bold 30px ${SERIF}`, '#f3e6c8');
  drawMonster(ctx, m, 500, 225, 0.85);
  // Weakness badge, right of the monster.
  const weak = ELEMENTS[m.weakness];
  text(ctx, 'WEAK TO', 830, 160, `bold 18px ${SANS}`, '#cbb37e');
  elementShape(ctx, m.weakness, 830, 205, 26);
  text(ctx, weak.name.toUpperCase(), 830, 255, `bold 24px ${SERIF}`, weak.colour);
  text(ctx, 'Match it for ×2 damage!', 830, 288, `16px ${SANS}`, '#cbb37e');
  hpBar(ctx, 430, 306, 420, 18, m.hp / m.maxHp, '#e0523a');
  text(ctx, `${m.hp} / ${m.maxHp} HP`, 640, 317, `bold 13px ${SANS}`, '#f3e6c8');
  // Feedback banner.
  if (world.feedback) {
    const colour = world.feedbackKind === 'bad' ? '#ff9a7a' : world.feedbackKind === 'crit' ? '#ffd24d' : '#bfe3a0';
    text(ctx, world.feedback, 640, 362, `bold 26px ${SANS}`, colour);
  }
  // Word in progress.
  const wordTiles = [];
  const tileSize = 64;
  const gap = 10;
  const totalW = Math.max(1, world.word.length) * (tileSize + gap) - gap;
  let wx = 640 - totalW / 2;
  const wy = 396;
  if (world.word.length === 0) {
    text(ctx, 'Type letters or click tiles to forge a word…', 640, wy + tileSize / 2, `italic 22px ${SANS}`, '#8a7a5c');
  }
  for (const tile of world.word) {
    drawTile(ctx, tile, wx, wy, tileSize, false);
    wordTiles.push({ x: wx, y: wy, w: tileSize, h: tileSize });
    wx += tileSize + gap;
  }
  layout.wordTiles = wordTiles;
  // Rack.
  const rackTiles = [];
  const rSize = 72;
  const rGap = 12;
  const rackW = RACK_SIZE * (rSize + rGap) - rGap;
  let rx = 640 - rackW / 2 - 90;
  const ry = 500;
  text(ctx, 'YOUR RUNES', 640 - 90, 484, `bold 16px ${SANS}`, '#cbb37e');
  for (const tile of world.rack) {
    drawTile(ctx, tile, rx, ry, rSize, false);
    rackTiles.push({ x: rx, y: ry, w: rSize, h: rSize });
    rx += rSize + rGap;
  }
  layout.rackTiles = rackTiles;
  // Forge button.
  const fb = { x: 1010, y: 500, w: 190, h: 72 };
  rr(ctx, fb.x, fb.y, fb.w, fb.h, 12);
  ctx.fillStyle = world.word.length >= 3 ? COLOURS.gold : '#5c4a2e';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = COLOURS.goldDark;
  ctx.stroke();
  text(ctx, 'FORGE ⏎', fb.x + fb.w / 2, fb.y + fb.h / 2, `bold 26px ${SERIF}`, '#241a10');
  layout.forgeButton = fb;
  // New-runes button.
  const rb = { x: 60, y: 500, w: 190, h: 72 };
  rr(ctx, rb.x, rb.y, rb.w, rb.h, 12);
  ctx.fillStyle = '#3a2c1c';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#8a6d3b';
  ctx.stroke();
  text(ctx, 'NEW RUNES', rb.x + rb.w / 2, rb.y + rb.h / 2 - 12, `bold 20px ${SERIF}`, '#e8d9b0');
  text(ctx, 'swap rack · R', rb.x + rb.w / 2, rb.y + rb.h / 2 + 16, `15px ${SANS}`, '#8a7a5c');
  layout.redrawButton = rb;
  // Words forged so far.
  const forged = world.wordsForged.slice(-6).map((w) => `${w.word} +${w.damage}`).join('   ·   ');
  if (forged) text(ctx, forged, 640, 610, `18px ${SANS}`, '#8a7a5c');
  // Controls line.
  text(ctx, 'Click tiles or type letters  •  ENTER forge  •  BACKSPACE undo  •  ESC clear  •  R new runes', 640, 760, `17px ${SANS}`, '#8a7a5c');
  // Element legend.
  let lx = 640 - 150;
  text(ctx, 'Runes:', lx - 8, 700, `bold 16px ${SANS}`, '#cbb37e', 'right');
  for (const key of ['ember', 'frost', 'thorn']) {
    elementShape(ctx, key, lx, 700, 8);
    text(ctx, ELEMENTS[key].name, lx + 14, 700, `16px ${SANS}`, '#cbb37e', 'left');
    lx += 108;
  }
}

function drawTitle(ctx, layout) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, COLOURS.bgTop);
  grad.addColorStop(1, COLOURS.bg);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'RUNE FORGE', 640, 120, `bold 84px ${SERIF}`, COLOURS.gold);
  text(ctx, 'Forge words. Slay monsters.', 640, 178, `italic 28px ${SERIF}`, '#e8d9b0');
  // How-to-play panel.
  rr(ctx, 290, 220, 700, 330, 16);
  ctx.fillStyle = COLOURS.panel;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.stroke();
  text(ctx, 'HOW TO PLAY', 640, 258, `bold 26px ${SERIF}`, COLOURS.ink);
  const lines = [
    ['GOAL', 'Beat all 3 monsters by forging words from tiles.'],
    ['FORGE', 'Click tiles or type letters, then ENTER. 3+ letters.'],
    ['THE TWIST', 'Every rune carries an element — Ember, Frost, Thorn.'],
    ['', 'A word takes the element most of its runes carry.'],
    ['CRITICAL', 'Match the monster’s weakness: your word hits ×2.'],
    ['STUCK?', 'NEW RUNES swaps your rack — monster strikes free.'],
    ['DANGER', 'After each forge the monster strikes — unless you crit!'],
  ];
  let y = 296;
  for (const [head, body] of lines) {
    if (head) text(ctx, head, 320, y, `bold 18px ${SANS}`, COLOURS.goldDark, 'left');
    text(ctx, body, head ? 440 : 320, y, `18px ${SANS}`, COLOURS.ink, 'left');
    y += 34;
  }
  // Start button.
  const sb = { x: 490, y: 600, w: 300, h: 68 };
  rr(ctx, sb.x, sb.y, sb.w, sb.h, 12);
  ctx.fillStyle = COLOURS.gold;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = COLOURS.goldDark;
  ctx.stroke();
  text(ctx, 'START  ⏎', sb.x + sb.w / 2, sb.y + sb.h / 2, `bold 30px ${SERIF}`, '#241a10');
  layout.startButton = sb;
  text(ctx, 'A complete word game — no install, no network, keyboard and mouse.', 640, 716, `17px ${SANS}`, '#8a7a5c');
}

function drawEnd(ctx, world, layout, won) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, COLOURS.bgTop);
  grad.addColorStop(1, COLOURS.bg);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  rr(ctx, 340, 150, 600, 440, 18);
  ctx.fillStyle = COLOURS.panel;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.stroke();
  text(ctx, won ? 'VICTORY!' : 'THE FORGE GOES DARK', 640, 210, `bold 48px ${SERIF}`, won ? '#7a5a10' : '#8f2a1c');
  text(
    ctx,
    won ? 'All three monsters are shattered. The lexicon is yours.' : `${world.monster.name} stands over your broken runes.`,
    640, 264, `italic 22px ${SERIF}`, COLOURS.inkSoft,
  );
  const rows = [
    ['Score', String(world.score)],
    ['Words forged', String(world.wordsForged.length)],
    ['Best word', world.bestWord ? `${world.bestWord}  (+${world.bestDamage})` : '—'],
    ['Monsters beaten', won ? '3 / 3' : `${world.monsterIndex} / 3`],
    ['Health left', `${world.playerHp} / ${PLAYER_MAX_HP}`],
  ];
  let y = 330;
  for (const [label, value] of rows) {
    text(ctx, label, 400, y, `20px ${SANS}`, COLOURS.inkSoft, 'left');
    text(ctx, value, 880, y, `bold 22px ${SERIF}`, COLOURS.ink, 'right');
    y += 36;
  }
  const ab = { x: 490, y: 512, w: 300, h: 64 };
  rr(ctx, ab.x, ab.y, ab.w, ab.h, 12);
  ctx.fillStyle = COLOURS.gold;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = COLOURS.goldDark;
  ctx.stroke();
  text(ctx, 'PLAY AGAIN  ⏎', ab.x + ab.w / 2, ab.y + ab.h / 2, `bold 26px ${SERIF}`, '#241a10');
  layout.againButton = ab;
}

export function draw(ctx, world, layout) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, COLOURS.bgTop);
  grad.addColorStop(1, COLOURS.bg);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  layout.rackTiles = [];
  layout.wordTiles = [];
  layout.forgeButton = null;
  layout.redrawButton = null;
  layout.startButton = null;
  layout.againButton = null;
  if (world.screen === 'title') drawTitle(ctx, layout);
  else if (world.screen === 'play') drawPlay(ctx, world, layout);
  else drawEnd(ctx, world, layout, world.screen === 'win');
}