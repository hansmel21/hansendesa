import type { CareerSave } from '../models/CareerSave';
import type { Player } from '../models/Player';
import type { TeamRotation } from '../models/Rotation';
import type { DefensiveSchemeId, OffensiveSchemeId } from '../models/Ratings';
import { getSelectedTeamFromCareerSave } from '../state/careerStore';
import { getActiveLineup, getBenchLineup, getStartingLineup, type LineupAssignment, calculateLineupSchemeFit } from './lineupEngine';
import { getPlayerFormLabel } from './playerTrendEngine';
import { getActiveRotation, getBenchPlayers, getRotationSchemeFit, validateRotation } from './rotationEngine';
import { getLineupProfile } from './teamRatingsEngine';

export interface LineupUnitAnalysis {
  key: 'startingLineup' | 'benchUnit' | 'deepBench' | 'fullRotation';
  unitName: 'Starting Lineup' | 'Bench Unit' | 'Deep Bench' | 'Full Rotation';
  playerNames: string[];
  overallStrength: number;
  offenseRating: number;
  defenseRating: number;
  shootingRating: number;
  playmakingRating: number;
  reboundingRating: number;
  athleticismRating: number;
  bestPlayerName: string;
  biggestWeakness: string;
  coachingNote: string;
  recentFormNote: string;
}

export interface LineupAnalysisViewModel {
  selectedTeamName: string;
  currentSeason: number;
  currentWeek: number;
  rotationStatus: string;
  schemeFitNotes: string[];
  recentFormNotes: string[];
  units: LineupUnitAnalysis[];
  rotationInsights: string[];
}

function average(players: Player[], resolver: (player: Player) => number): number {
  if (!players.length) {
    return 0;
  }
  return players.reduce((sum, player) => sum + resolver(player), 0) / players.length;
}

function roundMetric(value: number, min = 40, max = 99): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function summarizeUnitStrength(players: Player[]): Omit<LineupUnitAnalysis, 'key' | 'unitName' | 'playerNames' | 'bestPlayerName' | 'biggestWeakness' | 'coachingNote' | 'recentFormNote'> {
  const profile = getLineupProfile(players);
  const overall = roundMetric(average(players, (player) => player.overallRating) * 0.56 + average(players, (player) => player.offenseRating) * 0.16 + average(players, (player) => player.defenseRating) * 0.18 + average(players, (player) => player.athleticismRating) * 0.1);
  const offense = roundMetric(average(players, (player) => player.offenseRating * 0.6 + player.ratings.offensiveIQ * 0.14 + player.ratings.passing * 0.12 + player.ratings.ballHandling * 0.08 + player.ratings.insideScoring * 0.06));
  const defense = roundMetric(average(players, (player) => player.defenseRating * 0.62 + player.ratings.defensiveIQ * 0.16 + player.ratings.perimeterDefense * 0.1 + player.ratings.interiorDefense * 0.12));
  return {
    overallStrength: overall,
    offenseRating: offense,
    defenseRating: defense,
    shootingRating: roundMetric(profile.shooting),
    playmakingRating: roundMetric((profile.passing + profile.creation) / 2),
    reboundingRating: roundMetric(profile.rebounding),
    athleticismRating: roundMetric((profile.athleticism + profile.speed + profile.stamina) / 3),
  };
}

function getBestPlayerName(players: Player[]): string {
  return [...players].sort((left, right) => right.overallRating - left.overallRating)[0]?.name || 'Unavailable';
}

function getBiggestWeakness(metrics: {
  shootingRating: number;
  playmakingRating: number;
  reboundingRating: number;
  athleticismRating: number;
  defenseRating: number;
  offenseRating: number;
}): string {
  const candidates = [
    { label: 'Shooting depth', value: metrics.shootingRating },
    { label: 'Shot creation', value: metrics.playmakingRating },
    { label: 'Rebounding', value: metrics.reboundingRating },
    { label: 'Pace and athleticism', value: metrics.athleticismRating },
    { label: 'Defensive balance', value: metrics.defenseRating },
    { label: 'Offensive punch', value: metrics.offenseRating },
  ].sort((left, right) => left.value - right.value);
  return candidates[0]?.label || 'No clear weakness';
}

function getSchemeFitLabel(value: number): string {
  if (value >= 76) return 'strong';
  if (value >= 68) return 'solid';
  if (value >= 60) return 'mixed';
  return 'poor';
}

