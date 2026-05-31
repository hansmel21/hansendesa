import { DEFENSIVE_SCHEMES, OFFENSIVE_SCHEMES } from '../data/schemes';
import type { Coach } from '../models/Coach';
import type { Player } from '../models/Player';
import type { DefensiveSchemeId, OffensiveSchemeId, Position } from '../models/Ratings';
import type { Team, TeamRatings } from '../models/Team';
import { clampNumber } from '../utils/math';
import { summarizeDetailedRatings } from './ratingsEngine';

export interface LineupProfile {
  shooting: number;
  paint: number;
  passing: number;
  iq: number;
  athleticism: number;
  stamina: number;
  speed: number;
  creation: number;
  rebounding: number;
  perimeterDefense: number;
  interiorDefense: number;
  defensiveIQ: number;
  rimProtection: number;
  versatility: number;
  starPower: number;
}

function averageLineupMetric(lineup: Player[], resolver: (player: Player) => number): number {
  if (!lineup.length) {
    return 70;
  }
  return lineup.reduce((sum, player) => sum + resolver(player), 0) / lineup.length;
}

function getSummary(player: Player) {
  return player.ratings ? summarizeDetailedRatings(player.ratings, { position: player.primaryPosition || (player.secondaryPosition as Position) || 'SF' }) : {
    overallRating: player.overallRating,
    offenseRating: player.offenseRating,
    defenseRating: player.defenseRating,
    athleticismRating: player.athleticismRating,
    potentialRating: player.potentialRating,
    shootingRating: 70,
    reboundingRating: 70,
    mentalRating: 70,
  };
}

export function getCoachModifier(rating: number, scale = 0.12): number {
  return (rating - 70) * scale;
}

export function getPlayerSwitchValue(player: Player): number {
  const ratings = player.ratings;
  const positionBonus = (player.secondaryPosition ? 4 : 0) + ((player.primaryPosition === 'SF' || player.primaryPosition === 'PF') ? 3 : 0);
  return ratings.perimeterDefense * 0.34 + ratings.interiorDefense * 0.18 + ratings.defensiveIQ * 0.22 + ratings.athleticism * 0.2 + ratings.speed * 0.06 + positionBonus;
}

export function getLineupProfile(lineup: Player[]): LineupProfile {
  const starPower = lineup.reduce((best, player) => Math.max(best, getSummary(player).overallRating || 70), 70);
  return {
    shooting: averageLineupMetric(lineup, (player) => player.ratings.threePointShooting || 70),
    paint: averageLineupMetric(lineup, (player) => ((player.ratings.insideScoring || 70) + (player.ratings.strength || 70) + (player.ratings.athleticism || 70)) / 3),
    passing: averageLineupMetric(lineup, (player) => player.ratings.passing || 70),
    iq: averageLineupMetric(lineup, (player) => player.ratings.offensiveIQ || 70),
    athleticism: averageLineupMetric(lineup, (player) => player.ratings.athleticism || 70),
    stamina: averageLineupMetric(lineup, (player) => player.ratings.stamina || 70),
    speed: averageLineupMetric(lineup, (player) => player.ratings.speed || 70),
    creation: averageLineupMetric(lineup, (player) => ((player.ratings.ballHandling || 70) + (player.ratings.passing || 70)) / 2),
    rebounding: averageLineupMetric(lineup, (player) => ((player.ratings.offensiveRebounding || 70) + (player.ratings.defensiveRebounding || 70)) / 2),
    perimeterDefense: averageLineupMetric(lineup, (player) => ((player.ratings.perimeterDefense || 70) + (player.ratings.stealing || 70)) / 2),
    interiorDefense: averageLineupMetric(lineup, (player) => player.ratings.interiorDefense || 70),
    defensiveIQ: averageLineupMetric(lineup, (player) => player.ratings.defensiveIQ || 70),
    rimProtection: averageLineupMetric(lineup, (player) => ((player.ratings.blocking || 70) + (player.ratings.interiorDefense || 70) + (player.ratings.height || 70)) / 3),
    versatility: averageLineupMetric(lineup, (player) => getPlayerSwitchValue(player)),
    starPower,
  };
}

