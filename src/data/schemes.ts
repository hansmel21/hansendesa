import type { DefensiveSchemeId, OffensiveSchemeId } from '../models/Ratings';

export interface OffensiveSchemeDefinition {
  id: OffensiveSchemeId;
  label: string;
  description: string;
  pace: number;
  variance: number;
  usageConcentration: number;
  turnoverRisk: number;
  fastBreakBoost: number;
  reboundEmphasis: number;
  foulDraw: number;
  iqBonus: number;
  threeMod: number;
  paintMod: number;
  assistMod: number;
  actionBias: Record<string, number>;
}

export interface DefensiveSchemeDefinition {
  id: DefensiveSchemeId;
  label: string;
  description: string;
  paceImpact: number;
  pressure: number;
  turnoverMod: number;
  reboundEmphasis: number;
  foulRisk: number;
  threeDefense: number;
  paintDefense: number;
  helpDefense: number;
  rimProtection: number;
  driveContainment: number;
  switchDemand: number;
  zoneHelp: number;
}

export const OFFENSIVE_SCHEMES: Record<OffensiveSchemeId, OffensiveSchemeDefinition> = {
  balancedOffense: { id: 'balancedOffense', label: 'Balanced Offense', description: 'No major bonus or penalty. Keeps the playbook open.', pace: 0, variance: 0, usageConcentration: 1, turnoverRisk: 0, fastBreakBoost: 0.02, reboundEmphasis: 0, foulDraw: 0, iqBonus: 0, threeMod: 0, paintMod: 0, assistMod: 2, actionBias: { three: 1, mid: 0.95, drive: 1, post: 0.9, pnr: 1, iso: 0.85, fastbreak: 0.75, assist: 1.05, putback: 0.75 } },
  threePointHeavy: { id: 'threePointHeavy', label: 'Three-Point Heavy', description: 'More threes and spacing. Stronger with good shooters, higher variance.', pace: 2, variance: 5, usageConcentration: 0.95, turnoverRisk: 1, fastBreakBoost: 0.03, reboundEmphasis: -1, foulDraw: -1, iqBonus: 0, threeMod: 5, paintMod: -3, assistMod: 2, actionBias: { three: 1.55, mid: 0.55, drive: 0.92, post: 0.45, pnr: 1.15, iso: 0.9, fastbreak: 0.85, assist: 1.18, putback: 0.58 } },
  insideFocus: { id: 'insideFocus', label: 'Inside Focus', description: 'Drives, post-ups, and paint pressure. Draws more fouls, tests rim protection.', pace: -1, variance: 1, usageConcentration: 1, turnoverRisk: 1, fastBreakBoost: 0.01, reboundEmphasis: 2, foulDraw: 3, iqBonus: 0, threeMod: -2, paintMod: 5, assistMod: 1, actionBias: { three: 0.72, mid: 0.7, drive: 1.28, post: 1.25, pnr: 1.02, iso: 0.85, fastbreak: 0.62, assist: 0.96, putback: 1.15 } },
  pickAndRoll: { id: 'pickAndRoll', label: 'Pick and Roll', description: 'Boosts guards, passers, and bigs who can finish in space.', pace: 1, variance: 1, usageConcentration: 1.05, turnoverRisk: 2, fastBreakBoost: 0.02, reboundEmphasis: 0, foulDraw: 1, iqBonus: 1, threeMod: 1, paintMod: 2, assistMod: 4, actionBias: { three: 1.02, mid: 0.68, drive: 1.06, post: 0.5, pnr: 1.62, iso: 0.7, fastbreak: 0.72, assist: 1.22, putback: 0.65 } },
  fastPace: { id: 'fastPace', label: 'Fast Pace', description: 'More possessions, more transition, more volatility and turnovers.', pace: 5, variance: 4, usageConcentration: 0.96, turnoverRisk: 3, fastBreakBoost: 0.09, reboundEmphasis: -1, foulDraw: 0, iqBonus: -1, threeMod: 1, paintMod: 1, assistMod: 1, actionBias: { three: 1.08, mid: 0.78, drive: 1.1, post: 0.45, pnr: 0.95, iso: 0.82, fastbreak: 1.55, assist: 1.02, putback: 0.7 } },
  slowHalfCourt: { id: 'slowHalfCourt', label: 'Slow Half-Court', description: 'Fewer possessions, cleaner half-court sets, less randomness with high IQ teams.', pace: -4, variance: -3, usageConcentration: 1.02, turnoverRisk: -1, fastBreakBoost: -0.01, reboundEmphasis: 0, foulDraw: 0, iqBonus: 3, threeMod: 0, paintMod: 0, assistMod: 2, actionBias: { three: 0.92, mid: 1.05, drive: 0.88, post: 1.02, pnr: 1.08, iso: 0.98, fastbreak: 0.34, assist: 1.12, putback: 0.7 } },
  starIsolation: { id: 'starIsolation', label: 'Star Isolation', description: 'Your best scorer gets more touches. Great with a star, weaker ball movement.', pace: -2, variance: 3, usageConcentration: 1.3, turnoverRisk: 1, fastBreakBoost: -0.02, reboundEmphasis: 0, foulDraw: 1, iqBonus: 0, threeMod: 0, paintMod: 1, assistMod: -4, actionBias: { three: 0.9, mid: 1.08, drive: 1.12, post: 0.82, pnr: 0.72, iso: 1.82, fastbreak: 0.5, assist: 0.68, putback: 0.55 } },
  motionOffense: { id: 'motionOffense', label: 'Motion Offense', description: 'Passing, cuts, and assisted looks. Best for smart, unselfish lineups.', pace: 1, variance: -1, usageConcentration: 0.88, turnoverRisk: 0, fastBreakBoost: 0.03, reboundEmphasis: 0, foulDraw: 0, iqBonus: 3, threeMod: 1, paintMod: 0, assistMod: 6, actionBias: { three: 1.12, mid: 0.86, drive: 0.96, post: 0.58, pnr: 1.08, iso: 0.54, fastbreak: 0.82, assist: 1.42, putback: 0.7 } },
};

