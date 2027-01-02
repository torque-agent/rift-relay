// Combo charge survives stage changes. Only a spike resets the chain.
import { FINISH_GOLD, INNER_ORBIT } from './stage-course.js';

export const MAX_MULTIPLIER = 6;
export const CHARGE_PER_LEVEL = 3;
export const GOLD_POINTS = 100;
export const NEAR_MISS_BONUS = 50;
export const BANK_BONUS = 400;
export const RUSH_BONUS = 1500;

export function createScorecard() {
  return {
    score: 0, clears: 0, hits: 0, nearMisses: 0, streak: 0, bestStreak: 0,
    multiplier: 1, comboCharge: 0, stageResults: [],
  };
}

function buildComboMultiplier(round, nearMiss) {
  round.streak++;
  round.bestStreak = Math.max(round.bestStreak, round.streak);
  if (round.multiplier === MAX_MULTIPLIER) return;
  round.comboCharge += nearMiss ? 2 : 1;
  if (round.comboCharge >= CHARGE_PER_LEVEL) {
    round.multiplier++;
    round.comboCharge -= CHARGE_PER_LEVEL;
    if (round.multiplier === MAX_MULTIPLIER) round.comboCharge = 0;
  }
}

function breakCombo(round) {
  round.hits++;
  round.streak = 0;
  round.comboCharge = 0;
  round.multiplier = 1;
}

export function chooseStageGateRoute(round, lane) {
  const bank = lane === INNER_ORBIT;
  const result = {
    route: bank ? 'bank' : 'rush', outcome: bank ? 'banked' : 'active',
    gold: 0, nearMiss: false, bonus: bank ? BANK_BONUS : 0,
  };
  round.stageResults[round.stageIndex] = result;
  round.score += result.bonus;
  return { type: result.route, points: result.bonus };
}

// The Rush pot is separate from ordinary pickups. A failed bet never takes back gold.
function resolveRushChallenge(round, hit, nearMiss) {
  const result = round.stageResults[round.stageIndex];
  if (result?.outcome !== 'active') return;
  if (hit) {
    result.outcome = 'crashed';
    return;
  }
  result.gold++;
  result.nearMiss ||= nearMiss;
  if (result.gold === FINISH_GOLD) {
    result.outcome = result.nearMiss ? 'won' : 'noNearMiss';
    result.bonus = result.nearMiss ? RUSH_BONUS : 0;
    round.score += result.bonus;
  }
}

export function scoreGoldOrSpike(round, hit, nearMiss) {
  resolveRushChallenge(round, hit, nearMiss);
  if (hit) {
    breakCombo(round);
    return { type: 'hit', points: 0 };
  }
  round.clears++;
  if (nearMiss) round.nearMisses++;
  buildComboMultiplier(round, nearMiss);
  const points = (GOLD_POINTS + (nearMiss ? NEAR_MISS_BONUS : 0)) * round.multiplier;
  round.score += points;
  return { type: nearMiss ? 'nearMiss' : 'gold', points };
}
