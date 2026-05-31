import type { CareerSave } from '../models/CareerSave';
import type { SimpleScheduledGameResult } from '../models/Game';
import { getSelectedTeamFromCareerSave } from '../state/careerStore';

export interface SelectedTeamGameHistoryEntry {
  gameId: string;
  season: number;
  week: number;
  selectedTeamId: string;
  selectedTeamName: string;
  opponentTeamId: string;
  opponentName: string;
  isHomeGame: boolean;
  venueLabel: 'Home' | 'Away';
  selectedTeamScore: number;
  opponentScore: number;
  finalScoreLabel: string;
  resultLabel: 'Win' | 'Loss';
  resultSummary: string;
  keyFactors: string[];
  hasBoxScore: boolean;
  selectedGamePlanUsed: SimpleScheduledGameResult['selectedGamePlanUsed'];
  createdAt: string;
}

function mapToHistoryEntry(
  careerSave: CareerSave,
  completedGame: SimpleScheduledGameResult,
): SelectedTeamGameHistoryEntry | null {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) {
    return null;
  }

  if (completedGame.homeTeamId !== selectedTeam.id && completedGame.awayTeamId !== selectedTeam.id) {
    return null;
  }

  const isHomeGame = completedGame.homeTeamId === selectedTeam.id;
  const opponentTeamId = isHomeGame ? completedGame.awayTeamId : completedGame.homeTeamId;
  const opponentTeam = careerSave.state.teams.find((team) => team.id === opponentTeamId) || null;
  const selectedTeamScore = isHomeGame ? completedGame.homeScore : completedGame.awayScore;
  const opponentScore = isHomeGame ? completedGame.awayScore : completedGame.homeScore;

  return {
    gameId: completedGame.gameId,
    season: completedGame.season,
    week: completedGame.week,
    selectedTeamId: selectedTeam.id,
    selectedTeamName: selectedTeam.name,
    opponentTeamId,
    opponentName: opponentTeam?.name || 'Unknown Opponent',
    isHomeGame,
    venueLabel: isHomeGame ? 'Home' : 'Away',
    selectedTeamScore,
    opponentScore,
    finalScoreLabel: `${selectedTeamScore}-${opponentScore}`,
    resultLabel: completedGame.selectedTeamWon ? 'Win' : 'Loss',
    resultSummary: completedGame.summaryText,
    keyFactors: completedGame.keyFactors || [],
    hasBoxScore: Boolean(completedGame.playerStats?.length),
    selectedGamePlanUsed: completedGame.selectedGamePlanUsed || null,
    createdAt: completedGame.createdAt,
  };
}

export function getSelectedTeamGameHistory(careerSave: CareerSave): SelectedTeamGameHistoryEntry[] {
  return careerSave.state.completedGames
    .map((completedGame) => mapToHistoryEntry(careerSave, completedGame))
    .filter((entry): entry is SelectedTeamGameHistoryEntry => Boolean(entry))
    .sort((left, right) => {
      if (right.season !== left.season) {
        return right.season - left.season;
      }
      if (right.week !== left.week) {
        return right.week - left.week;
      }
      return Date.parse(right.createdAt) - Date.parse(left.createdAt);
    });
}

export function getSelectedTeamGameHistoryEntryById(
  careerSave: CareerSave,
  gameId: string | null | undefined,
): SelectedTeamGameHistoryEntry | null {
  if (!gameId) {
    return null;
  }
  return getSelectedTeamGameHistory(careerSave).find((entry) => entry.gameId === gameId) || null;
}

export function getLatestSelectedTeamGameHistoryEntry(careerSave: CareerSave): SelectedTeamGameHistoryEntry | null {
  return getSelectedTeamGameHistory(careerSave)[0] || null;
}