export const DEFENSIVE_SCHEMES: Record<DefensiveSchemeId, DefensiveSchemeDefinition> = {
  balancedDefense: { id: 'balancedDefense', label: 'Balanced Defense', description: 'No extreme tradeoff. Sound base shell.', paceImpact: 0, pressure: 0, turnoverMod: 0, reboundEmphasis: 0, foulRisk: 0, threeDefense: 0, paintDefense: 0, helpDefense: 0, rimProtection: 0, driveContainment: 0, switchDemand: 0, zoneHelp: 0 },
  manToMan: { id: 'manToMan', label: 'Man-to-Man', description: 'Relies on individual defenders and direct matchups.', paceImpact: 0, pressure: 1, turnoverMod: 0, reboundEmphasis: 1, foulRisk: 0, threeDefense: 0, paintDefense: 0, helpDefense: -1, rimProtection: 0, driveContainment: 1, switchDemand: -1, zoneHelp: -1 },
  zoneDefense: { id: 'zoneDefense', label: 'Zone Defense', description: 'More help and interior coverage, but quality shooting can stretch it.', paceImpact: -1, pressure: -1, turnoverMod: 0, reboundEmphasis: 0, foulRisk: -1, threeDefense: -1, paintDefense: 3, helpDefense: 4, rimProtection: 2, driveContainment: 2, switchDemand: -2, zoneHelp: 4 },
  fullCourtPress: { id: 'fullCourtPress', label: 'Full Court Press', description: 'More steals and turnovers, but higher foul risk and easier runouts allowed.', paceImpact: 3, pressure: 5, turnoverMod: 4, reboundEmphasis: -2, foulRisk: 4, threeDefense: -1, paintDefense: -2, helpDefense: -1, rimProtection: -2, driveContainment: -2, switchDemand: 1, zoneHelp: -1 },
  packThePaint: { id: 'packThePaint', label: 'Pack the Paint', description: 'Shrinks the floor inside. Vulnerable to spacing and skip passes.', paceImpact: -1, pressure: -1, turnoverMod: 0, reboundEmphasis: 1, foulRisk: 1, threeDefense: -4, paintDefense: 5, helpDefense: 5, rimProtection: 3, driveContainment: 5, switchDemand: -2, zoneHelp: 2 },
  perimeterPressure: { id: 'perimeterPressure', label: 'Perimeter Pressure', description: 'Attacks shooters and ball handlers. Can give up downhill lanes.', paceImpact: 1, pressure: 4, turnoverMod: 2, reboundEmphasis: -1, foulRisk: 2, threeDefense: 4, paintDefense: -2, helpDefense: -1, rimProtection: -1, driveContainment: -3, switchDemand: 1, zoneHelp: -1 },
  switchEverything: { id: 'switchEverything', label: 'Switch Everything', description: 'Good against balanced attacks if the lineup is athletic and versatile.', paceImpact: 0, pressure: 1, turnoverMod: 1, reboundEmphasis: 0, foulRisk: 1, threeDefense: 1, paintDefense: 1, helpDefense: 1, rimProtection: 0, driveContainment: 1, switchDemand: 5, zoneHelp: 0 },
  protectTheRim: { id: 'protectTheRim', label: 'Protect the Rim', description: 'Boosts blocks and interior help while risking open perimeter looks.', paceImpact: -1, pressure: -1, turnoverMod: 0, reboundEmphasis: 1, foulRisk: 1, threeDefense: -2, paintDefense: 4, helpDefense: 3, rimProtection: 5, driveContainment: 3, switchDemand: -2, zoneHelp: 1 },
};

export const OFFENSIVE_SCHEME_IDS = Object.keys(OFFENSIVE_SCHEMES) as OffensiveSchemeId[];
export const DEFENSIVE_SCHEME_IDS = Object.keys(DEFENSIVE_SCHEMES) as DefensiveSchemeId[];

