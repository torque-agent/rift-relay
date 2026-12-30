// Two fixed rails. Each radial gate puts gold on one orbit and spikes on the other.
export const ROUND_SECONDS = 60;
export const STEPS_PER_SECOND = 60;
export const OUTER_ORBIT = 1;
const SWITCH_SECONDS = 0.16;
const START_HEADING = -2.65;
const LOOK_AHEAD = 3.05;

export function seededRandom(seed) {
  let value = seed | 0;
  return () => {
    value = (value + 0x6d2b79f5) | 0;
    let bits = Math.imul(value ^ (value >>> 15), 1 | value);
    bits ^= bits + Math.imul(bits ^ (bits >>> 7), 61 | bits);
    return ((bits ^ (bits >>> 14)) >>> 0) / 4294967296;
  };
}

export function createRound(seed) {
  const round = {
    seed, random: seededRandom(seed), ticks: 0, elapsed: 0, remaining: ROUND_SECONDS,
    angle: START_HEADING, lane: OUTER_ORBIT, targetLane: OUTER_ORBIT, phase: 1,
    score: 0, streak: 0, bestStreak: 0, multiplier: 1, clears: 0, hits: 0,
    gates: [], motes: [], trail: [], impact: 0, swapPulse: 0, reward: null,
    nextGate: START_HEADING + 1.52, lastGoldLane: 0, laneRun: 0, gateNumber: 0, done: false,
  };
  spawnGateSequence(round);
  return round;
}

export function spawnGateSequence(round) {
  while (round.nextGate < round.angle + LOOK_AHEAD) {
    const number = ++round.gateNumber;
    const roll = round.random();
    const goldLane = number === 1 ? 0 : (round.laneRun >= 3 || roll < 0.60 ? 1 - round.lastGoldLane : round.lastGoldLane);
    round.laneRun = goldLane === round.lastGoldLane ? round.laneRun + 1 : 1;
    round.lastGoldLane = goldLane;
    round.gates.push({ number, angle: round.nextGate, goldLane, passed: false });
    round.nextGate += 1.04 + 0.16 * round.random() - 0.035 * (round.phase - 1);
  }
}

export function swapOrbits(round) {
  if (round.done) return;
  round.targetLane = 1 - round.targetLane;
  round.swapPulse = 1;
}

export function resolveGateCrossing(round, gate) {
  gate.passed = true;
  const gold = (round.lane >= 0.5 ? 1 : 0) === gate.goldLane;
  if (gold) {
    round.streak++;
    round.clears++;
    round.bestStreak = Math.max(round.bestStreak, round.streak);
    round.multiplier = Math.min(6, 1 + Math.floor((round.streak - 1) / 2));
    round.score += 100 * round.multiplier;
  } else {
    round.hits++;
    round.streak = 0;
    round.multiplier = 1;
    round.impact = 1;
  }
  round.reward = { gold, angle: gate.angle, lane: round.lane, born: round.elapsed, points: gold ? 100 * round.multiplier : 0 };
  const random = seededRandom(round.seed ^ Math.imul(gate.number, 229));
  for (let i = 0; i < (gold ? 26 : 34); i++) {
    const direction = random() * Math.PI * 2;
    const speed = 27 + random() * 155;
    round.motes.push({ gold, angle: gate.angle, lane: round.lane, born: round.elapsed,
      life: 0.29 + random() * 0.55, vx: Math.cos(direction) * speed,
      vy: Math.sin(direction) * speed, size: 1.3 + random() * 4.7 });
  }
  return gold ? 'gold' : 'hit';
}

// Integer ticks give each completed run exactly 3,600 simulation steps.
export function advanceRound(round) {
  if (round.done) return null;
  round.elapsed = ++round.ticks / STEPS_PER_SECOND;
  round.remaining = Math.max(0, ROUND_SECONDS - round.elapsed);
  round.phase = Math.min(4, 1 + Math.floor(round.elapsed / 15));
  round.angle += (0.98 + 0.19 * (round.phase - 1) + 0.003 * round.elapsed) / STEPS_PER_SECOND;
  const lateral = 1 / (SWITCH_SECONDS * STEPS_PER_SECOND);
  round.lane += Math.max(-lateral, Math.min(lateral, round.targetLane - round.lane));
  round.impact = Math.max(0, round.impact - 0.06);
  round.swapPulse = Math.max(0, round.swapPulse - 0.051);
  round.trail.push({ angle: round.angle, lane: round.lane });
  if (round.trail.length > 34) round.trail.shift();
  round.motes = round.motes.filter((mote) => round.elapsed - mote.born < mote.life);
  let event = null;
  for (const gate of round.gates) {
    if (!gate.passed && gate.angle <= round.angle) event = resolveGateCrossing(round, gate);
  }
  while (round.gates[0]?.passed && round.angle - round.gates[0].angle > 0.54) round.gates.shift();
  spawnGateSequence(round);
  round.done = round.ticks === ROUND_SECONDS * STEPS_PER_SECOND;
  return event;
}
