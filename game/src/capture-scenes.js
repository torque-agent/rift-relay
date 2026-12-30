// Screenshot cues drive the same input and simulation as a live run. No scores or effects are injected.
import { advanceRound, createRound, swapOrbits } from './orbit-physics.js';

export function pilotReplay(round, misses = []) {
  const gate = round.gates.find((candidate) => !candidate.passed);
  if (gate && gate.angle - round.angle < 0.96) {
    const lane = misses.includes(gate.number) ? 1 - gate.goldLane : gate.goldLane;
    if (lane !== round.targetLane) swapOrbits(round);
  }
  return advanceRound(round);
}

export function findCoverMoment(seed) {
  const round = createRound(seed);
  while (round.ticks < 250) pilotReplay(round);
  return round;
}

// All three in-round views use the same pilot and mistakes as the final scorecard.
export function stageScreenshot(mode, seed, view = 'v1') {
  const round = createRound(seed);
  const title = mode === 'start';
  const end = mode === 'end';
  const stop = title ? 529 : view === 'alt' ? 3039 : 2934;
  const misses = title ? [] : [4, 13, 28, 46];
  while (!round.done && (end || round.ticks < stop)) pilotReplay(round, misses);
  return { screen: title ? 'title' : end ? 'over' : 'play', round,
    best: end ? round.score : 0, record: end, capture: view };
}
