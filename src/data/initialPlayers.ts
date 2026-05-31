import type { Position } from '../models/Ratings';

export interface PlayerSeed {
  id: string;
  teamId?: string;
  name: string;
  position: Position;
  age: number;
  country: string;
  overallSeed: number;
  potentialSeed?: number;
  role: 'starter' | 'bench' | 'warmer';
  avatar?: string;
  avatarBackground?: string;
  meta?: string;
}

export interface YouthPlayerSeed {
  id: string;
  name: string;
  position: Position;
  age: number;
  potentialSeed: number;
  joinedWeek: number;
}

export const INITIAL_BARCELONA_PLAYER_SEEDS: PlayerSeed[] = [
  { id: 'roster_cg', teamId: 'team_barcelona', name: 'Carlos Garcia', position: 'PG', age: 28, country: 'Spain', overallSeed: 78, role: 'starter', avatar: 'CG', avatarBackground: 'linear-gradient(135deg,#3B82F6,#1D4ED8)', meta: 'Barcelona · 7 yrs pro' },
  { id: 'roster_jr', teamId: 'team_barcelona', name: 'Juan Rodriguez', position: 'SG', age: 25, country: 'Spain', overallSeed: 72, role: 'starter', avatar: 'JR', avatarBackground: 'linear-gradient(135deg,#8B5CF6,#6D28D9)', meta: 'Madrid · 4 yrs pro' },
  { id: 'roster_ml', teamId: 'team_barcelona', name: 'Miguel Lopez', position: 'SF', age: 26, country: 'Spain', overallSeed: 75, role: 'starter', avatar: 'ML', avatarBackground: 'linear-gradient(135deg,#10B981,#059669)', meta: 'Valencia · 5 yrs pro' },
  { id: 'roster_fm', teamId: 'team_barcelona', name: 'Fernando Martinez', position: 'PF', age: 27, country: 'Spain', overallSeed: 71, role: 'starter', avatar: 'FM', avatarBackground: 'linear-gradient(135deg,#EF4444,#B91C1C)', meta: 'Sevilla · 6 yrs pro' },
  { id: 'roster_dg', teamId: 'team_barcelona', name: 'Diego Gonzalez', position: 'C', age: 29, country: 'Spain', overallSeed: 74, role: 'starter', avatar: 'DG', avatarBackground: 'linear-gradient(135deg,#F59E0B,#D97706)', meta: 'Bilbao · 8 yrs pro' },
  { id: 'roster_ap', teamId: 'team_barcelona', name: 'Alejandro Perez', position: 'PG', age: 24, country: 'Spain', overallSeed: 69, role: 'bench', avatar: 'AP', avatarBackground: 'linear-gradient(135deg,#2563EB,#1E3A8A)', meta: 'Barcelona · 3 yrs pro' },
  { id: 'roster_ls', teamId: 'team_barcelona', name: 'Luka Savic', position: 'SG', age: 23, country: 'Serbia', overallSeed: 68, role: 'bench', avatar: 'LS', avatarBackground: 'linear-gradient(135deg,#7C3AED,#5B21B6)', meta: 'Belgrade · 2 yrs pro' },
  { id: 'roster_oh', teamId: 'team_barcelona', name: 'Omar Haddad', position: 'SF', age: 27, country: 'Lebanon', overallSeed: 70, role: 'bench', avatar: 'OH', avatarBackground: 'linear-gradient(135deg,#059669,#065F46)', meta: 'Beirut · 6 yrs pro' },
  { id: 'roster_ni', teamId: 'team_barcelona', name: 'Nikola Ilic', position: 'PF', age: 30, country: 'Montenegro', overallSeed: 67, role: 'bench', avatar: 'NI', avatarBackground: 'linear-gradient(135deg,#DC2626,#991B1B)', meta: 'Podgorica · 9 yrs pro' },
  { id: 'roster_tb', teamId: 'team_barcelona', name: 'Toni Beltran', position: 'C', age: 31, country: 'Spain', overallSeed: 66, role: 'bench', avatar: 'TB', avatarBackground: 'linear-gradient(135deg,#D97706,#92400E)', meta: 'Zaragoza · 10 yrs pro' },
  { id: 'roster_eb', teamId: 'team_barcelona', name: 'Eloy Blanco', position: 'PG', age: 21, country: 'Spain', overallSeed: 61, role: 'warmer', avatar: 'EB', avatarBackground: 'linear-gradient(135deg,#0EA5E9,#0369A1)', meta: 'Malaga · Rookie' },
  { id: 'roster_dr', teamId: 'team_barcelona', name: 'Dario Ruiz', position: 'SF', age: 22, country: 'Spain', overallSeed: 60, role: 'warmer', avatar: 'DR', avatarBackground: 'linear-gradient(135deg,#A855F7,#6D28D9)', meta: 'Granada · 1 yr pro' },
  { id: 'roster_im', teamId: 'team_barcelona', name: 'Iker Morales', position: 'C', age: 20, country: 'Spain', overallSeed: 59, role: 'warmer', avatar: 'IM', avatarBackground: 'linear-gradient(135deg,#22C55E,#15803D)', meta: 'Pamplona · Academy grad' },
];

export const INITIAL_YOUTH_PLAYER_SEEDS: YouthPlayerSeed[] = [
  { id: 'youth_pg', name: 'Pau Garcia', position: 'PG', age: 13, potentialSeed: 72, joinedWeek: 1 },
  { id: 'youth_lm', name: 'Luis Martinez', position: 'SG', age: 14, potentialSeed: 75, joinedWeek: 2 },
];

