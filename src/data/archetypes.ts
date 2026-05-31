import type { Archetype, PlayerRatings, Position } from '../models/Ratings';

export const OFFENSE_RATING_KEYS = [
  'insideScoring',
  'midRangeShooting',
  'threePointShooting',
  'freeThrow',
  'passing',
  'ballHandling',
  'offensiveIQ',
  'offensiveRebounding',
] as const satisfies readonly (keyof PlayerRatings)[];

export const DEFENSE_RATING_KEYS = [
  'perimeterDefense',
  'interiorDefense',
  'stealing',
  'blocking',
  'defensiveIQ',
  'defensiveRebounding',
] as const satisfies readonly (keyof PlayerRatings)[];

export const PHYSICAL_RATING_KEYS = [
  'speed',
  'strength',
  'stamina',
  'height',
  'athleticism',
] as const satisfies readonly (keyof PlayerRatings)[];

export const MENTAL_RATING_KEYS = [
  'potential',
  'consistency',
  'workEthic',
  'leadership',
  'clutch',
] as const satisfies readonly (keyof PlayerRatings)[];

export const REPORT_DETAIL_KEYS = [
  ...OFFENSE_RATING_KEYS,
  ...DEFENSE_RATING_KEYS,
  ...PHYSICAL_RATING_KEYS,
  'consistency',
  'workEthic',
  'leadership',
  'clutch',
] as const;

export const DETAIL_RATING_LABELS: Record<string, string> = {
  insideScoring: 'Inside',
  midRangeShooting: 'Mid',
  threePointShooting: '3PT',
  freeThrow: 'FT',
  passing: 'Pass',
  ballHandling: 'Handle',
  offensiveIQ: 'Off IQ',
  offensiveRebounding: 'O Reb',
  perimeterDefense: 'Per D',
  interiorDefense: 'Int D',
  stealing: 'Steal',
  blocking: 'Block',
  defensiveIQ: 'Def IQ',
  defensiveRebounding: 'D Reb',
  speed: 'Speed',
  strength: 'Strength',
  stamina: 'Stamina',
  height: 'Height',
  athleticism: 'Athleticism',
  consistency: 'Consistency',
  workEthic: 'Work Ethic',
  leadership: 'Leadership',
  clutch: 'Clutch',
};

export const POSITION_SECONDARY_OPTIONS: Record<Position, Position[]> = {
  PG: ['SG'],
  SG: ['PG', 'SF'],
  SF: ['SG', 'PF'],
  PF: ['SF', 'C'],
  C: ['PF'],
};

export type PositionTemplate = Record<keyof PlayerRatings, number>;

export const POSITION_BASE_TEMPLATES: Record<Position, PositionTemplate> = {
  PG: { insideScoring: 61, midRangeShooting: 68, threePointShooting: 71, freeThrow: 74, passing: 79, ballHandling: 81, offensiveIQ: 77, offensiveRebounding: 45, perimeterDefense: 67, interiorDefense: 45, stealing: 67, blocking: 40, defensiveIQ: 69, defensiveRebounding: 47, speed: 80, strength: 50, stamina: 75, height: 54, athleticism: 77, potential: 70, consistency: 64, workEthic: 66, leadership: 63, clutch: 64 },
  SG: { insideScoring: 66, midRangeShooting: 72, threePointShooting: 73, freeThrow: 74, passing: 65, ballHandling: 71, offensiveIQ: 72, offensiveRebounding: 48, perimeterDefense: 69, interiorDefense: 49, stealing: 68, blocking: 43, defensiveIQ: 69, defensiveRebounding: 51, speed: 76, strength: 58, stamina: 75, height: 61, athleticism: 76, potential: 70, consistency: 64, workEthic: 66, leadership: 63, clutch: 64 },
  SF: { insideScoring: 69, midRangeShooting: 70, threePointShooting: 69, freeThrow: 72, passing: 63, ballHandling: 66, offensiveIQ: 71, offensiveRebounding: 56, perimeterDefense: 70, interiorDefense: 58, stealing: 65, blocking: 51, defensiveIQ: 71, defensiveRebounding: 60, speed: 72, strength: 66, stamina: 74, height: 70, athleticism: 75, potential: 70, consistency: 64, workEthic: 66, leadership: 63, clutch: 64 },
  PF: { insideScoring: 74, midRangeShooting: 66, threePointShooting: 60, freeThrow: 69, passing: 57, ballHandling: 56, offensiveIQ: 69, offensiveRebounding: 67, perimeterDefense: 61, interiorDefense: 72, stealing: 58, blocking: 67, defensiveIQ: 72, defensiveRebounding: 71, speed: 66, strength: 75, stamina: 73, height: 79, athleticism: 69, potential: 70, consistency: 64, workEthic: 66, leadership: 63, clutch: 64 },
  C: { insideScoring: 77, midRangeShooting: 58, threePointShooting: 49, freeThrow: 65, passing: 52, ballHandling: 48, offensiveIQ: 68, offensiveRebounding: 74, perimeterDefense: 51, interiorDefense: 79, stealing: 53, blocking: 78, defensiveIQ: 74, defensiveRebounding: 77, speed: 60, strength: 82, stamina: 72, height: 88, athleticism: 66, potential: 70, consistency: 64, workEthic: 66, leadership: 63, clutch: 64 },
};

