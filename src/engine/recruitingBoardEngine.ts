import type { CareerSave } from '../models/CareerSave';
import type { RecruitBoardPriority, RecruitProspect, RecruitingContactStatus, RecruitingOfferQueueStatus, RecruitingOfferStatus, RecruitingRiskLevel, RecruitReadinessLabel } from '../models/Recruiting';
import { updateCareerSaveRecruitingState } from '../state/careerStore';
import { buildRecruitProfileViewModel, getRecruitById, getRecruitingEnvironmentLabel, getTeamRosterNeeds, type RecruitProfileViewModel } from './recruitingHubEngine';
import { buildRecruitingContactViewModel } from './recruitingContactEngine';
import { getOfferForRecruit } from './recruitingOfferEngine';
import { buildOfferReadinessViewModel, type OfferReadinessLabel } from './recruitingOfferReadinessEngine';
import { getOfferQueuePriority, getOfferQueueStatus, isRecruitInOfferQueue } from './recruitingOfferQueueEngine';
import { getRecruitReadiness } from './recruitingReadinessEngine';

export type RecruitBoardSortKey =
  | 'priority'
  | 'interest'
  | 'fit'
  | 'estimatedOverall'
  | 'estimatedPotential'
  | 'confidence'
  | 'position';

export interface RecruitingBoardCardViewModel extends RecruitProfileViewModel {
  boardPriority: RecruitBoardPriority;
  teamNeedMatch: string;
  readinessLabel: RecruitReadinessLabel;
  readinessReason: string;
  suggestedNextAction: string;
  riskLevel: RecruitingRiskLevel;
  contactStatus: RecruitingContactStatus | null;
  relationshipScore: number | null;
  contactedThisWeek: boolean;
  latestContactNote: string | null;
  contactActionLabel: string | null;
  offerReadinessLabel: OfferReadinessLabel | null;
  isInOfferQueue: boolean;
  offerQueueStatus: RecruitingOfferQueueStatus | null;
  offerQueuePriority: RecruitBoardPriority | null;
  offerStatus: RecruitingOfferStatus | null;
  offerReviewLabel: string | null;
}

export interface RecruitingBoardSummaryViewModel {
  totalWatchlisted: number;
  highPriorityCount: number;
  mediumPriorityCount: number;
  lowPriorityCount: number;
  averageScoutingConfidence: number;
  strongestTeamNeedRepresented: string;
  topEstimatedProspect: string;
  bestTeamFit: string;
}

export interface RecruitComparisonViewModel {
  recruits: RecruitingBoardCardViewModel[];
  comparisonNote: string;
}

export interface RecruitingBoardViewModel {
  teamName: string;
  season: number;
  week: number;
  recruitingEnvironment: string;
  recruits: RecruitingBoardCardViewModel[];
  summary: RecruitingBoardSummaryViewModel;
  sortBy: RecruitBoardSortKey;
}

function midpoint(rangeText: string): number {
  const [min, max] = rangeText.split('-').map(Number);
  return ((min || 0) + (max || 0)) / 2;
}

function priorityWeight(priority: RecruitBoardPriority): number {
  if (priority === 'High') return 3;
  if (priority === 'Medium') return 2;
  return 1;
}

export function getRecruitBoardPriority(careerSave: CareerSave, recruitId: string): RecruitBoardPriority {
  return careerSave.state.recruitingState?.boardPriorities?.[recruitId] || 'Medium';
}

export function getRecruitTeamNeedMatch(careerSave: CareerSave, recruit: RecruitProspect): string {
  const needs = getTeamRosterNeeds(careerSave);
  const profile = buildRecruitProfileViewModel(careerSave, recruit.recruitId);
  if (!profile) {
    return 'General roster fit';
  }
  return profile.teamNeedMatches[0] || needs[0]?.title || 'General roster fit';
}

export function getWatchlistedRecruits(careerSave: CareerSave): RecruitingBoardCardViewModel[] {
  const watchlistIds = careerSave.state.recruitingState?.watchlistIds || [];
  return watchlistIds
    .map((recruitId) => buildRecruitProfileViewModel(careerSave, recruitId))
    .filter((recruit): recruit is RecruitProfileViewModel => Boolean(recruit))
    .map((recruit) => {
      const readiness = getRecruitReadiness(careerSave, recruit.recruitId);
      const contact = buildRecruitingContactViewModel(careerSave, recruit.recruitId);
      const offerReadiness = buildOfferReadinessViewModel(careerSave, recruit.recruitId);
      const offer = getOfferForRecruit(careerSave, recruit.recruitId);
      return {
        ...recruit,
        boardPriority: getRecruitBoardPriority(careerSave, recruit.recruitId),
        teamNeedMatch: recruit.teamNeedMatches[0] || 'General roster fit',
        readinessLabel: readiness?.label || 'Scout More First',
        readinessReason: readiness?.reason || 'More scouting is still needed to place this prospect cleanly on the board.',
        suggestedNextAction: readiness?.suggestedAction || 'Scout More',
        riskLevel: readiness?.riskLevel || 'Medium',
        contactStatus: contact?.status || null,
        relationshipScore: contact?.relationshipScore ?? null,
        contactedThisWeek: contact?.contactedThisWeek || false,
        latestContactNote: contact?.latestContactNote || null,
        contactActionLabel: contact?.actionLabel || null,
        offerReadinessLabel: offerReadiness?.label || null,
        isInOfferQueue: isRecruitInOfferQueue(careerSave, recruit.recruitId),
        offerQueueStatus: isRecruitInOfferQueue(careerSave, recruit.recruitId) ? getOfferQueueStatus(careerSave, recruit.recruitId) : null,
        offerQueuePriority: getOfferQueuePriority(careerSave, recruit.recruitId),
        offerStatus: offer?.status || null,
        offerReviewLabel: offer?.reviewState?.reviewLabel || null,
      };
    });
}

