// All drawing for Canting & Cloth: indigo cloth, kawung motifs, gold wax.
// Canvas 1280x720 logical units; main.js scales to the window.
import { W, H, PAL, RARITY, CARD_TYPE, NODE, STATUS } from "./config.js";
import { cardDef, cardCost, cardName, describeCard, RELICS, POTIONS } from "./cards.js";
import { intentDamage } from "./combat.js";
import { reachableNodes } from "./map.js";

export const LAYOUT = {
  endTurn: { x: 1092, y: 548, w: 168, h: 64 },
  drawPile: { x: 36, y: 560, w: 86, h: 118 },
  discardPile: { x: 1158, y: 384, w: 86, h: 118 },
  energyOrb: { x: 196, y: 600, r: 44 },
  player: { x: 262, y: 452 },
  deckBtn: { x: 1052, y: 10, w: 104, h: 40 },
  helpBtn: { x: 1166, y: 10, w: 104, h: 40 },
};

export function handCardRect(i, n, hover) {
  const cw = 150, ch = 210;
  const spread = Math.min(134, 820 / Math.max(1, n));
  const totalW = spread * (n - 1);
  const cx = W / 2 + 40 - totalW / 2 + i * spread;
  const lift = hover ? 46 : 0;
  const arc = Math.abs(i - (n - 1) / 2) * 7;
  return { x: cx - cw / 2, y: H - ch + 18 + arc - lift, w: cw, h: ch, cx, rot: (i - (n - 1) / 2) * 0.035 };
}

export function enemyRect(i, n, enemy) {
  const big = enemy && (enemy.def.boss ? 1.38 : enemy.def.elite ? 1.24 : 1);
  const spread = n === 1 ? 0 : n === 2 ? 250 : 215;
  const cx = 880 + (i - (n - 1) / 2) * spread;
  return { cx, baseY: 478, w: 190 * big, h: 240 * big, big };
}

export function mapNodePos(floor, idx, count) {
  const x = 190 + (idx + 0.5) * (900 / count);
  const y = 656 - floor * 57;
  return { x, y };
}

