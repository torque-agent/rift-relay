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

export function stageScreenshot(mode, seed) {
  if (mode === 'start') return { screen: 'title', round: findCoverMoment(seed), best: 0 };
  let round = createRound(seed);
  const misses = mode === 'play' ? [4, 13] : [4, 13, 28, 46];
  let fallbackTick = 0;
  let framed = false;
  while (!round.done) {
    pilotReplay(round, misses);
    if (mode === 'play' && round.elapsed >= 35 && round.elapsed < 48 && round.streak >= 5 && round.reward?.gold) {
      const rewardAge = round.elapsed - round.reward.born;
      const heading = round.angle % (2 * Math.PI);
      const upcoming = round.gates.find((gate) => !gate.passed);
      if (rewardAge > 0.115 && rewardAge < 0.33) {
        if (!fallbackTick) fallbackTick = round.ticks;
        if (heading > 0.25 && heading < 2.9 && upcoming?.goldLane !== round.reward.lane) {
          framed = true;
          break;
        }
      }
    }
    if (mode === 'play' && round.elapsed >= 48) break;
  }
  if (mode === 'play' && !framed && fallbackTick) {
    round = createRound(seed);
    while (round.ticks < fallbackTick) pilotReplay(round, misses);
  }
  return { screen: mode === 'play' ? 'play' : 'over', round, best: mode === 'end' ? round.score : 0, record: mode === 'end' };
}
