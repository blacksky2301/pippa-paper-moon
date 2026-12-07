// Pippa and the Paper Moon — everything drawn: paper-cut painted scenes,
// the walking keeper, the cat, the market, the rooftop, verb bar,
// inventory strip, dialogue panel, cover and ending. Canvas 2D only,
// every shape authored here, seeded so screenshots are deterministic.

import { CONFIG, ITEMS, OBJECTIVES, SCENES, VERBS } from './data.js';
import { dawnBonus, score } from './sim.js';

const W = CONFIG.width;
const H = CONFIG.height;
const TOP = CONFIG.topBar;
const STRIP = CONFIG.stripTop;

const INK = '#10142e';
const CREAM = '#f6ead2';
const AMBER = '#ffb84d';
const RED = '#e0453a';
const TEAL = '#1d5c63';

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function glow(ctx, x, y, radius, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  ctx.restore();
}

// ---------- shared layout (input hit-testing uses the same rects) ----------

export function verbRects() {
  return VERBS.map((v, i) => ({ id: v.id, label: v.label, x: 18 + i * 118, y: STRIP + 22, w: 108, h: 52 }));
}

export function slotRects() {
  const slots = [];
  for (let i = 0; i < 8; i++) slots.push({ index: i, x: 632 + i * 79, y: STRIP + 22, w: 70, h: 64 });
  return slots;
}

export const hintRect = { x: 1052, y: 8, w: 104, h: 32 };
export const muteRect = { x: 1166, y: 8, w: 96, h: 32 };
export const playRect = { x: 470, y: 488, w: 340, h: 64 };
export const againRect = { x: 470, y: 458, w: 340, h: 60 };

// ---------- sky and town layers ----------