export interface SummaryWeightSet {
  overall: Record<string, number>;
  offense: Record<string, number>;
  defense: Record<string, number>;
  athleticism: Record<string, number>;
}

export const POSITION_SUMMARY_WEIGHTS: Record<Position, SummaryWeightSet> = {
  PG: {
    overall: { passing: 0.2, ballHandling: 0.2, speed: 0.15, offensiveIQ: 0.13, perimeterDefense: 0.12, threePointShooting: 0.1, midRangeShooting: 0.05, stealing: 0.03, athleticism: 0.02 },
    offense: { passing: 0.22, ballHandling: 0.22, offensiveIQ: 0.17, threePointShooting: 0.15, midRangeShooting: 0.1, insideScoring: 0.08, freeThrow: 0.06 },
    defense: { perimeterDefense: 0.34, stealing: 0.2, defensiveIQ: 0.2, speed: 0.1, interiorDefense: 0.06, defensiveRebounding: 0.05, athleticism: 0.05 },
    athleticism: { speed: 0.35, athleticism: 0.3, stamina: 0.2, height: 0.05, strength: 0.1 },
  },
  SG: {
    overall: { threePointShooting: 0.18, midRangeShooting: 0.16, perimeterDefense: 0.14, ballHandling: 0.12, speed: 0.12, insideScoring: 0.1, offensiveIQ: 0.1, stealing: 0.05, athleticism: 0.03 },
    offense: { threePointShooting: 0.23, midRangeShooting: 0.18, insideScoring: 0.15, ballHandling: 0.13, offensiveIQ: 0.12, freeThrow: 0.1, passing: 0.09 },
    defense: { perimeterDefense: 0.31, stealing: 0.18, defensiveIQ: 0.17, speed: 0.12, interiorDefense: 0.07, defensiveRebounding: 0.07, athleticism: 0.08 },
    athleticism: { speed: 0.3, athleticism: 0.3, stamina: 0.2, height: 0.08, strength: 0.12 },
  },
  SF: {
    overall: { perimeterDefense: 0.13, insideScoring: 0.13, midRangeShooting: 0.12, threePointShooting: 0.11, athleticism: 0.11, defensiveIQ: 0.1, rebounding: 0.1, speed: 0.08, ballHandling: 0.06, passing: 0.06 },
    offense: { insideScoring: 0.19, midRangeShooting: 0.17, threePointShooting: 0.15, offensiveIQ: 0.14, ballHandling: 0.1, passing: 0.09, freeThrow: 0.08, offensiveRebounding: 0.08 },
    defense: { perimeterDefense: 0.22, interiorDefense: 0.14, defensiveIQ: 0.2, defensiveRebounding: 0.14, stealing: 0.1, blocking: 0.07, athleticism: 0.07, speed: 0.06 },
    athleticism: { athleticism: 0.3, speed: 0.24, strength: 0.16, stamina: 0.18, height: 0.12 },
  },
  PF: {
    overall: { interiorDefense: 0.16, defensiveRebounding: 0.14, insideScoring: 0.14, strength: 0.12, blocking: 0.11, height: 0.1, offensiveRebounding: 0.08, athleticism: 0.06, defensiveIQ: 0.05, midRangeShooting: 0.04 },
    offense: { insideScoring: 0.24, offensiveRebounding: 0.16, midRangeShooting: 0.11, offensiveIQ: 0.11, strength: 0.1, threePointShooting: 0.08, freeThrow: 0.08, passing: 0.06, ballHandling: 0.06 },
    defense: { interiorDefense: 0.27, defensiveRebounding: 0.22, blocking: 0.16, defensiveIQ: 0.15, strength: 0.08, perimeterDefense: 0.04, athleticism: 0.04, stealing: 0.04 },
    athleticism: { strength: 0.27, athleticism: 0.22, height: 0.2, stamina: 0.17, speed: 0.14 },
  },
  C: {
    overall: { interiorDefense: 0.18, defensiveRebounding: 0.16, strength: 0.14, blocking: 0.13, insideScoring: 0.12, height: 0.11, offensiveRebounding: 0.07, defensiveIQ: 0.05, athleticism: 0.04 },
    offense: { insideScoring: 0.27, offensiveRebounding: 0.18, strength: 0.13, offensiveIQ: 0.1, freeThrow: 0.07, midRangeShooting: 0.07, passing: 0.06, height: 0.06, threePointShooting: 0.06 },
    defense: { interiorDefense: 0.31, blocking: 0.22, defensiveRebounding: 0.21, defensiveIQ: 0.13, strength: 0.06, height: 0.04, athleticism: 0.03 },
    athleticism: { strength: 0.28, height: 0.24, athleticism: 0.18, stamina: 0.16, speed: 0.14 },
  },
};

