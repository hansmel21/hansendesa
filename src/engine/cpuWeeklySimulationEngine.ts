import type { CareerSave } from '../models/CareerSave';
import type { SimpleScheduledGameResult } from '../models/Game';
import type { ScheduledGame } from '../models/Schedule';
import { updateCareerSaveCompletedGames } from '../state/careerStore';
import { clampNumber } from '../utils/math';
import { randomBetween } from '../utils/random';
import { getPrimaryLeagueScheduleForWeek } from './scheduleEngine';
import { calculatePlayerGroupStrength, resolveTeamRatings } from './teamRatingsEngine';

export interface CpuWeeklySimulationSummary {
  simulatedGames: number;
  cpuResults: SimpleScheduledGameResult[];
  notableResult: string | null;
  nextCareerSave: CareerSave;
}

function hasCompletedGameForPair(
  completedGames: SimpleScheduledGameResult[],
  season: number,
  week: number,
  homeTeamId: string,
  awayTeamId: string,
): boolean {
  return completedGames.some((game) => (
    game.season === season
    && game.week === week
    && (
      (game.homeTeamId === homeTeamId && game.awayTeamId === awayTeamId)
      || (game.homeTeamId === awayTeamId && game.awayTeamId === homeTeamId)
    )
  ));
}

function simulateCpuGameResult(careerSave: CareerSave, scheduledGame: ScheduledGame): SimpleScheduledGameResult | null {
  const homeTeam = careerSave.state.teams.find((team) => team.id === scheduledGame.homeTeamId) || null;
  const awayTeam = careerSave.state.teams.find((team) => team.id === scheduledGame.awayTeamId) || null;
  if (!homeTeam || !awayTeam) {
    return null;
  }

  const homeRatings = resolveTeamRatings(homeTeam);
  const awayRatings = resolveTeamRatings(awayTeam);
  const homeRosterStrength = calculatePlayerGroupStrength(homeTeam.roster);
  const awayRosterStrength = calculatePlayerGroupStrength(awayTeam.roster);
  const paceBase = ((homeRatings.teamPaceRating + awayRatings.teamPaceRating) / 2 - 72) * 0.42;

  const homeExpectedScore = 76
    + paceBase
    + (homeRatings.teamOffenseRating - awayRatings.teamDefenseRating) * 0.5
    + (homeRatings.teamOverallRating - awayRatings.teamOverallRating) * 0.15
    + (homeRosterStrength - awayRosterStrength) * 0.08
    + 2.6
    + randomBetween(-6, 6);

  const awayExpectedScore = 76
    + paceBase
    + (awayRatings.teamOffenseRating - homeRatings.teamDefenseRating) * 0.5
    + (awayRatings.teamOverallRating - homeRatings.teamOverallRating) * 0.15
    + (awayRosterStrength - homeRosterStrength) * 0.08
    - 2.6
    + randomBetween(-6, 6);

  let homeScore = clampNumber(Math.round(homeExpectedScore), 60, 102);
  let awayScore = clampNumber(Math.round(awayExpectedScore), 60, 102);

  if (homeScore === awayScore) {
    if (homeExpectedScore >= awayExpectedScore) {
      homeScore += 2;
    } else {
      awayScore += 2;
    }
  }

  const homeWon = homeScore > awayScore;
  return {
    gameId: scheduledGame.gameId,
    season: scheduledGame.season,
    week: scheduledGame.week,
    homeTeamId: scheduledGame.homeTeamId,
    awayTeamId: scheduledGame.awayTeamId,
    homeScore,
    awayScore,
    winnerTeamId: homeWon ? homeTeam.id : awayTeam.id,
    loserTeamId: homeWon ? awayTeam.id : homeTeam.id,
    selectedTeamWon: null,
    summaryText: `${homeWon ? homeTeam.name : awayTeam.name} beat ${homeWon ? awayTeam.name : homeTeam.name} ${homeScore}-${awayScore} in the native CPU quick simulation.`,
    keyFactors: [
      homeRatings.teamOverallRating >= awayRatings.teamOverallRating
        ? `${homeTeam.name} entered with the stronger overall profile.`
        : `${awayTeam.name} entered with the stronger overall profile.`,
      homeRatings.teamOffenseRating >= awayRatings.teamDefenseRating
        ? `${homeTeam.name} found enough offense to tilt the game.`
        : `${awayTeam.name} handled the tougher offensive stretches better.`,
      'Home court and medium randomness were applied in the quick CPU simulation.',
    ],
    selectedGamePlanUsed: null,
    simulationType: 'cpuSimple',
    createdAt: new Date().toISOString(),
  };
}

export function getCpuResultsForWeek(careerSave: CareerSave, week: number): SimpleScheduledGameResult[] {
  return careerSave.state.completedGames.filter((game) => game.week === week && game.simulationType === 'cpuSimple');
}

export function simulatePrimaryLeagueCpuGamesForWeek(
  careerSave: CareerSave,
  week = careerSave.state.week,
): CpuWeeklySimulationSummary {
  const scheduledGames = getPrimaryLeagueScheduleForWeek(careerSave, week);
  const missingGames = scheduledGames.filter((scheduledGame) => !hasCompletedGameForPair(
    careerSave.state.completedGames,
    careerSave.state.season,
    week,
    scheduledGame.homeTeamId,
    scheduledGame.awayTeamId,
  ));

  const cpuResults = missingGames
    .map((scheduledGame) => simulateCpuGameResult(careerSave, scheduledGame))
    .filter((game): game is SimpleScheduledGameResult => Boolean(game));

  const nextCareerSave = cpuResults.length
    ? updateCareerSaveCompletedGames(careerSave, cpuResults)
    : careerSave;

  const notableResult = [...cpuResults]
    .sort((left, right) => Math.abs((right.homeScore - right.awayScore)) - Math.abs((left.homeScore - left.awayScore)))[0]?.summaryText || null;

  return {
    simulatedGames: cpuResults.length,
    cpuResults,
    notableResult,
    nextCareerSave,
  };
}
