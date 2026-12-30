// One-key start, orbit switching and replay. The tab pauses if it loses visibility.
import { advanceRound, createRound, STEPS_PER_SECOND, swapOrbits } from './orbit-physics.js';
import { findCoverMoment, pilotReplay, stageScreenshot } from './capture-scenes.js';
import { createArcadeRenderer } from './arcade-screens.js';

const BEST_KEY = 'rift-relay.best.v1';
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
  const scene = stageScreenshot(mode, Number.isInteger(rawSeed) ? seed : 1, params.get('view') || 'v1');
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
  let bank = 0;
  let pressed = false;
  let pausePressed = false;
  status.textContent = 'Rift Relay. Press Space or tap to start. Swap orbits to grab gold and dodge spikes.';

  function startRound() {
    const roundSeed = Number.isInteger(rawSeed) ? seed : (seed + Math.imul(turn, 0x6d2b79f5));
    turn++;
    scene = { screen: 'play', round: createRound(roundSeed), best };
    bank = 0;
    status.textContent = 'Round started. Press Space or tap to swap orbits.';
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
    bank = 0;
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
    bank = 0;
    last = 0;
  });

  function frame(now) {
    if (last) {
      const delta = Math.max(0, (now - last) / 1000);
      bank += scene.screen === 'play' ? delta : Math.min(0.15, delta);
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
    if (scene.screen === 'paused' || scene.screen === 'over') bank = 0;
    while (bank >= 1 / STEPS_PER_SECOND) {
      bank -= 1 / STEPS_PER_SECOND;
      if (scene.screen === 'title') {
        pilotReplay(scene.round);
        if (scene.round.done) scene.round = findCoverMoment(seed);
      } else if (scene.screen === 'play') {
        advanceRound(scene.round);
        if (scene.round.done) { finishRound(); bank = 0; }
      }
    }
    renderer.draw(scene);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (['start', 'play', 'end'].includes(shot)) showScreenshot(shot);
else startArcade();
