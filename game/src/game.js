// Pippa and the Paper Moon — input, walking, dialogue flow and the frame
// loop. The rules live in sim.js, the painting in render.js; this file is
// the stage manager between the player's mouse and both.

import { CONFIG, SCENES, START, VERBS } from './data.js';
import { applyAction, combineItems, newGame, snapshot, startPlay, tick, useHint } from './sim.js';
import { againRect, drawGame, hintRect, muteRect, playRect, slotRects, verbRects } from './render.js';
import { isMuted, playSfx, toggleMute, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CONFIG.width;
canvas.height = CONFIG.height;

let state = newGame();
const pippa = { x: START.x, y: START.y, facing: 1, walking: false, walkPhase: 0, targetX: null, pending: null };
let dialogueQueue = [];
let dialogueShownAt = 0;
let hoverSpot = null;
let hoverVerb = null;
let hoverSlot = null;
let mouse = { x: 0, y: 0 };
let clock = 0;
let launch = null; // 0..1 while the moon-kite climbs
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

function handleEvents(events) {
  for (const ev of events) {
    if (ev.type === 'line') dialogueQueue.push({ speaker: ev.speaker, text: ev.text });
    else if (ev.type === 'sfx') playSfx(ev.name);
    else if (ev.type === 'scene') placeAtEntry(ev.scene);
    else if (ev.type === 'won') launch = 0;
  }
}

function placeAtEntry(scene) {
  const entries = { dock: 1080, market: 180, roof: 200 };
  pippa.x = entries[scene] ?? 300;
  pippa.y = SCENES[scene].floorY;
  pippa.targetX = null;
  pippa.pending = null;
  pippa.walking = false;
}

function restart(toPlay) {
  state = newGame();
  pippa.x = START.x;
  pippa.y = START.y;
  pippa.facing = 1;
  pippa.targetX = null;
  pippa.pending = null;
  pippa.walking = false;
  dialogueQueue = [];
  launch = null;
  if (toPlay) handleEvents(startPlay(state));
}

// Walk Pippa to a hotspot's stand point, then perform the action there —
// the classic point-and-click contract.
function goAndAct(verb, spot, itemId) {
  const [standX, standY] = spot.stand;
  pippa.y = standY;
  if (Math.abs(pippa.x - standX) < 14) {
    pippa.facing = spot.x + spot.w / 2 >= pippa.x ? 1 : -1;
    handleEvents(applyAction(state, verb, spot.id, itemId));
    if (itemId) state.selectedItem = null;
  } else {
    pippa.targetX = standX;
    pippa.pending = { verb, spotId: spot.id, itemId };
  }
}

function spotAt(x, y) {
  const sceneY = y - CONFIG.topBar;
  const candidates = SCENES[state.scene].hotspots
    .filter((h) => !(h.goneWhen && state.flags[h.goneWhen]))
    .filter((h) => x >= h.x && x <= h.x + h.w && sceneY >= h.y && sceneY <= h.y + h.h)
    .sort((a, b) => a.w * a.h - b.w * b.h);
  return candidates[0] ?? null;
}

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * CONFIG.width,
    y: ((event.clientY - rect.top) / rect.height) * CONFIG.height,
  };
}

function onClick(event) {
  unlockAudio();
  const { x, y } = toGameCoords(event);
  mouse = { x, y };
  if (state.phase === 'title') {
    if (inRect(x, y, playRect)) { playSfx('chime'); handleEvents(startPlay(state)); }
    return;
  }
  if (state.phase === 'won' || state.phase === 'lost') {
    if (launch !== null && launch < 1) { launch = 1; return; }
    if (inRect(x, y, againRect)) restart(true);
    return;
  }
  if (dialogueQueue.length) {
    dialogueQueue.shift();
    dialogueShownAt = clock;
    return;
  }
  if (inRect(x, y, hintRect)) { handleEvents(useHint(state)); return; }
  if (inRect(x, y, muteRect)) { toggleMute(); return; }
  for (const v of verbRects()) {
    if (inRect(x, y, v)) {
      state.verb = v.id;
      state.selectedItem = null;
      playSfx('tick');
      return;
    }
  }
  for (const slot of slotRects()) {
    if (!inRect(x, y, slot)) continue;
    const item = state.inventory[slot.index];
    if (!item) return;
    if (state.selectedItem && state.selectedItem !== item) {
      handleEvents(combineItems(state, state.selectedItem, item));
      state.selectedItem = null;
    } else if (state.selectedItem === item) {
      state.selectedItem = null;
    } else {
      state.selectedItem = item;
      playSfx('tick');
    }
    return;
  }
  if (y > CONFIG.stripTop) return;
  const spot = spotAt(x, y);
  if (spot) {
    const verb = state.selectedItem ? 'use' : state.verb;
    goAndAct(verb, spot, state.selectedItem);
    return;
  }
  // Plain floor: walk there.
  pippa.targetX = Math.max(50, Math.min(CONFIG.width - 50, x));
  pippa.y = SCENES[state.scene].floorY;
  pippa.pending = null;
}

function onMove(event) {
  const { x, y } = toGameCoords(event);
  mouse = { x, y };
  const spot = y <= CONFIG.stripTop && state.phase === 'play' ? spotAt(x, y) : null;
  hoverSpot = spot ? spot.id : null;
  hoverVerb = verbRects().find((v) => inRect(x, y, v))?.id ?? null;
  hoverSlot = slotRects().find((s) => inRect(x, y, s))?.index ?? null;
  canvas.style.cursor = hoverSpot || hoverVerb || (hoverSlot !== null && state.inventory[hoverSlot]) ? 'pointer' : 'default';
}

