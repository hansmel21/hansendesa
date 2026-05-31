import type { CareerSave } from '../models/CareerSave';
import type { MatchupComparisonRow, MatchupComparisonSummary, MatchupTeamSnapshot } from '../models/Schedule';
import type { Team } from '../models/Team';
import { getSelectedTeamFromCareerSave } from '../state/careerStore';
import { getBenchLineup, getStartingLineup } from './lineupEngine';
import { getScheduledGamePreview, resolveCurrentSelectedTeamGameForWeek } from './scheduleEngine';
import { autoSetBestRotation, getRotationSchemeFit, validateRotation } from './rotationEngine';
import { resolveTeamRatings, calculatePlayerGroupStrength } from './teamRatingsEngine';
import { getRotationReadiness } from './weeklySimulationEngine';

interface TeamMatchupContext {
  snapshot: MatchupTeamSnapshot;
  readinessScore: number;
  topPlayerOverall: number;
}

function clampSchemeFitValue(value: number): number {
  return Math.max(40, Math.min(99, Math.round(70 + value)));
}

function toReadinessScore(label: MatchupTeamSnapshot['rotationReadinessLabel']): number {
  if (label === 'Ready') return 90;
  if (label === 'Auto-estimated') return 78;
  if (label === 'Needs review') return 62;
  return 20;
}

function resolveRotationContext(team: Team, requireSavedRotation: boolean) {
  if (!team.rotation) {
    if (requireSavedRotation) {
      return {
        rotation: null,
        rotationReadinessLabel: 'Missing',
        rotationIsValid: false,
        rotationWarnings: ['No saved rotation found.'],
      };
    }
    const generatedRotation = autoSetBestRotation(team.id, team.roster, {
      offensiveScheme: team.offensiveScheme,
      defensiveScheme: team.defensiveScheme,
    });
    const validatedGeneratedRotation = validateRotation(generatedRotation, team.roster);
    return {
      rotation: validatedGeneratedRotation,
      rotationReadinessLabel: 'Auto-estimated',
      rotationIsValid: validatedGeneratedRotation.isValid,
      rotationWarnings: validatedGeneratedRotation.warnings,
    };
  }

  const validatedRotation = validateRotation(team.rotation, team.roster);
  return {
    rotation: validatedRotation,
    rotationReadinessLabel: validatedRotation.warnings.length ? 'Needs review' : 'Ready',
    rotationIsValid: validatedRotation.isValid,
    rotationWarnings: validatedRotation.warnings,
  };
}

function buildTeamMatchupContext(careerSave: CareerSave, team: Team, requireSavedRotation: boolean): TeamMatchupContext {
  const ratings = resolveTeamRatings(team);
  const rotationContext = resolveRotationContext(team, requireSavedRotation);
  const rosterStrength = calculatePlayerGroupStrength(
    [...team.roster].sort((left, right) => right.overallRating - left.overallRating).slice(0, 10),
  );

  let starterStrength: number | null = null;
  let benchStrength: number | null = null;
  let schemeFit = 70;

  if (rotationContext.rotation) {
    const starters = getStartingLineup(rotationContext.rotation, team.roster).map((assignment) => assignment.player);
    const bench = getBenchLineup(rotationContext.rotation, team.roster).map((assignment) => assignment.player);
    starterStrength = starters.length ? calculatePlayerGroupStrength(starters) : null;
    benchStrength = bench.length ? calculatePlayerGroupStrength(bench) : null;
    const fit = getRotationSchemeFit(rotationContext.rotation, team.roster, team.offensiveScheme, team.defensiveScheme);
    schemeFit = clampSchemeFitValue((fit.offenseFit + fit.defenseFit) / 2);
  }

  const topPlayerOverall = [...team.roster].sort((left, right) => right.overallRating - left.overallRating)[0]?.overallRating || 0;
  const snapshot: MatchupTeamSnapshot = {
    teamId: team.id,
    teamName: team.name,
    overallRating: ratings.teamOverallRating,
    offenseRating: ratings.teamOffenseRating,
    defenseRating: ratings.teamDefenseRating,
    paceRating: ratings.teamPaceRating,
    rosterStrength,
    prestige: team.coach.prestige || 0,
    rotationReadinessLabel: rotationContext.rotationReadinessLabel,
    rotationIsValid: rotationContext.rotationIsValid,
    starterStrength,
    benchStrength,
    schemeFit,
    rotationWarnings: rotationContext.rotationWarnings,
  };

  return {
    snapshot,
    readinessScore: toReadinessScore(snapshot.rotationReadinessLabel),
    topPlayerOverall,
  };
}

