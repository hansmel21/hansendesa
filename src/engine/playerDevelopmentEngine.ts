import type { CareerSave } from '../models/CareerSave';
import type { Player } from '../models/Player';
import type { PlayerRatings } from '../models/Ratings';
import { summarizeDetailedRatings } from './ratingsEngine';
import { clampRating } from '../utils/math';

// Skill ratings that can grow or slowly decline
const SKILL_RATINGS: (keyof PlayerRatings)[] = [
  'insideScoring',
  'midRangeShooting',
  'threePointShooting',
  'freeThrow',
  'passing',
  'ballHandling',
  'offensiveIQ',
  'perimeterDefense',
  'interiorDefense',
  'stealing',
  'blocking',
  'defensiveIQ',
  'offensiveRebounding',
  'defensiveRebounding',
  'clutch',
  'consistency',
  'leadership',
];

// Athletic ratings that decline first and fastest
const ATHLETIC_RATINGS: (keyof PlayerRatings)[] = [
  'speed',
  'athleticism',
  'stamina',
  'strength',
];

/**
 * Deterministic pseudo-random float [0, 1) derived from a string seed.
 * Same seed always returns the same value — no Math.random() here.
 */
function seededFloat(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = ((hash << 5) - hash) + seed.charCodeAt(i);
    hash |= 0;
  }
  return (Math.abs(hash) % 100000) / 100000;
}

function pickN<T>(arr: T[], n: number, seed: string): T[] {
  const copy = [...arr];
  copy.sort((a, b) => seededFloat(`${seed}:${String(a)}`) - seededFloat(`${seed}:${String(b)}`));
  return copy.slice(0, Math.min(n, copy.length));
}

function developPlayer(player: Player, season: number): Player {
  const age = player.age;
  const ageCap = player.developmentAgeCap || 27;
  const workEthic = player.ratings.workEthic || 65;
  const seed = `${player.id}:${season}:dev`;

  const newRatings: PlayerRatings = { ...player.ratings };

  if (age < ageCap) {
    // Growth phase — young players improve
    const isBreakout = seededFloat(`${seed}:breakout`) < 0.06; // 6% chance of big leap
    const workBonus = Math.max(0, Math.round((workEthic - 65) / 20)); // 0–3 from work ethic
    const numKeys = isBreakout ? 3 : 2;
    const growthKeys = pickN(SKILL_RATINGS, numKeys, `${seed}:growth`);

    for (const key of growthKeys) {
      const base = isBreakout
        ? Math.floor(seededFloat(`${seed}:${key}:bo`) * 4) + 3 // +3 to +6
        : Math.floor(seededFloat(`${seed}:${key}:gr`) * 2) + 1; // +1 to +2
      const delta = Math.max(0, base + workBonus);
      (newRatings[key] as number) = clampRating((newRatings[key] as number) + delta);
    }
  } else if (age < ageCap + 2) {
    // Prime plateau — tiny chance of +1 on one skill
    if (seededFloat(`${seed}:prime`) < 0.30) {
      const [key] = pickN(SKILL_RATINGS, 1, `${seed}:prime`);
      (newRatings[key] as number) = clampRating((newRatings[key] as number) + 1);
    }
  } else {
    // Decline phase — athletic ratings go first
    const athleticDeclineCount = age >= 33 ? 2 : 1;
    const declineAthletic = pickN(ATHLETIC_RATINGS, athleticDeclineCount, `${seed}:decline`);
    for (const key of declineAthletic) {
      const delta = age >= 33 ? 2 : 1;
      (newRatings[key] as number) = clampRating((newRatings[key] as number) - delta);
    }
    // At 32+ skills also start to slip (40% chance per season)
    if (age >= 32 && seededFloat(`${seed}:skillDecline`) < 0.40) {
      const [key] = pickN(SKILL_RATINGS, 1, `${seed}:skillKey`);
      (newRatings[key] as number) = clampRating((newRatings[key] as number) - 1);
    }
  }

  const summary = summarizeDetailedRatings(newRatings, { position: player.primaryPosition });

  return {
    ...player,
    age: player.age + 1,
    ratings: newRatings,
    overallRating: summary.overallRating,
    offenseRating: summary.offenseRating,
    defenseRating: summary.defenseRating,
    potentialRating: summary.potentialRating,
  };
}

/**
 * Applies end-of-season player development to every player on every team.
 * Ages players +1 and commits rating changes deterministically.
 * Returns a new CareerSave — does not mutate in place.
 */
export function commitPlayerDevelopment(careerSave: CareerSave): CareerSave {
  const season = careerSave.state.season;

  const nextTeams = careerSave.state.teams.map((team) => ({
    ...team,
    roster: team.roster.map((player) => developPlayer(player, season)),
  }));

  const nextPlayers = nextTeams.flatMap((team) => team.roster);

  return {
    ...careerSave,
    state: {
      ...careerSave.state,
      teams: nextTeams,
      players: nextPlayers,
    },
  };
}
