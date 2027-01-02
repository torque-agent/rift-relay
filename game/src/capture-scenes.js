// Title demo and photo stops share one real run. The pilot can only press swap.
import { advanceRound, createRound, nextGate, swapOrbits } from './orbit-physics.js';
import { INNER_ORBIT, OUTER_ORBIT, STAGES } from './stage-course.js';

const MISREADS = new Set([4, 18, 35, 58]);
const LATE_SWAPS = new Set([9, 20, 24, 32, 37, 44, 46, 66, 68, 70]);
const ROUTES = [INNER_ORBIT, OUTER_ORBIT, OUTER_ORBIT, OUTER_ORBIT];

export function pilotReplay(round) {
  const gate = nextGate(round);
  if (gate) {
    const fork = gate.kind === 'stageGate';
    const lane = fork ? ROUTES[gate.stageIndex]
      : MISREADS.has(gate.number) ? 1 - gate.goldLane : gate.goldLane;
    const lead = fork ? 60 : LATE_SWAPS.has(gate.number) ? 8 : 24;
    if (gate.tick - round.ticks <= lead && lane !== round.targetLane) swapOrbits(round);
  }
  return advanceRound(round);
}

export function findCoverMoment(seed) {
  const round = createRound(seed);
  while (round.ticks < 235) pilotReplay(round);
  return round;
}

// Stop after the action, while the trail, sparks and scoring callout are still visible.
const MOMENTS = {
  gate:   r => r.stageIndex === 0 && nextGate(r)?.kind === 'stageGate' && nextGate(r).tick - r.ticks === 34,
  play:   r => r.stageIndex === 2 && nextGate(r)?.kind === 'stageGate' && r.reward?.type === 'nearMiss',
  rush:   r => r.stageIndex === 2 && r.stageResults[2]?.gold === 1,
  payout: r => r.stageIndex === STAGES.length - 1 && r.stageResults[r.stageIndex]?.outcome === 'won',
};

export const SCREENSHOT_MODES = ['start', ...Object.keys(MOMENTS), 'end'];

export function stageScreenshot(mode, seed = 1) {
  if (mode === 'start') return { screen: 'title', round: findCoverMoment(seed), best: 0 };
  const round = createRound(seed);
  const stop = MOMENTS[mode];
  while (!round.done) {
    pilotReplay(round);
    if (stop?.(round)) {
      for (let i = 0; i < 15; i++) pilotReplay(round);
      return { screen: 'play', round, best: 0 };
    }
  }
  return { screen: 'over', round, best: round.score, record: true };
}
