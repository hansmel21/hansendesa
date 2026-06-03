import { LEAGUE_RULES, REGULAR_SEASON_WEEKS, SIGNING_WINDOW_START_WEEK, PLAYOFF_START_WEEK, TOTAL_WEEKS } from '../data/leagueConfig';
import type { CareerSave } from '../models/CareerSave';

export const PLACEHOLDER_MAX_ADVANCE_WEEK = LEAGUE_RULES.regularSeasonWeeks;

// ─── Season phase ─────────────────────────────────────────────────────────────

/**
 * regularSeason  — weeks 1–34
 * awardsAndSigning — week 34 (regular season just finished, awards available, signing opens)
 * playoffs        — weeks 35–38
 * offSeason       — week > 38 (or explicit flag after champion crowned)
 */
export type SeasonPhase = 'regularSeason' | 'awardsAndSigning' | 'playoffs' | 'offSeason';

export function getSeasonPhase(careerSave: CareerSave): SeasonPhase {
  const week = careerSave.state.week;
  if (week < REGULAR_SEASON_WEEKS) return 'regularSeason';
  if (week === REGULAR_SEASON_WEEKS) return 'awardsAndSigning';
  if (week < TOTAL_WEEKS) return 'playoffs';
  return 'offSeason';
}

export function isRegularSeasonComplete(careerSave: CareerSave): boolean {
  return careerSave.state.week >= REGULAR_SEASON_WEEKS;
}

export function isAwardsPhase(careerSave: CareerSave): boolean {
  return getSeasonPhase(careerSave) === 'awardsAndSigning';
}

export function isSigningWindowOpen(careerSave: CareerSave): boolean {
  return careerSave.state.week >= SIGNING_WINDOW_START_WEEK;
}

export function isPlayoffPhase(careerSave: CareerSave): boolean {
  return careerSave.state.week >= PLAYOFF_START_WEEK && careerSave.state.week <= TOTAL_WEEKS;
}

// ─── Existing helpers (unchanged) ────────────────────────────────────────────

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
