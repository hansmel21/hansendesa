export type Position = 'PG' | 'SG' | 'SF' | 'PF' | 'C';

export type Archetype =
  | 'Floor General'
  | 'Scoring First Guard'
  | 'Sharpshooter'
  | 'Slasher'
  | 'Two-Way Guard'
  | 'Lockdown Defender'
  | 'Point Forward'
  | 'Athletic Wing'
  | 'Stretch Forward'
  | 'Post Scorer'
  | 'Rim Protector'
  | 'Glass Cleaner'
  | 'Stretch Big'
  | 'All-Around Star';

export type LeagueLevel = 'primary' | 'secondary';

export type OffensiveSchemeId =
  | 'balancedOffense'
  | 'threePointHeavy'
  | 'insideFocus'
  | 'pickAndRoll'
  | 'fastPace'
  | 'slowHalfCourt'
  | 'starIsolation'
  | 'motionOffense';

export type DefensiveSchemeId =
  | 'balancedDefense'
  | 'manToMan'
  | 'zoneDefense'
  | 'fullCourtPress'
  | 'packThePaint'
  | 'perimeterPressure'
  | 'switchEverything'
  | 'protectTheRim';

export interface PlayerRatings {
  insideScoring: number;
  midRangeShooting: number;
  threePointShooting: number;
  freeThrow: number;
  passing: number;
  ballHandling: number;
  offensiveIQ: number;
  offensiveRebounding: number;
  perimeterDefense: number;
  interiorDefense: number;
  stealing: number;
  blocking: number;
  defensiveIQ: number;
  defensiveRebounding: number;
  speed: number;
  strength: number;
  stamina: number;
  height: number;
  athleticism: number;
  potential: number;
  consistency: number;
  workEthic: number;
  leadership: number;
  clutch: number;
}

export interface PlayerSummaryRatings {
  overallRating: number;
  offenseRating: number;
  defenseRating: number;
  athleticismRating: number;
  potentialRating: number;
}

export interface CoachRatings {
  offense: number;
  defense: number;
  development: number;
  recruiting: number;
  discipline: number;
  rotationManagement: number;
  motivation: number;
}