// ---------- primitives ----------
export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.font = `${weight || 600} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align || "left";
  ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}

function wrapText(ctx, str, x, y, maxW, lineH, size, color) {
  ctx.font = `500 ${size}px Georgia, serif`;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const words = str.split(" ");
  let line = "", ly = y;
  for (const word of words) {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, ly);
      ly += lineH;
      line = word;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, ly);
  return ly;
}

// kawung motif: four overlapping petal circles, the cloth's signature pattern
export function kawung(ctx, x, y, r, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + Math.PI / 4;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.62, r * 0.42, a, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x, y, r * 0.16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawBackground(ctx, t, dim) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#101a42");
  g.addColorStop(0.55, PAL.cloth);
  g.addColorStop(1, PAL.ink);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // hanging cloth panels with kawung rows
  for (let row = 0; row < 4; row++)
    for (let col = 0; col < 9; col++)
      kawung(ctx, 80 + col * 145 + (row % 2) * 70, 66 + row * 128, 44, PAL.sky, 0.10);
  // moon + glow
  const mg = ctx.createRadialGradient(1120, 96, 8, 1120, 96, 190);
  mg.addColorStop(0, "rgba(255,217,122,0.5)");
  mg.addColorStop(1, "rgba(255,217,122,0)");
  ctx.fillStyle = mg;
  ctx.fillRect(900, 0, 380, 300);
  ctx.fillStyle = PAL.goldHi;
  ctx.beginPath(); ctx.arc(1120, 96, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#101a42";
  ctx.beginPath(); ctx.arc(1136, 86, 30, 0, Math.PI * 2); ctx.fill();
  // dye-vat floor
  const fg = ctx.createLinearGradient(0, 470, 0, H);
  fg.addColorStop(0, "rgba(46,74,158,0.0)");
  fg.addColorStop(1, "rgba(8,10,28,0.85)");
  ctx.fillStyle = fg;
  ctx.fillRect(0, 470, W, H - 470);
  ctx.strokeStyle = "rgba(232,182,76,0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 486); ctx.lineTo(W, 486); ctx.stroke();
  // drifting wax motes
  ctx.fillStyle = "rgba(255,217,122,0.5)";
  for (let i = 0; i < 26; i++) {
    const x = (i * 173 + t * 12 * (1 + (i % 3) * 0.4)) % W;
    const y = 90 + ((i * 97 + Math.sin(t * 0.7 + i) * 16) % 380);
    ctx.beginPath(); ctx.arc(x, y, 1.8, 0, Math.PI * 2); ctx.fill();
  }
  if (dim) { ctx.fillStyle = "rgba(5,7,20,0.55)"; ctx.fillRect(0, 0, W, H); }
}

// ---------- icons ----------
export function drawIcon(ctx, name, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, s * 0.11);
  ctx.lineCap = "round";
  const u = s / 2;
  if (name === "sword") {
    ctx.beginPath(); ctx.moveTo(-u * 0.7, u * 0.7); ctx.lineTo(u * 0.75, -u * 0.75); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-u * 0.25, u * 0.15); ctx.lineTo(u * 0.15, u * 0.55); ctx.stroke();
  } else if (name === "shield") {
    ctx.beginPath();
    ctx.moveTo(0, -u); ctx.lineTo(u * 0.85, -u * 0.55); ctx.lineTo(u * 0.85, u * 0.2);
    ctx.quadraticCurveTo(u * 0.85, u * 0.8, 0, u);
    ctx.quadraticCurveTo(-u * 0.85, u * 0.8, -u * 0.85, u * 0.2);
    ctx.lineTo(-u * 0.85, -u * 0.55); ctx.closePath(); ctx.stroke();
  } else if (name === "coin") {
    ctx.beginPath(); ctx.arc(0, 0, u * 0.85, 0, Math.PI * 2); ctx.stroke();
    text(ctx, "g", 0, 1, s * 0.72, color, "center", 700);
  } else if (name === "moon") {
    ctx.beginPath(); ctx.arc(0, 0, u * 0.85, Math.PI * 0.35, Math.PI * 1.65); ctx.stroke();
    ctx.beginPath(); ctx.arc(u * 0.45, 0, u * 0.68, Math.PI * 1.5, Math.PI * 0.5, true); ctx.stroke();
  } else if (name === "scroll") {
    rr(ctx, -u * 0.7, -u * 0.9, u * 1.4, u * 1.8, 4); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-u * 0.4, -u * 0.4); ctx.lineTo(u * 0.4, -u * 0.4);
    ctx.moveTo(-u * 0.4, 0); ctx.lineTo(u * 0.4, 0);
    ctx.moveTo(-u * 0.4, u * 0.4); ctx.lineTo(u * 0.15, u * 0.4); ctx.stroke();
  } else if (name === "crown") {
    ctx.beginPath();
    ctx.moveTo(-u, u * 0.7); ctx.lineTo(-u, -u * 0.4); ctx.lineTo(-u * 0.4, u * 0.05);
    ctx.lineTo(0, -u * 0.85); ctx.lineTo(u * 0.4, u * 0.05); ctx.lineTo(u, -u * 0.4);
    ctx.lineTo(u, u * 0.7); ctx.closePath(); ctx.fill();
  } else if (name === "horns") {
    ctx.beginPath();
    ctx.moveTo(-u * 0.2, u * 0.6); ctx.quadraticCurveTo(-u * 1.05, u * 0.2, -u * 0.95, -u * 0.9);
    ctx.moveTo(u * 0.2, u * 0.6); ctx.quadraticCurveTo(u * 1.05, u * 0.2, u * 0.95, -u * 0.9);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(0, u * 0.35, u * 0.42, 0, Math.PI * 2); ctx.fill();
  } else if (name === "flask") {
    ctx.beginPath();
    ctx.moveTo(-u * 0.3, -u); ctx.lineTo(u * 0.3, -u); ctx.lineTo(u * 0.3, -u * 0.25);
    ctx.lineTo(u * 0.8, u * 0.75); ctx.quadraticCurveTo(u * 0.85, u, u * 0.55, u);
    ctx.lineTo(-u * 0.55, u); ctx.quadraticCurveTo(-u * 0.85, u, -u * 0.8, u * 0.75);
    ctx.lineTo(-u * 0.3, -u * 0.25); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-u * 0.55, u * 0.35); ctx.lineTo(u * 0.55, u * 0.35); ctx.stroke();
  } else if (name === "heart") {
    ctx.beginPath();
    ctx.moveTo(0, u * 0.85);
    ctx.bezierCurveTo(-u * 1.15, u * 0.05, -u * 0.62, -u * 0.95, 0, -u * 0.35);
    ctx.bezierCurveTo(u * 0.62, -u * 0.95, u * 1.15, u * 0.05, 0, u * 0.85);
    ctx.fill();
  } else if (name === "eye") {
    ctx.beginPath(); ctx.ellipse(0, 0, u, u * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, u * 0.32, 0, Math.PI * 2); ctx.fill();
  } else if (name === "up") {
    ctx.beginPath(); ctx.moveTo(0, -u); ctx.lineTo(u * 0.7, u * 0.5); ctx.lineTo(-u * 0.7, u * 0.5); ctx.closePath(); ctx.fill();
  } else if (name === "down") {
    ctx.beginPath(); ctx.moveTo(0, u); ctx.lineTo(u * 0.7, -u * 0.5); ctx.lineTo(-u * 0.7, -u * 0.5); ctx.closePath(); ctx.fill();
  } else if (name === "skull") {
    ctx.beginPath(); ctx.arc(0, -u * 0.15, u * 0.8, Math.PI, 0); ctx.lineTo(u * 0.55, u * 0.8);
    ctx.lineTo(-u * 0.55, u * 0.8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = PAL.ink;
    ctx.beginPath(); ctx.arc(-u * 0.32, -u * 0.1, u * 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(u * 0.32, -u * 0.1, u * 0.2, 0, Math.PI * 2); ctx.fill();
  } else { // generic motif dot
    kawung(ctx, 0, 0, u, color, 1);
  }
  ctx.restore();
}

// card art: a small motif scene per art key, drawn in the card window
function drawCardArt(ctx, art, x, y, w, h) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, "#24357c");
  g.addColorStop(1, "#101a42");
  ctx.fillStyle = g;
  rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.save();
  rr(ctx, x, y, w, h, 8); ctx.clip();
  const cx = x + w / 2, cy = y + h / 2;
  kawung(ctx, cx - w * 0.32, cy + h * 0.3, 26, PAL.sky, 0.35);
  kawung(ctx, cx + w * 0.34, cy - h * 0.32, 20, PAL.gold, 0.3);
  ctx.strokeStyle = PAL.goldHi;
  ctx.fillStyle = PAL.goldHi;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  const flame = (fx, fy, s, col) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(fx, fy - s);
    ctx.quadraticCurveTo(fx + s * 0.7, fy, fx, fy + s * 0.7);
    ctx.quadraticCurveTo(fx - s * 0.7, fy, fx, fy - s);
    ctx.fill();
  };
  switch (art) {
    case "canting": case "goldcanting": {
      ctx.beginPath(); ctx.moveTo(cx - 26, cy + 22); ctx.lineTo(cx + 14, cy - 18); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + 20, cy - 24, 11, 0, Math.PI * 2); ctx.stroke();
      flame(cx + 20, cy - 24, 8, PAL.madderHi);
      ctx.beginPath(); ctx.moveTo(cx - 26, cy + 22); ctx.quadraticCurveTo(cx - 6, cy + 34, cx + 18, cy + 26); ctx.stroke();
      break;
    }
    case "wax": case "hotwax": case "resist": case "wrap": {
      drawIcon(ctx, "shield", cx, cy, 52, PAL.goldHi);
      flame(cx, cy - 2, 13, PAL.madderHi);
      break;
    }
    case "bolt": case "splash": case "dip": case "rinse": case "vat": case "dawn": {
      ctx.fillStyle = PAL.indigo;
      ctx.beginPath(); ctx.ellipse(cx, cy + 16, 34, 15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = PAL.sky;
      ctx.beginPath(); ctx.ellipse(cx, cy + 13, 34, 13, 0, Math.PI, Math.PI * 2); ctx.stroke();
      for (let i = -1; i <= 1; i++) {
        ctx.fillStyle = i === 0 ? PAL.goldHi : PAL.sky;
        ctx.beginPath(); ctx.arc(cx + i * 18, cy - 14 - Math.abs(i) * -6, 5, 0, Math.PI * 2); ctx.fill();
      }
      if (art === "dawn") { ctx.fillStyle = PAL.goldHi; ctx.beginPath(); ctx.arc(cx, cy - 20, 12, Math.PI, 0); ctx.fill(); }
      break;
    }
    case "parang": {
      ctx.beginPath();
      ctx.moveTo(cx - 30, cy + 26);
      ctx.quadraticCurveTo(cx + 6, cy + 6, cx + 30, cy - 28);
      ctx.quadraticCurveTo(cx + 12, cy + 14, cx - 14, cy + 30);
      ctx.closePath(); ctx.fillStyle = PAL.cream; ctx.fill();
      flame(cx + 24, cy - 20, 10, PAL.madderHi);
      break;
    }
    case "needles": case "thread": case "loom": case "master": case "endless": {
      for (let i = 0; i < 4; i++) {
        ctx.strokeStyle = i % 2 ? PAL.gold : PAL.sky;
        ctx.beginPath();
        ctx.moveTo(cx - 34, cy - 24 + i * 15);
        ctx.bezierCurveTo(cx - 10, cy - 38 + i * 15, cx + 12, cy - 8 + i * 15, cx + 34, cy - 24 + i * 15);
        ctx.stroke();
      }
      break;
    }
    case "stain": case "venom": {
      ctx.fillStyle = art === "venom" ? PAL.leaf : PAL.madder;
      ctx.beginPath(); ctx.ellipse(cx, cy + 8, 26, 20, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx - 24, cy - 14, 8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 26, cy - 6, 6, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case "steam": case "cloud": case "mega": {
      ctx.fillStyle = "rgba(223,232,255,0.9)";
      for (const [ox, oy, r] of [[-22, 8, 17], [0, -6, 23], [24, 8, 16]]) {
        ctx.beginPath(); ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = PAL.indigo;
      ctx.beginPath(); ctx.ellipse(cx, cy + 18, 38, 9, 0, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case "kawung": case "ceplok": case "pattern": case "stars": {
      kawung(ctx, cx, cy, 34, PAL.goldHi, 1);
      kawung(ctx, cx, cy, 18, PAL.sky, 1);
      break;
    }
    case "mordant": {
      ctx.fillStyle = "#5a4632";
      rr(ctx, cx - 24, cy - 22, 48, 46, 8); ctx.fill();
      ctx.strokeStyle = PAL.gold; rr(ctx, cx - 24, cy - 22, 48, 46, 8); ctx.stroke();
      drawIcon(ctx, "up", cx, cy, 26, PAL.goldHi);
      break;
    }
    default:
      kawung(ctx, cx, cy, 30, PAL.goldHi, 0.95);
  }
  ctx.restore();
  ctx.strokeStyle = "rgba(232,182,76,0.6)";
  ctx.lineWidth = 1.5;
  rr(ctx, x, y, w, h, 8); ctx.stroke();
}

export function drawCard(ctx, inst, x, y, w, h, opts) {
  const o = opts || {};
  const def = cardDef(inst);
  const type = CARD_TYPE[def.type];
  const rarity = RARITY[def.rarity];
  ctx.save();
  if (o.rot) { ctx.translate(x + w / 2, y + h / 2); ctx.rotate(o.rot); ctx.translate(-w / 2, -h / 2); x = 0; y = 0; }
  ctx.shadowColor = PAL.shadow;
  ctx.shadowBlur = o.hover ? 26 : 12;
  ctx.shadowOffsetY = o.hover ? 14 : 6;
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, o.dim ? "#232c52" : "#2a3a7d");
  g.addColorStop(1, o.dim ? "#141b3a" : "#18245c");
  ctx.fillStyle = g;
  rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = o.selected ? PAL.goldHi : rarity.color;
  ctx.lineWidth = o.selected ? 4 : 2.4;
  rr(ctx, x, y, w, h, 14); ctx.stroke();
  ctx.strokeStyle = "rgba(246,236,215,0.35)";
  ctx.lineWidth = 1;
  rr(ctx, x + 5, y + 5, w - 10, h - 10, 10); ctx.stroke();
  const s = w / 150;
  drawCardArt(ctx, def.art, x + 12 * s, y + 40 * s, w - 24 * s, 74 * s);
  // name banner
  ctx.fillStyle = "rgba(11,16,38,0.85)";
  rr(ctx, x + 8 * s, y + 7 * s, w - 16 * s, 29 * s, 8); ctx.fill();
  text(ctx, cardName(inst), x + w / 2 + 13 * s, y + 22 * s, Math.min(15 * s, 15.5), PAL.cream, "center", 700);
  // cost orb
  const cost = cardCost(inst);
  const affordable = o.affordable !== false;
  ctx.beginPath(); ctx.arc(x + 19 * s, y + 19 * s, 16 * s, 0, Math.PI * 2);
  ctx.fillStyle = affordable ? PAL.gold : "#6b5a33";
  ctx.fill();
  ctx.strokeStyle = PAL.cream; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, String(cost), x + 19 * s, y + 20 * s, 19 * s, PAL.ink, "center", 800);
  // type ribbon
  ctx.fillStyle = type.color;
  rr(ctx, x + w / 2 - 34 * s, y + 112 * s, 68 * s, 19 * s, 9); ctx.fill();
  text(ctx, type.name.toUpperCase(), x + w / 2, y + 122 * s, 11 * s, "#fff", "center", 700);
  // rules text
  wrapText(ctx, describeCard(inst), x + w / 2, y + 148 * s, w - 22 * s, 16 * s, 13.5 * s, o.dim ? "#8fa3cc" : PAL.pale);
  // rarity gem
  ctx.fillStyle = rarity.color;
  ctx.save();
  ctx.translate(x + w / 2, y + h - 11 * s);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-4.5 * s, -4.5 * s, 9 * s, 9 * s);
  ctx.restore();
  ctx.restore();
}

// ---------- creatures ----------
export function drawCreature(ctx, enemy, cx, baseY, big, t) {
  const { art, hue } = enemy.def;
  const bob = Math.sin(t * 2 + cx * 0.01) * 5;
  const s = big;
  const cy = baseY - 105 * s + bob;
  ctx.save();
  // shadow
  ctx.fillStyle = "rgba(4,6,18,0.5)";
  ctx.beginPath(); ctx.ellipse(cx, baseY + 8, 74 * s, 15 * s, 0, 0, Math.PI * 2); ctx.fill();
  if (enemy.flash > 0) ctx.translate((Math.random() - 0.5) * 7 * enemy.flash, 0);
  const body = enemy.flash > 0.4 ? "#ffffff" : hue;
  const dark = PAL.ink;
  ctx.fillStyle = body;
  ctx.strokeStyle = body;
  ctx.lineCap = "round";
  const eye = (ex, ey, r) => {
    ctx.fillStyle = PAL.goldHi;
    ctx.beginPath(); ctx.arc(ex, ey, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.arc(ex, ey, r * 0.45, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = body;
  };
  if (art === "imp" || art === "wraith" || art === "revenant") {
    ctx.beginPath();
    ctx.moveTo(cx - 52 * s, baseY);
    ctx.quadraticCurveTo(cx - 60 * s, cy - 30 * s, cx, cy - 78 * s);
    ctx.quadraticCurveTo(cx + 60 * s, cy - 30 * s, cx + 52 * s, baseY);
    for (let i = 0; i < 5; i++) ctx.lineTo(cx + 40 * s - i * 20 * s, baseY - (i % 2 ? 16 : 2) * s);
    ctx.closePath(); ctx.fill();
    // horns
    ctx.lineWidth = 8 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 30 * s, cy - 62 * s); ctx.quadraticCurveTo(cx - 58 * s, cy - 88 * s, cx - 52 * s, cy - 112 * s);
    ctx.moveTo(cx + 30 * s, cy - 62 * s); ctx.quadraticCurveTo(cx + 58 * s, cy - 88 * s, cx + 52 * s, cy - 112 * s);
    ctx.stroke();
    eye(cx - 19 * s, cy - 34 * s, 8 * s); eye(cx + 19 * s, cy - 34 * s, 8 * s);
    ctx.strokeStyle = dark; ctx.lineWidth = 4 * s;
    ctx.beginPath(); ctx.arc(cx, cy - 6 * s, 15 * s, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  } else if (art === "moth") {
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(cx, cy - 20 * s);
      ctx.rotate(dir * (0.5 + Math.sin(t * 7) * 0.13));
      ctx.beginPath(); ctx.ellipse(dir * 58 * s, -16 * s, 58 * s, 30 * s, dir * -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(dir * 44 * s, 26 * s, 42 * s, 22 * s, dir * 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PAL.ink;
      ctx.beginPath(); ctx.arc(dir * 66 * s, -24 * s, 11 * s, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = body;
    }
    ctx.beginPath(); ctx.ellipse(cx, cy, 24 * s, 52 * s, 0, 0, Math.PI * 2); ctx.fill();
    eye(cx - 11 * s, cy - 38 * s, 7 * s); eye(cx + 11 * s, cy - 38 * s, 7 * s);
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 8 * s, cy - 52 * s); ctx.quadraticCurveTo(cx - 34 * s, cy - 86 * s, cx - 48 * s, cy - 80 * s);
    ctx.moveTo(cx + 8 * s, cy - 52 * s); ctx.quadraticCurveTo(cx + 34 * s, cy - 86 * s, cx + 48 * s, cy - 80 * s);
    ctx.stroke();
  } else if (art === "spider") {
    ctx.lineWidth = 9 * s;
    for (const dir of [-1, 1]) for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * 26 * s, cy + (i * 16 - 20) * s);
      ctx.quadraticCurveTo(cx + dir * 84 * s, cy + (i * 22 - 52) * s, cx + dir * 92 * s, baseY - 4);
      ctx.stroke();
    }
    ctx.beginPath(); ctx.ellipse(cx, cy + 6 * s, 56 * s, 48 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy - 44 * s, 30 * s, 0, Math.PI * 2); ctx.fill();
    kawung(ctx, cx, cy + 12 * s, 30 * s, PAL.cream, 0.8);
    eye(cx - 13 * s, cy - 50 * s, 7 * s); eye(cx + 13 * s, cy - 50 * s, 7 * s);
    eye(cx - 24 * s, cy - 36 * s, 4.5 * s); eye(cx + 24 * s, cy - 36 * s, 4.5 * s);
  } else if (art === "golem" || art === "colossus") {
    rr(ctx, cx - 58 * s, cy - 56 * s, 116 * s, 128 * s, 18 * s); ctx.fill();
    rr(ctx, cx - 34 * s, cy - 104 * s, 68 * s, 56 * s, 12 * s); ctx.fill();
    ctx.lineWidth = 20 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 58 * s, cy - 30 * s); ctx.lineTo(cx - 88 * s, cy + 52 * s);
    ctx.moveTo(cx + 58 * s, cy - 30 * s); ctx.lineTo(cx + 88 * s, cy + 52 * s);
    ctx.stroke();
    ctx.fillStyle = "rgba(11,16,38,0.35)";
    for (let i = 0; i < 3; i++) ctx.fillRect(cx - 58 * s, cy - 18 * s + i * 34 * s, 116 * s, 5 * s);
    ctx.fillStyle = body;
    kawung(ctx, cx, cy + 22 * s, 34 * s, PAL.goldHi, 0.9);
    eye(cx - 16 * s, cy - 78 * s, 7 * s); eye(cx + 16 * s, cy - 78 * s, 7 * s);
    if (art === "colossus") {
      ctx.strokeStyle = PAL.leaf; ctx.lineWidth = 7 * s;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(cx, cy - 104 * s);
        ctx.quadraticCurveTo(cx + i * 30 * s, cy - 150 * s, cx + i * 46 * s, cy - 128 * s);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = PAL.madderHi;
      ctx.beginPath(); ctx.arc(cx, cy - 112 * s, 12 * s + Math.sin(t * 6) * 2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (art === "serpent") {
    ctx.lineWidth = 30 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 66 * s, baseY - 6);
    ctx.bezierCurveTo(cx - 70 * s, cy + 30 * s, cx + 56 * s, cy + 44 * s, cx + 30 * s, cy - 30 * s);
    ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx + 30 * s, cy - 46 * s, 30 * s, 24 * s, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PAL.madderHi;
    ctx.beginPath();
    ctx.moveTo(cx + 54 * s, cy - 40 * s); ctx.lineTo(cx + 82 * s, cy - 34 * s); ctx.lineTo(cx + 56 * s, cy - 30 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = body;
    eye(cx + 22 * s, cy - 56 * s, 6.5 * s);
    ctx.strokeStyle = PAL.cream; ctx.lineWidth = 3.5 * s;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.arc(cx - 44 * s + i * 26 * s, cy + 40 * s - i * 6 * s, 13 * s, Math.PI * 1.05, Math.PI * 1.75); ctx.stroke();
    }
  } else if (art === "mask" || art === "warlord") {
    // robed figure with a carved mask
    ctx.beginPath();
    ctx.moveTo(cx - 54 * s, baseY);
    ctx.quadraticCurveTo(cx - 44 * s, cy - 40 * s, cx, cy - 52 * s);
    ctx.quadraticCurveTo(cx + 44 * s, cy - 40 * s, cx + 54 * s, baseY);
    ctx.closePath(); ctx.fill();
    kawung(ctx, cx, cy + 30 * s, 32 * s, PAL.cream, 0.55);
    ctx.fillStyle = PAL.cream;
    ctx.beginPath(); ctx.ellipse(cx, cy - 74 * s, 30 * s, 38 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PAL.madder;
    ctx.beginPath(); ctx.ellipse(cx, cy - 96 * s, 31 * s, 15 * s, 0, Math.PI, Math.PI * 2); ctx.fill();
    eye(cx - 13 * s, cy - 78 * s, 6 * s); eye(cx + 13 * s, cy - 78 * s, 6 * s);
    ctx.strokeStyle = PAL.madder; ctx.lineWidth = 4 * s;
    ctx.beginPath(); ctx.arc(cx, cy - 52 * s, 12 * s, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
    if (art === "warlord") {
      ctx.strokeStyle = PAL.cream; ctx.lineWidth = 9 * s;
      ctx.beginPath();
      ctx.moveTo(cx + 46 * s, cy + 30 * s);
      ctx.quadraticCurveTo(cx + 96 * s, cy - 30 * s, cx + 84 * s, cy - 96 * s);
      ctx.stroke();
      ctx.strokeStyle = PAL.gold; ctx.lineWidth = 6 * s;
      ctx.beginPath(); ctx.moveTo(cx + 38 * s, cy + 44 * s); ctx.lineTo(cx + 54 * s, cy + 18 * s); ctx.stroke();
    }
  } else if (art === "ape") {
    ctx.beginPath(); ctx.ellipse(cx, cy + 8 * s, 58 * s, 62 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 22 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 50 * s, cy - 16 * s); ctx.quadraticCurveTo(cx - 92 * s, cy + 30 * s, cx - 80 * s, baseY - 6);
    ctx.moveTo(cx + 50 * s, cy - 16 * s); ctx.quadraticCurveTo(cx + 92 * s, cy + 30 * s, cx + 80 * s, baseY - 6);
    ctx.stroke();
    ctx.fillStyle = PAL.cream;
    ctx.beginPath(); ctx.ellipse(cx, cy - 44 * s, 32 * s, 30 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.arc(cx - 36 * s, cy - 58 * s, 13 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 36 * s, cy - 58 * s, 13 * s, 0, Math.PI * 2); ctx.fill();
    eye(cx - 13 * s, cy - 52 * s, 6.5 * s); eye(cx + 13 * s, cy - 52 * s, 6.5 * s);
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 4 * s;
    ctx.beginPath(); ctx.arc(cx, cy - 28 * s, 13 * s, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.strokeStyle = PAL.leaf; ctx.lineWidth = 5 * s;
    for (let i = 0; i < 6; i++) {
      const a = -0.4 - i * 0.42;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a + Math.PI) * 52 * s, cy + Math.sin(a) * 40 * s);
      ctx.lineTo(cx + Math.cos(a + Math.PI) * 72 * s, cy + Math.sin(a) * 58 * s - 14 * s);
      ctx.stroke();
    }
  } else if (art === "nila") {
    // the Mother of the Deep Vat: a towering indigo figure rising from her vat
    ctx.fillStyle = "#1a2650";
    ctx.beginPath(); ctx.ellipse(cx, baseY - 6, 108 * s, 30 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 4 * s;
    ctx.beginPath(); ctx.ellipse(cx, baseY - 10, 108 * s, 28 * s, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(cx - 62 * s, baseY - 14);
    ctx.quadraticCurveTo(cx - 52 * s, cy - 60 * s, cx, cy - 74 * s);
    ctx.quadraticCurveTo(cx + 52 * s, cy - 60 * s, cx + 62 * s, baseY - 14);
    ctx.closePath(); ctx.fill();
    // flowing cloth arms
    ctx.lineWidth = 17 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 44 * s, cy - 34 * s);
    ctx.quadraticCurveTo(cx - 104 * s, cy - 6 * s + Math.sin(t * 2.4) * 8, cx - 96 * s, cy + 52 * s);
    ctx.moveTo(cx + 44 * s, cy - 34 * s);
    ctx.quadraticCurveTo(cx + 104 * s, cy - 6 * s + Math.cos(t * 2.4) * 8, cx + 96 * s, cy + 52 * s);
    ctx.stroke();
    kawung(ctx, cx, cy + 6 * s, 40 * s, PAL.goldHi, 0.9);
    kawung(ctx, cx, cy + 62 * s, 26 * s, PAL.sky, 0.7);
    ctx.fillStyle = PAL.cream;
    ctx.beginPath(); ctx.ellipse(cx, cy - 98 * s, 27 * s, 34 * s, 0, 0, Math.PI * 2); ctx.fill();
    // crown of cantings
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 5 * s;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 15 * s, cy - 126 * s);
      ctx.lineTo(cx + i * 21 * s, cy - 158 * s + Math.abs(i) * 7 * s);
      ctx.stroke();
      ctx.fillStyle = PAL.madderHi;
      ctx.beginPath(); ctx.arc(cx + i * 21 * s, cy - 162 * s + Math.abs(i) * 7 * s, 5 * s, 0, Math.PI * 2); ctx.fill();
    }
    eye(cx - 11 * s, cy - 102 * s, 5.5 * s); eye(cx + 11 * s, cy - 102 * s, 5.5 * s);
    ctx.strokeStyle = PAL.madder; ctx.lineWidth = 3.5 * s;
    ctx.beginPath(); ctx.arc(cx, cy - 82 * s, 10 * s, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.ellipse(cx, cy, 52 * s, 66 * s, 0, 0, Math.PI * 2); ctx.fill();
    eye(cx - 17 * s, cy - 22 * s, 8 * s); eye(cx + 17 * s, cy - 22 * s, 8 * s);
  }
  ctx.restore();
}

export function drawPlayer(ctx, x, baseY, t, hurtFlash) {
  const bob = Math.sin(t * 2.2) * 4;
  const cy = baseY - 108 + bob;
  ctx.save();
  ctx.fillStyle = "rgba(4,6,18,0.5)";
  ctx.beginPath(); ctx.ellipse(x, baseY + 8, 66, 14, 0, 0, Math.PI * 2); ctx.fill();
  // indigo sarong robe with parang stripes
  const g = ctx.createLinearGradient(x, cy - 60, x, baseY);
  g.addColorStop(0, hurtFlash > 0.4 ? "#ffffff" : "#2e4a9e");
  g.addColorStop(1, "#16204a");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - 52, baseY);
  ctx.quadraticCurveTo(x - 42, cy - 34, x, cy - 46);
  ctx.quadraticCurveTo(x + 42, cy - 34, x + 52, baseY);
  ctx.closePath(); ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = "rgba(232,182,76,0.55)";
  ctx.lineWidth = 7;
  for (let i = -3; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x - 70 + i * 26, baseY + 6);
    ctx.quadraticCurveTo(x - 40 + i * 26, cy + 40, x - 6 + i * 26, cy - 30);
    ctx.stroke();
  }
  ctx.restore();
  // sash
  ctx.fillStyle = PAL.madder;
  ctx.fillRect(x - 34, cy + 6, 68, 13);
  // head + headcloth
  ctx.fillStyle = "#c98d5f";
  ctx.beginPath(); ctx.arc(x, cy - 66, 24, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PAL.gold;
  ctx.beginPath(); ctx.arc(x, cy - 76, 25, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 20, cy - 92, 13, 8, 0.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PAL.ink;
  ctx.beginPath(); ctx.arc(x + 9, cy - 66, 3.2, 0, Math.PI * 2); ctx.fill();
  // arm holding the canting, wax flame lit
  ctx.strokeStyle = "#c98d5f";
  ctx.lineWidth = 13;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x + 30, cy - 22); ctx.quadraticCurveTo(x + 62, cy - 6, x + 74, cy - 34); ctx.stroke();
  ctx.strokeStyle = PAL.cream; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x + 66, cy - 26); ctx.lineTo(x + 88, cy - 52); ctx.stroke();
  ctx.fillStyle = PAL.goldHi;
  ctx.beginPath(); ctx.arc(x + 90, cy - 56, 7 + Math.sin(t * 9) * 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PAL.madderHi;
  ctx.beginPath(); ctx.arc(x + 90, cy - 56, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ---------- HUD ----------
function hpBar(ctx, x, y, w, hp, maxHp, block) {
  ctx.fillStyle = "rgba(5,7,20,0.75)";
  rr(ctx, x - 2, y - 2, w + 4, 22, 8); ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, frac > 0.35 ? "#c94f4f" : "#ff7a6b");
  g.addColorStop(1, "#8e2f3a");
  ctx.fillStyle = g;
  if (frac > 0) { rr(ctx, x, y, Math.max(14, w * frac), 18, 6); ctx.fill(); }
  text(ctx, `${hp} / ${maxHp}`, x + w / 2, y + 10, 14.5, "#fff", "center", 700);
  if (block > 0) {
    ctx.fillStyle = PAL.indigo;
    ctx.beginPath(); ctx.arc(x - 4, y + 9, 16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PAL.sky; ctx.lineWidth = 2; ctx.stroke();
    drawIcon(ctx, "shield", x - 4, y + 9, 17, "#fff");
    text(ctx, String(block), x + 16, y + 10, 15, PAL.sky, "left", 800);
  }
}

function statusPips(ctx, status, cx, y) {
  const active = Object.entries(status).filter(([, v]) => v > 0);
  if (!active.length) return;
  const wEach = 62;
  let x = cx - (active.length * wEach) / 2;
  for (const [key, v] of active) {
    const def = STATUS[key];
    ctx.fillStyle = "rgba(5,7,20,0.8)";
    rr(ctx, x, y, wEach - 6, 22, 7); ctx.fill();
    ctx.strokeStyle = def.color; ctx.lineWidth = 1.4;
    rr(ctx, x, y, wEach - 6, 22, 7); ctx.stroke();
    text(ctx, `${def.short} ${v}`, x + (wEach - 6) / 2, y + 12, 12.5, def.color, "center", 700);
    x += wEach;
  }
}

export function drawTopBar(ctx, game) {
  const run = game.run;
  ctx.fillStyle = "rgba(8,11,30,0.88)";
  ctx.fillRect(0, 0, W, 60);
  ctx.strokeStyle = "rgba(232,182,76,0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 60); ctx.lineTo(W, 60); ctx.stroke();
  drawIcon(ctx, "heart", 34, 30, 26, PAL.madderHi);
  text(ctx, `${run.hp}/${run.maxHp}`, 56, 31, 21, "#fff", "left", 800);
  drawIcon(ctx, "coin", 168, 30, 26, PAL.gold);
  text(ctx, String(run.gold), 190, 31, 21, PAL.goldHi, "left", 800);
  text(ctx, `Floor ${Math.min(run.floor + 1, 9)}/9`, 268, 31, 18, PAL.pale, "left", 600);
  text(ctx, `Seed ${run.seed}`, 386, 31, 15, "#8fa3cc", "left", 500);
  // relics
  let rx = 560;
  for (const id of run.relics) {
    ctx.fillStyle = "rgba(46,74,158,0.55)";
    ctx.beginPath(); ctx.arc(rx, 30, 19, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 1.6; ctx.stroke();
    drawIcon(ctx, RELICS[id].icon === "heart" ? "heart" : RELICS[id].icon === "stars" ? "eye" : "scroll", rx, 30, 20, PAL.goldHi);
    rx += 46;
  }
  // potions
  let px = 880;
  for (let i = 0; i < 3; i++) {
    const id = run.potions[i];
    ctx.fillStyle = "rgba(11,16,38,0.8)";
    ctx.beginPath(); ctx.arc(px, 30, 19, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = id ? POTIONS[id].color : "rgba(143,163,204,0.4)";
    ctx.lineWidth = 1.6; ctx.stroke();
    if (id) drawIcon(ctx, "flask", px, 30, 22, POTIONS[id].color);
    px += 46;
  }
  // deck + help buttons
  for (const [rect, label] of [[LAYOUT.deckBtn, `Deck ${run.deck.length}`], [LAYOUT.helpBtn, "? Help"]]) {
    ctx.fillStyle = "rgba(46,74,158,0.6)";
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 10); ctx.fill();
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 1.6;
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 10); ctx.stroke();
    text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1, 16, PAL.cream, "center", 700);
  }
}

function bigButton(ctx, rect, label, sub, hover, color) {
  ctx.shadowColor = PAL.shadow; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
  const g = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  g.addColorStop(0, hover ? "#f0c35e" : color || PAL.gold);
  g.addColorStop(1, hover ? "#c98f2e" : "#a87a28");
  ctx.fillStyle = g;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 14); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = PAL.cream; ctx.lineWidth = 2;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 14); ctx.stroke();
  text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 - (sub ? 11 : 0) + 1, 22, PAL.ink, "center", 800);
  if (sub) text(ctx, sub, rect.x + rect.w / 2, rect.y + rect.h / 2 + 17, 13.5, "#4a380f", "center", 600);
}

// ---------- screens ----------
export function drawTitle(ctx, game, t) {
  drawBackground(ctx, t);
  kawung(ctx, 640, 238, 150, PAL.gold, 0.5);
  kawung(ctx, 640, 238, 104, PAL.sky, 0.45);
  text(ctx, "CANTING & CLOTH", 640, 196, 84, PAL.cream, "center", 800);
  text(ctx, "— THE INDIGO ASCENT —", 640, 258, 30, PAL.goldHi, "center", 700);
  wrapText(ctx, "A roguelike deckbuilder in a batik dye house at night. Draft your deck, read every enemy's intent, and climb the cloth map to face Nila, Mother of the Deep Vat.",
    640, 322, 780, 27, 19, PAL.pale);
  drawPlayer(ctx, 300, 560, t, 0);
  drawCreature(ctx, { def: { art: "nila", hue: "#2e4a9e", boss: true }, flash: 0 }, 980, 570, 1.05, t);
  bigButton(ctx, game.ui.startBtn, "Begin the Run", `seed ${game.run.seed} · click or Enter`, game.hoverBtn === "start");
  bigButton(ctx, game.ui.newSeedBtn, "New Seed", "", game.hoverBtn === "seed", "#7fa8e0");
  text(ctx, "Mouse: click cards, then a target · Keys 1-9 play · Space ends turn · D deck · H help · M mute",
    640, 686, 16.5, "#8fa3cc", "center", 500);
}

export function drawMap(ctx, game, t) {
  drawBackground(ctx, t);
  const run = game.run;
  text(ctx, "THE CLOTH MAP", 640, 92, 34, PAL.cream, "center", 800);
  text(ctx, "Choose your next room — every road ends at the Deep Vat.", 640, 124, 17, PAL.pale, "center", 500);
  const reach = new Set(reachableNodes(run.map, run.pos).map((r) => r.floor + ":" + r.idx));
  // edges
  for (let f = 0; f < run.map.length - 1; f++) {
    run.map[f].forEach((node, i) => {
      const a = mapNodePos(f, i, run.map[f].length);
      for (const j of node.next) {
        const b = mapNodePos(f + 1, j, run.map[f + 1].length);
        const live = reach.has((f + 1) + ":" + j) && (!run.pos || (run.pos.floor === f && run.pos.idx === i));
        ctx.strokeStyle = live ? "rgba(255,217,122,0.95)" : "rgba(127,168,224,0.35)";
        ctx.lineWidth = live ? 3.4 : 2;
        ctx.setLineDash(live ? [] : [5, 6]);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y - 20);
        ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2, b.x, b.y + 20);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    });
  }
  run.map.forEach((row, f) => {
    row.forEach((node, i) => {
      const p = mapNodePos(f, i, row.length);
      const isReach = reach.has(f + ":" + i);
      const isHere = run.pos && run.pos.floor === f && run.pos.idx === i;
      const def = NODE[node.type];
      const r = node.type === "boss" ? 34 : 25;
      if (isReach) {
        const pulse = 1 + Math.sin(t * 4) * 0.08;
        ctx.strokeStyle = "rgba(255,217,122,0.8)";
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(p.x, p.y, r * pulse + 7, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = node.done ? "#2a3358" : isReach ? def.color : "#232c52";
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = isHere ? "#fff" : PAL.gold;
      ctx.lineWidth = isHere ? 3.4 : 2;
      ctx.stroke();
      drawIcon(ctx, def.icon, p.x, p.y, r * 1.05, node.done ? "#66779f" : isReach ? PAL.ink : def.color);
      if (isReach || node.type === "boss")
        text(ctx, def.name, p.x, p.y + r + 16, 14.5, isReach ? PAL.goldHi : "#8fa3cc", "center", 700);
    });
  });
  // legend
  let lx = 1086;
  text(ctx, "ROOMS", lx + 70, 196, 16, PAL.goldHi, "center", 700);
  Object.values(NODE).forEach((def, i) => {
    const y = 232 + i * 44;
    ctx.fillStyle = "#232c52";
    ctx.beginPath(); ctx.arc(lx, y, 16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 1.6; ctx.stroke();
    drawIcon(ctx, def.icon, lx, y, 19, def.color);
    text(ctx, def.name, lx + 26, y + 1, 15.5, PAL.pale, "left", 600);
  });
  text(ctx, `Deck ${run.deck.length} cards · ${run.relics.length} relics`, 210, 150, 16, "#8fa3cc", "center", 500);
}

function intentBadge(ctx, game, enemy, cx, y) {
  const m = enemy.intent;
  if (!m) return;
  const c = game.combat;
  let icon = "sword", label = "", color = PAL.madderHi;
  if (m.kind === "attack") {
    const total = intentDamage(c, enemy);
    label = m.hits > 1 ? `${Math.round(total / m.hits)}×${m.hits}` : `${total}`;
  } else if (m.kind === "defend" || m.block) {
    icon = "shield"; label = `${m.block || ""}`; color = PAL.sky;
    if (m.str) { icon = "up"; label = `+${m.str} STR`; color = PAL.violet; }
  } else if (m.kind === "buff") {
    icon = "up"; label = `+${m.str} STR`; color = PAL.violet;
  } else {
    icon = "down"; color = PAL.leaf;
    label = [m.weak ? `Weak ${m.weak}` : "", m.vuln ? `Vuln ${m.vuln}` : "", m.poison ? `Psn ${m.poison}` : ""].filter(Boolean).join(" ");
  }
  ctx.font = "800 19px Georgia, serif";
  const w = Math.max(74, ctx.measureText(label).width + 52);
  ctx.fillStyle = "rgba(5,7,20,0.88)";
  rr(ctx, cx - w / 2, y - 19, w, 38, 12); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 2.2;
  rr(ctx, cx - w / 2, y - 19, w, 38, 12); ctx.stroke();
  drawIcon(ctx, icon, cx - w / 2 + 22, y, 24, color);
  text(ctx, label, cx + 13, y + 1, 19, "#fff", "center", 800);
  ctx.font = "600 13.5px Georgia, serif";
  const lw = ctx.measureText(m.label).width + 18;
  ctx.fillStyle = "rgba(5,7,20,0.72)";
  rr(ctx, cx - lw / 2, y - 44, lw, 20, 8); ctx.fill();
  text(ctx, m.label, cx, y - 33, 13.5, "#b9c8ea", "center", 600);
}

export function drawCombat(ctx, game, t) {
  drawBackground(ctx, t);
  const run = game.run, c = game.combat;
  const title = c.kind === "boss" ? "THE DEEP VAT" : c.kind === "elite" ? "ELITE WEAVER" : "DYE VAT BATTLE";
  text(ctx, `${title} · Turn ${c.turn}`, 640, 88, 21, PAL.goldHi, "center", 700);
  // player
  const p = LAYOUT.player;
  drawPlayer(ctx, p.x, p.y + 34, t, game.hurtFlash);
  text(ctx, "The Weaver", p.x, p.y - 196, 17, PAL.cream, "center", 700);
  hpBar(ctx, p.x - 82, p.y + 48, 164, run.hp, run.maxHp, c.playerBlock);
  statusPips(ctx, c.pstatus, p.x, p.y + 78);
  // enemies
  c.enemies.forEach((enemy, i) => {
    const r = enemyRect(i, c.enemies.length, enemy);
    if (enemy.dead) {
      ctx.globalAlpha = 0.35;
      drawCreature(ctx, enemy, r.cx, r.baseY, r.big * 0.92, t);
      ctx.globalAlpha = 1;
      text(ctx, "unraveled", r.cx, r.baseY - 60, 16, "#8fa3cc", "center", 600);
      return;
    }
    if (game.targeting && game.hoverEnemy === i) {
      ctx.strokeStyle = PAL.goldHi; ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.ellipse(r.cx, r.baseY - 105 * r.big, 92 * r.big, 118 * r.big, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    drawCreature(ctx, enemy, r.cx, r.baseY, r.big, t);
    text(ctx, enemy.def.name, r.cx, r.baseY - (enemy.def.boss ? 262 : 284) * r.big, enemy.def.boss ? 21 : 17.5, PAL.cream, "center", 700);
    intentBadge(ctx, game, enemy, r.cx, r.baseY - 222 * r.big);
    hpBar(ctx, r.cx - 82 * r.big, r.baseY + 16, 164 * r.big, enemy.hp, enemy.maxHp, enemy.block);
    statusPips(ctx, enemy.status, r.cx, r.baseY + 46);
  });
  // energy orb
  const orb = LAYOUT.energyOrb;
  const og = ctx.createRadialGradient(orb.x - 12, orb.y - 14, 6, orb.x, orb.y, orb.r);
  og.addColorStop(0, "#ffe9a8");
  og.addColorStop(1, "#c98f2e");
  ctx.fillStyle = og;
  ctx.beginPath(); ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PAL.cream; ctx.lineWidth = 2.6; ctx.stroke();
  text(ctx, `${c.energy}/${c.maxEnergy}`, orb.x, orb.y + 1, 27, PAL.ink, "center", 800);
  text(ctx, "ENERGY", orb.x, orb.y + orb.r + 15, 13, PAL.goldHi, "center", 700);
  // piles
  drawPile(ctx, LAYOUT.drawPile, c.draw.length, "DRAW", PAL.indigo);
  drawPile(ctx, LAYOUT.discardPile, c.discard.length, "DISCARD", "#4a3a63");
  text(ctx, `Exhaust ${c.exhaust.length}`, 1201, 540, 14, "#8fa3cc", "center", 600);
  // hand
  c.hand.forEach((card, i) => {
    if (game.flying && game.flying.handIdx === i) return;
    const hover = game.hoverCard === i || game.selectedCard === i;
    const rect = handCardRect(i, c.hand.length, hover);
    const affordable = cardCost(card) <= c.energy;
    drawCard(ctx, card, rect.x, rect.y, rect.w, rect.h, {
      rot: hover ? 0 : rect.rot, hover, dim: !affordable, affordable,
      selected: game.selectedCard === i,
    });
  });
  if (game.flying) {
    const f = game.flying;
    const e = 1 - Math.pow(1 - f.p, 2);
    const x = f.fromX + (f.toX - f.fromX) * e;
    const y = f.fromY + (f.toY - f.fromY) * e - Math.sin(e * Math.PI) * 90;
    drawCard(ctx, f.card, x - 75, y - 105, 150, 210, { rot: (1 - e) * 0.2 });
  }
  // end turn
  bigButton(ctx, LAYOUT.endTurn, "END TURN", "Space", game.hoverBtn === "end");
  if (game.targeting)
    text(ctx, "Choose a target — click an enemy (Esc to cancel)", 640, 512, 19, PAL.goldHi, "center", 700);
  if (game.message)
    text(ctx, game.message, 400, 118, 19, PAL.cream, "center", 700);
}

function drawPile(ctx, rect, count, label, color) {
  for (let i = 2; i >= 0; i--) {
    ctx.fillStyle = color;
    rr(ctx, rect.x + i * 3, rect.y - i * 3, rect.w, rect.h, 10); ctx.fill();
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 1.8;
    rr(ctx, rect.x + i * 3, rect.y - i * 3, rect.w, rect.h, 10); ctx.stroke();
  }
  kawung(ctx, rect.x + rect.w / 2 + 6, rect.y + rect.h / 2 - 8, 26, PAL.goldHi, 0.9);
  text(ctx, String(count), rect.x + rect.w / 2 + 6, rect.y + rect.h - 20, 21, "#fff", "center", 800);
  text(ctx, label, rect.x + rect.w / 2 + 6, rect.y + rect.h + 14, 12.5, "#8fa3cc", "center", 700);
}

export function drawReward(ctx, game, t) {
  drawBackground(ctx, t, true);
  const r = game.reward;
  text(ctx, r.boss ? "THE VAT IS STILL" : "VICTORY — CHOOSE A CARD", 640, 128, 40, PAL.cream, "center", 800);
  const gains = [`+${r.gold} gold`];
  if (r.relic) gains.push(`Relic: ${RELICS[r.relic].name}`);
  if (r.potion) gains.push(`Potion: ${POTIONS[r.potion].name}`);
  text(ctx, gains.join("   ·   "), 640, 172, 20, PAL.goldHi, "center", 700);
  if (r.relic) wrapText(ctx, RELICS[r.relic].desc, 640, 202, 700, 22, 16, PAL.pale);
  const n = r.cards.length;
  r.cards.forEach((card, i) => {
    const rect = game.ui.rewardCards[i];
    const hover = game.hoverCard === i;
    drawCard(ctx, card, rect.x, rect.y - (hover ? 16 : 0), rect.w, rect.h, { hover });
    text(ctx, RARITY[cardDef(card).rarity].name, rect.x + rect.w / 2, rect.y + rect.h + 20, 15, RARITY[cardDef(card).rarity].color, "center", 700);
  });
  void n;
  bigButton(ctx, game.ui.skipBtn, r.boss ? "Finish the Cloth" : "Skip Card", "", game.hoverBtn === "skip", "#7fa8e0");
}

export function drawShop(ctx, game, t) {
  drawBackground(ctx, t, true);
  text(ctx, "PIGMENT STALL", 640, 112, 40, PAL.cream, "center", 800);
  text(ctx, `You carry ${game.run.gold} gold. Click to buy.`, 640, 152, 19, PAL.goldHi, "center", 600);
  game.shop.cards.forEach((item, i) => {
    const rect = game.ui.shopCards[i];
    if (item.sold) {
      ctx.fillStyle = "rgba(11,16,38,0.7)";
      rr(ctx, rect.x, rect.y, rect.w, rect.h, 14); ctx.fill();
      text(ctx, "SOLD", rect.x + rect.w / 2, rect.y + rect.h / 2, 24, "#66779f", "center", 800);
      return;
    }
    const afford = game.run.gold >= item.price;
    drawCard(ctx, item.card, rect.x, rect.y - (game.hoverCard === i ? 12 : 0), rect.w, rect.h,
      { hover: game.hoverCard === i, dim: !afford });
    drawIcon(ctx, "coin", rect.x + rect.w / 2 - 34, rect.y + rect.h + 22, 22, PAL.gold);
    text(ctx, String(item.price), rect.x + rect.w / 2 - 16, rect.y + rect.h + 23, 20, afford ? PAL.goldHi : PAL.madderHi, "left", 800);
  });
  // relic + potion + remove rows
  const rows = [
    { key: "relic", label: game.shop.relic ? `Relic — ${RELICS[game.shop.relic.id].name}` : "Relic — sold out",
      desc: game.shop.relic ? RELICS[game.shop.relic.id].desc : "", price: game.shop.relic?.price, sold: !game.shop.relic },
    { key: "potion", label: game.shop.potion ? `Potion — ${POTIONS[game.shop.potion.id].name}` : "Potion — sold out",
      desc: game.shop.potion ? POTIONS[game.shop.potion.id].desc : "", price: game.shop.potion?.price, sold: !game.shop.potion },
    { key: "remove", label: "Unpick a Card (remove from deck)", desc: "Choose a card to remove forever.", price: game.shop.removePrice, sold: game.shop.removed },
  ];
  rows.forEach((row, i) => {
    const rect = game.ui.shopRows[i];
    ctx.fillStyle = game.hoverBtn === row.key ? "rgba(46,74,158,0.85)" : "rgba(22,32,74,0.9)";
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 12); ctx.fill();
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 1.6;
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 12); ctx.stroke();
    text(ctx, row.sold ? row.label + " ✓" : row.label, rect.x + 18, rect.y + 22, 18, PAL.cream, "left", 700);
    text(ctx, row.desc, rect.x + 18, rect.y + 46, 14.5, "#b9c8ea", "left", 500);
    if (!row.sold) {
      drawIcon(ctx, "coin", rect.x + rect.w - 74, rect.y + rect.h / 2, 24, PAL.gold);
      text(ctx, String(row.price), rect.x + rect.w - 56, rect.y + rect.h / 2 + 1, 21,
        game.run.gold >= row.price ? PAL.goldHi : PAL.madderHi, "left", 800);
    }
  });
  bigButton(ctx, game.ui.leaveBtn, "Leave Stall", "", game.hoverBtn === "leave", "#7fa8e0");
}

export function drawRest(ctx, game, t) {
  drawBackground(ctx, t, true);
  text(ctx, "THE DRYING RACK", 640, 130, 40, PAL.cream, "center", 800);
  text(ctx, "Cloth dries in the night air. Rest, or hone one card at the whetstone.", 640, 172, 19, PAL.pale, "center", 500);
  drawPlayer(ctx, 640, 470, t, 0);
  kawung(ctx, 470, 330, 54, PAL.sky, 0.4);
  kawung(ctx, 820, 300, 66, PAL.gold, 0.35);
  const heal = Math.floor(game.run.maxHp * 0.3);
  bigButton(ctx, game.ui.restBtn, `Rest — Heal ${heal}`, `${game.run.hp} → ${Math.min(game.run.maxHp, game.run.hp + heal)} HP`, game.hoverBtn === "rest");
  bigButton(ctx, game.ui.upgradeBtn, "Upgrade a Card", "choose one card to strengthen", game.hoverBtn === "upgrade", "#7fa8e0");
}

export function drawEvent(ctx, game, t) {
  drawBackground(ctx, t, true);
  const ev = game.event;
  text(ctx, ev.title.toUpperCase(), 640, 150, 38, PAL.cream, "center", 800);
  kawung(ctx, 640, 268, 74, PAL.violet, 0.55);
  wrapText(ctx, ev.body, 640, 392, 760, 28, 20, PAL.pale);
  ev.choices.forEach((choice, i) => {
    const rect = game.ui.eventBtns[i];
    bigButton(ctx, rect, choice.label, choice.sub, game.hoverBtn === "ev" + i, i === 0 ? PAL.gold : "#7fa8e0");
  });
}

export function drawEnd(ctx, game, t) {
  drawBackground(ctx, t, game.screen === "defeat");
  const run = game.run;
  if (game.screen === "victory") {
    kawung(ctx, 640, 250, 160, PAL.gold, 0.55);
    text(ctx, "THE CLOTH IS FINISHED", 640, 210, 56, PAL.cream, "center", 800);
    text(ctx, "Nila sinks beneath the indigo. Your pattern holds the dawn.", 640, 268, 21, PAL.goldHi, "center", 600);
    drawPlayer(ctx, 640, 520, t, 0);
  } else {
    text(ctx, "THE PATTERN UNRAVELS", 640, 210, 56, PAL.madderHi, "center", 800);
    text(ctx, `The dye house keeps your cloth. You reached floor ${run.floor + 1} of 9.`, 640, 268, 21, PAL.pale, "center", 600);
    drawCreature(ctx, { def: { art: "wraith", hue: "#7fd0e8" }, flash: 0 }, 640, 520, 1.2, t);
  }
  text(ctx, `Deck ${run.deck.length} cards · ${run.relics.length} relics · ${run.gold} gold · seed ${run.seed}`,
    640, 566, 18, "#b9c8ea", "center", 600);
  bigButton(ctx, game.ui.againBtn, "Weave Again", "new run, new seed", game.hoverBtn === "again");
}

// deck viewer / card picker overlay (also used for upgrade & remove)
export function drawDeckOverlay(ctx, game, t) {
  drawBackground(ctx, t, true);
  const mode = game.overlay;
  const title = mode === "upgrade" ? "CHOOSE A CARD TO UPGRADE"
    : mode === "remove" ? "CHOOSE A CARD TO UNPICK" : `YOUR DECK — ${game.run.deck.length} CARDS`;
  text(ctx, title, 640, 96, 32, PAL.cream, "center", 800);
  const cards = game.run.deck;
  const perRow = 8;
  const cw = 128, ch = 180;
  cards.forEach((card, i) => {
    const col = i % perRow, row = Math.floor(i / perRow);
    const x = 640 - (perRow * (cw + 12)) / 2 + col * (cw + 12);
    const y = 132 + row * (ch + 14);
    const hover = game.hoverCard === i;
    const disabled = mode === "upgrade" && card.up;
    drawCard(ctx, card, x, y - (hover && !disabled ? 10 : 0), cw, ch, { hover, dim: disabled });
  });
  bigButton(ctx, game.ui.closeBtn, mode === "deck" ? "Close (D)" : "Cancel", "", game.hoverBtn === "close", "#7fa8e0");
}

export function drawHelp(ctx, game, t) {
  drawBackground(ctx, t, true);
  text(ctx, "HOW TO WEAVE", 640, 104, 38, PAL.cream, "center", 800);
  const lines = [
    ["Goal", "Climb the cloth map (9 floors) and defeat Nila, Mother of the Deep Vat."],
    ["Combat", "Each turn: 3 Energy, draw 5 cards. Click a card, then click its target."],
    ["Intents", "The badge above each enemy shows exactly what it will do next. Plan around it."],
    ["Block", "Block absorbs damage, then fades at the start of your next turn."],
    ["Statuses", "Vulnerable +50% damage taken · Weak −25% dealt · Poison ticks each turn · Strength/Dexterity stack."],
    ["Deck", "Win battles to draft 1 of 3 cards. Elites drop relics. Rest to heal or upgrade."],
    ["Keys", "1–9 play card · Space end turn · D deck · H help · M mute · Esc cancel/close."],
  ];
  lines.forEach(([head, body], i) => {
    const y = 168 + i * 58;
    text(ctx, head, 300, y, 20, PAL.goldHi, "right", 800);
    text(ctx, body, 326, y, 18.5, PAL.pale, "left", 500);
  });
  bigButton(ctx, game.ui.closeBtn, "Close (H)", "", game.hoverBtn === "close", "#7fa8e0");
}

export function drawFx(ctx, game) {
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of game.floats) {
    ctx.globalAlpha = Math.min(1, f.life * 1.6);
    ctx.font = `800 ${f.size}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.lineWidth = 5;
    ctx.strokeStyle = "rgba(5,7,20,0.85)";
    ctx.strokeText(f.str, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.str, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

export function render(ctx, game, t) {
  ctx.save();
  if (game.shake > 0) ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  if (game.overlay === "deck" || game.overlay === "upgrade" || game.overlay === "remove") drawDeckOverlay(ctx, game, t);
  else if (game.overlay === "help") drawHelp(ctx, game, t);
  else if (game.screen === "title") drawTitle(ctx, game, t);
  else if (game.screen === "map") drawMap(ctx, game, t);
  else if (game.screen === "combat") drawCombat(ctx, game, t);
  else if (game.screen === "reward") drawReward(ctx, game, t);
  else if (game.screen === "shop") drawShop(ctx, game, t);
  else if (game.screen === "rest") drawRest(ctx, game, t);
  else if (game.screen === "event") drawEvent(ctx, game, t);
  else drawEnd(ctx, game, t);
  if (game.screen !== "title") drawTopBar(ctx, game);
  drawFx(ctx, game);
  ctx.restore();
}