function onKey(event) {
  unlockAudio();
  const key = event.key.toLowerCase();
  if (state.phase === 'title' && (key === 'enter' || key === ' ')) {
    handleEvents(startPlay(state));
    return;
  }
  if ((state.phase === 'won' || state.phase === 'lost') && key === 'r') { restart(true); return; }
  if (dialogueQueue.length && (key === ' ' || key === 'enter')) {
    dialogueQueue.shift();
    dialogueShownAt = clock;
    return;
  }
  const verbIndex = ['1', '2', '3', '4', '5'].indexOf(key);
  if (verbIndex >= 0) { state.verb = VERBS[verbIndex].id; state.selectedItem = null; }
  else if (key === 'h' && state.phase === 'play') handleEvents(useHint(state));
  else if (key === 'm') toggleMute();
  else if (key === 'r' && state.phase === 'play') restart(true);
}

canvas.addEventListener('click', onClick);
canvas.addEventListener('mousemove', onMove);
window.addEventListener('keydown', onKey);

function step(dt) {
  clock += dt;
  if (shot) return; // staged screenshots hold still
  handleEvents(tick(state, dt));
  if (launch !== null && launch < 1) launch = Math.min(1, launch + dt / 3.6);
  if (dialogueQueue.length && clock - dialogueShownAt > 7) {
    dialogueQueue.shift();
    dialogueShownAt = clock;
  }
  if (pippa.targetX !== null) {
    const dx = pippa.targetX - pippa.x;
    const move = CONFIG.walkSpeed * dt;
    pippa.facing = dx >= 0 ? 1 : -1;
    pippa.walking = true;
    pippa.walkPhase += dt * 11;
    if (Math.abs(dx) <= move) {
      pippa.x = pippa.targetX;
      pippa.targetX = null;
      pippa.walking = false;
      if (pippa.pending) {
        const { verb, spotId, itemId } = pippa.pending;
        pippa.pending = null;
        const spot = SCENES[state.scene].hotspots.find((h) => h.id === spotId);
        if (spot) pippa.facing = spot.x + spot.w / 2 >= pippa.x ? 1 : -1;
        handleEvents(applyAction(state, verb, spotId, itemId));
        if (itemId) state.selectedItem = null;
      }
    } else {
      pippa.x += Math.sign(dx) * move;
    }
  } else {
    pippa.walking = false;
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - (frame.last ?? now)) / 1000);
  frame.last = now;
  step(dt);
  drawGame(ctx, {
    state,
    pippa,
    dialogue: dialogueQueue[0] ?? null,
    hoverSpot,
    hoverVerb,
    hoverSlot,
    mouse,
    t: shot ? 2.4 : clock,
    launch,
    muted: isMuted(),
  });
  requestAnimationFrame(frame);
}

// Deterministic staging for the four screenshots: real game states,
// reached by setting the same flags the puzzle chain sets.
function stageShot(name) {
  restart(false);
  if (name === 'cover') {
    pippa.x = 428; // foreground, clear of the crate and the PLAY button
    return;
  }
  state.phase = 'play';
  if (name === 'dock') {
    Object.assign(state.flags, { tookPole: true, gotMoon: true, tookOil: true, lanternOiled: true, lanternLit: true });
    state.solved = 2;
    state.inventory = ['matches', 'crane', 'pole', 'moon'];
    state.timeLeft = 512;
    pippa.x = 398;
    hoverSpot = 'miso';
    mouse = { x: 721, y: 300 };
    dialogueQueue = [{ speaker: 'Miso', text: 'You lit my lantern. A favour, then. Take my spool of kite string — the fish were winning anyway.' }];
  } else if (name === 'launch') {
    Object.assign(state.flags, {
      tookPole: true, gotMoon: true, tookOil: true, lanternOiled: true, lanternLit: true,
      gotString: true, gotFrame: true, brazierLit: true,
    });
    state.solved = 5;
    state.scene = 'roof';
    state.inventory = ['matches', 'pole', 'moonKite'];
    state.timeLeft = 388;
    pippa.x = 1006;
    pippa.y = SCENES.roof.floorY;
    launch = 0.52;
    dialogueQueue = [{ speaker: 'Pippa', text: 'Up you go. Mind the chimneys.' }];
  } else if (name === 'finish') {
    Object.assign(state.flags, {
      tookPole: true, gotMoon: true, lanternLit: true, gotString: true,
      gotFrame: true, brazierLit: true, launched: true,
    });
    state.solved = 6;
    state.scene = 'roof';
    state.inventory = ['matches', 'pole', 'moonKite'];
    state.timeLeft = 372;
    state.phase = 'won';
    pippa.x = 1006;
    pippa.y = SCENES.roof.floorY;
    launch = 1;
  }
}

if (shot) stageShot(shot);

// Hooks for the automated play-test: read the real state, drive real actions.
window.__pippa = {
  snapshot: () => snapshot(state),
  start: () => handleEvents(startPlay(state)),
  restart: () => restart(true),
  act: (verb, spotId, itemId = null) => {
    const spot = SCENES[state.scene].hotspots.find((h) => h.id === spotId);
    if (spot) { pippa.x = spot.stand[0]; pippa.y = spot.stand[1]; }
    handleEvents(applyAction(state, verb, spotId, itemId));
    return snapshot(state);
  },
  combine: (a, b) => { handleEvents(combineItems(state, a, b)); return snapshot(state); },
  hint: () => { handleEvents(useHint(state)); return snapshot(state); },
  setTimeLeft: (seconds) => { state.timeLeft = seconds; },
  dialogue: () => dialogueQueue.map((d) => `${d.speaker}: ${d.text}`),
  clearDialogue: () => { dialogueQueue = []; },
};

requestAnimationFrame(frame);
