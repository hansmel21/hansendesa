import type { Coach } from '../models/Coach';

export interface CoachSeed extends Coach {
  teamId?: string;
}

export const INITIAL_COACH_SEEDS: CoachSeed[] = [
  {
    id: 'coach_barcelona_jose_garcia_rodriguez',
    teamId: 'team_barcelona',
    name: 'Jose Garcia Rodriguez',
    age: 52,
    years: 18,
    prestige: 4,
    salary: 1500000,
    ratings: {
      offense: 78,
      defense: 74,
      development: 81,
      recruiting: 69,
      discipline: 72,
      rotationManagement: 77,
      motivation: 80,
    },
  },
];

export const DEFAULT_CPU_COACH_TEMPLATE: Omit<CoachSeed, 'id' | 'name' | 'teamId'> = {
  age: 48,
  years: 10,
  prestige: 3,
  salary: 900000,
  ratings: {
    offense: 72,
    defense: 72,
    development: 70,
    recruiting: 68,
    discipline: 70,
    rotationManagement: 71,
    motivation: 72,
  },
};

