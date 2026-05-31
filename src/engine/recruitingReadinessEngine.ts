import type { CareerSave } from '../models/CareerSave';
import type {
  RecruitBoardPriority,
  RecruitingBoardUpdate,
  RecruitingRiskLevel,
  RecruitProspect,
  RecruitReadinessLabel,
} from '../models/Recruiting';
import { updateCareerSaveRecruitingState } from '../state/careerStore';
import { stableInt } from '../utils/random';
import {
  buildRecruitProfileViewModel,
  getPositionDepth,
  getRecruitById,
  getRecruitingEnvironmentLabel,
  type RecruitingEnvironmentLabel,
} from './recruitingHubEngine';

export interface RecruitReadinessViewModel {
  recruitId: string;
  recruitName: string;
  label: RecruitReadinessLabel;
  reason: string;
  suggestedAction: string;
  riskLevel: RecruitingRiskLevel;
  fitSummary: string;
  scoutingRecommendation: string;
}

interface RecruitReadinessContext {
  recruit: RecruitProspect;
  recruitName: string;
  age: number;
  boardPriority: RecruitBoardPriority;
  confidence: number;
  interestScore: number;
  fitScore: number;
  needMatchCount: number;
  estimatedOverallMidpoint: number;
  estimatedPotentialMidpoint: number;
  positionDepth: number;
  projectedRole: string;
  isWatchlisted: boolean;
  scoutingVisits: number;
  lastScoutedWeek: number | null;
  environment: RecruitingEnvironmentLabel;
}

export interface RecruitingBoardSummaryCounts {
  watchlistedCount: number;
  readyToPursueCount: number;
  scoutMoreFirstCount: number;
  highPriorityTargetCount: number;
  lowInterestRiskCount: number;
  poorTeamFitCount: number;
}

function midpoint(range: { min: number; max: number }): number {
  return (range.min + range.max) / 2;
}

function getPriorityWeight(priority: RecruitBoardPriority): number {
  if (priority === 'High') return 2;
  if (priority === 'Medium') return 1;
  return 0;
}

function buildReadinessContext(careerSave: CareerSave, recruitId: string): RecruitReadinessContext | null {
  const recruit = getRecruitById(careerSave, recruitId);
  const profile = buildRecruitProfileViewModel(careerSave, recruitId);
  if (!recruit || !profile) {
    return null;
  }

  const depth = getPositionDepth(careerSave);
  const positionDepth = depth[recruit.primaryPosition];
  const secondaryDepth = recruit.secondaryPosition ? depth[recruit.secondaryPosition] : 0;

  return {
    recruit,
    recruitName: `${recruit.firstName} ${recruit.lastName}`,
    age: recruit.age,
    boardPriority: careerSave.state.recruitingState?.boardPriorities?.[recruitId] || 'Medium',
    confidence: recruit.scouting.confidence,
    interestScore: profile.interestScore,
    fitScore: profile.fitScore,
    needMatchCount: profile.teamNeedMatches.length,
    estimatedOverallMidpoint: midpoint(recruit.scouting.estimatedOverall),
    estimatedPotentialMidpoint: midpoint(recruit.scouting.estimatedPotential),
    positionDepth: positionDepth + secondaryDepth * 0.35,
    projectedRole: profile.projectedRole,
    isWatchlisted: profile.isWatchlisted,
    scoutingVisits: recruit.scouting.scoutingVisits,
    lastScoutedWeek: recruit.scouting.lastScoutedWeek,
    environment: getRecruitingEnvironmentLabel(careerSave),
  };
}

export function getRecruitingReadinessLabel(context: RecruitReadinessContext): RecruitReadinessLabel {
  const priorityWeight = getPriorityWeight(context.boardPriority);
  const strongNeed = context.needMatchCount > 0 || context.positionDepth <= 1.5;
  const highPotential = context.estimatedPotentialMidpoint >= 84;

  if (context.fitScore <= 48) {
    return 'Poor Team Fit';
  }
  if (context.interestScore <= 38) {
    return 'Low Interest Risk';
  }
  if (context.confidence < 48) {
    return 'Scout More First';
  }
  if (context.confidence >= 65 && context.fitScore >= 74 && context.interestScore >= 58 && strongNeed) {
    return 'Ready to Pursue';
  }
  if (context.boardPriority === 'High' && (context.fitScore >= 68 || strongNeed || priorityWeight >= 2)) {
    return 'High Priority Target';
  }
  if (highPotential && context.age <= 19 && context.estimatedOverallMidpoint <= 74) {
    return 'Development Project';
  }
  if (highPotential || (context.fitScore >= 66 && context.interestScore >= 48)) {
    return 'Good Long-Term Target';
  }
  if (context.projectedRole.toLowerCase().includes('depth') || context.positionDepth >= 2.5) {
    return 'Backup Option';
  }
  return 'Good Long-Term Target';
}

