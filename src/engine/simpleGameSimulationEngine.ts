import type { CareerSave } from '../models/CareerSave';
import type { SimpleScheduledGameResult } from '../models/Game';
import { clampNumber } from '../utils/math';
import { randomBetween } from '../utils/random';
import { getSelectedTeamFromCareerSave, updateCareerSaveAfterGameSimulation } from '../state/careerStore';
import { getActiveProjectedGamePlan } from './gamePlanEngine';
import { getMatchupComparison } from './matchupPreviewEngine';
import { generateSimpleGamePlayerBoxScores } from './playerBoxScoreEngine';
import { getRotationReadiness } from './weeklySimulationEngine';

export interface SimpleGameSimulationResult {
  ok: boolean;
  blockedReason?: 'missingCareer' | 'missingTeam' | 'missingUpcomingGame' | 'missingOpponent' | 'missingRotation' | 'alreadyCompleted';
  message: string;
  warnings: string[];
  gameResult?: SimpleScheduledGameResult;
  nextCareerSave?: CareerSave;
}

function getReadinessBonus(label: string): number {
  if (label === 'Ready') return 2.2;
  if (label === 'Auto-estimated') return 0.8;
  if (label === 'Needs review') return -0.9;
  return -2.2;
}

function getPlanBonus(planLabel: string | null, comparisonLabel: string, matchupDifficulty: string): number {
  if (!planLabel) {
    return 0;
  }
  if (planLabel === comparisonLabel) {
    return 1.9;
  }
  if (planLabel === 'Balanced') {
    return matchupDifficulty === 'Balanced' ? 1.2 : 0.5;
  }
  return 0.6;
}

function getPacePlanModifier(planPace: string | null, selectedPace: number, opponentPace: number): number {
  if (planPace === 'Fast pace') {
    return selectedPace >= opponentPace ? 1.5 : 0.4;
  }
  if (planPace === 'Slow half-court pace') {
    return selectedPace <= opponentPace ? 1.2 : -0.3;
  }
  return 0.6;
}

function buildSummaryText(
  selectedTeamName: string,
  opponentTeamName: string,
  selectedTeamWon: boolean,
  selectedScore: number,
  opponentScore: number,
): string {
  if (selectedTeamWon) {
    return `${selectedTeamName} defeated ${opponentTeamName} ${selectedScore}-${opponentScore} in the native quick simulation.`;
  }
  return `${selectedTeamName} fell to ${opponentTeamName} ${selectedScore}-${opponentScore} in the native quick simulation.`;
}

