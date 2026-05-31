import type { Position } from './Ratings';
import type { ProjectedGamePlan } from './Schedule';

export interface PlayerGameStats {
  playerId: string;
  teamId: string;
  playerName: string;
  position: Position;
  minutes: number;
  points: number;
  rebounds: number;
  assists: number;
  steals: number;
  blocks: number;
  turnovers: number;
  fouls: number;
  fgm: number;
  fga: number;
  threePm: number;
  threePa: number;
  ftm: number;
  fta: number;
}

export interface TeamGameStats {
  teamId: string;
  points: number;
  rebounds: number;
  assists: number;
  steals: number;
  blocks: number;
  turnovers: number;
  fouls: number;
  fgm: number;
  fga: number;
  threePm: number;
  threePa: number;
  ftm: number;
  fta: number;
}

export interface PlayByPlayEvent {
  possessionNumber: number;
  quarter: number;
  clock: string;
  teamId: string;
  playerId?: string;
  action: string;
  result: string;
  pointsAdded: number;
  homeScore: number;
  awayScore: number;
  description: string;
}

export interface GameResult {
  gameId: string;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number;
  awayScore: number;
  playerStats: PlayerGameStats[];
  teamStats: Record<string, TeamGameStats>;
  playByPlay: PlayByPlayEvent[];
}

export interface SimpleScheduledGameResult {
  gameId: string;
  season: number;
  week: number;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number;
  awayScore: number;
  winnerTeamId: string;
  loserTeamId: string;
  selectedTeamWon: boolean | null;
  summaryText: string;
  keyFactors: string[];
  playerStats: PlayerGameStats[];
  teamStats: Record<string, TeamGameStats>;
  playByPlay: PlayByPlayEvent[];
  selectedGamePlanUsed: ProjectedGamePlan | null;
  simulationType: 'selectedTeamSimple' | 'cpuSimple';
  createdAt: string;
}
