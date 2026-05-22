import type { CareerSave } from '../models/CareerSave';
import type { PlayerGameStats, SimpleScheduledGameResult } from '../models/Game';
import type { Player, SeasonPlayerStats } from '../models/Player';
import { getSelectedTeamFromCareerSave } from '../state/careerStore';

export interface SelectedTeamPlayerSeasonAverages {
  minutes: number;
  points: number;
  rebounds: number;
  assists: number;
  steals: number;
  blocks: number;
  turnovers: number;
  fouls: number;
  fgPercentage: number | null;
  threePointPercentage: number | null;
  freeThrowPercentage: number | null;
}

export interface SelectedTeamPlayerSeasonStatsRow {
  playerId: string;
  playerName: string;
  position: Player['primaryPosition'];
  age: number;
  overallRating: number;
  gamesPlayed: number;
  totals: SeasonPlayerStats;
  averages: SelectedTeamPlayerSeasonAverages;
  hasStats: boolean;
}

export interface SelectedTeamSeasonStatsSummary {
  selectedTeamId: string;
  selectedTeamName: string;
  season: number;
  gamesWithBoxScores: number;
  players: SelectedTeamPlayerSeasonStatsRow[];
  scoringLeader: SelectedTeamPlayerSeasonStatsRow | null;
  reboundLeader: SelectedTeamPlayerSeasonStatsRow | null;
  assistLeader: SelectedTeamPlayerSeasonStatsRow | null;
}

function createEmptySeasonStats(): SeasonPlayerStats {
  return {
    games: 0,
    minutes: 0,
    points: 0,
    rebounds: 0,
    assists: 0,
    steals: 0,
    blocks: 0,
    turnovers: 0,
    fouls: 0,
    fgm: 0,
    fga: 0,
    tpm: 0,
    tpa: 0,
    ftm: 0,
    fta: 0,
  };
}

function isSelectedTeamGame(game: SimpleScheduledGameResult, selectedTeamId: string): boolean {
  return game.homeTeamId === selectedTeamId || game.awayTeamId === selectedTeamId;
}

function roundAverage(value: number): number {
  return Math.round(value * 10) / 10;
}

function calculatePercentage(made: number, attempted: number): number | null {
  if (!attempted) {
    return null;
  }
  return Math.round((made / attempted) * 1000) / 10;
}

function buildPlayerAverages(totals: SeasonPlayerStats, gamesPlayed: number): SelectedTeamPlayerSeasonAverages {
  if (!gamesPlayed) {
    return {
      minutes: 0,
      points: 0,
      rebounds: 0,
      assists: 0,
      steals: 0,
      blocks: 0,
      turnovers: 0,
      fouls: 0,
      fgPercentage: null,
      threePointPercentage: null,
      freeThrowPercentage: null,
    };
  }

  return {
    minutes: roundAverage(totals.minutes / gamesPlayed),
    points: roundAverage(totals.points / gamesPlayed),
    rebounds: roundAverage(totals.rebounds / gamesPlayed),
    assists: roundAverage(totals.assists / gamesPlayed),
    steals: roundAverage(totals.steals / gamesPlayed),
    blocks: roundAverage(totals.blocks / gamesPlayed),
    turnovers: roundAverage(totals.turnovers / gamesPlayed),
    fouls: roundAverage(totals.fouls / gamesPlayed),
    fgPercentage: calculatePercentage(totals.fgm, totals.fga),
    threePointPercentage: calculatePercentage(totals.tpm, totals.tpa),
    freeThrowPercentage: calculatePercentage(totals.ftm, totals.fta),
  };
}

function getSelectedTeamSeasonGames(careerSave: CareerSave, selectedTeamId: string): SimpleScheduledGameResult[] {
  return careerSave.state.completedGames.filter(
    (game) => game.season === careerSave.state.season && isSelectedTeamGame(game, selectedTeamId),
  );
}

function getSelectedTeamPlayerStatsForGame(
  game: SimpleScheduledGameResult,
  selectedTeamId: string,
): PlayerGameStats[] {
  return (game.playerStats || []).filter((stat) => stat.teamId === selectedTeamId);
}

