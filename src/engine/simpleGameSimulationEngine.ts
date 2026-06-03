import type { CareerSave } from '../models/CareerSave';
import type { SimpleScheduledGameResult } from '../models/Game';
import { getSelectedTeamFromCareerSave, updateCareerSaveAfterGameSimulation } from '../state/careerStore';
import { createSeededRandom } from '../utils/random';
import { getActiveProjectedGamePlan } from './gamePlanEngine';
import { getMatchupComparison } from './matchupPreviewEngine';
import { simulatePossessionGame } from './possessionSimulationEngine';
import { resolveCurrentSelectedTeamGameForWeek } from './scheduleEngine';
import { getRotationReadiness } from './weeklySimulationEngine';

export interface SimpleGameSimulationResult {
  ok: boolean;
  blockedReason?: 'missingCareer' | 'missingTeam' | 'missingUpcomingGame' | 'missingOpponent' | 'missingRotation' | 'alreadyCompleted';
  message: string;
  warnings: string[];
  gameResult?: SimpleScheduledGameResult;
  nextCareerSave?: CareerSave;
}

function buildSummaryText(
  selectedTeamName: string,
  opponentTeamName: string,
  selectedTeamWon: boolean,
  selectedScore: number,
  opponentScore: number,
): string {
  return selectedTeamWon
    ? `${selectedTeamName} defeated ${opponentTeamName} ${selectedScore}-${opponentScore}.`
    : `${selectedTeamName} fell to ${opponentTeamName} ${selectedScore}-${opponentScore}.`;
}

