import type { Archetype, PlayerRatings, PlayerSummaryRatings, Position } from './Ratings';

export interface CareerStatLine {
  season: number;
  teamId: string;
  teamName: string;
  stats: SeasonPlayerStats;
}

export interface SeasonPlayerStats {
  games: number;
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
  tpm: number;
  tpa: number;
  ftm: number;
  fta: number;
}

export interface RecruitingProfile {
  playingTimeWeight: number;
  prestigeWeight: number;
  coachWeight: number;
  winningWeight: number;
  developmentWeight: number;
  locationWeight: number;
  moneyWeight: number;
  relationshipWeight: number;
  fitWeight: number;
  proWeight: number;
  schemeWeight: number;
  closeResistance: number;
}

export interface RecruitingState {
  discoveredByAgentId?: string;
  discoveredByAgentName?: string;
  relationshipScore: number;
  offerAttempts: number;
  offerState: 'open' | 'declined' | 'signed';
  lastOfferWeek?: number;
  hiddenGem?: boolean;
}

export interface Player extends PlayerSummaryRatings {
  id: string;
  name: string;
  age: number;
  country?: string;
  developmentAgeCap: number;
  primaryPosition: Position;
  secondaryPosition?: Position;
  primaryArchetype: Archetype;
  secondaryArchetype?: Archetype;
  talentTier?: string;
  ratings: PlayerRatings;
  teamId?: string;
  leagueLevel?: 'primary' | 'secondary';
  salary?: number;
  contractYearsRemaining?: number;
  role?: 'starter' | 'bench' | 'warmer';
  avatar?: string;
  avatarBackground?: string;
  meta?: string;
  seasonStats?: SeasonPlayerStats;
  careerHistory?: CareerStatLine[];
  recruitingProfile?: RecruitingProfile;
  recruitingState?: RecruitingState;
}