function buildFallbackPlayerFromStats(playerStats: PlayerGameStats): Pick<Player, 'id' | 'name' | 'age' | 'primaryPosition' | 'overallRating'> {
  return {
    id: playerStats.playerId,
    name: playerStats.playerName,
    age: 0,
    primaryPosition: playerStats.position,
    overallRating: 0,
  };
}

export function getSelectedTeamPlayerSeasonStats(careerSave: CareerSave): SelectedTeamPlayerSeasonStatsRow[] {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) {
    return [];
  }

  const totalsByPlayerId = new Map<string, SeasonPlayerStats>();
  const fallbackPlayersById = new Map<string, Pick<Player, 'id' | 'name' | 'age' | 'primaryPosition' | 'overallRating'>>();

  getSelectedTeamSeasonGames(careerSave, selectedTeam.id).forEach((game) => {
    getSelectedTeamPlayerStatsForGame(game, selectedTeam.id).forEach((statLine) => {
      const current = totalsByPlayerId.get(statLine.playerId) || createEmptySeasonStats();
      current.games += 1;
      current.minutes += statLine.minutes;
      current.points += statLine.points;
      current.rebounds += statLine.rebounds;
      current.assists += statLine.assists;
      current.steals += statLine.steals;
      current.blocks += statLine.blocks;
      current.turnovers += statLine.turnovers;
      current.fouls += statLine.fouls;
      current.fgm += statLine.fgm;
      current.fga += statLine.fga;
      current.tpm += statLine.threePm;
      current.tpa += statLine.threePa;
      current.ftm += statLine.ftm;
      current.fta += statLine.fta;
      totalsByPlayerId.set(statLine.playerId, current);
      if (!fallbackPlayersById.has(statLine.playerId)) {
        fallbackPlayersById.set(statLine.playerId, buildFallbackPlayerFromStats(statLine));
      }
    });
  });

  return [...selectedTeam.roster, ...[...fallbackPlayersById.values()].filter((fallback) => !selectedTeam.roster.some((player) => player.id === fallback.id))]
    .map((player) => {
      const totals = totalsByPlayerId.get(player.id) || createEmptySeasonStats();
      return {
        playerId: player.id,
        playerName: player.name,
        position: player.primaryPosition,
        age: player.age,
        overallRating: player.overallRating,
        gamesPlayed: totals.games,
        totals,
        averages: buildPlayerAverages(totals, totals.games),
        hasStats: totals.games > 0,
      };
    })
    .sort((left, right) => {
      if (right.averages.points !== left.averages.points) {
        return right.averages.points - left.averages.points;
      }
      if (right.gamesPlayed !== left.gamesPlayed) {
        return right.gamesPlayed - left.gamesPlayed;
      }
      if (right.overallRating !== left.overallRating) {
        return right.overallRating - left.overallRating;
      }
      return left.playerName.localeCompare(right.playerName);
    });
}

export function getSelectedTeamSeasonStatsSummary(careerSave: CareerSave): SelectedTeamSeasonStatsSummary | null {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) {
    return null;
  }

  const players = getSelectedTeamPlayerSeasonStats(careerSave);
  const playersWithStats = players.filter((player) => player.hasStats);

  return {
    selectedTeamId: selectedTeam.id,
    selectedTeamName: selectedTeam.name,
    season: careerSave.state.season,
    gamesWithBoxScores: getSelectedTeamSeasonGames(careerSave, selectedTeam.id)
      .filter((game) => getSelectedTeamPlayerStatsForGame(game, selectedTeam.id).length > 0)
      .length,
    players,
    scoringLeader: playersWithStats[0] || null,
    reboundLeader: [...playersWithStats].sort((left, right) => right.averages.rebounds - left.averages.rebounds || right.gamesPlayed - left.gamesPlayed)[0] || null,
    assistLeader: [...playersWithStats].sort((left, right) => right.averages.assists - left.averages.assists || right.gamesPlayed - left.gamesPlayed)[0] || null,
  };
}
