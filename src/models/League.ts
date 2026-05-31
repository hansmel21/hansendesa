import type { LeagueLevel } from './Ratings';
import type { SeasonSchedule } from './Schedule';

export interface LeagueTeamEntry {
  teamId: string;
  leagueLevel: LeagueLevel;
}

export interface LeagueRules {
  regularSeasonWeeks: number;
  playoffWeeks: number;
  signingWindowStartWeek: number;
  seasonWeeks: number;
  promotedTeams: number;
  relegatedTeams: number;
}

export interface LeagueDefinition {
  id: string;
  name: string;
  leagueLevel: LeagueLevel;
  teamIds: string[];
}

export interface LeagueStandingRow {
  teamId: string;
  wins: number;
  losses: number;
  pointsFor: number;
  pointsAgainst: number;
  pointDifferential: number;
  rank: number;
}

export interface NativeLeagueTableRow {
  teamId: string;
  teamName: string;
  leagueLevel: LeagueLevel;
  wins: number;
  losses: number;
  gamesPlayed: number;
  winPercentage: number;
  pointsFor: number;
  pointsAgainst: number;
  pointDifferential: number;
  rank: number;
  isSelectedTeam: boolean;
  placeholderStatus?: string | null;
}

export interface LeagueSnapshot {
  season: number;
  leagues: LeagueDefinition[];
  standings: Record<string, LeagueStandingRow[]>;
  schedule?: SeasonSchedule;
}
