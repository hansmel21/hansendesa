import type { CareerSave } from '../models/CareerSave';
import type { NativeLeagueTableRow } from '../models/League';
import { getSelectedTeamFromCareerSave } from '../state/careerStore';

export function calculateWinPercentage(wins: number, losses: number): number {
  const gamesPlayed = wins + losses;
  if (!gamesPlayed) {
    return 0;
  }
  return wins / gamesPlayed;
}

export function calculatePointDifferential(pointsFor: number, pointsAgainst: number): number {
  return pointsFor - pointsAgainst;
}

export function getTeamRecordFromCompletedGames(careerSave: CareerSave, teamId: string) {
  const games = careerSave.state.completedGames.filter((game) => game.homeTeamId === teamId || game.awayTeamId === teamId);
  const wins = games.filter((game) => game.winnerTeamId === teamId).length;
  const losses = games.filter((game) => game.loserTeamId === teamId).length;
  const pointsFor = games.reduce((sum, game) => sum + (game.homeTeamId === teamId ? game.homeScore : game.awayScore), 0);
  const pointsAgainst = games.reduce((sum, game) => sum + (game.homeTeamId === teamId ? game.awayScore : game.homeScore), 0);
  const gamesPlayed = wins + losses;

  return {
    wins,
    losses,
    gamesPlayed,
    winPercentage: calculateWinPercentage(wins, losses),
    pointsFor,
    pointsAgainst,
    pointDifferential: calculatePointDifferential(pointsFor, pointsAgainst),
  };
}

export function getSelectedTeamRecord(careerSave: CareerSave) {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) {
    return null;
  }
  return getTeamRecordFromCompletedGames(careerSave, selectedTeam.id);
}

export function sortLeagueTableRows(rows: NativeLeagueTableRow[]): NativeLeagueTableRow[] {
  return [...rows].sort((left, right) => {
    if (right.wins !== left.wins) {
      return right.wins - left.wins;
    }
    if (left.losses !== right.losses) {
      return left.losses - right.losses;
    }
    if (right.winPercentage !== left.winPercentage) {
      return right.winPercentage - left.winPercentage;
    }
    if (right.pointDifferential !== left.pointDifferential) {
      return right.pointDifferential - left.pointDifferential;
    }
    if (right.pointsFor !== left.pointsFor) {
      return right.pointsFor - left.pointsFor;
    }
    return left.teamName.localeCompare(right.teamName);
  }).map((row, index) => ({
    ...row,
    rank: index + 1,
  }));
}

function buildLeagueTable(careerSave: CareerSave, leagueLevel: 'primary' | 'secondary'): NativeLeagueTableRow[] {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);

  const rows = careerSave.state.teams
    .filter((team) => team.leagueLevel === leagueLevel)
    .map((team) => {
      const record = getTeamRecordFromCompletedGames(careerSave, team.id);
      return {
        teamId: team.id,
        teamName: team.name,
        leagueLevel: team.leagueLevel,
        wins: record.wins,
        losses: record.losses,
        gamesPlayed: record.gamesPlayed,
        winPercentage: record.winPercentage,
        pointsFor: record.pointsFor,
        pointsAgainst: record.pointsAgainst,
        pointDifferential: record.pointDifferential,
        rank: 0,
        isSelectedTeam: selectedTeam?.id === team.id,
        placeholderStatus: record.gamesPlayed ? null : 'No simulated games yet.',
      };
    });

  return sortLeagueTableRows(rows);
}

export function buildPrimaryLeagueTable(careerSave: CareerSave): NativeLeagueTableRow[] {
  return buildLeagueTable(careerSave, 'primary');
}

export function buildSecondaryLeagueTable(careerSave: CareerSave): NativeLeagueTableRow[] {
  return buildLeagueTable(careerSave, 'secondary');
}

export function getSelectedTeamStanding(careerSave: CareerSave): NativeLeagueTableRow | null {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) {
    return null;
  }
  const table = selectedTeam.leagueLevel === 'secondary'
    ? buildSecondaryLeagueTable(careerSave)
    : buildPrimaryLeagueTable(careerSave);
  return table.find((row) => row.teamId === selectedTeam.id) || null;
}
