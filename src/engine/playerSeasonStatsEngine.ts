import type { CareerSave } from '../models/CareerSave';
import type { PlayerGameStats, SimpleScheduledGameResult } from '../models/Game';
import type { Player, SeasonPlayerStats } from '../models/Player';
import { getSelectedTeamFromCareerSave } from '../state/careerStore';

// Accumulate season box scores into player.seasonStats for the selected team.
// Called each time the week advances so the roster always reflects year-to-date totals.
export function applySeasonStatsAccumulation(careerSave: CareerSave): CareerSave {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) return careerSave;

  const seasonGames = careerSave.state.completedGames.filter(
    (g) => g.season === careerSave.state.season
      && (g.homeTeamId === selectedTeam.id || g.awayTeamId === selectedTeam.id),
  );
  if (!seasonGames.length) return careerSave;

  const totalsById = new Map<string, SeasonPlayerStats>();
  seasonGames.forEach((game) => {
    (game.playerStats || [])
      .filter((s) => s.teamId === selectedTeam.id)
      .forEach((s) => {
        const t = totalsById.get(s.playerId) || {
          games: 0, minutes: 0, points: 0, rebounds: 0, assists: 0,
          steals: 0, blocks: 0, turnovers: 0, fouls: 0,
          fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0,
        };
        t.games += 1;
        t.minutes += s.minutes;
        t.points += s.points;
        t.rebounds += s.rebounds;
        t.assists += s.assists;
        t.steals += s.steals;
        t.blocks += s.blocks;
        t.turnovers += s.turnovers;
        t.fouls += s.fouls;
        t.fgm += s.fgm;
        t.fga += s.fga;
        t.tpm += s.threePm;
        t.tpa += s.threePa;
        t.ftm += s.ftm;
        t.fta += s.fta;
        totalsById.set(s.playerId, t);
      });
  });

  const patchPlayer = (p: Player): Player => {
    const seasonStats = totalsById.get(p.id);
    return seasonStats ? { ...p, seasonStats } : p;
  };

  return {
    ...careerSave,
    state: {
      ...careerSave.state,
      players: careerSave.state.players.map(patchPlayer),
      teams: careerSave.state.teams.map((team) =>
        team.id !== selectedTeam.id
          ? team
          : { ...team, roster: (team.roster || []).map(patchPlayer) },
      ),
    },
  };
}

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

export type TeamPlayerSeasonAverages = SelectedTeamPlayerSeasonAverages;
export type TeamPlayerSeasonStatsRow = SelectedTeamPlayerSeasonStatsRow;

export interface TeamSeasonStatsSummary {
  teamId: string;
  teamName: string;
  season: number;
  gamesWithBoxScores: number;
  players: TeamPlayerSeasonStatsRow[];
  scoringLeader: TeamPlayerSeasonStatsRow | null;
  reboundLeader: TeamPlayerSeasonStatsRow | null;
  assistLeader: TeamPlayerSeasonStatsRow | null;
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

function isTeamGame(game: SimpleScheduledGameResult, teamId: string): boolean {
  return game.homeTeamId === teamId || game.awayTeamId === teamId;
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

function getTeamSeasonGames(careerSave: CareerSave, teamId: string): SimpleScheduledGameResult[] {
  return careerSave.state.completedGames.filter(
    (game) => game.season === careerSave.state.season && isTeamGame(game, teamId),
  );
}

function getTeamPlayerStatsForGame(
  game: SimpleScheduledGameResult,
  teamId: string,
): PlayerGameStats[] {
  return (game.playerStats || []).filter((stat) => stat.teamId === teamId);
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

export function getTeamPlayerSeasonStats(careerSave: CareerSave, teamId: string): TeamPlayerSeasonStatsRow[] {
  const team = careerSave.state.teams.find((candidate) => candidate.id === teamId);
  if (!team) {
    return [];
  }

  const totalsByPlayerId = new Map<string, SeasonPlayerStats>();
  const fallbackPlayersById = new Map<string, Pick<Player, 'id' | 'name' | 'age' | 'primaryPosition' | 'overallRating'>>();

  getTeamSeasonGames(careerSave, team.id).forEach((game) => {
    getTeamPlayerStatsForGame(game, team.id).forEach((statLine) => {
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

  return [...team.roster, ...[...fallbackPlayersById.values()].filter((fallback) => !team.roster.some((player) => player.id === fallback.id))]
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

export function getTeamSeasonStatsSummary(careerSave: CareerSave, teamId: string): TeamSeasonStatsSummary | null {
  const team = careerSave.state.teams.find((candidate) => candidate.id === teamId);
  if (!team) {
    return null;
  }

  const players = getTeamPlayerSeasonStats(careerSave, team.id);
  const playersWithStats = players.filter((player) => player.hasStats);

  return {
    teamId: team.id,
    teamName: team.name,
    season: careerSave.state.season,
    gamesWithBoxScores: getTeamSeasonGames(careerSave, team.id)
      .filter((game) => getTeamPlayerStatsForGame(game, team.id).length > 0)
      .length,
    players,
    scoringLeader: playersWithStats[0] || null,
    reboundLeader: [...playersWithStats].sort((left, right) => right.averages.rebounds - left.averages.rebounds || right.gamesPlayed - left.gamesPlayed)[0] || null,
    assistLeader: [...playersWithStats].sort((left, right) => right.averages.assists - left.averages.assists || right.gamesPlayed - left.gamesPlayed)[0] || null,
  };
}

export function getSelectedTeamPlayerSeasonStats(careerSave: CareerSave): SelectedTeamPlayerSeasonStatsRow[] {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) {
    return [];
  }

  return getTeamPlayerSeasonStats(careerSave, selectedTeam.id);
}

export function getSelectedTeamSeasonStatsSummary(careerSave: CareerSave): SelectedTeamSeasonStatsSummary | null {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) {
    return null;
  }

  const summary = getTeamSeasonStatsSummary(careerSave, selectedTeam.id);
  if (!summary) {
    return null;
  }

  return {
    selectedTeamId: selectedTeam.id,
    selectedTeamName: selectedTeam.name,
    season: summary.season,
    gamesWithBoxScores: summary.gamesWithBoxScores,
    players: summary.players,
    scoringLeader: summary.scoringLeader,
    reboundLeader: summary.reboundLeader,
    assistLeader: summary.assistLeader,
  };
}
