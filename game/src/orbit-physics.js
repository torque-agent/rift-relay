import {
  buildStageCourse, OUTER_ORBIT, ROUND_SECONDS, ROUND_TICKS, STAGES, STAGE_TICKS,
  START_HEADING, STEPS_PER_SECOND,
} from './stage-course.js';
import { chooseStageGateRoute, createScorecard, scoreGoldOrSpike } from './relay-scoring.js';

export const SWITCH_TICKS = 10;
export const FIRST_SAFE_TICK = SWITCH_TICKS / 2 + 1;
const LOOK_AHEAD = 3.65;

export function createRound(seed) {
  return {
    seed, ticks: 0, elapsed: 0, remaining: ROUND_SECONDS,
    angle: START_HEADING, lane: OUTER_ORBIT, targetLane: OUTER_ORBIT,
    laneStep: SWITCH_TICKS, swapStarted: null, stageIndex: 0,
    gates: buildStageCourse(seed), nextGateIndex: 0, done: false,
    ...createScorecard(), trail: [], impact: 0, swapPulse: 0, reward: null,
  };
}

export function nextGate(round) {
  return round.gates[round.nextGateIndex];
}

export function visibleGates(round) {
  const visible = [];
  for (let i = round.nextGateIndex; i < round.gates.length; i++) {
    const gate = round.gates[i];
    if (gate.angle - round.angle > LOOK_AHEAD) break;
    visible.push(gate);
  }
  return visible;
}

export function stageGateApproaching(round) {
  const stage = STAGES[round.stageIndex];
  const untilGate = round.stageIndex * STAGE_TICKS + stage.gateTick - round.ticks;
  return untilGate > 0 && untilGate <= 2 * STEPS_PER_SECOND;
}

export function swapOrbits(round) {
  if (round.done) return;
  // Reversing halfway is legal but cannot manufacture a fresh near miss.
  round.swapStarted = round.lane === round.targetLane ? round.ticks : null;
  round.targetLane = 1 - round.targetLane;
  round.swapPulse = 1;
}

function occupiedOrbit(round) {
  // At the exact midpoint the courier hasn't cleared the departure rail yet.
  if (round.lane === 0.5) return 1 - round.targetLane;
  return round.lane > 0.5 ? 1 : 0;
}

function isNearMiss(round, gate) {
  if (round.swapStarted === null || round.targetLane !== gate.goldLane) return false;
  const travel = gate.tick - round.swapStarted;
  return travel >= FIRST_SAFE_TICK && travel <= SWITCH_TICKS;
}

function resolveGateCrossing(round, gate) {
  const lane = occupiedOrbit(round);
  const result = gate.kind === 'stageGate'
    ? chooseStageGateRoute(round, lane)
    : scoreGoldOrSpike(round, lane !== gate.goldLane, isNearMiss(round, gate));
  if (result.type === 'hit') round.impact = 1;
  round.reward = { ...result, gate, lane: round.lane, born: round.elapsed };
  return result.type;
}

export function advanceRound(round) {
  if (round.done) return null;
  round.angle += STAGES[round.stageIndex].speed / STEPS_PER_SECOND;
  round.ticks++;
  round.elapsed = round.ticks / STEPS_PER_SECOND;
  round.remaining = (ROUND_TICKS - round.ticks) / STEPS_PER_SECOND;
  round.stageIndex = Math.min(STAGES.length - 1, Math.floor(round.ticks / STAGE_TICKS));
  round.laneStep += Math.sign(round.targetLane * SWITCH_TICKS - round.laneStep);
  round.lane = round.laneStep / SWITCH_TICKS;
  round.impact = Math.max(0, round.impact - 0.06);
  round.swapPulse = Math.max(0, round.swapPulse - 0.051);
  round.trail.push({ angle: round.angle, lane: round.lane });
  if (round.trail.length > 34) round.trail.shift();

  round.done = round.ticks === ROUND_TICKS;
  const gate = nextGate(round);
  if (gate?.tick === round.ticks) {
    round.nextGateIndex++;
    return resolveGateCrossing(round, gate);
  }
  return null;
}