export function getRecruitingSuggestedAction(context: RecruitReadinessContext): string {
  const label = getRecruitingReadinessLabel(context);
  if (label === 'Scout More First') return 'Scout More';
  if (label === 'Low Interest Risk') return 'Keep Watching';
  if (label === 'Poor Team Fit') return 'Review Team Fit';
  if (label === 'Ready to Pursue') return 'Ready for Recruiting Contact';
  if (label === 'High Priority Target') return 'Make Priority Target';
  if (label === 'Development Project') return 'Compare With Similar Prospects';
  if (label === 'Backup Option') return 'Keep Watching';
  return 'Compare With Similar Prospects';
}

export function getRecruitingRiskLevel(context: RecruitReadinessContext): RecruitingRiskLevel {
  const label = getRecruitingReadinessLabel(context);
  if (label === 'Ready to Pursue' && context.confidence >= 72 && context.interestScore >= 60) {
    return 'Low';
  }
  if (label === 'Poor Team Fit' || label === 'Low Interest Risk') {
    return 'High';
  }
  if (context.confidence < 48 || context.interestScore < 46) {
    return 'High';
  }
  return 'Medium';
}

function buildReadinessReason(context: RecruitReadinessContext, label: RecruitReadinessLabel): string {
  if (label === 'Ready to Pursue') {
    return 'Scouting confidence is strong enough and this prospect matches a current roster need with workable interest.';
  }
  if (label === 'Scout More First') {
    return 'Your board still needs a clearer scouting read before this prospect should move higher.';
  }
  if (label === 'Good Long-Term Target') {
    return 'The long-term upside is useful, but this is not yet the clearest immediate recruiting push.';
  }
  if (label === 'Low Interest Risk') {
    return 'Current interest is still soft enough that this target could stall without more positive signals later.';
  }
  if (label === 'Poor Team Fit') {
    return 'The current roster needs and scheme context do not line up well enough with this prospect right now.';
  }
  if (label === 'High Priority Target') {
    return 'Board priority, need match, and general profile all point to this recruit as a major target once recruiting opens.';
  }
  if (label === 'Development Project') {
    return 'This recruit carries appealing upside, but he projects more as a growth bet than an immediate answer.';
  }
  return 'This recruit profiles more as depth insurance than a primary board centerpiece.';
}

function buildFitSummary(context: RecruitReadinessContext): string {
  if (context.fitScore >= 78) {
    return 'Excellent on-paper fit with the current roster and scheme identity.';
  }
  if (context.fitScore >= 66) {
    return 'Solid fit with enough overlap between team need, scheme, and role opportunity.';
  }
  if (context.fitScore >= 54) {
    return 'Mixed fit. Some roster value is present, but the path is not clean yet.';
  }
  return 'Limited fit. The current roster and scheme profile do not strongly support this target.';
}

function buildScoutingRecommendation(context: RecruitReadinessContext, label: RecruitReadinessLabel): string {
  if (label === 'Scout More First') {
    return 'Add another scouting visit before making this prospect a true board anchor.';
  }
  if (label === 'Ready to Pursue') {
    return 'Scouting is strong enough for the board to treat this prospect as a serious future contact target.';
  }
  if (label === 'Development Project') {
    return 'Keep building the report so the long-term upside is clearer before raising board urgency.';
  }
  if (context.confidence >= 70) {
    return 'The current scouting report is stable enough to compare this recruit against your other watchlisted options.';
  }
  return 'A little more scouting would still improve confidence in the current estimate ranges.';
}

export function getRecruitReadiness(careerSave: CareerSave, recruitId: string): RecruitReadinessViewModel | null {
  const context = buildReadinessContext(careerSave, recruitId);
  if (!context) {
    return null;
  }
  const label = getRecruitingReadinessLabel(context);
  return {
    recruitId,
    recruitName: context.recruitName,
    label,
    reason: buildReadinessReason(context, label),
    suggestedAction: getRecruitingSuggestedAction(context),
    riskLevel: getRecruitingRiskLevel(context),
    fitSummary: buildFitSummary(context),
    scoutingRecommendation: buildScoutingRecommendation(context, label),
  };
}

export function buildRecruitingReadinessForBoard(careerSave: CareerSave): RecruitReadinessViewModel[] {
  const watchlistIds = careerSave.state.recruitingState?.watchlistIds || [];
  return watchlistIds
    .map((recruitId) => getRecruitReadiness(careerSave, recruitId))
    .filter((entry): entry is RecruitReadinessViewModel => Boolean(entry));
}

