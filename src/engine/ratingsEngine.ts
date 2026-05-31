import { ARCHETYPE_DEFS, POSITION_ARCHETYPE_POOLS, POSITION_BASE_TEMPLATES, POSITION_SECONDARY_OPTIONS, POSITION_SUMMARY_WEIGHTS, TALENT_TIERS, type TalentTier } from '../data/archetypes';
import type { Archetype, PlayerRatings, PlayerSummaryRatings, Position } from '../models/Ratings';
import { clampRating, weightedAverage } from '../utils/math';
import { hashString, stableInt, stableUnit } from '../utils/random';

export interface PlayerProfileContext {
  position?: Position;
}

export interface GeneratedPlayerProfile {
  primaryPosition: Position;
  secondaryPosition: Position | null;
  primaryArchetype: Archetype;
  secondaryArchetype: Archetype | null;
  talentTier: string;
  developmentAgeCap: number;
  ratings: PlayerRatings;
  summaryRatings: PlayerSummaryRatings & {
    shootingRating: number;
    reboundingRating: number;
    mentalRating: number;
  };
}

export function averageRatingKeys(ratings: Partial<PlayerRatings>, keys: readonly (keyof PlayerRatings)[]): number {
  const total = keys.reduce((sum, key) => sum + (ratings[key] || 0), 0);
  return clampRating(total / Math.max(1, keys.length));
}

export function weightedRating<
  TRatings extends object,
  TKey extends Extract<keyof TRatings, string>,
>(
  ratings: TRatings,
  weights: Partial<Record<TKey, number>>,
): number {
  const entries = Object.entries(weights) as Array<[TKey, number]>;
  const totalWeight = entries.reduce((sum, [, weight]) => sum + weight, 0) || 1;
  return clampRating(weightedAverage(entries.map(([key, weight]) => ({ value: Number(ratings[key] ?? 0), weight })), totalWeight));
}

export function inferTalentTier(target: number): TalentTier {
  return TALENT_TIERS.find((tier) => target >= tier.min && target <= tier.max) || TALENT_TIERS[TALENT_TIERS.length - 1];
}

export function chooseTalentTier(seed: string, isYouth = false, overallSeed: number | null = null): TalentTier {
  if (overallSeed != null) {
    return inferTalentTier(overallSeed);
  }
  const roll = stableUnit(`${seed}:tier`);
  if (isYouth) {
    if (roll < 0.35) return TALENT_TIERS[0];
    if (roll < 0.68) return TALENT_TIERS[1];
    if (roll < 0.88) return TALENT_TIERS[2];
    if (roll < 0.97) return TALENT_TIERS[3];
    return TALENT_TIERS[4];
  }
  if (roll < 0.42) return TALENT_TIERS[0];
  if (roll < 0.77) return TALENT_TIERS[1];
  if (roll < 0.93) return TALENT_TIERS[2];
  if (roll < 0.985) return TALENT_TIERS[3];
  return TALENT_TIERS[4];
}

export function choosePrimaryArchetype(position: Position, seed: string, tierName: string): Archetype {
  const pool = POSITION_ARCHETYPE_POOLS[position] || POSITION_ARCHETYPE_POOLS.SF;
  const starBias = tierName === 'Franchise' || tierName === 'Star';
  if (starBias && stableUnit(`${seed}:all-around`) > 0.72) {
    return 'All-Around Star';
  }
  return pool[hashString(`${seed}:arch`) % pool.length];
}

export function chooseSecondaryPosition(position: Position, archetype: Archetype, seed: string): Position | null {
  const options = ARCHETYPE_DEFS[archetype]?.secondaryPositions || POSITION_SECONDARY_OPTIONS[position] || [];
  if (!options.length || stableUnit(`${seed}:secondaryPos`) > 0.42) {
    return null;
  }
  return options[hashString(`${seed}:secondaryPosChoice`) % options.length];
}