function paintSky(ctx, dawn, moonUp) {
  const g = ctx.createLinearGradient(0, TOP, 0, STRIP);
  if (dawn > 0.6) {
    g.addColorStop(0, '#3a4470'); g.addColorStop(0.55, '#8a6a7d'); g.addColorStop(1, '#e8a06a');
  } else {
    g.addColorStop(0, '#232a5e'); g.addColorStop(0.5, '#3d3a72'); g.addColorStop(0.82, '#7a5a7d'); g.addColorStop(1, '#c97e5a');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, TOP, W, STRIP - TOP);
  // stars, seeded, fading as dawn comes
  const rand = rng(CONFIG.seed);
  ctx.fillStyle = CREAM;
  for (let i = 0; i < 170; i++) {
    const x = rand() * W;
    const y = TOP + rand() * 330;
    const r = rand() * 1.7 + 0.4;
    ctx.globalAlpha = (0.25 + rand() * 0.75) * (1 - dawn * 0.85);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (moonUp) drawPaperMoon(ctx, 1052, 150, 74, 0.06);
}

export function drawPaperMoon(ctx, x, y, r, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  glow(ctx, 0, 0, r * 2.6, 'rgba(255,214,140,0.55)', 0.8);
  ctx.fillStyle = '#f9e7bd';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  // paper folds and craters, drawn as crease lines
  ctx.strokeStyle = 'rgba(180,140,80,0.55)';
  ctx.lineWidth = 2;
  for (const a of [0.4, 1.7, 2.9, 4.4, 5.5]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(220,180,110,0.5)';
  for (const [cx, cy, cr] of [[-0.35, -0.2, 0.16], [0.3, 0.25, 0.2], [0.05, -0.45, 0.12], [-0.15, 0.45, 0.13]]) {
    ctx.beginPath(); ctx.arc(cx * r, cy * r, cr * r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#d9b878';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

function rooftops(ctx, baseY, color, seed, litWindows) {
  const rand = rng(seed);
  ctx.fillStyle = color;
  let x = -30;
  while (x < W + 40) {
    const w = 90 + rand() * 130;
    const h = 70 + rand() * 130;
    ctx.fillRect(x, baseY - h, w, h);
    // pitched paper roof
    ctx.beginPath();
    ctx.moveTo(x - 8, baseY - h);
    ctx.lineTo(x + w / 2, baseY - h - 34 - rand() * 26);
    ctx.lineTo(x + w + 8, baseY - h);
    ctx.closePath(); ctx.fill();
    if (litWindows) {
      for (let i = 0; i < 5; i++) {
        if (rand() > 0.45) continue;
        ctx.fillStyle = 'rgba(255,184,77,0.9)';
        ctx.fillRect(x + 12 + rand() * (w - 30), baseY - h + 16 + rand() * (h - 40), 11, 15);
        ctx.fillStyle = color;
      }
    }
    x += w + 6 + rand() * 26;
  }
}

function lanternString(ctx, x1, y1, x2, y2, sag, count, t, lit) {
  ctx.strokeStyle = 'rgba(16,20,46,0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag, x2, y2);
  ctx.stroke();
  const colors = ['#ffb84d', '#e0453a', '#f6ead2', '#57b8a2', '#ffb84d'];
  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) / count;
    const x = (1 - u) * (1 - u) * x1 + 2 * (1 - u) * u * ((x1 + x2) / 2) + u * u * x2;
    const y = (1 - u) * (1 - u) * y1 + 2 * (1 - u) * u * (Math.max(y1, y2) + sag) + u * u * y2;
    const sway = Math.sin(t * 1.4 + i * 1.7) * 3;
    if (lit) glow(ctx, x + sway, y + 16, 44, 'rgba(255,184,77,0.5)', 0.55);
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.ellipse(x + sway, y + 16, 13, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(16,20,46,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(x + sway, y + 16, 6, 16, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.fillRect(x + sway - 5, y - 2, 10, 5);
    ctx.fillRect(x + sway - 5, y + 30, 10, 5);
  }
}

// ---------- characters ----------

export function drawPippa(ctx, x, y, facing, walkPhase, walking, t) {
  // y is the feet line. Big readable keeper: cream coat, red scarf, lantern.
  const bob = walking ? Math.abs(Math.sin(walkPhase)) * 5 : Math.sin(t * 2) * 1.5;
  const legSwing = walking ? Math.sin(walkPhase) * 16 : 4;
  ctx.save();
  ctx.translate(x, y - bob);
  ctx.scale(facing, 1);
  // shadow
  ctx.fillStyle = 'rgba(8,10,28,0.45)';
  ctx.beginPath(); ctx.ellipse(0, bob + 4, 30, 7, 0, 0, Math.PI * 2); ctx.fill();
  // legs and boots
  ctx.strokeStyle = '#2c3560';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -52); ctx.lineTo(-4 + legSwing, -6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -52); ctx.lineTo(6 - legSwing, -6); ctx.stroke();
  ctx.fillStyle = '#5a3a2a';
  ctx.fillRect(-12 + legSwing, -10, 20, 9);
  ctx.fillRect(-2 - legSwing, -10, 20, 9);
  // coat
  ctx.fillStyle = '#f0dfbc';
  ctx.beginPath();
  ctx.moveTo(-24, -48);
  ctx.quadraticCurveTo(-30, -108, -14, -126);
  ctx.lineTo(16, -126);
  ctx.quadraticCurveTo(30, -104, 24, -48);
  ctx.quadraticCurveTo(0, -38, -24, -48);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = TEAL;
  ctx.fillRect(-24, -66, 48, 9); // belt
  ctx.fillStyle = AMBER;
  ctx.fillRect(-6, -66, 12, 9); // buckle
  // back arm
  ctx.strokeStyle = '#e4d0a8';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(-14, -118); ctx.lineTo(-26 - legSwing * 0.4, -76); ctx.stroke();
  // head, hair bun, face
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(2, -146, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#33302e';
  ctx.beginPath(); ctx.arc(-2, -158, 20, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.beginPath(); ctx.arc(-16, -168, 10, 0, Math.PI * 2); ctx.fill(); // bun
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(12, -146, 2.6, 0, Math.PI * 2); ctx.fill(); // eye
  ctx.strokeStyle = '#a86a4a';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(13, -136, 5, 0.15 * Math.PI, 0.75 * Math.PI); ctx.stroke(); // smile
  ctx.fillStyle = 'rgba(224,69,58,0.5)';
  ctx.beginPath(); ctx.arc(17, -138, 4.5, 0, Math.PI * 2); ctx.fill(); // cheek
  // red scarf, fluttering behind
  const flutter = Math.sin(t * 5) * 6 - (walking ? 10 : 0);
  ctx.fillStyle = RED;
  ctx.beginPath();
  ctx.moveTo(-6, -128);
  ctx.quadraticCurveTo(-44, -122 + flutter, -58, -96 + flutter);
  ctx.quadraticCurveTo(-38, -92 + flutter * 0.5, -16, -104);
  ctx.quadraticCurveTo(-24, -118, -6, -118);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(-14, -132, 34, 13);
  // front arm holding the keeper's lantern
  ctx.strokeStyle = '#f0dfbc';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(14, -118); ctx.lineTo(34, -84); ctx.stroke();
  glow(ctx, 40, -62, 66, 'rgba(255,184,77,0.65)', 0.75);
  ctx.fillStyle = '#3a2c1c';
  ctx.fillRect(28, -84, 24, 6);
  ctx.fillStyle = '#ffd98a';
  rr(ctx, 29, -78, 22, 30, 7); ctx.fill();
  ctx.strokeStyle = '#3a2c1c';
  ctx.lineWidth = 2.5;
  rr(ctx, 29, -78, 22, 30, 7); ctx.stroke();
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.ellipse(40, -62, 5, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawMiso(ctx, x, y, t) {
  // The ferryman cat, sitting in his boat, tail curled, hat on.
  ctx.save();
  ctx.translate(x, y);
  const breathe = Math.sin(t * 1.8) * 2;
  ctx.fillStyle = '#e8e2d4'; // body
  ctx.beginPath(); ctx.ellipse(0, -34 + breathe * 0.3, 40, 36, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a4a58'; // patches
  ctx.beginPath(); ctx.ellipse(-20, -48, 17, 14, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(24, -22, 15, 12, -0.4, 0, Math.PI * 2); ctx.fill();
  // tail curling round the front, tip flicking
  ctx.strokeStyle = '#e8e2d4';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-36, -12);
  ctx.quadraticCurveTo(0, 8, 42, -8 + Math.sin(t * 2.6) * 4);
  ctx.stroke();
  ctx.strokeStyle = '#4a4a58';
  ctx.beginPath(); ctx.moveTo(30, -9); ctx.quadraticCurveTo(40, -10, 44, -14 + Math.sin(t * 2.6) * 4); ctx.stroke();
  // head
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath(); ctx.arc(0, -88 + breathe * 0.3, 30, 0, Math.PI * 2); ctx.fill();
  for (const s of [-1, 1]) { // ears
    ctx.beginPath();
    ctx.moveTo(s * 12, -110); ctx.lineTo(s * 26, -134); ctx.lineTo(s * 30, -102);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8a0a0';
    ctx.beginPath();
    ctx.moveTo(s * 17, -108); ctx.lineTo(s * 25, -124); ctx.lineTo(s * 27, -104);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8e2d4';
  }
  // ferryman hat
  ctx.fillStyle = '#c9a35c';
  ctx.beginPath(); ctx.ellipse(0, -112 + breathe * 0.3, 42, 9, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -120 + breathe * 0.3, 24, 13, 0, Math.PI, Math.PI * 2); ctx.fill();
  // face: half-closed eyes, whiskers
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.arc(s * 12, -90, 6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(s * 16, -78 + i * 4);
      ctx.lineTo(s * 40, -82 + i * 6);
      ctx.stroke();
    }
    ctx.lineWidth = 2.6;
  }
  ctx.fillStyle = '#d97b7b';
  ctx.beginPath(); ctx.moveTo(-4, -80); ctx.lineTo(4, -80); ctx.lineTo(0, -75); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawWren(ctx, x, y, t, holdingCrane) {
  ctx.save();
  ctx.translate(x, y);
  const bounce = Math.abs(Math.sin(t * 2.4)) * 3;
  ctx.translate(0, -bounce);
  ctx.fillStyle = 'rgba(8,10,28,0.4)';
  ctx.beginPath(); ctx.ellipse(0, bounce + 3, 24, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3a2c4a';
  ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-5, -40); ctx.lineTo(-7, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -40); ctx.lineTo(9, -4); ctx.stroke();
  ctx.fillStyle = '#57b8a2'; // teal tunic
  ctx.beginPath();
  ctx.moveTo(-20, -36); ctx.quadraticCurveTo(-24, -84, -10, -96);
  ctx.lineTo(14, -96); ctx.quadraticCurveTo(24, -80, 20, -36);
  ctx.quadraticCurveTo(0, -28, -20, -36); ctx.closePath(); ctx.fill();
  ctx.fillStyle = AMBER;
  ctx.fillRect(-20, -52, 40, 7);
  ctx.strokeStyle = '#4a9a88';
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(-12, -90); ctx.lineTo(-28, -58); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14, -90); ctx.lineTo(holdingCrane ? 30 : 28, holdingCrane ? -74 : -58); ctx.stroke();
  if (holdingCrane) drawCrane(ctx, 38, -82, 0.9);
  ctx.fillStyle = '#e8b088';
  ctx.beginPath(); ctx.arc(1, -114, 18, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#22202c'; // hair with two knots
  ctx.beginPath(); ctx.arc(-1, -124, 17, Math.PI * 0.9, Math.PI * 2.1); ctx.fill();
  ctx.beginPath(); ctx.arc(-15, -132, 8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(13, -134, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(8, -114, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#96502e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(8, -105, 5, 0.1 * Math.PI, 0.8 * Math.PI); ctx.stroke();
  ctx.restore();
}

export function drawCrane(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#fdf6e3';
  ctx.strokeStyle = 'rgba(160,130,90,0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); // body
  ctx.moveTo(-20, 6); ctx.lineTo(2, -4); ctx.lineTo(22, 8); ctx.lineTo(0, 12); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.beginPath(); // wing up
  ctx.moveTo(-2, 2); ctx.lineTo(-8, -22); ctx.lineTo(8, -2); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.beginPath(); // neck and beak
  ctx.moveTo(16, 4); ctx.lineTo(26, -14); ctx.lineTo(34, -12); ctx.lineTo(22, 8); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

// ---------- scenes ----------

function paintDock(ctx, state, t) {
  rooftops(ctx, 430, '#1b2450', 11, true);
  rooftops(ctx, 470, '#232f63', 23, true);
  lanternString(ctx, 40, 120, 620, 96, 90, 7, t, true);
  lanternString(ctx, 620, 96, 1240, 130, 80, 7, t, true);
  // canal water, right two thirds
  const wg = ctx.createLinearGradient(0, 470, 0, STRIP);
  wg.addColorStop(0, '#1d4a63'); wg.addColorStop(1, '#123043');
  ctx.fillStyle = wg;
  ctx.fillRect(430, 478, W - 430, STRIP - 478);
  const rand = rng(77);
  ctx.strokeStyle = 'rgba(246,234,210,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const x = 450 + rand() * 800;
    const y = 492 + rand() * 78;
    const w = 14 + rand() * 42;
    ctx.globalAlpha = 0.12 + rand() * 0.3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // the fallen moon, glowing in the water until fished out
  if (!state.flags.gotMoon) {
    const bobY = Math.sin(t * 1.6) * 4;
    glow(ctx, 1026, 500 + bobY, 210, 'rgba(255,214,140,0.6)', 0.85);
    ctx.save();
    ctx.translate(1026, 474 + bobY);
    ctx.scale(1, 0.72);
    drawPaperMoon(ctx, 0, 0, 92, 0.35);
    ctx.restore();
    ctx.strokeStyle = 'rgba(249,231,189,0.65)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(1026, 512 + i * 16, 110 + i * 34 + Math.sin(t * 2 + i) * 6, 13 + i * 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // wooden dock planks
  ctx.fillStyle = '#4a3423';
  ctx.fillRect(0, 500, 760, STRIP - 500);
  ctx.fillStyle = '#5a4030';
  for (let x = 0; x < 760; x += 62) ctx.fillRect(x, 500, 56, STRIP - 500);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, 500, 760, 8);
  for (const px of [90, 330, 580, 730]) { // posts into the water
    ctx.fillStyle = '#3a281a';
    ctx.fillRect(px, 470, 20, 114);
    ctx.fillStyle = '#c9a35c';
    ctx.fillRect(px - 3, 462, 26, 12);
  }
  // bamboo pole leaning on a post
  if (!state.flags.tookPole) {
    ctx.strokeStyle = '#b8c98a';
    ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(138, 496); ctx.lineTo(178, 306); ctx.stroke();
    ctx.strokeStyle = '#8aa862';
    ctx.lineWidth = 3;
    for (let i = 1; i < 5; i++) {
      const u = i / 5;
      ctx.beginPath();
      ctx.moveTo(138 + 40 * u - 6, 496 - 190 * u);
      ctx.lineTo(138 + 40 * u + 6, 496 - 190 * u - 4);
      ctx.stroke();
    }
    ctx.strokeStyle = '#d8d8e0'; // wire hook
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(186, 298, 13, Math.PI * 0.9, Math.PI * 2.3); ctx.stroke();
  }
  // oil crate
  ctx.fillStyle = '#6a4a2e';
  ctx.fillRect(238, 420, 118, 80);
  ctx.strokeStyle = '#4a3423'; ctx.lineWidth = 4;
  ctx.strokeRect(238, 420, 118, 80);
  ctx.beginPath(); ctx.moveTo(238, 420); ctx.lineTo(356, 500); ctx.moveTo(356, 420); ctx.lineTo(238, 500); ctx.stroke();
  if (!state.flags.tookOil) drawItemIcon(ctx, 'oil', 297, 398, 1.15);
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('OIL', 297, 468);
  // Miso's lantern on its post
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(508, 330, 14, 170);
  ctx.fillRect(472, 318, 86, 12);
  const lit = state.flags.lanternLit;
  if (lit) glow(ctx, 515, 282, 190, 'rgba(255,184,77,0.65)', 0.9);
  ctx.fillStyle = lit ? '#ffd98a' : '#5a6478';
  rr(ctx, 478, 238, 74, 84, 16); ctx.fill();
  ctx.strokeStyle = '#2c2118'; ctx.lineWidth = 4;
  rr(ctx, 478, 238, 74, 84, 16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(515, 238); ctx.lineTo(515, 322); ctx.stroke();
  if (lit) {
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath(); ctx.ellipse(515, 284, 11, 20 + Math.sin(t * 7) * 2.5, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#2c2118';
  ctx.beginPath(); ctx.moveTo(466, 240); ctx.lineTo(515, 208); ctx.lineTo(564, 240); ctx.closePath(); ctx.fill();
  // Miso's boat
  ctx.fillStyle = '#31456e';
  ctx.beginPath();
  ctx.moveTo(612, 486); ctx.lineTo(830, 486); ctx.lineTo(792, 536); ctx.lineTo(646, 536);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c9a35c';
  ctx.fillRect(612, 478, 218, 10);
  ctx.fillStyle = CREAM;
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillText('~ Miso ~', 721, 516);
  drawMiso(ctx, 721, 486, t);
  // market signpost at the exit
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(1206, 330, 12, 170);
  ctx.fillStyle = '#f0dfbc';
  rr(ctx, 1136, 282, 140, 44, 8); ctx.fill();
  ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 3;
  rr(ctx, 1136, 282, 140, 44, 8); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText('MARKET →', 1206, 311);
  glow(ctx, 1206, 262, 60, 'rgba(255,184,77,0.55)', 0.7);
  ctx.fillStyle = AMBER;
  ctx.beginPath(); ctx.ellipse(1206, 262, 15, 19, 0, 0, Math.PI * 2); ctx.fill();
}

function paintMarket(ctx, state, t) {
  rooftops(ctx, 420, '#1b2450', 31, true);
  // market buildings with awnings
  const shops = [
    { x: 120, w: 300, c: '#2c3560', a: RED },
    { x: 640, w: 340, c: '#274a52', a: '#57b8a2' },
    { x: 980, w: 220, c: '#3a2c52', a: AMBER },
  ];
  for (const s of shops) {
    ctx.fillStyle = s.c;
    ctx.fillRect(s.x, 250, s.w, 250);
    ctx.fillStyle = s.a;
    ctx.beginPath();
    ctx.moveTo(s.x - 14, 292); ctx.lineTo(s.x + s.w + 14, 292);
    ctx.lineTo(s.x + s.w - 16, 252); ctx.lineTo(s.x + 16, 252);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (let i = 0; i < 6; i++) ctx.fillRect(s.x + 10 + i * (s.w / 6), 256, s.w / 12, 34);
    ctx.fillStyle = 'rgba(255,209,138,0.92)';
    ctx.fillRect(s.x + 26, 330, 62, 80);
    ctx.fillRect(s.x + s.w - 88, 330, 62, 80);
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.strokeRect(s.x + 26, 330, 62, 80);
    ctx.strokeRect(s.x + s.w - 88, 330, 62, 80);
  }
  lanternString(ctx, 30, 108, 640, 84, 96, 8, t, true);
  lanternString(ctx, 640, 84, 1250, 118, 88, 8, t, true);
  // cobbled ground
  ctx.fillStyle = '#2a3054';
  ctx.fillRect(0, 500, W, STRIP - 500);
  const rand = rng(55);
  ctx.fillStyle = 'rgba(246,234,210,0.14)';
  for (let i = 0; i < 90; i++) {
    ctx.beginPath();
    ctx.ellipse(rand() * W, 508 + rand() * 68, 16 + rand() * 22, 6 + rand() * 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // dumpling cart
  ctx.fillStyle = '#6a4a2e';
  ctx.fillRect(210, 420, 190, 66);
  ctx.fillStyle = '#8a6238';
  ctx.fillRect(196, 404, 218, 18);
  for (const wx of [240, 372]) {
    ctx.fillStyle = '#2c2118';
    ctx.beginPath(); ctx.arc(wx, 496, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c9a35c';
    ctx.beginPath(); ctx.arc(wx, 496, 6, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 3; i++) { // bamboo steamers
    ctx.fillStyle = '#d8b878';
    rr(ctx, 228 + i * 58, 362 - (i % 2) * 16, 52, 44, 8); ctx.fill();
    ctx.strokeStyle = '#a8843e'; ctx.lineWidth = 2.5;
    rr(ctx, 228 + i * 58, 362 - (i % 2) * 16, 52, 44, 8); ctx.stroke();
    ctx.strokeStyle = 'rgba(246,234,210,0.55)';
    ctx.lineWidth = 3;
    const sx = 254 + i * 58;
    const sy = 352 - (i % 2) * 16;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx + Math.sin(t * 3 + i) * 7, sy - 22, sx + Math.sin(t * 2 + i * 2) * 10, sy - 42);
    ctx.stroke();
  }
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('DUMPLINGS', 305, 460);
  // kite stall: kites on display
  const kiteCols = [RED, AMBER, '#57b8a2', '#e88ac0'];
  for (let i = 0; i < 4; i++) {
    const kx = 706 + i * 74;
    const ky = 348 + (i % 2) * 34 + Math.sin(t * 1.8 + i * 1.4) * 4;
    ctx.strokeStyle = 'rgba(246,234,210,0.6)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(kx, ky + 30); ctx.quadraticCurveTo(kx + 8, ky + 80, kx - 4, 492); ctx.stroke();
    ctx.fillStyle = kiteCols[i];
    ctx.beginPath();
    ctx.moveTo(kx, ky - 36); ctx.lineTo(kx + 27, ky); ctx.lineTo(kx, ky + 38); ctx.lineTo(kx - 27, ky);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(16,20,46,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(kx, ky - 36); ctx.lineTo(kx, ky + 38); ctx.moveTo(kx - 27, ky); ctx.lineTo(kx + 27, ky); ctx.stroke();
  }
  ctx.fillStyle = '#f0dfbc';
  rr(ctx, 692, 300, 236, 40, 8); ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('WREN’S KITES', 810, 328);
  drawWren(ctx, 575, 492, t, state.flags.gotFrame);
  // wishing well
  ctx.fillStyle = '#3c4468';
  ctx.fillRect(1006, 438, 128, 62);
  ctx.fillStyle = '#2a3054';
  ctx.beginPath(); ctx.ellipse(1070, 438, 64, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1d4a63';
  ctx.beginPath(); ctx.ellipse(1070, 440, 52, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a3423';
  ctx.fillRect(1014, 356, 11, 84); ctx.fillRect(1115, 356, 11, 84);
  ctx.fillStyle = RED;
  ctx.beginPath(); ctx.moveTo(996, 362); ctx.lineTo(1070, 322); ctx.lineTo(1144, 362); ctx.closePath(); ctx.fill();
  glow(ctx, 1070, 404, 54, 'rgba(255,184,77,0.5)', 0.65);
  ctx.fillStyle = AMBER;
  ctx.beginPath(); ctx.ellipse(1070, 404, 13, 16, 0, 0, Math.PI * 2); ctx.fill();
  // exits
  ctx.fillStyle = '#f0dfbc';
  rr(ctx, 8, 282, 118, 42, 8); ctx.fill();
  rr(ctx, 1148, 238, 124, 42, 8); ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText('← DOCK', 67, 310);
  ctx.fillText('ROOF ↑', 1210, 266);
  // stairs up, right
  ctx.fillStyle = '#3c4468';
  for (let i = 0; i < 5; i++) ctx.fillRect(1150 + i * 4, 492 - i * 26, 130 - i * 4, 26);
}

function paintRoof(ctx, state, t, launch) {
  rooftops(ctx, 520, '#1b2450', 41, true);
  // the kite-maker's roof: big tiled slope Pippa stands on
  ctx.fillStyle = '#31456e';
  ctx.beginPath();
  ctx.moveTo(0, 560); ctx.lineTo(0, 500); ctx.lineTo(1280, 452); ctx.lineTo(1280, 584);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(16,20,46,0.5)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    const y = 498 - i * 2 + i * 10;
    ctx.beginPath(); ctx.moveTo(0, y + 6); ctx.lineTo(1280, y - 42); ctx.stroke();
  }
  const rand = rng(99);
  ctx.fillStyle = 'rgba(246,234,210,0.10)';
  for (let i = 0; i < 60; i++) ctx.fillRect(rand() * W, 470 + rand() * 100, 34, 5);
  // chimneys with smoke
  for (const [cx, cy] of [[150, 428], [1080, 392]]) {
    ctx.fillStyle = '#4a3a52';
    ctx.fillRect(cx, cy, 54, 86);
    ctx.fillStyle = '#5d4a68';
    ctx.fillRect(cx - 6, cy - 12, 66, 16);
    ctx.fillStyle = 'rgba(246,234,210,0.35)';
    for (let i = 0; i < 4; i++) {
      const u = ((t * 0.22 + i * 0.25) % 1);
      ctx.globalAlpha = 0.4 * (1 - u);
      ctx.beginPath();
      ctx.arc(cx + 27 + u * 46, cy - 26 - u * 74, 10 + u * 17, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  lanternString(ctx, 60, 150, 560, 118, 70, 6, t, true);
  // telescope
  ctx.save();
  ctx.translate(292, 470);
  ctx.rotate(-0.5);
  ctx.fillStyle = '#c9a35c';
  rr(ctx, -16, -118, 34, 118, 9); ctx.fill();
  ctx.fillStyle = '#8a6a3a';
  rr(ctx, -19, -128, 40, 22, 7); ctx.fill();
  rr(ctx, -12, -34, 26, 16, 5); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#4a3423';
  ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(292, 446); ctx.lineTo(258, 508); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(292, 446); ctx.lineTo(330, 504); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(292, 446); ctx.lineTo(292, 512); ctx.stroke();
  // signal brazier
  const lit = state.flags.brazierLit;
  if (lit) {
    glow(ctx, 590, 420, 230, 'rgba(255,150,60,0.6)', 0.9);
    // rising warm-air column
    for (let i = 0; i < 9; i++) {
      const u = ((t * 0.35 + i / 9) % 1);
      ctx.fillStyle = `rgba(255,${190 - u * 60},110,${0.5 * (1 - u)})`;
      ctx.beginPath();
      ctx.ellipse(590 + Math.sin(t * 3 + i * 2.1) * (10 + u * 34), 420 - u * 300, 16 + u * 30, 9 + u * 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#33302e';
  ctx.beginPath();
  ctx.moveTo(528, 428); ctx.lineTo(652, 428); ctx.lineTo(626, 478); ctx.lineTo(554, 478);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(580, 478, 20, 26);
  ctx.fillStyle = lit ? '#ffb84d' : '#5a4a3a';
  ctx.beginPath(); ctx.ellipse(590, 428, 60, 13, 0, 0, Math.PI * 2); ctx.fill();
  if (lit) {
    for (let i = 0; i < 5; i++) {
      const fx = 556 + i * 17;
      const fh = 34 + Math.sin(t * 9 + i * 2.4) * 11;
      ctx.fillStyle = i % 2 ? '#ff8a3d' : '#ffd98a';
      ctx.beginPath();
      ctx.moveTo(fx - 10, 428);
      ctx.quadraticCurveTo(fx, 428 - fh, fx + 10, 428);
      ctx.closePath(); ctx.fill();
    }
  }
  // paper windmill, turning in the dawn wind
  ctx.fillStyle = '#4a3423';
  ctx.fillRect(858, 330, 13, 162);
  ctx.save();
  ctx.translate(864, 316);
  ctx.rotate(t * (lit ? 1.5 : 0.55));
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = [RED, AMBER, '#57b8a2', CREAM][i];
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(20, -86); ctx.lineTo(52, -70); ctx.lineTo(14, 0);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#c9a35c';
  ctx.beginPath(); ctx.arc(864, 316, 11, 0, Math.PI * 2); ctx.fill();
  // exit sign
  ctx.fillStyle = '#f0dfbc';
  rr(ctx, 10, 296, 126, 42, 8); ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('↓ MARKET', 73, 324);
  // the launching moon-kite
  if (launch !== null && launch !== undefined) {
    const u = Math.min(1, launch);
    const ease = 1 - Math.pow(1 - u, 2);
    const kx = 1010 + ease * 60 + Math.sin(t * 2.2) * 14;
    const ky = 430 - ease * 300;
    ctx.strokeStyle = 'rgba(246,234,210,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(1010, 452);
    ctx.quadraticCurveTo(980 + Math.sin(t * 2) * 20, (452 + ky) / 2, kx, ky + 40);
    ctx.stroke();
    drawPaperMoon(ctx, kx, ky, 52 + ease * 22, Math.sin(t * 1.8) * 0.09);
    // kite tail bows
    for (let i = 1; i <= 4; i++) {
      const bx = kx - i * 7 + Math.sin(t * 3 + i) * 6;
      const by = ky + 52 + i * 24;
      ctx.fillStyle = [RED, AMBER, '#57b8a2', '#e88ac0'][i - 1];
      ctx.beginPath();
      ctx.moveTo(bx - 11, by - 6); ctx.lineTo(bx + 11, by + 6); ctx.lineTo(bx + 11, by - 6); ctx.lineTo(bx - 11, by + 6);
      ctx.closePath(); ctx.fill();
    }
    // sparks
    const sr = rng(7);
    ctx.fillStyle = '#ffd98a';
    for (let i = 0; i < 26; i++) {
      const a = sr() * Math.PI * 2;
      const d = 60 + sr() * 90;
      ctx.globalAlpha = 0.35 + sr() * 0.6;
      ctx.beginPath();
      ctx.arc(kx + Math.cos(a) * d, ky + Math.sin(a) * d * 0.8, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

// ---------- item icons (inventory strip + in-scene) ----------

export function drawItemIcon(ctx, item, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  switch (item) {
    case 'matches':
      ctx.fillStyle = '#b8472e'; rr(ctx, -22, -12, 44, 26, 4); ctx.fill();
      ctx.fillStyle = CREAM; rr(ctx, -22, -12, 44, 10, 4); ctx.fill();
      ctx.strokeStyle = '#e8c98a'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-8, -12); ctx.lineTo(-14, -30); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(6, -12); ctx.lineTo(4, -32); ctx.stroke();
      ctx.fillStyle = RED;
      ctx.beginPath(); ctx.arc(-14, -32, 4.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(4, -34, 4.4, 0, Math.PI * 2); ctx.fill();
      break;
    case 'crane':
      drawCrane(ctx, 0, 2, 1.05);
      break;
    case 'pole':
      ctx.strokeStyle = '#b8c98a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-16, 24); ctx.lineTo(14, -24); ctx.stroke();
      ctx.strokeStyle = '#d8d8e0'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(19, -27, 7, Math.PI * 0.9, Math.PI * 2.3); ctx.stroke();
      break;
    case 'moon':
      drawPaperMoon(ctx, 0, 0, 25, 0.3);
      break;
    case 'oil':
      ctx.fillStyle = '#7a9a52'; rr(ctx, -13, -14, 26, 38, 7); ctx.fill();
      ctx.fillStyle = '#5d7a3e'; ctx.fillRect(-6, -26, 12, 13);
      ctx.fillStyle = '#c9a35c'; ctx.fillRect(-7, -31, 14, 7);
      ctx.fillStyle = CREAM; rr(ctx, -10, -4, 20, 17, 3); ctx.fill();
      ctx.fillStyle = INK; ctx.font = 'bold 10px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('OIL', 0, 8);
      break;
    case 'string':
      ctx.fillStyle = '#a8843e';
      ctx.fillRect(-15, -24, 30, 7); ctx.fillRect(-15, 17, 30, 7);
      ctx.fillStyle = '#e8dcc0'; rr(ctx, -13, -17, 26, 34, 5); ctx.fill();
      ctx.strokeStyle = 'rgba(140,110,70,0.8)'; ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-13, -10 + i * 7); ctx.lineTo(13, -10 + i * 7); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(13, 8); ctx.quadraticCurveTo(28, 16, 24, 28); ctx.stroke();
      break;
    case 'frame':
      ctx.strokeStyle = '#d8b878'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -28); ctx.lineTo(22, 0); ctx.lineTo(0, 30); ctx.lineTo(-22, 0); ctx.closePath();
      ctx.moveTo(0, -28); ctx.lineTo(0, 30); ctx.moveTo(-22, 0); ctx.lineTo(22, 0);
      ctx.stroke();
      break;
    case 'kite':
      ctx.fillStyle = '#f3e3c2';
      ctx.beginPath();
      ctx.moveTo(0, -28); ctx.lineTo(22, 0); ctx.lineTo(0, 30); ctx.lineTo(-22, 0);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#a8843e'; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 30); ctx.quadraticCurveTo(9, 40, 2, 46); ctx.stroke();
      break;
    case 'moonKite':
      drawPaperMoon(ctx, 0, -4, 24, 0.12);
      ctx.strokeStyle = 'rgba(246,234,210,0.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 20); ctx.quadraticCurveTo(10, 34, 0, 44); ctx.stroke();
      ctx.fillStyle = RED;
      ctx.beginPath(); ctx.moveTo(-8, 30); ctx.lineTo(8, 38); ctx.lineTo(8, 30); ctx.lineTo(-8, 38); ctx.closePath(); ctx.fill();
      break;
    default:
      break;
  }
  ctx.restore();
}

// ---------- HUD: top bar, dialogue, strip ----------

function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function paintTopBar(ctx, state, muted) {
  ctx.fillStyle = '#0c1026';
  ctx.fillRect(0, 0, W, TOP);
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Pippa and the Paper Moon', 16, 30);
  // objective ladder: six moons that fill as puzzles solve
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = 'rgba(246,234,210,0.75)';
  ctx.fillText('Moon home:', 330, 29);
  for (let i = 0; i < OBJECTIVES.length; i++) {
    const x = 428 + i * 40;
    const done = i < state.solved;
    const current = i === state.solved && state.phase === 'play';
    if (done) glow(ctx, x, 23, 26, 'rgba(255,214,140,0.6)', 0.8);
    ctx.fillStyle = done ? '#f9e7bd' : 'rgba(246,234,210,0.18)';
    ctx.beginPath(); ctx.arc(x, 23, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = current ? AMBER : 'rgba(246,234,210,0.5)';
    ctx.lineWidth = current ? 3 : 1.6;
    ctx.beginPath(); ctx.arc(x, 23, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = done ? '#8a6a3a' : 'rgba(246,234,210,0.8)';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(done ? '✓' : String(i + 1), x, 28);
  }
  ctx.textAlign = 'left';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillStyle = state.timeLeft < 90 && state.phase === 'play' ? '#ff9a8a' : CREAM;
  ctx.fillText(`Dawn in ${formatClock(state.timeLeft)}`, 700, 30);
  ctx.fillStyle = AMBER;
  ctx.fillText(`Score ${score(state)}`, 880, 30);
  for (const [rect, label] of [[hintRect, `Hint −${CONFIG.hintCost}`], [muteRect, muted ? 'Sound off' : 'Sound on']]) {
    ctx.fillStyle = 'rgba(246,234,210,0.12)';
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(246,234,210,0.45)'; ctx.lineWidth = 1.6;
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 8); ctx.stroke();
    ctx.fillStyle = CREAM;
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, rect.x + rect.w / 2, rect.y + 21);
  }
  ctx.textAlign = 'left';
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function paintDialogue(ctx, dialogue) {
  if (!dialogue) return;
  const x = 120, w = W - 240, h = 96, y = STRIP - h - 14;
  ctx.fillStyle = 'rgba(12,16,38,0.92)';
  rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = AMBER; ctx.lineWidth = 2.4;
  rr(ctx, x, y, w, h, 16); ctx.stroke();
  // speaker tag
  ctx.fillStyle = dialogue.speaker === 'Hint' ? '#57b8a2' : RED;
  rr(ctx, x + 22, y - 15, 128, 30, 9); ctx.fill();
  ctx.fillStyle = '#fff8ea';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(dialogue.speaker, x + 86, y + 6);
  ctx.fillStyle = CREAM;
  ctx.font = '23px Georgia, serif';
  ctx.textAlign = 'left';
  const lines = wrapText(ctx, dialogue.text, w - 64).slice(0, 2);
  lines.forEach((line, i) => ctx.fillText(line, x + 32, y + 44 + i * 30));
  ctx.fillStyle = 'rgba(246,234,210,0.55)';
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText('click ▸', x + w - 24, y + h - 14);
  ctx.textAlign = 'left';
}

function paintStrip(ctx, state, hoverVerb, hoverSlot) {
  ctx.fillStyle = '#171d3d';
  ctx.fillRect(0, STRIP, W, H - STRIP);
  ctx.fillStyle = 'rgba(255,184,77,0.5)';
  ctx.fillRect(0, STRIP, W, 2.5);
  ctx.fillStyle = 'rgba(246,234,210,0.7)';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('VERB', 18, STRIP + 17);
  ctx.fillText('INVENTORY — click an item, then a thing · click two items to combine', 632, STRIP + 17);
  for (const v of verbRects()) {
    const active = state.verb === v.id && !state.selectedItem;
    ctx.fillStyle = active ? AMBER : hoverVerb === v.id ? 'rgba(246,234,210,0.28)' : 'rgba(246,234,210,0.12)';
    rr(ctx, v.x, v.y, v.w, v.h, 11); ctx.fill();
    ctx.strokeStyle = active ? '#fff3cf' : 'rgba(246,234,210,0.4)';
    ctx.lineWidth = active ? 3 : 1.6;
    rr(ctx, v.x, v.y, v.w, v.h, 11); ctx.stroke();
    ctx.fillStyle = active ? INK : CREAM;
    ctx.font = 'bold 19px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(v.label, v.x + v.w / 2, v.y + 33);
  }
  // current objective line under the verbs
  ctx.textAlign = 'left';
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillStyle = 'rgba(246,234,210,0.85)';
  const objective = state.phase === 'won'
    ? 'The moon is home. Night saved.'
    : state.phase === 'lost'
      ? 'Dawn came. The moon spends the day in the canal.'
      : `▸ ${OBJECTIVES[Math.min(state.solved, OBJECTIVES.length - 1)]}`;
  ctx.fillText(objective, 18, STRIP + 104);
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = 'rgba(246,234,210,0.5)';
  ctx.fillText('Keys: 1–5 verbs · H hint · M mute · R restart', 18, STRIP + 126);
  for (const slot of slotRects()) {
    const item = state.inventory[slot.index];
    const selected = item && state.selectedItem === item;
    ctx.fillStyle = selected ? 'rgba(255,184,77,0.35)' : hoverSlot === slot.index && item ? 'rgba(246,234,210,0.22)' : 'rgba(246,234,210,0.09)';
    rr(ctx, slot.x, slot.y, slot.w, slot.h, 11); ctx.fill();
    ctx.strokeStyle = selected ? AMBER : 'rgba(246,234,210,0.35)';
    ctx.lineWidth = selected ? 3.4 : 1.6;
    rr(ctx, slot.x, slot.y, slot.w, slot.h, 11); ctx.stroke();
    if (item) {
      drawItemIcon(ctx, item, slot.x + slot.w / 2, slot.y + 26, 0.76);
      const short = { matches: 'Matches', crane: 'Crane', pole: 'Pole', moon: 'Paper moon', oil: 'Lamp oil', string: 'String', frame: 'Frame', kite: 'Kite', moonKite: 'Moon-kite' }[item] || ITEMS[item].name;
      ctx.fillStyle = 'rgba(246,234,210,0.92)';
      ctx.font = 'bold 12.5px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(short, slot.x + slot.w / 2, slot.y + slot.h - 7);
    }
  }
  // selected / hovered item name
  const named = state.selectedItem || (hoverSlot !== null && hoverSlot !== undefined ? state.inventory[hoverSlot] : null);
  if (named && ITEMS[named]) {
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillStyle = AMBER;
    ctx.textAlign = 'right';
    ctx.fillText(`${state.selectedItem ? 'Use' : ''} ${ITEMS[named].name}${state.selectedItem ? ' with…' : ''}`, W - 16, STRIP + 106);
    ctx.font = 'italic 15px Georgia, serif';
    ctx.fillStyle = 'rgba(246,234,210,0.7)';
    ctx.fillText(ITEMS[named].blurb, W - 16, STRIP + 127);
    ctx.textAlign = 'left';
  }
}

function paintHover(ctx, view) {
  const { state, hoverSpot, mouse } = view;
  if (!hoverSpot || state.phase !== 'play') return;
  const spot = SCENES[state.scene].hotspots.find((h) => h.id === hoverSpot);
  if (!spot) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,217,138,0.95)';
  ctx.lineWidth = 2.6;
  ctx.setLineDash([9, 7]);
  rr(ctx, spot.x + 3, TOP + spot.y + 3, spot.w - 6, spot.h - 6, 14);
  ctx.stroke();
  ctx.setLineDash([]);
  const verbLabel = state.selectedItem
    ? `Use ${ITEMS[state.selectedItem].name} with`
    : VERBS.find((v) => v.id === state.verb).label;
  const text = `${verbLabel} ${spot.label}`;
  ctx.font = 'bold 20px Georgia, serif';
  const tw = ctx.measureText(text).width + 34;
  const lx = Math.max(10, Math.min(W - tw - 10, (mouse ? mouse.x : spot.x + spot.w / 2) - tw / 2));
  const ly = Math.max(TOP + 8, TOP + spot.y - 52);
  ctx.fillStyle = 'rgba(12,16,38,0.93)';
  rr(ctx, lx, ly, tw, 40, 11); ctx.fill();
  ctx.strokeStyle = AMBER; ctx.lineWidth = 2;
  rr(ctx, lx, ly, tw, 40, 11); ctx.stroke();
  ctx.fillStyle = CREAM;
  ctx.textAlign = 'center';
  ctx.fillText(text, lx + tw / 2, ly + 27);
  ctx.textAlign = 'left';
  ctx.restore();
}

// ---------- cover and ending ----------

function paintCover(ctx, t) {
  // Gameplay-first cover: the real dock scene stays bright and labelled
  // (objective + hotspot pills), title sits in the sky, one PLAY button.
  ctx.fillStyle = 'rgba(10,13,32,0.14)';
  ctx.fillRect(0, TOP, W, STRIP - TOP);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(246,234,210,0.95)';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('A POINT-AND-CLICK NIGHT IN THREE SCENES', W / 2, 102);
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 16;
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 66px Georgia, serif';
  ctx.fillText('Pippa and the Paper Moon', W / 2, 168);
  ctx.shadowBlur = 0;
  ctx.fillStyle = CREAM;
  ctx.font = '23px Georgia, serif';
  ctx.fillText('The moon fell in the canal. Fish it out, rig it on a kite,', W / 2, 210);
  ctx.fillText('and fly it home before dawn — click a verb, click a thing.', W / 2, 242);
  // objective pill, the same promise the strip makes in play
  ctx.font = 'bold 19px Georgia, serif';
  const obj = 'OBJECTIVE · Fish the paper moon out of the canal';
  const ow = ctx.measureText(obj).width + 44;
  ctx.fillStyle = 'rgba(12,16,38,0.88)';
  rr(ctx, W / 2 - ow / 2, 262, ow, 40, 12); ctx.fill();
  ctx.strokeStyle = AMBER; ctx.lineWidth = 2;
  rr(ctx, W / 2 - ow / 2, 262, ow, 40, 12); ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(obj, W / 2, 289);
  // labelled hotspots on the living scene: the mechanic, visible at once
  const labels = [
    ['Take the bamboo pole', 168, 330],
    ['Talk to Miso', 721, 372],
    ['Take the fallen paper moon', 1026, 408],
  ];
  ctx.font = 'bold 18px Georgia, serif';
  for (const [text, cx, cy] of labels) {
    const tw = ctx.measureText(text).width + 30;
    ctx.fillStyle = 'rgba(12,16,38,0.9)';
    rr(ctx, cx - tw / 2, cy - 20, tw, 38, 11); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,138,0.9)'; ctx.lineWidth = 2;
    rr(ctx, cx - tw / 2, cy - 20, tw, 38, 11); ctx.stroke();
    ctx.fillStyle = CREAM;
    ctx.fillText(text, cx, cy + 6);
    ctx.fillStyle = AMBER;
    ctx.beginPath(); ctx.arc(cx, cy + 30, 4.5, 0, Math.PI * 2); ctx.fill();
  }
  const pulse = 1 + Math.sin(t * 3.2) * 0.02;
  ctx.save();
  ctx.translate(W / 2, playRect.y + playRect.h / 2);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = RED;
  rr(ctx, -playRect.w / 2, -playRect.h / 2, playRect.w, playRect.h, 16); ctx.fill();
  ctx.strokeStyle = '#fff3cf'; ctx.lineWidth = 3;
  rr(ctx, -playRect.w / 2, -playRect.h / 2, playRect.w, playRect.h, 16); ctx.stroke();
  ctx.fillStyle = '#fff8ea';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText('▶  START THE NIGHT', 0, 10);
  ctx.restore();
  ctx.textAlign = 'left';
}

function paintEnding(ctx, state) {
  const won = state.phase === 'won';
  ctx.fillStyle = won ? 'rgba(10,16,40,0.34)' : 'rgba(40,26,30,0.5)';
  ctx.fillRect(0, TOP, W, STRIP - TOP);
  const x = 340, y = 120, w = 600, h = 420;
  ctx.fillStyle = 'rgba(14,18,44,0.94)';
  rr(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = AMBER; ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 22); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText(won ? 'The Moon Is Home' : 'Dawn Came First', W / 2, y + 78);
  ctx.fillStyle = CREAM;
  ctx.font = '21px Georgia, serif';
  ctx.fillText(
    won ? 'It hangs over the canal again, glowing, exactly where it belongs.'
      : 'The paper moon spends the day in the canal. Try the night again.',
    W / 2, y + 118,
  );
  const rows = [
    [`Puzzles solved`, `${state.solved} / ${OBJECTIVES.length}  ·  +${state.solved * CONFIG.pointsPerPuzzle}`],
    [`Dawn bonus`, won ? `${Math.floor(state.timeLeft / 60)} min of night left  ·  +${dawnBonus(state)}` : '—'],
    [`Hints used`, `${state.hintsUsed}  ·  −${state.hintsUsed * CONFIG.hintCost}`],
    [`Final score`, `${score(state)}`],
  ];
  rows.forEach(([label, value], i) => {
    const ry = y + 176 + i * 52;
    const last = i === rows.length - 1;
    if (last) {
      ctx.strokeStyle = 'rgba(255,184,77,0.6)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x + 70, ry - 34); ctx.lineTo(x + w - 70, ry - 34); ctx.stroke();
    }
    ctx.textAlign = 'left';
    ctx.font = last ? 'bold 27px Georgia, serif' : '22px Georgia, serif';
    ctx.fillStyle = last ? '#ffd98a' : 'rgba(246,234,210,0.85)';
    ctx.fillText(label, x + 80, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = last ? '#ffd98a' : CREAM;
    ctx.fillText(value, x + w - 80, ry);
  });
  ctx.fillStyle = RED;
  rr(ctx, againRect.x, againRect.y, againRect.w, againRect.h, 15); ctx.fill();
  ctx.strokeStyle = '#fff3cf'; ctx.lineWidth = 3;
  rr(ctx, againRect.x, againRect.y, againRect.w, againRect.h, 15); ctx.stroke();
  ctx.fillStyle = '#fff8ea';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('↻  PLAY ANOTHER NIGHT', W / 2, againRect.y + 39);
  ctx.textAlign = 'left';
}

// ---------- the whole frame ----------

export function drawGame(ctx, view) {
  const { state, pippa, dialogue, t, launch, muted } = view;
  const dawn = 1 - state.timeLeft / CONFIG.dawnSeconds;
  const moonUp = state.phase === 'won' && state.scene !== 'roof';
  paintSky(ctx, state.phase === 'lost' ? 1 : dawn * 0.55, moonUp || (state.phase === 'won' && launch > 0.92));
  ctx.save();
  ctx.translate(0, TOP);
  if (state.scene === 'dock') paintDock(ctx, state, t);
  else if (state.scene === 'market') paintMarket(ctx, state, t);
  else paintRoof(ctx, state, t, launch);
  ctx.restore();
  // Pippa stands in scene space; her feet line is scene y + TOP.
  drawPippa(ctx, pippa.x, TOP + pippa.y, pippa.facing, pippa.walkPhase, pippa.walking, t);
  if (state.phase === 'title') {
    paintCover(ctx, t);
    drawPippa(ctx, pippa.x, TOP + pippa.y, pippa.facing, pippa.walkPhase, pippa.walking, t);
  }
  if (state.phase === 'lost' || (state.phase === 'won' && (launch === null || launch === undefined || launch >= 1))) paintEnding(ctx, state);
  paintHover(ctx, view);
  paintDialogue(ctx, dialogue);
  paintTopBar(ctx, state, muted);
  paintStrip(ctx, state, view.hoverVerb, view.hoverSlot);
  // paper grain over everything, seeded and faint
  const rand = rng(4242);
  ctx.fillStyle = 'rgba(246,234,210,0.05)';
  for (let i = 0; i < 260; i++) ctx.fillRect(rand() * W, rand() * H, 2, 2);
}
