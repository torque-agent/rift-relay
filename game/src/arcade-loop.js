// One-key start, orbit switching and replay. The tab pauses if it loses visibility.
import { advanceRound, createRound, stageGateApproaching, swapOrbits } from './orbit-physics.js';
import { STAGES, STEPS_PER_SECOND } from './stage-course.js';
import { findCoverMoment, pilotReplay, SCREENSHOT_MODES, stageScreenshot } from './capture-scenes.js';
import { createArcadeRenderer } from './arcade-screens.js';

// Keep scores from the old rules intact on their own leaderboard.
const BEST_KEY = 'rift-relay.best.v2';
const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createArcadeRenderer(canvas);
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const rawSeed = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(rawSeed) ? rawSeed | 0 : Math.floor(Math.random() * 4294967296);

function readBest() {
  try { return Math.max(0, Number.parseInt(localStorage.getItem(BEST_KEY), 10) || 0); }
  catch { return 0; }
}

function writeBest(score) {
  try { localStorage.setItem(BEST_KEY, String(score)); }
  catch { /* The session best is still kept in memory. */ }
}

function showScreenshot(mode) {
  const scene = stageScreenshot(mode, Number.isInteger(rawSeed) ? seed : 1);
  const paint = () => renderer.draw(scene);
  window.addEventListener('resize', paint);
  requestAnimationFrame(() => {
    paint();
    requestAnimationFrame(() => { paint(); window.__shotReady = true; });
  });
}

function startArcade() {
  let best = readBest();
  let turn = 0;
  let scene = { screen: 'title', round: findCoverMoment(seed), best };
  let last = 0;
  let pendingSeconds = 0;
  let pressed = false;
  let pausePressed = false;
  status.textContent = 'Rift Relay. Press Space or tap to start. Swap orbits to grab gold and dodge spikes.';

  function startRound() {
    const roundSeed = Number.isInteger(rawSeed) ? seed : (seed + Math.imul(turn, 0x6d2b79f5));
    turn++;
    scene = { screen: 'play', round: createRound(roundSeed), best };
    pendingSeconds = 0;
    status.textContent = 'Press Space or tap to swap. Dodge late for a near miss. At stage gates, bank inside or risk a Rush outside.';
  }

  function advanceLiveRound(round) {
    const stage = round.stageIndex;
    const approaching = stageGateApproaching(round);
    const event = advanceRound(round);
    if (!approaching && stageGateApproaching(round)) {
      status.textContent = 'Stage gate ahead. Inner to bank. Outer for Rush.';
    }
    if (round.stageIndex !== stage) {
      status.textContent = 'Stage ' + (round.stageIndex + 1) + '. ' + STAGES[round.stageIndex].name;
    }
    if (event === 'bank') status.textContent = 'Bonus banked.';
    if (event === 'rush') status.textContent = 'Rush. Get three gold with at least one near miss.';
  }

  function finishRound() {
    const record = scene.round.score > best;
    if (record) { best = scene.round.score; writeBest(best); }
    scene = { ...scene, screen: 'over', best, record };
    status.textContent = 'Time is up. Score ' + scene.round.score + '. Best ' + best + '. Press Space or tap to replay.';
  }

  function togglePause() {
    if (scene.screen !== 'play' && scene.screen !== 'paused') return;
    scene.screen = scene.screen === 'play' ? 'paused' : 'play';
    pendingSeconds = 0;
    status.textContent = scene.screen === 'paused' ? 'Paused. Press Space or tap to resume.' : 'Resumed.';
  }

  window.addEventListener('keydown', (event) => {
    const primary = ['Space', 'Enter', 'ArrowUp', 'ArrowDown'].includes(event.code);
    const pause = event.code === 'KeyP' || event.code === 'Escape';
    if (!primary && !pause) return;
    event.preventDefault();
    if (event.repeat) return;
    if (pause) pausePressed = true;
    else pressed = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    if (event.isPrimary && event.button === 0) pressed = true;
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && scene.screen === 'play') togglePause();
    pressed = false;
    pausePressed = false;
    pendingSeconds = 0;
    last = 0;
  });

  function frame(now) {
    if (last) {
      const delta = Math.max(0, (now - last) / 1000);
      pendingSeconds += scene.screen === 'play' ? delta : Math.min(0.15, delta);
    }
    last = now;
    if (pausePressed) togglePause();
    else if (pressed) {
      if (scene.screen === 'play') swapOrbits(scene.round);
      else if (scene.screen === 'paused') togglePause();
      else startRound();
    }
    pausePressed = false;
    pressed = false;
    if (scene.screen === 'paused' || scene.screen === 'over') pendingSeconds = 0;
    while (pendingSeconds >= 1 / STEPS_PER_SECOND) {
      pendingSeconds -= 1 / STEPS_PER_SECOND;
      if (scene.screen === 'title') {
        pilotReplay(scene.round);
        if (scene.round.done) scene.round = findCoverMoment(seed);
      } else if (scene.screen === 'play') {
        advanceLiveRound(scene.round);
        if (scene.round.done) { finishRound(); pendingSeconds = 0; }
      }
    }
    renderer.draw(scene);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (SCREENSHOT_MODES.includes(shot)) showScreenshot(shot);
else startArcade();
