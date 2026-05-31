import { LEAGUE_RULES } from '../data/leagueConfig';
import type { CareerSave } from '../models/CareerSave';

export const PLACEHOLDER_MAX_ADVANCE_WEEK = LEAGUE_RULES.regularSeasonWeeks;

export function getCurrentSeasonLabel(careerSave: CareerSave): string {
  return `Season ${careerSave.state.season}`;
}

export function getMaxAdvanceWeek(careerSave: CareerSave): number {
  const scheduledWeeks = careerSave.state.leagueSnapshot?.schedule?.weeklySchedules?.length;
  if (scheduledWeeks && scheduledWeeks > 0) {
    return Math.min(scheduledWeeks, PLACEHOLDER_MAX_ADVANCE_WEEK);
  }
  return PLACEHOLDER_MAX_ADVANCE_WEEK;
}

export function canAdvanceWeek(careerSave: CareerSave): boolean {
  return careerSave.state.week < getMaxAdvanceWeek(careerSave);
}

export function getNextWeekNumber(careerSave: CareerSave): number {
  return canAdvanceWeek(careerSave) ? careerSave.state.week + 1 : careerSave.state.week;
}