export function calculatePlayerGroupStrength(players: Player[]): number {
  if (!players.length) {
    return 0;
  }
  const overall = averageLineupMetric(players, (player) => player.overallRating || 70);
  const offense = averageLineupMetric(players, (player) => player.offenseRating || 70);
  const defense = averageLineupMetric(players, (player) => player.defenseRating || 70);
  const athleticism = averageLineupMetric(players, (player) => player.athleticismRating || 70);
  return clampNumber(Math.round(overall * 0.58 + offense * 0.16 + defense * 0.18 + athleticism * 0.08), 40, 99);
}

export function getLineupOffensiveSchemeFit(lineup: Player[], schemeKey: OffensiveSchemeId): number {
  const profile = getLineupProfile(lineup);
  if (schemeKey === 'threePointHeavy') return (profile.shooting - 70) * 0.75 + (profile.passing - 70) * 0.18 - Math.max(0, 70 - profile.shooting) * 0.25;
  if (schemeKey === 'insideFocus') return (profile.paint - 70) * 0.72 + (profile.athleticism - 70) * 0.18;
  if (schemeKey === 'pickAndRoll') return (profile.creation - 70) * 0.52 + (profile.paint - 70) * 0.2 + (profile.iq - 70) * 0.16;
  if (schemeKey === 'fastPace') return (profile.speed - 70) * 0.5 + (profile.athleticism - 70) * 0.34 + (profile.stamina - 70) * 0.16;
  if (schemeKey === 'slowHalfCourt') return (profile.iq - 70) * 0.6 + (profile.passing - 70) * 0.22 + (profile.creation - 70) * 0.14;
  if (schemeKey === 'starIsolation') return (profile.starPower - 72) * 0.65 + (profile.creation - 70) * 0.2 - (profile.passing - 72) * 0.12;
  if (schemeKey === 'motionOffense') return (profile.passing - 70) * 0.52 + (profile.iq - 70) * 0.4 + (profile.shooting - 70) * 0.16;
  return (profile.passing - 70) * 0.18 + (profile.iq - 70) * 0.14 + (profile.starPower - 70) * 0.12;
}

export function getLineupDefensiveSchemeFit(lineup: Player[], schemeKey: DefensiveSchemeId): number {
  const profile = getLineupProfile(lineup);
  if (schemeKey === 'manToMan') return (profile.perimeterDefense - 70) * 0.25 + (profile.interiorDefense - 70) * 0.2 + (profile.defensiveIQ - 70) * 0.25;
  if (schemeKey === 'zoneDefense') return (profile.interiorDefense - 70) * 0.4 + (profile.rimProtection - 70) * 0.28 + (profile.defensiveIQ - 70) * 0.2;
  if (schemeKey === 'fullCourtPress') return (profile.perimeterDefense - 70) * 0.3 + (profile.athleticism - 70) * 0.28 + (profile.speed - 70) * 0.24;
  if (schemeKey === 'packThePaint') return (profile.interiorDefense - 70) * 0.42 + (profile.rimProtection - 70) * 0.34 + (profile.rebounding - 70) * 0.14;
  if (schemeKey === 'perimeterPressure') return (profile.perimeterDefense - 70) * 0.42 + (profile.speed - 70) * 0.18 + (profile.defensiveIQ - 70) * 0.16;
  if (schemeKey === 'switchEverything') return (profile.versatility - 72) * 0.42 + (profile.athleticism - 70) * 0.18 + (profile.defensiveIQ - 70) * 0.18;
  if (schemeKey === 'protectTheRim') return (profile.rimProtection - 70) * 0.48 + (profile.interiorDefense - 70) * 0.28 + (profile.rebounding - 70) * 0.12;
  return (profile.perimeterDefense - 70) * 0.16 + (profile.interiorDefense - 70) * 0.16 + (profile.defensiveIQ - 70) * 0.2;
}