export function sortBoardRecruits(careerSave: CareerSave, sortBy: RecruitBoardSortKey): RecruitingBoardCardViewModel[] {
  const recruits = getWatchlistedRecruits(careerSave);
  return [...recruits].sort((left, right) => {
    if (sortBy === 'priority') {
      return priorityWeight(right.boardPriority) - priorityWeight(left.boardPriority) || right.fitScore - left.fitScore;
    }
    if (sortBy === 'interest') return right.interestScore - left.interestScore;
    if (sortBy === 'fit') return right.fitScore - left.fitScore;
    if (sortBy === 'estimatedOverall') return midpoint(right.estimatedOverallRange) - midpoint(left.estimatedOverallRange);
    if (sortBy === 'estimatedPotential') return midpoint(right.estimatedPotentialRange) - midpoint(left.estimatedPotentialRange);
    if (sortBy === 'confidence') return right.confidence - left.confidence;
    if (sortBy === 'position') return left.positionLabel.localeCompare(right.positionLabel) || right.fitScore - left.fitScore;
    return 0;
  });
}

export function getRecruitBoardSummary(careerSave: CareerSave): RecruitingBoardSummaryViewModel {
  const recruits = getWatchlistedRecruits(careerSave);
  const totalWatchlisted = recruits.length;
  const highPriorityCount = recruits.filter((recruit) => recruit.boardPriority === 'High').length;
  const mediumPriorityCount = recruits.filter((recruit) => recruit.boardPriority === 'Medium').length;
  const lowPriorityCount = recruits.filter((recruit) => recruit.boardPriority === 'Low').length;
  const averageScoutingConfidence = totalWatchlisted
    ? Math.round(recruits.reduce((sum, recruit) => sum + recruit.confidence, 0) / totalWatchlisted)
    : 0;
  const needFrequency = recruits.reduce<Record<string, number>>((acc, recruit) => {
    acc[recruit.teamNeedMatch] = (acc[recruit.teamNeedMatch] || 0) + 1;
    return acc;
  }, {});
  const strongestTeamNeedRepresented = Object.entries(needFrequency).sort((left, right) => right[1] - left[1])[0]?.[0] || 'No board needs represented yet';
  const topEstimatedProspect = [...recruits].sort((left, right) => midpoint(right.estimatedPotentialRange) - midpoint(left.estimatedPotentialRange))[0]?.name || 'No board recruits yet';
  const bestTeamFit = [...recruits].sort((left, right) => right.fitScore - left.fitScore)[0]?.name || 'No board recruits yet';

  return {
    totalWatchlisted,
    highPriorityCount,
    mediumPriorityCount,
    lowPriorityCount,
    averageScoutingConfidence,
    strongestTeamNeedRepresented,
    topEstimatedProspect,
    bestTeamFit,
  };
}

export function buildRecruitComparison(careerSave: CareerSave, recruitIds: string[]): RecruitComparisonViewModel {
  const recruits = recruitIds
    .slice(0, 2)
    .map((recruitId) => getWatchlistedRecruits(careerSave).find((recruit) => recruit.recruitId === recruitId) || null)
    .filter((recruit): recruit is RecruitingBoardCardViewModel => Boolean(recruit));

  return {
    recruits,
    comparisonNote: recruits.length >= 2
      ? 'Visible scouting information is shown side by side. Exact hidden ratings remain hidden.'
      : 'Select up to 2 watchlisted recruits to compare them side by side.',
  };
}

export function updateRecruitBoardPriority(
  careerSave: CareerSave,
  recruitId: string,
  priority: RecruitBoardPriority,
): CareerSave {
  const recruitingState = careerSave.state.recruitingState;
  if (!recruitingState || !getRecruitById(careerSave, recruitId)) {
    return careerSave;
  }
  return updateCareerSaveRecruitingState(careerSave, {
    ...recruitingState,
    boardPriorities: {
      ...recruitingState.boardPriorities,
      [recruitId]: priority,
    },
  });
}

export function buildRecruitingBoard(
  careerSave: CareerSave,
  sortBy: RecruitBoardSortKey = 'priority',
): RecruitingBoardViewModel | null {
  const selectedTeamId = careerSave.selectedTeamId;
  const selectedTeam = careerSave.state.teams.find((team) => team.id === selectedTeamId);
  if (!selectedTeam) {
    return null;
  }

  return {
    teamName: selectedTeam.name,
    season: careerSave.state.season,
    week: careerSave.state.week,
    recruitingEnvironment: getRecruitingEnvironmentLabel(careerSave),
    recruits: sortBoardRecruits(careerSave, sortBy),
    summary: getRecruitBoardSummary(careerSave),
    sortBy,
  };
}
