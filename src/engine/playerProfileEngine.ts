import type { CareerSave } from '../models/CareerSave';
import type { PlayerGameStats, SimpleScheduledGameResult } from '../models/Game';
import type { Player } from '../models/Player';
import { getSelectedTeamFromCareerSave } from '../state/careerStore';
import type { SelectedTeamPlayerSeasonStatsRow } from './playerSeasonStatsEngine';
import { getSelectedTeamPlayerSeasonStats } from './playerSeasonStatsEngine';
import type { PlayerTrendViewModel } from './playerTrendEngine';
import { buildPlayerTrendViewModel } from './playerTrendEngine';

export interface PlayerRatingsBreakdownMetric {
  label: string;
  value: number;
}

export interface PlayerRatingsBreakdownSection {
  title: string;
  metrics: PlayerRatingsBreakdownMetric[];
}

export interface PlayerGameLogEntry {
  gameId: string;
  season: number;
  week: number;
  opponentName: string;
  venueLabel: 'Home' | 'Away';
  resultLabel: 'W' | 'L';
  minutes: number;
  points: number;
  rebounds: number;
  assists: number;
  steals: number;
  blocks: number;
  turnovers: number;
  fgm: number;
  fga: number;
  threePm: number;
  threePa: number;
  ftm: number;
  fta: number;
}

export interface PlayerTeamContext {
  selectedTeamId: string;
  selectedTeamName: string;
  leagueLevel: string;
  roleLabel: string;
}

export interface PlayerProfileViewModel {
  player: Player;
  roleLabel: string;
  teamContext: PlayerTeamContext;
  seasonStatLine: SelectedTeamPlayerSeasonStatsRow | null;
  ratingsBreakdown: PlayerRatingsBreakdownSection[];
  trend: PlayerTrendViewModel;
  gameLog: PlayerGameLogEntry[];
}

function getSelectedTeamCompletedGames(careerSave: CareerSave, selectedTeamId: string): SimpleScheduledGameResult[] {
  return careerSave.state.completedGames.filter(
    (game) => game.homeTeamId === selectedTeamId || game.awayTeamId === selectedTeamId,
  );
}

function getPlayerStatLineFromGame(
  game: SimpleScheduledGameResult,
  selectedTeamId: string,
  playerId: string,
): PlayerGameStats | null {
  return (game.playerStats || []).find((stat) => stat.teamId === selectedTeamId && stat.playerId === playerId) || null;
}

function formatRoleLabel(role: string | undefined, assignedPosition: string | undefined, minutes: number | undefined): string {
  if (!role) {
    return 'No saved rotation role';
  }
  const roleLabel = role === 'starPlayer'
    ? 'Star Player'
    : role === 'sixthMan'
      ? 'Sixth Man'
      : role === 'deepBench'
        ? 'Deep Bench'
        : role === 'reserve'
          ? 'Reserve'
          : role === 'starter'
            ? 'Starter'
            : 'Bench';
  if (!assignedPosition || minutes == null) {
    return roleLabel;
  }
  return `${roleLabel} · ${assignedPosition} · ${minutes} min`;
}

export function getPlayerProfile(careerSave: CareerSave, playerId: string): Player | null {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) {
    return null;
  }
  return selectedTeam.roster.find((player) => player.id === playerId) || null;
}

export function getPlayerSeasonStatLine(careerSave: CareerSave, playerId: string): SelectedTeamPlayerSeasonStatsRow | null {
  return getSelectedTeamPlayerSeasonStats(careerSave).find((row) => row.playerId === playerId) || null;
}

export function getPlayerRoleFromRotation(careerSave: CareerSave, playerId: string): string {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  const slot = selectedTeam?.rotation?.slots.find((entry) => entry.playerId === playerId) || null;
  return formatRoleLabel(slot?.role, slot?.assignedPosition, slot?.minutes);
}

export function getPlayerTeamContext(careerSave: CareerSave, playerId: string): PlayerTeamContext | null {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  const player = getPlayerProfile(careerSave, playerId);
  if (!selectedTeam || !player) {
    return null;
  }
  return {
    selectedTeamId: selectedTeam.id,
    selectedTeamName: selectedTeam.name,
    leagueLevel: selectedTeam.leagueLevel,
    roleLabel: getPlayerRoleFromRotation(careerSave, playerId),
  };
}

