import type { CoachRatings } from './Ratings';

export interface Coach {
  id: string;
  name: string;
  firstName?: string;
  lastName?: string;
  nationality?: string;
  ratings: CoachRatings;
  prestige?: number;
  age?: number;
  years?: number;
  salary?: number;
  isUserCreated?: boolean;
}
