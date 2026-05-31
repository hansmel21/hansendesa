import type { LeagueLevel } from '../models/Ratings';
import type { BudgetLevel } from '../models/Contract';
import { PRIMARY_LEAGUE_TEAM_NAMES, SECONDARY_LEAGUE_TEAM_NAMES } from './leagueConfig';

export interface TeamSeed {
  id: string;
  name: string;
  leagueLevel: LeagueLevel;
  primaryColor: string;
  secondaryColor: string;
  coachId?: string;
  prestige?: number;
  projectedStanding?: number;
  rosterStrength?: number;
  budgetLevel?: BudgetLevel;
}

function toTeamId(teamName: string): string {
  return `team_${teamName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
}

const TEAM_COLOR_OVERRIDES: Record<string, { primaryColor: string; secondaryColor: string }> = {
  Barcelona: { primaryColor: '#A50044', secondaryColor: '#004D98' },
  'Real Madrid': { primaryColor: '#F5F5F7', secondaryColor: '#D4AF37' },
  'Valencia Basket': { primaryColor: '#F97316', secondaryColor: '#111827' },
  Baskonia: { primaryColor: '#C62828', secondaryColor: '#1E3A8A' },
};

const DEFAULT_PRIMARY_COLORS = ['#1D4ED8', '#DC2626', '#059669', '#7C3AED', '#D97706', '#0F766E'];
const DEFAULT_SECONDARY_COLORS = ['#DBEAFE', '#FEE2E2', '#D1FAE5', '#EDE9FE', '#FEF3C7', '#CCFBF1'];

const PRIMARY_TEAM_PROFILE_OVERRIDES: Record<string, { prestige: number; rosterStrength: number; projectedStanding: number; budgetLevel: BudgetLevel }> = {
  Barcelona: { prestige: 95, rosterStrength: 92, projectedStanding: 1, budgetLevel: 'high' },
  'Real Madrid': { prestige: 96, rosterStrength: 93, projectedStanding: 2, budgetLevel: 'high' },
  'Valencia Basket': { prestige: 86, rosterStrength: 84, projectedStanding: 3, budgetLevel: 'high' },
  Baskonia: { prestige: 84, rosterStrength: 83, projectedStanding: 4, budgetLevel: 'high' },
  Murcia: { prestige: 70, rosterStrength: 71, projectedStanding: 10, budgetLevel: 'medium' },
  'Iberostar Tenerife': { prestige: 81, rosterStrength: 80, projectedStanding: 5, budgetLevel: 'medium' },
  'Unicaja Malaga': { prestige: 82, rosterStrength: 81, projectedStanding: 6, budgetLevel: 'high' },
  'Morabanc Andorra': { prestige: 66, rosterStrength: 68, projectedStanding: 11, budgetLevel: 'medium' },
  Fuenlabrada: { prestige: 58, rosterStrength: 61, projectedStanding: 17, budgetLevel: 'low' },
  'Joventut Badalona': { prestige: 74, rosterStrength: 75, projectedStanding: 7, budgetLevel: 'medium' },
  'UCAM Murcia': { prestige: 67, rosterStrength: 69, projectedStanding: 9, budgetLevel: 'medium' },
  Zaragoza: { prestige: 62, rosterStrength: 65, projectedStanding: 14, budgetLevel: 'medium' },
  'Bilbao Basket': { prestige: 61, rosterStrength: 64, projectedStanding: 15, budgetLevel: 'low' },
  Manresa: { prestige: 63, rosterStrength: 66, projectedStanding: 12, budgetLevel: 'medium' },
  'Casademont Zaragoza': { prestige: 64, rosterStrength: 67, projectedStanding: 13, budgetLevel: 'medium' },
  Estudiantes: { prestige: 60, rosterStrength: 63, projectedStanding: 16, budgetLevel: 'low' },
  Coruna: { prestige: 55, rosterStrength: 60, projectedStanding: 18, budgetLevel: 'low' },
  'Surne Bilbao': { prestige: 59, rosterStrength: 62, projectedStanding: 8, budgetLevel: 'medium' },
};

function getTeamColors(teamName: string, index: number): { primaryColor: string; secondaryColor: string } {
  return (
    TEAM_COLOR_OVERRIDES[teamName] || {
      primaryColor: DEFAULT_PRIMARY_COLORS[index % DEFAULT_PRIMARY_COLORS.length],
      secondaryColor: DEFAULT_SECONDARY_COLORS[index % DEFAULT_SECONDARY_COLORS.length],
    }
  );
}

function getPrimaryLeagueProfile(teamName: string, index: number): { prestige: number; projectedStanding: number; rosterStrength: number; budgetLevel: BudgetLevel } {
  return (
    PRIMARY_TEAM_PROFILE_OVERRIDES[teamName] || {
      prestige: Math.max(52, 76 - index),
      projectedStanding: index + 1,
      rosterStrength: Math.max(58, 78 - index),
      budgetLevel: index < 4 ? 'high' : index < 11 ? 'medium' : 'low',
    }
  );
}

export const INITIAL_TEAM_SEEDS: TeamSeed[] = [
  ...PRIMARY_LEAGUE_TEAM_NAMES.map((teamName, index) => ({
    id: toTeamId(teamName),
    name: teamName,
    leagueLevel: 'primary' as const,
    coachId: teamName === 'Barcelona' ? 'coach_barcelona_jose_garcia_rodriguez' : undefined,
    ...getPrimaryLeagueProfile(teamName, index),
    ...getTeamColors(teamName, index),
  })),
  ...SECONDARY_LEAGUE_TEAM_NAMES.map((teamName, index) => ({
    id: toTeamId(teamName),
    name: teamName,
    leagueLevel: 'secondary' as const,
    prestige: 44,
    projectedStanding: index + 1,
    rosterStrength: 58,
    budgetLevel: 'low' as const,
    ...getTeamColors(teamName, index + PRIMARY_LEAGUE_TEAM_NAMES.length),
  })),
];