export function chooseSecondaryArchetype(position: Position, primaryArchetype: Archetype, seed: string): Archetype | null {
  if (stableUnit(`${seed}:secondaryArch`) > 0.36) {
    return null;
  }
  const pool = (POSITION_ARCHETYPE_POOLS[position] || []).filter((name) => name !== primaryArchetype);
  return pool.length ? pool[hashString(`${seed}:secondaryArchChoice`) % pool.length] : null;
}

export function summarizeDetailedRatings(ratings: PlayerRatings, context: PlayerProfileContext = {}): GeneratedPlayerProfile['summaryRatings'] {
  const position = context.position || 'SF';
  const weightSet = POSITION_SUMMARY_WEIGHTS[position] || POSITION_SUMMARY_WEIGHTS.SF;
  const offenseRating = weightedRating(ratings, weightSet.offense);
  const defenseRating = weightedRating(ratings, weightSet.defense);
  const athleticismRating = weightedRating(ratings, weightSet.athleticism);
  const shootingRating = averageRatingKeys(ratings, ['midRangeShooting', 'threePointShooting', 'freeThrow']);
  const reboundingRating = averageRatingKeys(ratings, ['offensiveRebounding', 'defensiveRebounding']);
  const mentalRating = averageRatingKeys(ratings, ['consistency', 'workEthic', 'leadership', 'clutch']);
  const overallInputs = {
    ...ratings,
    athleticism: athleticismRating,
    passing: ratings.passing,
    ballHandling: ratings.ballHandling,
    rebounding: reboundingRating,
  };
  const overallRating = weightedRating(overallInputs, weightSet.overall);
  return {
    overallRating,
    offenseRating,
    defenseRating,
    athleticismRating,
    potentialRating: ratings.potential,
    shootingRating,
    reboundingRating,
    mentalRating,
  };
}

export interface CreateDetailedRatingsInput {
  seed: string;
  position: Position;
  overallSeed?: number | null;
  potentialSeed?: number | null;
  age: number;
  isYouth?: boolean;
  offenseBoost?: number;
  defenseBoost?: number;
  primaryArchetype: Archetype;
  talentTier?: TalentTier;
}

export function createDetailedRatings(input: CreateDetailedRatingsInput): PlayerRatings {
  const {
    seed,
    position,
    overallSeed = null,
    potentialSeed = null,
    age,
    isYouth = false,
    offenseBoost = 0,
    defenseBoost = 0,
    primaryArchetype,
    talentTier,
  } = input;
  const template = POSITION_BASE_TEMPLATES[position] || POSITION_BASE_TEMPLATES.SF;
  const archetypeMods = ARCHETYPE_DEFS[primaryArchetype]?.mods || {};
  const tier = talentTier || chooseTalentTier(seed, isYouth, overallSeed);
  const target = overallSeed ?? clampRating(stableInt(`${seed}:target`, tier.min, tier.max), 45, 99);
  const anchorShift = Math.round((target - 72) * 0.45) + tier.bonus;
  const makeRating = (key: keyof PlayerRatings, baseSpread = 7, min = 40, max = 99): number => {
    const offenseAdjustment = ['insideScoring', 'midRangeShooting', 'threePointShooting', 'freeThrow', 'passing', 'ballHandling', 'offensiveIQ', 'offensiveRebounding'].includes(key) ? offenseBoost : 0;
    const defenseAdjustment = ['perimeterDefense', 'interiorDefense', 'stealing', 'blocking', 'defensiveIQ', 'defensiveRebounding'].includes(key) ? defenseBoost : 0;
    const base = (template[key] || 65) + anchorShift + (archetypeMods[key] || 0) + offenseAdjustment + defenseAdjustment;
    return clampRating(base + stableInt(`${seed}:${key}`, -baseSpread, baseSpread), min, max);
  };
  const agePotentialBoost = age <= 18 ? 10 : age <= 21 ? 7 : age <= 24 ? 4 : age >= 30 ? -5 : age >= 27 ? -2 : 1;
  const workEthic = clampRating(66 + tier.bonus + stableInt(`${seed}:workEthic`, -8, 10) + (isYouth ? 2 : 0));
  const consistency = clampRating(64 + Math.round(tier.bonus * 0.5) + stableInt(`${seed}:consistency`, -10, 8));
  const leadership = clampRating(63 + stableInt(`${seed}:leadership`, -8, 8) + (age >= 27 ? 4 : 0) + (primaryArchetype === 'Floor General' ? 4 : 0));
  const clutch = clampRating(64 + stableInt(`${seed}:clutch`, -8, 9) + (tier.name === 'Franchise' ? 3 : 0));
  return {
    insideScoring: makeRating('insideScoring'),
    midRangeShooting: makeRating('midRangeShooting'),
    threePointShooting: makeRating('threePointShooting'),
    freeThrow: makeRating('freeThrow'),
    passing: makeRating('passing'),
    ballHandling: makeRating('ballHandling'),
    offensiveIQ: makeRating('offensiveIQ'),
    offensiveRebounding: makeRating('offensiveRebounding'),
    perimeterDefense: makeRating('perimeterDefense'),
    interiorDefense: makeRating('interiorDefense'),
    stealing: makeRating('stealing'),
    blocking: makeRating('blocking'),
    defensiveIQ: makeRating('defensiveIQ'),
    defensiveRebounding: makeRating('defensiveRebounding'),
    speed: makeRating('speed'),
    strength: makeRating('strength'),
    stamina: makeRating('stamina'),
    height: makeRating('height', 5, 45, 99),
    athleticism: makeRating('athleticism'),
    consistency,
    workEthic,
    leadership,
    clutch,
    potential: clampRating((potentialSeed ?? target + tier.potentialBonus + agePotentialBoost + Math.round((workEthic - 70) * 0.2) + stableInt(`${seed}:potential`, -6, 8)) + (isYouth ? 3 : 0), 45, 99),
  };
}