function buildUnitRecentFormNote(careerSave: CareerSave, players: Player[]): string {
  if (!players.length) {
    return 'No recent form context is available for this unit yet.';
  }
  const labels = players.map((player) => getPlayerFormLabel(careerSave, player.id));
  const hotCount = labels.filter((label) => label === 'Hot').length;
  const inconsistentCount = labels.filter((label) => label === 'Inconsistent').length;
  const coldCount = labels.filter((label) => label === 'Cold').length;

  if (hotCount >= 2) {
    return 'Recent form slightly improves the outlook for this unit because multiple rotation players are trending hot.';
  }
  if (inconsistentCount >= 2) {
    return 'Recent form is unstable. Several rotation players are inconsistent right now.';
  }
  if (coldCount >= 2) {
    return 'Recent form is below season standards for several players in this unit.';
  }
  return 'Recent form is broadly steady, with no major hot or cold cluster in this unit.';
}

function buildUnitCoachingNote(
  unitName: LineupUnitAnalysis['unitName'],
  metrics: {
    offenseRating: number;
    defenseRating: number;
    shootingRating: number;
    playmakingRating: number;
    reboundingRating: number;
    athleticismRating: number;
  },
): string {
  if (metrics.shootingRating >= 78 && metrics.reboundingRating <= 66) {
    return `${unitName} has strong shooting but may struggle on the glass.`;
  }
  if (metrics.defenseRating > metrics.offenseRating + 4) {
    return `${unitName} looks sturdier defensively than it does as a scoring group.`;
  }
  if (metrics.playmakingRating >= 76 && metrics.athleticismRating >= 74) {
    return `${unitName} should be able to create tempo and keep the ball moving.`;
  }
  if (metrics.reboundingRating <= 64 && metrics.defenseRating <= 68) {
    return `${unitName} may have trouble finishing possessions against stronger frontcourts.`;
  }
  return `${unitName} profiles as a fairly balanced group on paper.`;
}

function mapAssignmentsToPlayers(assignments: LineupAssignment[]): Player[] {
  return assignments.map((assignment) => assignment.player);
}

function buildUnitAnalysis(
  careerSave: CareerSave,
  key: LineupUnitAnalysis['key'],
  unitName: LineupUnitAnalysis['unitName'],
  players: Player[],
): LineupUnitAnalysis {
  const metrics = summarizeUnitStrength(players);
  return {
    key,
    unitName,
    playerNames: players.map((player) => player.name),
    ...metrics,
    bestPlayerName: getBestPlayerName(players),
    biggestWeakness: getBiggestWeakness(metrics),
    coachingNote: buildUnitCoachingNote(unitName, metrics),
    recentFormNote: buildUnitRecentFormNote(careerSave, players),
  };
}

function getDeepBenchPlayers(rotation: TeamRotation, roster: Player[]): Player[] {
  const deepBenchIds = new Set(
    rotation.slots
      .filter((slot) => slot.role === 'deepBench' || slot.role === 'reserve')
      .map((slot) => slot.playerId),
  );
  return roster.filter((player) => deepBenchIds.has(player.id));
}

function buildSchemeFitNotes(
  rotation: TeamRotation,
  roster: Player[],
  offensiveScheme: CareerSave['preferredOffensiveScheme'],
  defensiveScheme: CareerSave['preferredDefensiveScheme'],
  teamOffensiveScheme: OffensiveSchemeId,
  teamDefensiveScheme: DefensiveSchemeId,
): string[] {
  const selectedTeamSchemeFit = getRotationSchemeFit(rotation, roster, teamOffensiveScheme, teamDefensiveScheme);
  const starters = getStartingLineup(rotation, roster);
  const bench = getBenchLineup(rotation, roster);
  const starterFit = calculateLineupSchemeFit(starters, teamOffensiveScheme, teamDefensiveScheme);
  const benchFit = bench.length ? calculateLineupSchemeFit(bench, teamOffensiveScheme, teamDefensiveScheme) : { offenseFit: 0, defenseFit: 0 };

  return [
    `Full rotation offensive scheme fit looks ${getSchemeFitLabel(70 + selectedTeamSchemeFit.offenseFit)} for the current system.`,
    `Full rotation defensive scheme fit looks ${getSchemeFitLabel(70 + selectedTeamSchemeFit.defenseFit)} for the current system.`,
    `Starting lineup scheme fit is ${getSchemeFitLabel(70 + ((starterFit.offenseFit + starterFit.defenseFit) / 2))}, while the bench unit grades ${getSchemeFitLabel(70 + ((benchFit.offenseFit + benchFit.defenseFit) / 2))}.`,
    offensiveScheme || defensiveScheme
      ? 'Saved coach preferences and active team schemes are aligned in this on-paper analysis.'
      : 'Scheme notes are based on the active team schemes stored in the current career save.',
  ];
}

