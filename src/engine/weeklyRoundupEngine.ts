import type { CareerSave } from '../models/CareerSave';
import type { SimpleScheduledGameResult } from '../models/Game';
import { getSelectedTeamFromCareerSave } from '../state/careerStore';

export interface HighestScoringTeamSummary {
  teamId: string;
  teamName: string;
  points: number;
}

export interface LeagueResultCardViewModel {
  gameId: string;
  season: number;
  week: number;
  homeTeamName: string;
  awayTeamName: string;
  homeScore: number;
  awayScore: number;
  winnerTeamName: string;
  simulationTypeLabel: 'userSimple' | 'cpuSimple';
  resultSummary: string;
  keyFactors: string[];
  isSelectedTeamGame: boolean;
}

export interface WeeklyRoundupViewModel {
  season: number;
  week: number;
  gameCount: number;
  selectedTeamResult: LeagueResultCardViewModel | null;
  otherResults: LeagueResultCardViewModel[];
  biggestWin: LeagueResultCardViewModel | null;
  closestGame: LeagueResultCardViewModel | null;
  highestScoringTeam: HighestScoringTeamSummary | null;
  potentialUpset: string | null;
  allResults: LeagueResultCardViewModel[];
}

export interface RoundupTarget {
  season: number;
  week: number;
}

function isPrimaryLeagueGame(careerSave: CareerSave, game: SimpleScheduledGameResult): boolean {
  const homeTeam = careerSave.state.teams.find((team) => team.id === game.homeTeamId) || null;
  const awayTeam = careerSave.state.teams.find((team) => team.id === game.awayTeamId) || null;
  return homeTeam?.leagueLevel === 'primary' && awayTeam?.leagueLevel === 'primary';
}

function toResultCardViewModel(careerSave: CareerSave, game: SimpleScheduledGameResult): LeagueResultCardViewModel {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  const homeTeam = careerSave.state.teams.find((team) => team.id === game.homeTeamId) || null;
  const awayTeam = careerSave.state.teams.find((team) => team.id === game.awayTeamId) || null;
  const winnerTeam = careerSave.state.teams.find((team) => team.id === game.winnerTeamId) || null;

  return {
    gameId: game.gameId,
    season: game.season,
    week: game.week,
    homeTeamName: homeTeam?.name || 'Unknown Home Team',
    awayTeamName: awayTeam?.name || 'Unknown Away Team',
    homeScore: game.homeScore,
    awayScore: game.awayScore,
    winnerTeamName: winnerTeam?.name || 'Unknown Winner',
    simulationTypeLabel: game.simulationType === 'cpuSimple' ? 'cpuSimple' : 'userSimple',
    resultSummary: game.summaryText,
    keyFactors: game.keyFactors || [],
    isSelectedTeamGame: Boolean(selectedTeam && (game.homeTeamId === selectedTeam.id || game.awayTeamId === selectedTeam.id)),
  };
}

export function getCompletedGamesForWeek(
  careerSave: CareerSave,
  season: number,
  week: number,
): SimpleScheduledGameResult[] {
  return careerSave.state.completedGames
    .filter((game) => game.season === season && game.week === week)
    .filter((game) => isPrimaryLeagueGame(careerSave, game))
    .sort((left, right) => {
      if (left.simulationType !== right.simulationType) {
        return left.simulationType === 'selectedTeamSimple' ? -1 : 1;
      }
      return left.gameId.localeCompare(right.gameId);
    });
}

export function getSelectedTeamGameForWeek(
  careerSave: CareerSave,
  season: number,
  week: number,
): SimpleScheduledGameResult | null {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) {
    return null;
  }

  return getCompletedGamesForWeek(careerSave, season, week)
    .find((game) => game.homeTeamId === selectedTeam.id || game.awayTeamId === selectedTeam.id) || null;
}

export function getBiggestWin(games: SimpleScheduledGameResult[]): SimpleScheduledGameResult | null {
  return [...games].sort((left, right) => (
    Math.abs((right.homeScore - right.awayScore)) - Math.abs((left.homeScore - left.awayScore))
  ))[0] || null;
}

export function getClosestGame(games: SimpleScheduledGameResult[]): SimpleScheduledGameResult | null {
  return [...games].sort((left, right) => (
    Math.abs((left.homeScore - left.awayScore)) - Math.abs((right.homeScore - right.awayScore))
  ))[0] || null;
}