export function calculateTeamRatings(input: {
  roster: Player[];
  coach: Coach;
  offensiveScheme: OffensiveSchemeId;
  defensiveScheme: DefensiveSchemeId;
  lineupSize?: number;
}): TeamRatings & { lineupProfile: LineupProfile } {
  const { roster, coach, offensiveScheme, defensiveScheme, lineupSize = 8 } = input;
  const lineup = [...roster].sort((a, b) => (b.overallRating || getSummary(b).overallRating) - (a.overallRating || getSummary(a).overallRating)).slice(0, lineupSize);
  const lineupProfile = getLineupProfile(lineup);
  const offenseBase = averageLineupMetric(lineup, (player) => {
    const summary = getSummary(player);
    return summary.offenseRating * 0.6 + player.ratings.offensiveIQ * 0.15 + player.ratings.passing * 0.12 + player.ratings.ballHandling * 0.08 + player.ratings.insideScoring * 0.05;
  });
  const defenseBase = averageLineupMetric(lineup, (player) => {
    const summary = getSummary(player);
    return summary.defenseRating * 0.66 + player.ratings.defensiveIQ * 0.15 + player.ratings.defensiveRebounding * 0.1 + player.ratings.athleticism * 0.09;
  });
  const offenseFit = getLineupOffensiveSchemeFit(lineup, offensiveScheme);
  const defenseFit = getLineupDefensiveSchemeFit(lineup, defensiveScheme);
  const offenseScheme = OFFENSIVE_SCHEMES[offensiveScheme];
  const defenseScheme = DEFENSIVE_SCHEMES[defensiveScheme];
  const teamOffenseRating = clampNumber(Math.round(offenseBase + getCoachModifier(coach.ratings.offense, 0.35) + offenseFit * 0.45 + offenseScheme.iqBonus), 40, 99);
  const teamDefenseRating = clampNumber(Math.round(defenseBase + getCoachModifier(coach.ratings.defense, 0.35) + defenseFit * 0.45 + defenseScheme.helpDefense * 0.15), 40, 99);
  const teamPaceRating = clampNumber(Math.round(72 + offenseScheme.pace + defenseScheme.paceImpact + (lineupProfile.stamina - 70) / 16), 55, 95);
  const teamOverallRating = clampNumber(Math.round(teamOffenseRating * 0.44 + teamDefenseRating * 0.4 + teamPaceRating * 0.16), 40, 99);
  return {
    teamOffenseRating,
    teamDefenseRating,
    teamPaceRating,
    teamOverallRating,
    lineupProfile,
  };
}

export function applyRatingsToTeam(team: Omit<Team, keyof TeamRatings>, lineupSize = 8): Team {
  const ratings = calculateTeamRatings({
    roster: team.roster,
    coach: team.coach,
    offensiveScheme: team.offensiveScheme,
    defensiveScheme: team.defensiveScheme,
    lineupSize,
  });
  return {
    ...team,
    teamOffenseRating: ratings.teamOffenseRating,
    teamDefenseRating: ratings.teamDefenseRating,
    teamPaceRating: ratings.teamPaceRating,
    teamOverallRating: ratings.teamOverallRating,
  };
}

export function resolveTeamRatings(team: Team, lineupSize = 8): TeamRatings {
  if (team.teamOverallRating && team.teamOffenseRating && team.teamDefenseRating && team.teamPaceRating) {
    return {
      teamOverallRating: team.teamOverallRating,
      teamOffenseRating: team.teamOffenseRating,
      teamDefenseRating: team.teamDefenseRating,
      teamPaceRating: team.teamPaceRating,
    };
  }
  const ratings = calculateTeamRatings({
    roster: team.roster,
    coach: team.coach,
    offensiveScheme: team.offensiveScheme,
    defensiveScheme: team.defensiveScheme,
    lineupSize,
  });
  return {
    teamOverallRating: ratings.teamOverallRating,
    teamOffenseRating: ratings.teamOffenseRating,
    teamDefenseRating: ratings.teamDefenseRating,
    teamPaceRating: ratings.teamPaceRating,
  };
}
