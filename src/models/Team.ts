import type { Coach } from './Coach';
import type { Player } from './Player';
import type { DefensiveSchemeId, LeagueLevel, OffensiveSchemeId } from './Ratings';
import type { TeamRotation } from './Rotation';

export interface TeamSeasonStats {
  games: number;
  points: number;
  rebounds: number;
  assists: number;
  steals: number;
  blocks: number;
  turnovers: number;
  fouls: number;
  fgm: number;
  fga: number;
  tpm: number;
  tpa: number;
  ftm: number;
  fta: number;
  pointsAgainst: number;
}

export interface TeamRatings {
  teamOffenseRating: number;
  teamDefenseRating: number;
  teamPaceRating: number;
  teamOverallRating: number;
}

export interface Team extends TeamRatings {
  id: string;
  name: string;
  leagueLevel: LeagueLevel;
  primaryColor: string;
  secondaryColor: string;
  roster: Player[];
  coach: Coach;
  offensiveScheme: OffensiveSchemeId;
  defensiveScheme: DefensiveSchemeId;
  rotation?: TeamRotation;
  wins: number;
  losses: number;
  pointsFor?: number;
  pointsAgainst?: number;
  seasonStats?: TeamSeasonStats;
}
