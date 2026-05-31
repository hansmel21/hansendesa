import type { LeagueLevel } from './Ratings';

export type ScheduledGameStatus = 'scheduled' | 'simulated' | 'completed' | 'placeholder';

export interface ScheduledGame {
  gameId: string;
  season: number;
  week: number;
  leagueLevel: LeagueLevel;
  homeTeamId: string;
  awayTeamId: string;
  status: ScheduledGameStatus;
  played: boolean;
  homeScore?: number | null;
  awayScore?: number | null;
  resultSummary?: string | null;
}

export interface WeeklySchedule {
  week: number;
  games: ScheduledGame[];
}

export interface SeasonSchedule {
  season: number;
  weeklySchedules: WeeklySchedule[];
}

export interface ScheduledGamePreview {
  gameId: string;
  week: number;
  selectedTeamName: string;
  opponentTeamName: string;
  isHomeGame: boolean;
  leagueLevel: LeagueLevel;
  opponentLeagueLevel: LeagueLevel;
  opponentProjectedStanding?: number | null;
  opponentRosterStrength?: number | null;
  opponentPrestige?: number | null;
  previewNote: string;
  status: ScheduledGameStatus;
  homeScore?: number | null;
  awayScore?: number | null;
  resultSummary?: string | null;
  matchupOverview: string[];
  keyPlayerSpotlight: string[];
  tacticalNotes: string[];
  stakes: string[];
  history: string[];
}

export interface MatchupComparisonRow {
  label: string;
  selectedValue: string;
  opponentValue: string;
  edge: 'selected' | 'opponent' | 'balanced';
}

export interface MatchupTeamSnapshot {
  teamId: string;
  teamName: string;
  overallRating: number;
  offenseRating: number;
  defenseRating: number;
  paceRating: number;
  rosterStrength: number;
  prestige: number;
  rotationReadinessLabel: string;
  rotationIsValid: boolean;
  starterStrength: number | null;
  benchStrength: number | null;
  schemeFit: number;
  rotationWarnings: string[];
}

export interface MatchupComparisonSummary {
  selectedTeam: MatchupTeamSnapshot;
  opponentTeam: MatchupTeamSnapshot;
  comparisonRows: MatchupComparisonRow[];
  keyAdvantage: string;
  keyWeakness: string;
  matchupDifficulty: 'Very Favorable' | 'Favorable' | 'Balanced' | 'Difficult' | 'Very Difficult';
  tacticalPreview: string;
}

export type ProjectedGamePlanPace = 'Fast pace' | 'Balanced pace' | 'Slow half-court pace';
export type ProjectedGamePlanRisk = 'Low' | 'Medium' | 'High';
export type ProjectedGamePlanConfidence = 'Low confidence' | 'Moderate confidence' | 'High confidence';

export interface ProjectedGamePlan {
  recommendedPace: ProjectedGamePlanPace;
  offensiveFocus: string;
  defensiveFocus: string;
  rotationEmphasis: string;
  keyMatchupAdvantage: string;
  keyMatchupConcern: string;
  suggestedAdjustment: string;
  riskLevel: ProjectedGamePlanRisk;
  confidenceLevel: ProjectedGamePlanConfidence;
  coachingNote: string;
}
