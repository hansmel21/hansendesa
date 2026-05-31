import type { LeagueDefinition, LeagueRules } from '../models/League';

export const TOTAL_WEEKS = 38;
export const REGULAR_SEASON_WEEKS = 34;
export const PLAYOFF_WEEKS = 4;
export const SIGNING_WINDOW_START_WEEK = 34;
export const PLAYOFF_START_WEEK = 35;

export const PRIMARY_LEAGUE_TEAM_NAMES = [
  'Barcelona',
  'Real Madrid',
  'Valencia Basket',
  'Baskonia',
  'Murcia',
  'Iberostar Tenerife',
  'Unicaja Malaga',
  'Morabanc Andorra',
  'Fuenlabrada',
  'Joventut Badalona',
  'UCAM Murcia',
  'Zaragoza',
  'Bilbao Basket',
  'Manresa',
  'Casademont Zaragoza',
  'Estudiantes',
  'Coruna',
  'Surne Bilbao',
] as const;

export const SECONDARY_LEAGUE_TEAM_NAMES = [
  'San Pablo Burgos',
  'Movistar Estudiantes B',
  'Oviedo Baloncesto',
  'Palencia Basket',
  'Forca Lleida',
  'Ourense',
  'Valladolid',
  'Alicante',
  'Castello',
  'Melilla',
  'Caceres',
  'Gipuzkoa Basket',
  'Huesca',
  'Clavijo',
  'Navarra Basket',
  'Zamora',
  'Tizona Burgos',
] as const;

export const LEAGUE_RULES: LeagueRules = {
  regularSeasonWeeks: REGULAR_SEASON_WEEKS,
  playoffWeeks: PLAYOFF_WEEKS,
  signingWindowStartWeek: SIGNING_WINDOW_START_WEEK,
  seasonWeeks: TOTAL_WEEKS,
  promotedTeams: 2,
  relegatedTeams: 2,
};

export const LEAGUE_DEFINITIONS: LeagueDefinition[] = [
  {
    id: 'liga-endesa-primary',
    name: 'Liga Endesa',
    leagueLevel: 'primary',
    teamIds: PRIMARY_LEAGUE_TEAM_NAMES.map((teamName) => `team_${teamName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`),
  },
  {
    id: 'liga-endesa-secondary',
    name: 'Liga Endesa 2',
    leagueLevel: 'secondary',
    teamIds: SECONDARY_LEAGUE_TEAM_NAMES.map((teamName) => `team_${teamName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`),
  },
];

