// One minute, four different rhythms. Gate times are fixed, lane patterns are seeded.
export const STEPS_PER_SECOND = 60;
export const STAGE_TICKS = 15 * STEPS_PER_SECOND;
export const INNER_ORBIT = 0;
export const OUTER_ORBIT = 1;
export const START_HEADING = -2.65;
export const FINISH_GOLD = 3;
const LAST_GOLD_TICK = STAGE_TICKS - 42;

export function seededRandom(seed) {
  let value = seed | 0;
  return () => {
    value = (value + 0x6d2b79f5) | 0;
    let bits = Math.imul(value ^ (value >>> 15), 1 | value);
    bits ^= bits + Math.imul(bits ^ (bits >>> 7), 61 | bits);
    return ((bits ^ (bits >>> 14)) >>> 0) / 4294967296;
  };
}

// Each phrase lists gold lanes in order. The gaps repeat with the phrase.
function warmupSingles(pickLane) {
  return [0, 1, 1, 0, pickLane(), 1, 0, 0, 1];
}

function accelPairs(pickLane) {
  const lanes = [];
  for (let pair = 0; pair < 6; pair++) {
    const first = pickLane();
    lanes.push(first, pair % 3 === 1 ? first : 1 - first);
  }
  return lanes;
}

function overrideSwitchbacks(pickLane) {
  const lanes = [];
  for (let triple = 0; triple < 5; triple++) {
    const first = pickLane();
    lanes.push(first, 1 - first, first);
  }
  return lanes;
}

function redlineBursts(pickLane) {
  const lanes = [];
  for (let burst = 0; burst < 6; burst++) {
    const first = pickLane();
    lanes.push(first, burst % 2 ? first : 1 - first, 1 - first);
  }
  return lanes;
}

// Speeds are radians per second. Start, gaps and gateTick are ticks within the stage.
export const STAGES = [
  { name: 'WARMUP',   speed: 0.99, start: 90, gaps: [64],         pattern: warmupSingles,       gateTick: 678 },
  { name: 'ACCEL',    speed: 1.22, start: 58, gaps: [39, 63],     pattern: accelPairs,           gateTick: 702 },
  { name: 'OVERRIDE', speed: 1.44, start: 48, gaps: [36, 36, 62], pattern: overrideSwitchbacks, gateTick: 726 },
  { name: 'REDLINE',  speed: 1.69, start: 42, gaps: [32, 32, 51], pattern: redlineBursts,       gateTick: 750 },
];
export const ROUND_TICKS = STAGES.length * STAGE_TICKS;
export const ROUND_SECONDS = ROUND_TICKS / STEPS_PER_SECOND;

function scheduleStageGate(addGate, gateTick) {
  addGate(gateTick, 'stageGate');
  // Bank on the inner rail and stay put, or take the outer Rush and cut back in.
  const interval = (LAST_GOLD_TICK - gateTick) / FINISH_GOLD;
  for (let i = 1; i <= FINISH_GOLD; i++) {
    addGate(gateTick + interval * i, 'gold', (i - 1) % 2);
  }
}

export function buildStageCourse(seed) {
  const random = seededRandom(seed);
  const pickLane = () => random() < 0.5 ? INNER_ORBIT : OUTER_ORBIT;
  const gates = [];
  let heading = START_HEADING;
  STAGES.forEach((stage, stageIndex) => {
    function addGate(offset, kind, goldLane) {
      gates.push({
        number: gates.length + 1, kind, goldLane, stageIndex,
        tick: stageIndex * STAGE_TICKS + offset,
        angle: heading + offset * stage.speed / STEPS_PER_SECOND,
      });
    }
    let tick = stage.start;
    stage.pattern(pickLane).forEach((lane, i) => {
      addGate(tick, 'gold', lane);
      tick += stage.gaps[i % stage.gaps.length];
    });
    scheduleStageGate(addGate, stage.gateTick);
    heading += STAGE_TICKS * stage.speed / STEPS_PER_SECOND;
  });
  return gates;
}
