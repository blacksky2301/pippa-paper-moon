// Pippa and the Paper Moon — the pure game logic. No DOM, no canvas, no
// clock of its own: the caller feeds it actions and time, it answers with
// events (lines to speak, sounds to play, puzzles solved). That split is
// what lets the play-test simulate whole routes without a browser.

import { CONFIG, HINTS, LINES, OBJECTIVES, SCENES, START } from './data.js';

export function newGame() {
  return {
    phase: 'title', // title | play | won | lost
    scene: START.scene,
    inventory: [...START.inventory],
    flags: {},
    solved: 0, // objectives completed, in order
    hintsUsed: 0,
    timeLeft: CONFIG.dawnSeconds,
    selectedItem: null,
    verb: 'walk',
    log: [], // event log: successes and failures, with reasons
  };
}

export function score(state) {
  const dawnBonus = state.phase === 'won'
    ? Math.floor(state.timeLeft / 60) * CONFIG.dawnBonusPerMinute
    : 0;
  return state.solved * CONFIG.pointsPerPuzzle + dawnBonus - state.hintsUsed * CONFIG.hintCost;
}

export function dawnBonus(state) {
  return state.phase === 'won'
    ? Math.floor(state.timeLeft / 60) * CONFIG.dawnBonusPerMinute
    : 0;
}

function has(state, item) {
  return state.inventory.includes(item);
}

function give(state, item) {
  if (!has(state, item)) state.inventory.push(item);
}

function drop(state, item) {
  state.inventory = state.inventory.filter((i) => i !== item);
  if (state.selectedItem === item) state.selectedItem = null;
}

function say(events, key) {
  for (const [speaker, text] of LINES[key]) events.push({ type: 'line', speaker, text });
}

function solve(state, events, index) {
  // Objectives complete strictly in order; solving a later one early is
  // impossible by construction of the chain, and this guard keeps the
  // ladder count honest if an action is ever repeated.
  if (state.solved === index) {
    state.solved += 1;
    events.push({ type: 'solved', index, label: OBJECTIVES[index] });
    events.push({ type: 'sfx', name: 'chime' });
  }
}

function fail(state, events, reason, lineKey) {
  state.log.push({ ok: false, reason });
  if (lineKey) say(events, lineKey);
  events.push({ type: 'sfx', name: 'thud' });
}