export function simulateSimpleScheduledGame(careerSave: CareerSave | null): SimpleGameSimulationResult {
  if (!careerSave) {
    return {
      ok: false,
      blockedReason: 'missingCareer',
      message: 'No active career save is loaded.',
      warnings: [],
    };
  }

  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) {
    return {
      ok: false,
      blockedReason: 'missingTeam',
      message: 'The selected team could not be found in this career save.',
      warnings: [],
    };
  }

  const upcomingGame = careerSave.state.weeklyContext?.upcomingGame;
  if (!upcomingGame) {
    return {
      ok: false,
      blockedReason: 'missingUpcomingGame',
      message: 'No upcoming game is available for the current week.',
      warnings: [],
    };
  }

  if (upcomingGame.played || upcomingGame.status === 'completed') {
    return {
      ok: false,
      blockedReason: 'alreadyCompleted',
      message: 'This scheduled game has already been simulated.',
      warnings: [],
    };
  }

  const opponentTeam = careerSave.state.teams.find((team) => team.id === upcomingGame.opponentTeamId) || null;
  if (!opponentTeam) {
    return {
      ok: false,
      blockedReason: 'missingOpponent',
      message: 'The scheduled opponent could not be found in this career save.',
      warnings: [],
    };
  }

  const rotationReadiness = getRotationReadiness(careerSave);
  if (!rotationReadiness.hasSavedRotation) {
    return {
      ok: false,
      blockedReason: 'missingRotation',
      message: 'Set your rotation before simulating the game.',
      warnings: rotationReadiness.warnings,
    };
  }

  const matchup = getMatchupComparison(careerSave);
  if (!matchup) {
    return {
      ok: false,
      blockedReason: 'missingOpponent',
      message: 'The matchup preview could not be generated for this game.',
      warnings: [],
    };
  }

  const selectedGamePlan = getActiveProjectedGamePlan(careerSave);
  const selectedHasManualGamePlan = Boolean(careerSave.state.weeklyContext?.selectedGamePlan);

  const selectedStarterStrength = matchup.selectedTeam.starterStrength ?? matchup.selectedTeam.overallRating;
  const opponentStarterStrength = matchup.opponentTeam.starterStrength ?? matchup.opponentTeam.overallRating;
  const selectedBenchStrength = matchup.selectedTeam.benchStrength ?? matchup.selectedTeam.overallRating;
  const opponentBenchStrength = matchup.opponentTeam.benchStrength ?? matchup.opponentTeam.overallRating;

  const paceBase = ((matchup.selectedTeam.paceRating + matchup.opponentTeam.paceRating) / 2 - 72) * 0.45;
  const lineupDiff = (selectedStarterStrength - opponentStarterStrength) * 0.16;
  const benchDiff = (selectedBenchStrength - opponentBenchStrength) * 0.09;
  const schemeDiff = (matchup.selectedTeam.schemeFit - matchup.opponentTeam.schemeFit) * 0.1;
  const readinessDiff =
    getReadinessBonus(matchup.selectedTeam.rotationReadinessLabel) - getReadinessBonus(matchup.opponentTeam.rotationReadinessLabel);
  const homeCourt = upcomingGame.isHomeGame ? 2.6 : -2.6;
  const planAdvantageBonus = getPlanBonus(
    selectedGamePlan?.keyMatchupAdvantage || null,
    matchup.keyAdvantage,
    matchup.matchupDifficulty,
  );
  const pacePlanBonus = getPacePlanModifier(
    selectedGamePlan?.recommendedPace || null,
    matchup.selectedTeam.paceRating,
    matchup.opponentTeam.paceRating,
  );
  const confidenceBonus = selectedGamePlan?.confidenceLevel === 'High confidence'
    ? 1.3
    : selectedGamePlan?.confidenceLevel === 'Low confidence'
      ? -0.9
      : 0.3;
  const riskPenalty = selectedGamePlan?.riskLevel === 'High'
    ? -0.8
    : selectedGamePlan?.riskLevel === 'Low'
      ? 0.6
      : 0;

  const selectedExpectedScore = 76
    + paceBase
    + (matchup.selectedTeam.offenseRating - matchup.opponentTeam.defenseRating) * 0.52
    + (matchup.selectedTeam.overallRating - matchup.opponentTeam.overallRating) * 0.16
    + lineupDiff
    + benchDiff
    + schemeDiff
    + readinessDiff
    + homeCourt
    + planAdvantageBonus
    + pacePlanBonus
    + confidenceBonus
    + riskPenalty
    + randomBetween(-6.5, 6.5);

  const opponentExpectedScore = 76
    + paceBase
    + (matchup.opponentTeam.offenseRating - matchup.selectedTeam.defenseRating) * 0.52
    + (matchup.opponentTeam.overallRating - matchup.selectedTeam.overallRating) * 0.16
    - lineupDiff
    - benchDiff
    - schemeDiff
    - readinessDiff
    - homeCourt
    + randomBetween(-6.5, 6.5);

  let selectedScore = clampNumber(Math.round(selectedExpectedScore), 60, 102);
  let opponentScore = clampNumber(Math.round(opponentExpectedScore), 60, 102);

  if (selectedScore === opponentScore) {
    if (selectedExpectedScore >= opponentExpectedScore) {
      selectedScore += 2;
    } else {
      opponentScore += 2;
    }
  }

  const selectedTeamWon = selectedScore > opponentScore;
  const homeScore = upcomingGame.isHomeGame ? selectedScore : opponentScore;
  const awayScore = upcomingGame.isHomeGame ? opponentScore : selectedScore;
  const winnerTeamId = selectedTeamWon ? selectedTeam.id : opponentTeam.id;
  const loserTeamId = selectedTeamWon ? opponentTeam.id : selectedTeam.id;

  const keyFactors = [
    matchup.keyAdvantage === 'Balanced'
      ? 'The matchup stayed close to neutral across the core rating comparison.'
      : `${matchup.keyAdvantage} shaped the final margin.`,
    selectedGamePlan
      ? `Game plan emphasis: ${selectedGamePlan.offensiveFocus} / ${selectedGamePlan.defensiveFocus}.`
      : 'No explicit game plan was saved, so the projected default approach was used.',
    upcomingGame.isHomeGame
      ? 'Home court gave the selected team a modest scoring push.'
      : 'The selected team had to absorb a road-game penalty.',
    rotationReadiness.warnings.length
      ? 'Rotation warnings reduced lineup stability in the quick simulation.'
      : 'Saved rotation stability helped the team stay organized.',
  ];

  const selectedTeamPlayerStats = generateSimpleGamePlayerBoxScores({
    team: selectedTeam,
    opponent: opponentTeam,
    finalScore: selectedScore,
    selectedGamePlan,
    useSavedRotation: true,
  });
  const opponentPlayerStats = generateSimpleGamePlayerBoxScores({
    team: opponentTeam,
    opponent: selectedTeam,
    finalScore: opponentScore,
    selectedGamePlan: null,
    useSavedRotation: Boolean(opponentTeam.rotation),
  });

  const gameResult: SimpleScheduledGameResult = {
    gameId: upcomingGame.gameId,
    season: careerSave.state.season,
    week: careerSave.state.week,
    homeTeamId: upcomingGame.homeTeamId,
    awayTeamId: upcomingGame.awayTeamId,
    homeScore,
    awayScore,
    winnerTeamId,
    loserTeamId,
    selectedTeamWon,
    summaryText: buildSummaryText(selectedTeam.name, opponentTeam.name, selectedTeamWon, selectedScore, opponentScore),
    keyFactors,
    playerStats: [...selectedTeamPlayerStats, ...opponentPlayerStats],
    selectedGamePlanUsed: selectedGamePlan || null,
    simulationType: 'selectedTeamSimple',
    createdAt: new Date().toISOString(),
  };

  const nextWeeklyContext = careerSave.state.weeklyContext
    ? {
      ...careerSave.state.weeklyContext,
      upcomingGame: {
        ...upcomingGame,
        status: 'completed' as const,
        played: true,
        homeScore,
        awayScore,
        resultSummary: gameResult.summaryText,
      },
    }
    : null;

  return {
    ok: true,
    message: selectedHasManualGamePlan
      ? 'Game simulated and saved to the active career.'
      : 'Game simulated and saved. No game plan was selected, so the projected default approach was used.',
    warnings: selectedHasManualGamePlan
      ? rotationReadiness.warnings
      : ['No game plan selected. The coach used the projected default approach.', ...rotationReadiness.warnings],
    gameResult,
    nextCareerSave: updateCareerSaveAfterGameSimulation(careerSave, gameResult, nextWeeklyContext),
  };
}