function buildKeyFactors(
  selectedTeamId: string,
  opponentTeamId: string,
  gameResult: Pick<SimpleScheduledGameResult, 'teamStats' | 'selectedGamePlanUsed'>,
) {
  const selected = gameResult.teamStats[selectedTeamId];
  const opponent = gameResult.teamStats[opponentTeamId];
  if (!selected || !opponent) {
    return ['The game result saved successfully, but detailed factor extraction was limited.'];
  }

  const factors: string[] = [];
  const reboundMargin = selected.rebounds - opponent.rebounds;
  const turnoverMargin = opponent.turnovers - selected.turnovers;
  const threeAttemptGap = selected.threePa - opponent.threePa;

  factors.push(
    reboundMargin >= 4
      ? `The selected team controlled the glass by ${reboundMargin}.`
      : reboundMargin <= -4
        ? `The opponent won the rebounding battle by ${Math.abs(reboundMargin)}.`
        : 'The rebounding battle stayed close for most of the night.',
  );

  factors.push(
    turnoverMargin >= 3
      ? `Ball security tilted the game with a ${turnoverMargin} turnover edge.`
      : turnoverMargin <= -3
        ? `Extra turnovers hurt the selected team's half-court rhythm.`
        : 'Turnovers stayed mostly balanced.',
  );

  if (gameResult.selectedGamePlanUsed) {
    const planText = `${gameResult.selectedGamePlanUsed.offensiveFocus} ${gameResult.selectedGamePlanUsed.recommendedPace} ${gameResult.selectedGamePlanUsed.rotationEmphasis}`.toLowerCase();
    if ((planText.includes('three') || planText.includes('space')) && threeAttemptGap >= 4) {
      factors.push(`The saved game plan pushed the perimeter volume up with ${selected.threePa} three-point attempts.`);
    } else if ((planText.includes('inside') || planText.includes('paint')) && selected.fta >= opponent.fta + 4) {
      factors.push(`The inside-focused plan generated pressure at the line with ${selected.fta} free-throw attempts.`);
    } else if (planText.includes('pick') && selected.assists >= opponent.assists + 3) {
      factors.push(`Pick-and-roll emphasis translated into an assist edge of ${selected.assists}-${opponent.assists}.`);
    } else if ((planText.includes('crash glass') || planText.includes('rebound')) && reboundMargin >= 3) {
      factors.push(`Crash Glass showed up with a ${reboundMargin > 0 ? `+${reboundMargin}` : reboundMargin} rebounding edge.`);
    }
  }

  factors.push(
    selected.fga > opponent.fga + 4
      ? 'Second chances and extra possessions created more shot volume.'
      : selected.fgm >= opponent.fgm
        ? 'Shot-making efficiency held up well enough to finish the game.'
        : 'The opponent converted a few more of the key scoring chances.',
  );

  return factors.slice(0, 4);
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

  const gameResolution = resolveCurrentSelectedTeamGameForWeek(careerSave, careerSave.state.week);
  const upcomingGame = gameResolution.game;
  if (!upcomingGame) {
    return {
      ok: false,
      blockedReason: 'missingUpcomingGame',
      message: gameResolution.errorMessage || 'No upcoming game is available for the current week.',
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
  const simulationSeed = `${careerSave.id}:${careerSave.state.season}:${careerSave.state.week}:${upcomingGame.gameId}:selected`;
  const simulation = simulatePossessionGame({
    homeTeam: careerSave.state.teams.find((team) => team.id === upcomingGame.homeTeamId) || selectedTeam,
    awayTeam: careerSave.state.teams.find((team) => team.id === upcomingGame.awayTeamId) || opponentTeam,
    selectedTeamId: selectedTeam.id,
    selectedGamePlan: selectedGamePlan || null,
    preferredOffensiveScheme: careerSave.preferredOffensiveScheme,
    preferredDefensiveScheme: careerSave.preferredDefensiveScheme,
    rng: createSeededRandom(simulationSeed),
  });

  const selectedScore = upcomingGame.isHomeGame ? simulation.homeScore : simulation.awayScore;
  const opponentScore = upcomingGame.isHomeGame ? simulation.awayScore : simulation.homeScore;
  const selectedTeamWon = selectedScore > opponentScore;
  const winnerTeamId = selectedTeamWon ? selectedTeam.id : opponentTeam.id;
  const loserTeamId = selectedTeamWon ? opponentTeam.id : selectedTeam.id;

  const gameResult: SimpleScheduledGameResult = {
    gameId: upcomingGame.gameId,
    season: careerSave.state.season,
    week: careerSave.state.week,
    homeTeamId: upcomingGame.homeTeamId,
    awayTeamId: upcomingGame.awayTeamId,
    homeScore: simulation.homeScore,
    awayScore: simulation.awayScore,
    winnerTeamId,
    loserTeamId,
    selectedTeamWon,
    summaryText: buildSummaryText(selectedTeam.name, opponentTeam.name, selectedTeamWon, selectedScore, opponentScore),
    keyFactors: buildKeyFactors(selectedTeam.id, opponentTeam.id, {
      teamStats: simulation.teamStats,
      selectedGamePlanUsed: selectedGamePlan || null,
    }),
    playerStats: simulation.playerStats,
    teamStats: simulation.teamStats,
    playByPlay: simulation.playByPlay,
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
        homeScore: simulation.homeScore,
        awayScore: simulation.awayScore,
        resultSummary: gameResult.summaryText,
      },
    }
    : null;

  const matchupWarning = matchup.matchupDifficulty === 'Very Difficult'
    ? ['This matchup projected as very difficult, so some volatility was expected.']
    : [];

  return {
    ok: true,
    message: selectedHasManualGamePlan
      ? 'Game simulated and saved to the active career.'
      : 'Game simulated and saved. No game plan was selected, so the projected default approach was used.',
    warnings: selectedHasManualGamePlan
      ? [...rotationReadiness.warnings, ...matchupWarning]
      : ['No game plan selected. The coach used the projected default approach.', ...rotationReadiness.warnings, ...matchupWarning],
    gameResult,
    nextCareerSave: updateCareerSaveAfterGameSimulation(careerSave, gameResult, nextWeeklyContext),
  };
}