function buildBoardUpdateHeadline(readiness: RecruitReadinessViewModel): string {
  if (readiness.label === 'Ready to Pursue') {
    return `${readiness.recruitName} looks ready for serious recruiting attention.`;
  }
  if (readiness.label === 'Scout More First') {
    return `${readiness.recruitName} still needs more scouting work.`;
  }
  if (readiness.label === 'High Priority Target') {
    return `${readiness.recruitName} stands out as a board priority.`;
  }
  if (readiness.label === 'Low Interest Risk') {
    return `${readiness.recruitName} remains a lower-interest target.`;
  }
  if (readiness.label === 'Poor Team Fit') {
    return `${readiness.recruitName} does not line up cleanly with the current team plan.`;
  }
  if (readiness.label === 'Development Project') {
    return `${readiness.recruitName} profiles as a longer-term upside play.`;
  }
  if (readiness.label === 'Backup Option') {
    return `${readiness.recruitName} currently projects as depth coverage.`;
  }
  return `${readiness.recruitName} remains a useful long-term board target.`;
}

export function buildScoutingNotes(careerSave: CareerSave, recruit: RecruitProspect, previousRecruit?: RecruitProspect): string[] {
  const readiness = getRecruitReadiness(careerSave, recruit.recruitId);
  if (!readiness) {
    return ['No meaningful change was recorded.'];
  }
  const notes = [readiness.reason];
  if (!previousRecruit || previousRecruit.scouting.confidence !== recruit.scouting.confidence) {
    notes.push('Scouting confidence is still shaping the current read on this prospect.');
  }
  notes.push(readiness.scoutingRecommendation);
  return notes;
}

export function buildRecruitingBoardUpdates(careerSave: CareerSave): RecruitingBoardUpdate[] {
  const watchlistIds = careerSave.state.recruitingState?.watchlistIds || [];
  const season = careerSave.state.season;
  const week = careerSave.state.week;
  const createdAt = new Date().toISOString();

  return watchlistIds
    .map((recruitId) => {
      const readiness = getRecruitReadiness(careerSave, recruitId);
      const recruit = getRecruitById(careerSave, recruitId);
      if (!readiness || !recruit) {
        return null;
      }

      const variation = stableInt(`${careerSave.id}:${season}:${week}:${recruitId}:board_update`, 0, 2);
      const detailSuffix = variation === 0
        ? readiness.scoutingRecommendation
        : variation === 1
          ? readiness.fitSummary
          : `Suggested next step: ${readiness.suggestedAction}.`;

      return {
        id: `board_update_${season}_${week}_${recruitId}`,
        season,
        week,
        createdAt,
        recruitId,
        recruitName: readiness.recruitName,
        readinessLabel: readiness.label,
        suggestedAction: readiness.suggestedAction,
        riskLevel: readiness.riskLevel,
        headline: buildBoardUpdateHeadline(readiness),
        summaryText: `${readiness.reason} ${detailSuffix}`.trim(),
      } satisfies RecruitingBoardUpdate;
    })
    .filter((entry): entry is RecruitingBoardUpdate => Boolean(entry));
}

export function applyWeeklyRecruitingBoardUpdates(careerSave: CareerSave): CareerSave {
  const recruitingState = careerSave.state.recruitingState;
  if (!recruitingState) {
    return careerSave;
  }

  const hasWeekUpdates = (recruitingState.boardUpdates || []).some(
    (update) => update.season === careerSave.state.season && update.week === careerSave.state.week,
  );
  if (hasWeekUpdates) {
    return careerSave;
  }

  const nextUpdates = buildRecruitingBoardUpdates(careerSave);
  if (!nextUpdates.length) {
    return careerSave;
  }

  return updateCareerSaveRecruitingState(careerSave, {
    ...recruitingState,
    boardUpdates: [...(recruitingState.boardUpdates || []), ...nextUpdates],
  });
}

export function getLatestRecruitingBoardUpdates(careerSave: CareerSave, limit = 3): RecruitingBoardUpdate[] {
  return [...(careerSave.state.recruitingState?.boardUpdates || [])]
    .sort((left, right) => {
      if (right.season !== left.season) return right.season - left.season;
      if (right.week !== left.week) return right.week - left.week;
      return Date.parse(right.createdAt) - Date.parse(left.createdAt);
    })
    .slice(0, limit);
}

export function getRecruitingBoardSummaryCounts(careerSave: CareerSave): RecruitingBoardSummaryCounts {
  const readiness = buildRecruitingReadinessForBoard(careerSave);
  return readiness.reduce<RecruitingBoardSummaryCounts>(
    (counts, recruit) => {
      counts.watchlistedCount += 1;
      if (recruit.label === 'Ready to Pursue') counts.readyToPursueCount += 1;
      if (recruit.label === 'Scout More First') counts.scoutMoreFirstCount += 1;
      if (recruit.label === 'High Priority Target') counts.highPriorityTargetCount += 1;
      if (recruit.label === 'Low Interest Risk') counts.lowInterestRiskCount += 1;
      if (recruit.label === 'Poor Team Fit') counts.poorTeamFitCount += 1;
      return counts;
    },
    {
      watchlistedCount: 0,
      readyToPursueCount: 0,
      scoutMoreFirstCount: 0,
      highPriorityTargetCount: 0,
      lowInterestRiskCount: 0,
      poorTeamFitCount: 0,
    },
  );
}