export function getHighestScoringTeam(
  games: SimpleScheduledGameResult[],
  careerSave: CareerSave,
): HighestScoringTeamSummary | null {
  let highest: HighestScoringTeamSummary | null = null;

  games.forEach((game) => {
    const homeTeam = careerSave.state.teams.find((team) => team.id === game.homeTeamId) || null;
    const awayTeam = careerSave.state.teams.find((team) => team.id === game.awayTeamId) || null;

    const candidates = [
      { teamId: game.homeTeamId, teamName: homeTeam?.name || 'Unknown Home Team', points: game.homeScore },
      { teamId: game.awayTeamId, teamName: awayTeam?.name || 'Unknown Away Team', points: game.awayScore },
    ];

    candidates.forEach((candidate) => {
      if (!highest || candidate.points > highest.points) {
        highest = candidate;
      }
    });
  });

  return highest;
}

export function getPotentialUpset(
  games: SimpleScheduledGameResult[],
  careerSave: CareerSave,
): string | null {
  let bestUpset: { message: string; gap: number } | null = null;

  games.forEach((game) => {
    const winner = careerSave.state.teams.find((team) => team.id === game.winnerTeamId) || null;
    const loser = careerSave.state.teams.find((team) => team.id === game.loserTeamId) || null;
    if (!winner || !loser) {
      return;
    }

    const gap = loser.teamOverallRating - winner.teamOverallRating;
    if (gap >= 4 && (!bestUpset || gap > bestUpset.gap)) {
      bestUpset = {
        gap,
        message: `${winner.name} may have pulled an upset over ${loser.name}.`,
      };
    }
  });

  return bestUpset?.message || null;
}

export function buildLeagueResultCards(
  careerSave: CareerSave,
  season: number,
  week: number,
): LeagueResultCardViewModel[] {
  return getCompletedGamesForWeek(careerSave, season, week)
    .map((game) => toResultCardViewModel(careerSave, game))
    .sort((left, right) => {
      if (left.isSelectedTeamGame !== right.isSelectedTeamGame) {
        return left.isSelectedTeamGame ? -1 : 1;
      }
      return left.homeTeamName.localeCompare(right.homeTeamName);
    });
}

export function buildWeeklyRoundup(
  careerSave: CareerSave,
  season: number,
  week: number,
): WeeklyRoundupViewModel {
  const games = getCompletedGamesForWeek(careerSave, season, week);
  const selectedGame = getSelectedTeamGameForWeek(careerSave, season, week);
  const resultCards = buildLeagueResultCards(careerSave, season, week);
  const selectedTeamResult = selectedGame ? toResultCardViewModel(careerSave, selectedGame) : null;

  return {
    season,
    week,
    gameCount: games.length,
    selectedTeamResult,
    otherResults: resultCards.filter((card) => !card.isSelectedTeamGame),
    biggestWin: getBiggestWin(games) ? toResultCardViewModel(careerSave, getBiggestWin(games) as SimpleScheduledGameResult) : null,
    closestGame: getClosestGame(games) ? toResultCardViewModel(careerSave, getClosestGame(games) as SimpleScheduledGameResult) : null,
    highestScoringTeam: getHighestScoringTeam(games, careerSave),
    potentialUpset: getPotentialUpset(games, careerSave),
    allResults: resultCards,
  };
}

export function getLatestCompletedRoundupTarget(careerSave: CareerSave): RoundupTarget | null {
  const latestGame = [...careerSave.state.completedGames]
    .filter((game) => isPrimaryLeagueGame(careerSave, game))
    .sort((left, right) => {
      if (right.season !== left.season) {
        return right.season - left.season;
      }
      if (right.week !== left.week) {
        return right.week - left.week;
      }
      return Date.parse(right.createdAt) - Date.parse(left.createdAt);
    })[0] || null;

  return latestGame
    ? { season: latestGame.season, week: latestGame.week }
    : null;
}

export function getPreferredWeeklyRoundupTarget(careerSave: CareerSave): RoundupTarget | null {
  const currentWeekGames = getCompletedGamesForWeek(careerSave, careerSave.state.season, careerSave.state.week);
  if (currentWeekGames.length) {
    return {
      season: careerSave.state.season,
      week: careerSave.state.week,
    };
  }
  return getLatestCompletedRoundupTarget(careerSave);
}