function getRowEdge(selectedValue: number, opponentValue: number): MatchupComparisonRow['edge'] {
  if (Math.abs(selectedValue - opponentValue) <= 1) {
    return 'balanced';
  }
  return selectedValue > opponentValue ? 'selected' : 'opponent';
}

function createComparisonRow(label: string, selectedValue: number | string, opponentValue: number | string): MatchupComparisonRow {
  const selectedNumeric = typeof selectedValue === 'number' ? selectedValue : Number.NaN;
  const opponentNumeric = typeof opponentValue === 'number' ? opponentValue : Number.NaN;
  return {
    label,
    selectedValue: String(selectedValue),
    opponentValue: String(opponentValue),
    edge: Number.isNaN(selectedNumeric) || Number.isNaN(opponentNumeric)
      ? selectedValue === opponentValue ? 'balanced' : selectedValue > opponentValue ? 'selected' : 'opponent'
      : getRowEdge(selectedNumeric, opponentNumeric),
  };
}

function getKeyAdvantageLabel(selected: TeamMatchupContext, opponent: TeamMatchupContext): string {
  const candidates = [
    { label: 'Offensive edge', diff: selected.snapshot.offenseRating - opponent.snapshot.offenseRating },
    { label: 'Defensive edge', diff: selected.snapshot.defenseRating - opponent.snapshot.defenseRating },
    { label: 'Bench edge', diff: (selected.snapshot.benchStrength || 0) - (opponent.snapshot.benchStrength || 0) },
    { label: 'Star power edge', diff: selected.topPlayerOverall - opponent.topPlayerOverall },
    { label: 'Coaching edge', diff: selected.snapshot.prestige - opponent.snapshot.prestige },
    { label: 'Scheme edge', diff: selected.snapshot.schemeFit - opponent.snapshot.schemeFit },
  ].sort((left, right) => right.diff - left.diff);

  return candidates[0]?.diff > 1 ? candidates[0].label : 'Balanced';
}

function getKeyWeaknessLabel(selected: TeamMatchupContext, opponent: TeamMatchupContext): string {
  const candidates = [
    { label: 'Opponent edge', diff: selected.snapshot.overallRating - opponent.snapshot.overallRating },
    { label: 'Defensive edge', diff: selected.snapshot.defenseRating - opponent.snapshot.defenseRating },
    { label: 'Bench edge', diff: (selected.snapshot.benchStrength || 0) - (opponent.snapshot.benchStrength || 0) },
    { label: 'Star power edge', diff: selected.topPlayerOverall - opponent.topPlayerOverall },
    { label: 'Scheme edge', diff: selected.snapshot.schemeFit - opponent.snapshot.schemeFit },
  ].sort((left, right) => left.diff - right.diff);

  return candidates[0]?.diff < -1 ? candidates[0].label : 'Balanced';
}

function getMatchupDifficulty(selected: TeamMatchupContext, opponent: TeamMatchupContext): MatchupComparisonSummary['matchupDifficulty'] {
  const differential =
    (selected.snapshot.overallRating - opponent.snapshot.overallRating) * 1.15
    + (selected.snapshot.offenseRating - opponent.snapshot.offenseRating) * 0.55
    + (selected.snapshot.defenseRating - opponent.snapshot.defenseRating) * 0.55
    + ((selected.snapshot.starterStrength || 0) - (opponent.snapshot.starterStrength || 0)) * 0.45
    + ((selected.snapshot.benchStrength || 0) - (opponent.snapshot.benchStrength || 0)) * 0.28
    + (selected.snapshot.schemeFit - opponent.snapshot.schemeFit) * 0.2
    + (selected.readinessScore - opponent.readinessScore) * 0.12;

  if (differential >= 18) return 'Very Favorable';
  if (differential >= 7) return 'Favorable';
  if (differential > -7) return 'Balanced';
  if (differential > -18) return 'Difficult';
  return 'Very Difficult';
}