// One verb applied to one hotspot, optionally with a selected item.
// Returns the events the presentation layer should perform.
export function applyAction(state, verb, hotspotId, itemId = null) {
  const events = [];
  if (state.phase !== 'play') return events;
  const scene = SCENES[state.scene];
  const spot = scene.hotspots.find((h) => h.id === hotspotId);
  if (!spot) return events;
  state.log.push({ ok: true, reason: `${verb} ${hotspotId}${itemId ? ' with ' + itemId : ''}` });

  if (spot.exit && (verb === 'walk' || verb === 'use')) {
    state.scene = spot.exit;
    events.push({ type: 'scene', scene: spot.exit });
    events.push({ type: 'sfx', name: 'step' });
    return events;
  }

  const f = state.flags;
  switch (`${state.scene}:${hotspotId}`) {
    case 'dock:pole':
      if (verb === 'take') { f.tookPole = true; give(state, 'pole'); say(events, 'takePole'); events.push({ type: 'sfx', name: 'pickup' }); }
      else if (verb === 'look') say(events, 'lookPole');
      else fail(state, events, 'pole verb', 'useFail');
      break;

    case 'dock:crate':
      if (verb === 'take' || verb === 'use') {
        if (f.tookOil) say(events, 'crateEmpty');
        else { f.tookOil = true; give(state, 'oil'); say(events, 'takeOil'); events.push({ type: 'sfx', name: 'pickup' }); }
      } else if (verb === 'look') say(events, 'lookCrate');
      else fail(state, events, 'crate verb', 'useFail');
      break;

    case 'dock:lantern':
      if (verb === 'look') say(events, f.lanternLit ? 'lookLanternLit' : 'lookLanternDark');
      else if (verb === 'use' && itemId === 'oil' && !f.lanternOiled) {
        f.lanternOiled = true; drop(state, 'oil'); say(events, 'oilLantern'); events.push({ type: 'sfx', name: 'pour' });
      } else if (verb === 'use' && itemId === 'matches') {
        if (f.lanternLit) say(events, 'lookLanternLit');
        else if (!f.lanternOiled) fail(state, events, 'match on dry wick', 'matchLanternDry');
        else {
          f.lanternLit = true; say(events, 'lightLantern');
          events.push({ type: 'sfx', name: 'flare' });
          solve(state, events, 1);
        }
      } else fail(state, events, 'lantern verb', 'useFail');
      break;

    case 'dock:miso':
      if (verb === 'look') say(events, 'lookMiso');
      else if (verb === 'talk') {
        if (!f.lanternLit) say(events, 'talkMisoDark');
        else if (!f.gotString) {
          f.gotString = true; give(state, 'string'); say(events, 'talkMisoLit');
          events.push({ type: 'sfx', name: 'pickup' });
          solve(state, events, 2);
        } else say(events, 'talkMisoAfter');
      } else fail(state, events, 'miso verb', verb === 'take' ? 'takeFail' : 'useFail');
      break;

    case 'dock:moon':
      if (verb === 'look') { f.sawMoon = true; say(events, 'lookMoon'); }
      else if (verb === 'take') fail(state, events, 'moon out of reach', 'takeMoonByHand');
      else if (verb === 'use' && itemId === 'pole' && !f.gotMoon) {
        f.gotMoon = true; give(state, 'moon'); say(events, 'usePoleMoon');
        events.push({ type: 'sfx', name: 'splash' });
        solve(state, events, 0);
      } else fail(state, events, 'moon verb', 'useFail');
      break;

    case 'dock:canal':
      if (verb === 'look' || verb === 'use') say(events, 'lookCanal');
      else fail(state, events, 'canal verb', 'useFail');
      break;

    case 'market:cart':
      if (verb === 'look') say(events, 'lookCart');
      else if (verb === 'take') fail(state, events, 'no time to eat', 'takeDumpling');
      else fail(state, events, 'cart verb', 'useFail');
      break;

    case 'market:child':
      if (verb === 'look') say(events, 'lookChild');
      else if (verb === 'talk') say(events, f.gotFrame ? 'talkChildAfter' : 'talkChild');
      else if (verb === 'use' && itemId === 'crane' && !f.gotFrame) {
        f.gotFrame = true; drop(state, 'crane'); give(state, 'frame');
        say(events, 'giveCrane'); events.push({ type: 'sfx', name: 'pickup' });
        solve(state, events, 3);
      } else fail(state, events, 'child verb', verb === 'take' ? 'takeFail' : 'useFail');
      break;

    case 'market:stall':
      if (verb === 'look') say(events, 'lookStall');
      else if (verb === 'take') fail(state, events, 'frame not free', 'takeFrame');
      else fail(state, events, 'stall verb', 'useFail');
      break;

    case 'market:well':
      if (verb === 'look' || verb === 'use') say(events, 'lookWell');
      else fail(state, events, 'well verb', 'useFail');
      break;

    case 'roof:telescope':
      if (verb === 'look' || verb === 'use') say(events, 'lookTelescope');
      else fail(state, events, 'telescope verb', 'useFail');
      break;

    case 'roof:brazier':
      if (verb === 'look') say(events, f.brazierLit ? 'lookBrazierLit' : 'lookBrazierCold');
      else if (verb === 'use' && itemId === 'matches' && !f.brazierLit) {
        f.brazierLit = true; say(events, 'lightBrazier');
        events.push({ type: 'sfx', name: 'flare' });
      } else if (verb === 'use' && itemId === 'matches') say(events, 'lookBrazierLit');
      else fail(state, events, 'brazier verb', 'useFail');
      break;

    case 'roof:windmill':
      if (verb === 'look' || verb === 'use') say(events, 'lookWindmill');
      else fail(state, events, 'windmill verb', 'useFail');
      break;

    case 'roof:sky':
      if (verb === 'look') say(events, 'lookSky');
      else if (verb === 'use' && itemId === 'moonKite') {
        if (!f.brazierLit) fail(state, events, 'launch without updraft', 'launchCold');
        else {
          f.launched = true; say(events, 'launch');
          events.push({ type: 'sfx', name: 'launch' });
          solve(state, events, 5);
          state.phase = 'won';
          events.push({ type: 'won' });
        }
      } else if (verb === 'use') fail(state, events, 'launch without moon-kite', 'launchNoKite');
      else fail(state, events, 'sky verb', 'useFail');
      break;

    default:
      if (verb === 'talk') fail(state, events, 'nothing to talk to', 'talkFail');
      else if (verb === 'take') fail(state, events, 'fixed to the town', 'takeFail');
      else fail(state, events, 'no such action', 'useFail');
  }
  return events;
}

// Combine two inventory items. The moon-kite is built in two steps.
export function combineItems(state, a, b) {
  const events = [];
  if (state.phase !== 'play' || a === b || !has(state, a) || !has(state, b)) return events;
  const pair = [a, b].sort().join('+');
  if (pair === 'frame+string') {
    drop(state, 'frame'); drop(state, 'string'); give(state, 'kite');
    say(events, 'combineKite'); events.push({ type: 'sfx', name: 'pickup' });
  } else if (pair === 'kite+moon') {
    drop(state, 'kite'); drop(state, 'moon'); give(state, 'moonKite');
    say(events, 'combineMoonKite'); events.push({ type: 'sfx', name: 'chime' });
    solve(state, events, 4);
  } else {
    fail(state, events, `combine ${pair}`, 'combineFail');
  }
  return events;
}

export function useHint(state) {
  const events = [];
  if (state.phase !== 'play' || state.solved >= OBJECTIVES.length) return events;
  state.hintsUsed += 1;
  events.push({ type: 'line', speaker: 'Hint', text: HINTS[state.solved] });
  events.push({ type: 'sfx', name: 'tick' });
  return events;
}

// Advance the dawn clock. Idle play loses: the night runs out.
export function tick(state, dtSeconds) {
  const events = [];
  if (state.phase !== 'play') return events;
  state.timeLeft -= dtSeconds;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.phase = 'lost';
    say(events, 'dawnLose');
    events.push({ type: 'lost' });
    events.push({ type: 'sfx', name: 'thud' });
  }
  return events;
}

export function startPlay(state) {
  const events = [];
  if (state.phase === 'title') {
    state.phase = 'play';
    say(events, 'intro');
  }
  return events;
}

// A compact snapshot for the play-test hooks and the dossier outline.
export function snapshot(state) {
  return {
    phase: state.phase,
    scene: state.scene,
    solved: state.solved,
    score: score(state),
    hintsUsed: state.hintsUsed,
    timeLeft: Math.round(state.timeLeft),
    inventory: [...state.inventory],
    flags: { ...state.flags },
  };
}