function buildRotationInsights(careerSave: CareerSave, units: LineupUnitAnalysis[], reservePlayers: Player[], benchPlayers: Player[]): string[] {
  const starting = units.find((unit) => unit.key === 'startingLineup');
  const bench = units.find((unit) => unit.key === 'benchUnit');
  const full = units.find((unit) => unit.key === 'fullRotation');
  const insights: string[] = [];

  if (starting && starting.shootingRating >= 78 && starting.reboundingRating <= 68) {
    insights.push('Your starting lineup has strong shooting but may struggle on the glass.');
  }
  if (bench && bench.defenseRating >= bench.offenseRating + 4) {
    insights.push('Your bench defense is stronger than your bench offense.');
  }
  if (full && full.playmakingRating >= 75 && full.reboundingRating <= 67) {
    insights.push('Your rotation leans heavily on guards for creation.');
  }
  const hotBenchPlayers = benchPlayers
    .concat(reservePlayers)
    .concat([])
    .filter((player) => getPlayerFormLabel(careerSave, player.id) === 'Hot');
  if (hotBenchPlayers.length) {
    insights.push('Recent form suggests a reserve or deep bench contributor is outperforming his current role.');
  }
  if (full && full.defenseRating <= 68 && full.reboundingRating <= 68) {
    insights.push('Interior defense may be a concern against strong frontcourts.');
  }

  return insights.length ? insights : ['Your current saved rotation looks reasonably balanced on paper, with no single overwhelming structural red flag.'];
}

export function buildLineupAnalysis(careerSave: CareerSave): LineupAnalysisViewModel | null {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) {
    return null;
  }
  if (!selectedTeam.rotation) {
    return null;
  }

  const rotation = validateRotation(selectedTeam.rotation, selectedTeam.roster);
  const startingPlayers = mapAssignmentsToPlayers(getStartingLineup(rotation, selectedTeam.roster));
  const benchPlayers = mapAssignmentsToPlayers(getBenchLineup(rotation, selectedTeam.roster, 5))
    .filter((player) => {
      const slot = getBenchPlayers(rotation).find((entry) => entry.playerId === player.id);
      return slot?.role === 'sixthMan' || slot?.role === 'bench';
    });
  const deepBenchPlayers = getDeepBenchPlayers(rotation, selectedTeam.roster);
  const fullRotationPlayers = getActiveRotation(rotation)
    .map((slot) => selectedTeam.roster.find((player) => player.id === slot.playerId) || null)
    .filter((player): player is Player => Boolean(player));

  const units: LineupUnitAnalysis[] = [
    buildUnitAnalysis(careerSave, 'startingLineup', 'Starting Lineup', startingPlayers),
    buildUnitAnalysis(careerSave, 'benchUnit', 'Bench Unit', benchPlayers),
    buildUnitAnalysis(careerSave, 'deepBench', 'Deep Bench', deepBenchPlayers),
    buildUnitAnalysis(careerSave, 'fullRotation', 'Full Rotation', fullRotationPlayers),
  ];

  return {
    selectedTeamName: selectedTeam.name,
    currentSeason: careerSave.state.season,
    currentWeek: careerSave.state.week,
    rotationStatus: rotation.warnings.length ? 'Rotation saved with warnings.' : 'Rotation ready.',
    schemeFitNotes: buildSchemeFitNotes(
      rotation,
      selectedTeam.roster,
      careerSave.preferredOffensiveScheme,
      careerSave.preferredDefensiveScheme,
      selectedTeam.offensiveScheme,
      selectedTeam.defensiveScheme,
    ),
    recentFormNotes: units.map((unit) => `${unit.unitName}: ${unit.recentFormNote}`),
    units,
    rotationInsights: buildRotationInsights(careerSave, units, deepBenchPlayers, benchPlayers),
  };
}