function buildTacticalPreview(selected: TeamMatchupContext, opponent: TeamMatchupContext): string {
  const offenseLead = selected.snapshot.offenseRating - opponent.snapshot.defenseRating;
  const defenseGap = opponent.snapshot.offenseRating - selected.snapshot.defenseRating;
  const paceGap = selected.snapshot.paceRating - opponent.snapshot.paceRating;

  const opening = offenseLead >= 3
    ? 'Your team has the stronger offense.'
    : defenseGap >= 3
      ? 'The opponent brings better offensive pressure into this matchup.'
      : 'The offensive matchup looks relatively balanced.';

  const middle = selected.snapshot.schemeFit > opponent.snapshot.schemeFit + 2
    ? 'Your current scheme fit suggests a cleaner tactical setup.'
    : opponent.snapshot.schemeFit > selected.snapshot.schemeFit + 2
      ? 'The opponent looks slightly more comfortable in its current scheme context.'
      : 'Neither side has a major scheme-fit edge right now.';

  const close = paceGap <= -4
    ? 'This matchup may favor a slower, half-court approach.'
    : paceGap >= 4
      ? 'A faster tempo could help your side press its edge.'
      : 'Tempo currently profiles as fairly neutral.';

  return `${opening} ${middle} ${close}`;
}

export function getMatchupComparison(careerSave: CareerSave): MatchupComparisonSummary | null {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  const scheduledPreview = getScheduledGamePreview(careerSave);
  if (!selectedTeam || !scheduledPreview) {
    return null;
  }

  const upcomingGame = resolveCurrentSelectedTeamGameForWeek(careerSave, careerSave.state.week).game;
  const opponentTeam = careerSave.state.teams.find((team) => team.id === upcomingGame?.opponentTeamId) || null;
  if (!opponentTeam) {
    return null;
  }

  const selectedReadiness = getRotationReadiness(careerSave);
  const selectedContext = buildTeamMatchupContext(careerSave, selectedTeam, true);
  selectedContext.snapshot.rotationReadinessLabel = selectedReadiness.status === 'ready'
    ? 'Ready'
    : selectedReadiness.status === 'warning'
      ? 'Needs review'
      : 'Missing';
  selectedContext.snapshot.rotationIsValid = selectedReadiness.isValid;
  selectedContext.snapshot.rotationWarnings = selectedReadiness.warnings;
  selectedContext.readinessScore = toReadinessScore(selectedContext.snapshot.rotationReadinessLabel);

  const opponentContext = buildTeamMatchupContext(careerSave, opponentTeam, false);

  return {
    selectedTeam: selectedContext.snapshot,
    opponentTeam: opponentContext.snapshot,
    comparisonRows: [
      createComparisonRow('Overall rating', selectedContext.snapshot.overallRating, opponentContext.snapshot.overallRating),
      createComparisonRow('Offense rating', selectedContext.snapshot.offenseRating, opponentContext.snapshot.offenseRating),
      createComparisonRow('Defense rating', selectedContext.snapshot.defenseRating, opponentContext.snapshot.defenseRating),
      createComparisonRow('Pace rating', selectedContext.snapshot.paceRating, opponentContext.snapshot.paceRating),
      createComparisonRow('Roster strength', selectedContext.snapshot.rosterStrength, opponentContext.snapshot.rosterStrength),
      createComparisonRow('Prestige', selectedContext.snapshot.prestige, opponentContext.snapshot.prestige),
      createComparisonRow('Rotation readiness', selectedContext.readinessScore, opponentContext.readinessScore),
      createComparisonRow('Starting lineup strength', selectedContext.snapshot.starterStrength ?? '—', opponentContext.snapshot.starterStrength ?? '—'),
      createComparisonRow('Bench strength', selectedContext.snapshot.benchStrength ?? '—', opponentContext.snapshot.benchStrength ?? '—'),
      createComparisonRow('Scheme fit', selectedContext.snapshot.schemeFit, opponentContext.snapshot.schemeFit),
    ],
    keyAdvantage: getKeyAdvantageLabel(selectedContext, opponentContext),
    keyWeakness: getKeyWeaknessLabel(selectedContext, opponentContext),
    matchupDifficulty: getMatchupDifficulty(selectedContext, opponentContext),
    tacticalPreview: buildTacticalPreview(selectedContext, opponentContext),
  };
}