export function getPlayerRatingsBreakdown(player: Player): PlayerRatingsBreakdownSection[] {
  return [
    {
      title: 'Offense',
      metrics: [
        { label: 'Inside scoring', value: player.ratings.insideScoring },
        { label: 'Mid-range shooting', value: player.ratings.midRangeShooting },
        { label: 'Three-point shooting', value: player.ratings.threePointShooting },
        { label: 'Free throw', value: player.ratings.freeThrow },
        { label: 'Passing', value: player.ratings.passing },
        { label: 'Ball handling', value: player.ratings.ballHandling },
        { label: 'Offensive IQ', value: player.ratings.offensiveIQ },
        { label: 'Offensive rebounding', value: player.ratings.offensiveRebounding },
      ],
    },
    {
      title: 'Defense',
      metrics: [
        { label: 'Perimeter defense', value: player.ratings.perimeterDefense },
        { label: 'Interior defense', value: player.ratings.interiorDefense },
        { label: 'Stealing', value: player.ratings.stealing },
        { label: 'Blocking', value: player.ratings.blocking },
        { label: 'Defensive IQ', value: player.ratings.defensiveIQ },
        { label: 'Defensive rebounding', value: player.ratings.defensiveRebounding },
      ],
    },
    {
      title: 'Physical',
      metrics: [
        { label: 'Speed', value: player.ratings.speed },
        { label: 'Strength', value: player.ratings.strength },
        { label: 'Stamina', value: player.ratings.stamina },
        { label: 'Height', value: player.ratings.height },
        { label: 'Athleticism', value: player.ratings.athleticism },
      ],
    },
    {
      title: 'Mental',
      metrics: [
        { label: 'Potential', value: player.ratings.potential },
        { label: 'Consistency', value: player.ratings.consistency },
        { label: 'Work ethic', value: player.ratings.workEthic },
        { label: 'Leadership', value: player.ratings.leadership },
        { label: 'Clutch', value: player.ratings.clutch },
      ],
    },
  ];
}

export function getPlayerGameLog(careerSave: CareerSave, playerId: string): PlayerGameLogEntry[] {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) {
    return [];
  }

  return getSelectedTeamCompletedGames(careerSave, selectedTeam.id)
    .map((game) => {
      const statLine = getPlayerStatLineFromGame(game, selectedTeam.id, playerId);
      if (!statLine) {
        return null;
      }

      const isHomeGame = game.homeTeamId === selectedTeam.id;
      const opponentTeamId = isHomeGame ? game.awayTeamId : game.homeTeamId;
      const opponentTeam = careerSave.state.teams.find((team) => team.id === opponentTeamId) || null;

      return {
        gameId: game.gameId,
        season: game.season,
        week: game.week,
        opponentName: opponentTeam?.name || 'Unknown Opponent',
        venueLabel: isHomeGame ? 'Home' : 'Away',
        resultLabel: game.winnerTeamId === selectedTeam.id ? 'W' : 'L',
        minutes: statLine.minutes,
        points: statLine.points,
        rebounds: statLine.rebounds,
        assists: statLine.assists,
        steals: statLine.steals,
        blocks: statLine.blocks,
        turnovers: statLine.turnovers,
        fgm: statLine.fgm,
        fga: statLine.fga,
        threePm: statLine.threePm,
        threePa: statLine.threePa,
        ftm: statLine.ftm,
        fta: statLine.fta,
      };
    })
    .filter((entry): entry is PlayerGameLogEntry => Boolean(entry))
    .sort((left, right) => {
      if (right.season !== left.season) {
        return right.season - left.season;
      }
      return right.week - left.week;
    });
}

export function buildPlayerProfileViewModel(careerSave: CareerSave, playerId: string): PlayerProfileViewModel | null {
  const player = getPlayerProfile(careerSave, playerId);
  const teamContext = getPlayerTeamContext(careerSave, playerId);
  if (!player || !teamContext) {
    return null;
  }

  return {
    player,
    roleLabel: teamContext.roleLabel,
    teamContext,
    seasonStatLine: getPlayerSeasonStatLine(careerSave, playerId),
    ratingsBreakdown: getPlayerRatingsBreakdown(player),
    trend: buildPlayerTrendViewModel(careerSave, playerId),
    gameLog: getPlayerGameLog(careerSave, playerId),
  };
}