export interface TalentTier {
  name: string;
  min: number;
  max: number;
  bonus: number;
  potentialBonus: number;
}

export const TALENT_TIERS: TalentTier[] = [
  { name: 'Role Player', min: 56, max: 66, bonus: -5, potentialBonus: -4 },
  { name: 'Starter', min: 67, max: 75, bonus: 0, potentialBonus: 0 },
  { name: 'Impact Starter', min: 76, max: 82, bonus: 4, potentialBonus: 4 },
  { name: 'Star', min: 83, max: 89, bonus: 8, potentialBonus: 8 },
  { name: 'Franchise', min: 90, max: 96, bonus: 12, potentialBonus: 12 },
];

export interface ArchetypeDefinition {
  positions: Position[];
  secondaryPositions: Position[];
  mods: Partial<Record<keyof PlayerRatings, number>>;
}

export const ARCHETYPE_DEFS: Record<Archetype, ArchetypeDefinition> = {
  'Floor General': { positions: ['PG'], secondaryPositions: ['SG'], mods: { passing: 12, ballHandling: 9, offensiveIQ: 8, leadership: 6, threePointShooting: 2, insideScoring: -4, offensiveRebounding: -4 } },
  'Scoring First Guard': { positions: ['PG', 'SG'], secondaryPositions: ['SG', 'PG'], mods: { threePointShooting: 7, midRangeShooting: 7, insideScoring: 5, ballHandling: 4, passing: -4, perimeterDefense: -2 } },
  Sharpshooter: { positions: ['SG', 'SF'], secondaryPositions: ['PG', 'SF', 'PF'], mods: { threePointShooting: 12, midRangeShooting: 6, freeThrow: 5, offensiveIQ: 2, insideScoring: -5, offensiveRebounding: -4 } },
  Slasher: { positions: ['SG', 'SF'], secondaryPositions: ['PG', 'SF', 'PF'], mods: { insideScoring: 8, speed: 5, athleticism: 7, ballHandling: 4, freeThrow: 3, threePointShooting: -6 } },
  'Two-Way Guard': { positions: ['PG', 'SG'], secondaryPositions: ['SG', 'PG'], mods: { perimeterDefense: 8, stealing: 7, threePointShooting: 5, ballHandling: 4, defensiveIQ: 6, insideScoring: -2 } },
  'Lockdown Defender': { positions: ['SG', 'SF', 'PF'], secondaryPositions: ['SG', 'SF', 'PF'], mods: { perimeterDefense: 8, interiorDefense: 6, stealing: 5, blocking: 4, defensiveIQ: 8, threePointShooting: -4, passing: -2 } },
  'Point Forward': { positions: ['SF'], secondaryPositions: ['PG', 'PF'], mods: { passing: 9, ballHandling: 7, offensiveIQ: 6, midRangeShooting: 3, defensiveRebounding: 2, speed: 2 } },
  'Athletic Wing': { positions: ['SF', 'SG'], secondaryPositions: ['SG', 'PF'], mods: { athleticism: 8, speed: 5, insideScoring: 5, perimeterDefense: 4, offensiveRebounding: 1, defensiveRebounding: 2, threePointShooting: -2 } },
  'Stretch Forward': { positions: ['PF', 'SF'], secondaryPositions: ['SF', 'C'], mods: { threePointShooting: 10, midRangeShooting: 6, freeThrow: 5, insideScoring: -4, blocking: -3, strength: -2 } },
  'Post Scorer': { positions: ['PF', 'C'], secondaryPositions: ['C', 'PF'], mods: { insideScoring: 10, midRangeShooting: 4, strength: 6, offensiveIQ: 4, passing: 2, threePointShooting: -7 } },
  'Rim Protector': { positions: ['C', 'PF'], secondaryPositions: ['PF'], mods: { interiorDefense: 10, blocking: 11, height: 4, defensiveIQ: 6, perimeterDefense: -5, passing: -3 } },
  'Glass Cleaner': { positions: ['PF', 'C'], secondaryPositions: ['C', 'PF'], mods: { offensiveRebounding: 9, defensiveRebounding: 11, strength: 5, interiorDefense: 4, threePointShooting: -7, freeThrow: -3 } },
  'Stretch Big': { positions: ['C', 'PF'], secondaryPositions: ['PF'], mods: { threePointShooting: 11, midRangeShooting: 7, freeThrow: 6, passing: 2, blocking: -4, offensiveRebounding: -5 } },
  'All-Around Star': { positions: ['PG', 'SG', 'SF', 'PF', 'C'], secondaryPositions: ['SG', 'SF', 'PF'], mods: { insideScoring: 4, midRangeShooting: 4, threePointShooting: 4, passing: 4, ballHandling: 4, offensiveIQ: 4, perimeterDefense: 4, interiorDefense: 4, stealing: 4, blocking: 4, defensiveIQ: 4, defensiveRebounding: 4, speed: 4, strength: 4, stamina: 4, athleticism: 4, consistency: 4, leadership: 4, clutch: 4 } },
};

export const POSITION_ARCHETYPE_POOLS: Record<Position, Archetype[]> = {
  PG: ['Floor General', 'Scoring First Guard', 'Two-Way Guard', 'All-Around Star'],
  SG: ['Scoring First Guard', 'Sharpshooter', 'Slasher', 'Two-Way Guard', 'All-Around Star'],
  SF: ['Sharpshooter', 'Slasher', 'Lockdown Defender', 'Point Forward', 'Athletic Wing', 'Stretch Forward', 'All-Around Star'],
  PF: ['Stretch Forward', 'Post Scorer', 'Lockdown Defender', 'Glass Cleaner', 'Stretch Big', 'All-Around Star'],
  C: ['Post Scorer', 'Rim Protector', 'Glass Cleaner', 'Stretch Big', 'All-Around Star'],
};