export interface BuildPlayerProfileInput {
  seed: string;
  position: Position;
  age: number;
  overallSeed?: number | null;
  potentialSeed?: number | null;
  isYouth?: boolean;
  offenseBoost?: number;
  defenseBoost?: number;
  primaryArchetype?: Archetype | null;
  secondaryPosition?: Position | null;
  secondaryArchetype?: Archetype | null;
}

export function buildPlayerProfile(input: BuildPlayerProfileInput): GeneratedPlayerProfile {
  const {
    seed,
    position,
    age,
    overallSeed = null,
    potentialSeed = null,
    isYouth = false,
    offenseBoost = 0,
    defenseBoost = 0,
    primaryArchetype = null,
    secondaryPosition = undefined,
    secondaryArchetype = undefined,
  } = input;
  const talentTier = chooseTalentTier(seed, isYouth, overallSeed);
  const primaryArch = primaryArchetype || choosePrimaryArchetype(position, seed, talentTier.name);
  const secondPos = secondaryPosition === undefined ? chooseSecondaryPosition(position, primaryArch, seed) : secondaryPosition;
  const secondArch = secondaryArchetype === undefined ? chooseSecondaryArchetype(position, primaryArch, seed) : secondaryArchetype;
  const ratings = createDetailedRatings({
    seed,
    position,
    overallSeed,
    potentialSeed,
    age,
    isYouth,
    offenseBoost,
    defenseBoost,
    primaryArchetype: primaryArch,
    talentTier,
  });
  const summaryRatings = summarizeDetailedRatings(ratings, { position });
  const developmentAgeCap = Math.max(20, Math.min(32, 24 + Math.round((ratings.potential - 70) / 8) + Math.round((ratings.workEthic - 70) / 12) + stableInt(`${seed}:devcap`, -4, 4)));
  return {
    primaryPosition: position,
    secondaryPosition: secondPos,
    primaryArchetype: primaryArch,
    secondaryArchetype: secondArch,
    talentTier: talentTier.name,
    developmentAgeCap,
    ratings,
    summaryRatings,
  };
}
