import type { CareerSave } from '../models/CareerSave';
import type { RecruitBoardPriority, RecruitingContactStatus, RecruitingOfferStatus, RecruitingRiskLevel, RecruitReadinessLabel } from '../models/Recruiting';
import { getActiveRecruitingSummary, buildRecruitingContactViewModel } from './recruitingContactEngine';
import { buildDecisionResponseViewModel } from './recruitingDecisionResponseEngine';
import { buildDecisionStageViewModel } from './recruitingDecisionStageEngine';
import { buildFollowUpViewModel } from './recruitingOfferFollowUpEngine';
import { getOfferForRecruit } from './recruitingOfferEngine';
import { buildOfferReadinessViewModel, type OfferReadinessLabel } from './recruitingOfferReadinessEngine';
import { buildRecruitProfileViewModel } from './recruitingHubEngine';
import { canAddRecruitToOfferQueue, getOfferQueuePriority, getOfferQueueStatus, isRecruitInOfferQueue } from './recruitingOfferQueueEngine';
import { getRecruitReadiness } from './recruitingReadinessEngine';

export type RecruitingPursuitSuggestedAction =
  | 'Follow Up Next Week'
  | 'Scout More First'
  | 'Raise Priority'
  | 'Keep Warm'
  | 'Review Fit'
  | 'Move Down Board'
  | 'Ready for Offer Soon';

export interface RecruitingPursuitCardViewModel {
  recruitId: string;
  name: string;
  positionLabel: string;
  archetypeLabel: string;
  boardPriority: RecruitBoardPriority;
  contactStatus: RecruitingContactStatus;
  relationshipScore: number;
  interestMomentum: number;
  scoutingConfidence: number;
  fitLabel: string;
  fitScore: number;
  readinessLabel: RecruitReadinessLabel;
  offerReadinessLabel: OfferReadinessLabel;
  suggestedAction: RecruitingPursuitSuggestedAction;
  riskLevel: RecruitingRiskLevel;
  latestContactNote: string;
  lastContactWeek: number | null;
  isInOfferQueue: boolean;
  offerQueueStatus: string | null;
  plannedOfferPriority: RecruitBoardPriority | null;
  canAddToOfferQueue: boolean;
  offerQueueWarning: string | null;
  offerStatus: RecruitingOfferStatus | null;
  offerReviewLabel: string | null;
  offerNeedsFollowUp: boolean;
  softResponseLabel: string | null;
  suggestedFollowUpAction: string | null;
  latestOfferNote: string | null;
  decisionStage: string | null;
  projectedDecisionWindow: string | null;
  finalDecisionReadinessScore: number | null;
  isNearDecision: boolean;
  isDecisionStalled: boolean;
  decisionResponse: string | null;
  closeReadinessLabel: string | null;
  recommendedClosingAction: string | null;
  latestDecisionResponseNote: string | null;
  isVeryClose: boolean;
  needsReassurance: boolean;
}

export interface RecruitingPursuitDashboardViewModel {
  teamName: string;
  season: number;
  week: number;
  summary: ReturnType<typeof getActiveRecruitingSummary>;
  activeTargets: RecruitingPursuitCardViewModel[];
  warmLeads: RecruitingPursuitCardViewModel[];
  needsFollowUp: RecruitingPursuitCardViewModel[];
  stalledTargets: RecruitingPursuitCardViewModel[];
  highPriorityTargets: RecruitingPursuitCardViewModel[];
  bestTeamFitTargets: RecruitingPursuitCardViewModel[];
  suggestedNextWeekFocus: RecruitingPursuitCardViewModel[];
  offerReadyCount: number;
}

function getBoardPriority(careerSave: CareerSave, recruitId: string): RecruitBoardPriority {
  return careerSave.state.recruitingState?.boardPriorities?.[recruitId] || 'Medium';
}

function getPriorityWeight(priority: RecruitBoardPriority): number {
  if (priority === 'High') return 3;
  if (priority === 'Medium') return 2;
  return 1;
}

function getSuggestedAction(
  boardPriority: RecruitBoardPriority,
  contactStatus: RecruitingContactStatus,
  readinessLabel: RecruitReadinessLabel,
  offerReadinessLabel: OfferReadinessLabel,
  fitScore: number,
  contactedThisWeek: boolean,
): RecruitingPursuitSuggestedAction {
  if (offerReadinessLabel === 'Ready for Offer' || offerReadinessLabel === 'Almost Ready') {
    return 'Ready for Offer Soon';
  }
  if (readinessLabel === 'Scout More First') {
    return 'Scout More First';
  }
  if (contactStatus === 'Needs Follow Up' && !contactedThisWeek) {
    return 'Follow Up Next Week';
  }
  if (contactStatus === 'Warm Lead') {
    return 'Keep Warm';
  }
  if (fitScore < 55) {
    return 'Review Fit';
  }
  if (boardPriority === 'Low') {
    return 'Move Down Board';
  }
  if (boardPriority === 'Medium' && fitScore >= 70) {
    return 'Raise Priority';
  }
  return 'Follow Up Next Week';
}

function sortTargets(left: RecruitingPursuitCardViewModel, right: RecruitingPursuitCardViewModel): number {
  return (
    (right.offerReadinessLabel === 'Ready for Offer' ? 4 : right.offerReadinessLabel === 'Almost Ready' ? 3 : 1)
    - (left.offerReadinessLabel === 'Ready for Offer' ? 4 : left.offerReadinessLabel === 'Almost Ready' ? 3 : 1)
    || right.relationshipScore - left.relationshipScore
    || right.interestMomentum - left.interestMomentum
    || getPriorityWeight(right.boardPriority) - getPriorityWeight(left.boardPriority)
    || right.fitScore - left.fitScore
  );
}

export function buildRecruitingPursuitCard(careerSave: CareerSave, recruitId: string): RecruitingPursuitCardViewModel | null {
  const profile = buildRecruitProfileViewModel(careerSave, recruitId);
  const readiness = getRecruitReadiness(careerSave, recruitId);
  const contact = buildRecruitingContactViewModel(careerSave, recruitId);
  const offerReadiness = buildOfferReadinessViewModel(careerSave, recruitId);
  const offer = getOfferForRecruit(careerSave, recruitId);
  const followUp = offer ? buildFollowUpViewModel(careerSave, offer.offerId) : null;
  const decisionStage = offer ? buildDecisionStageViewModel(careerSave, offer.offerId) : null;
  const decisionResponse = offer ? buildDecisionResponseViewModel(careerSave, offer.offerId) : null;
  if (!profile || !readiness || !contact || !offerReadiness) {
    return null;
  }

  return {
    recruitId,
    name: profile.name,
    positionLabel: profile.positionLabel,
    archetypeLabel: profile.archetypeLabel,
    boardPriority: getBoardPriority(careerSave, recruitId),
    contactStatus: contact.status,
    relationshipScore: contact.relationshipScore,
    interestMomentum: contact.interestMomentum,
    scoutingConfidence: profile.confidence,
    fitLabel: profile.fitLabel,
    fitScore: profile.fitScore,
    readinessLabel: readiness.label,
    offerReadinessLabel: offerReadiness.label,
    suggestedAction: getSuggestedAction(
      getBoardPriority(careerSave, recruitId),
      contact.status,
      readiness.label,
      offerReadiness.label,
      profile.fitScore,
      contact.contactedThisWeek,
    ),
    riskLevel: readiness.riskLevel,
    latestContactNote: contact.latestContactNote,
    lastContactWeek: contact.lastContactWeek,
    isInOfferQueue: isRecruitInOfferQueue(careerSave, recruitId),
    offerQueueStatus: isRecruitInOfferQueue(careerSave, recruitId) ? getOfferQueueStatus(careerSave, recruitId) : null,
    plannedOfferPriority: getOfferQueuePriority(careerSave, recruitId),
    canAddToOfferQueue: canAddRecruitToOfferQueue(careerSave, recruitId).canAdd,
    offerQueueWarning: canAddRecruitToOfferQueue(careerSave, recruitId).warning,
    offerStatus: offer?.status || null,
    offerReviewLabel: offer?.reviewState?.reviewLabel || null,
    offerNeedsFollowUp: offer?.status === 'Needs Follow Up',
    softResponseLabel: followUp?.softResponseLabel || null,
    suggestedFollowUpAction: followUp?.suggestedFollowUpAction || null,
    latestOfferNote: offer?.reviewState?.latestFollowUpNote || offer?.reviewState?.latestNote || null,
    decisionStage: decisionStage?.decisionStage || null,
    projectedDecisionWindow: decisionStage?.projectedDecisionWindow || null,
    finalDecisionReadinessScore: decisionStage?.finalDecisionReadinessScore ?? null,
    isNearDecision: decisionStage?.isNearDecision || false,
    isDecisionStalled: decisionStage?.isStalled || false,
    decisionResponse: decisionResponse?.decisionResponse || null,
    closeReadinessLabel: decisionResponse?.closeReadinessLabel || null,
    recommendedClosingAction: decisionResponse?.recommendedClosingAction || null,
    latestDecisionResponseNote: decisionResponse?.latestDecisionResponseNote || null,
    isVeryClose: decisionResponse?.isVeryClose || false,
    needsReassurance: decisionResponse?.needsReassurance || false,
  };
}

export function getActiveRecruitingTargets(careerSave: CareerSave): RecruitingPursuitCardViewModel[] {
  return Object.keys(careerSave.state.recruitingState?.activeRecruiting || {})
    .map((recruitId) => buildRecruitingPursuitCard(careerSave, recruitId))
    .filter((entry): entry is RecruitingPursuitCardViewModel => Boolean(entry))
    .sort(sortTargets);
}

export function getWarmLeads(careerSave: CareerSave): RecruitingPursuitCardViewModel[] {
  return getActiveRecruitingTargets(careerSave).filter((target) => target.contactStatus === 'Warm Lead');
}

export function getNeedsFollowUpTargets(careerSave: CareerSave): RecruitingPursuitCardViewModel[] {
  return getActiveRecruitingTargets(careerSave).filter((target) => target.contactStatus === 'Needs Follow Up');
}

export function getStalledTargets(careerSave: CareerSave): RecruitingPursuitCardViewModel[] {
  return getActiveRecruitingTargets(careerSave).filter((target) => target.contactStatus === 'Stalled');
}

export function getHighPriorityActiveTargets(careerSave: CareerSave): RecruitingPursuitCardViewModel[] {
  return getActiveRecruitingTargets(careerSave).filter((target) => target.boardPriority === 'High');
}

export function getBestTeamFitActiveTargets(careerSave: CareerSave): RecruitingPursuitCardViewModel[] {
  return [...getActiveRecruitingTargets(careerSave)]
    .sort((left, right) => right.fitScore - left.fitScore || sortTargets(left, right))
    .slice(0, 5);
}

export function getSuggestedNextWeekFocus(careerSave: CareerSave): RecruitingPursuitCardViewModel[] {
  return [...getActiveRecruitingTargets(careerSave)]
    .sort((left, right) => {
      const leftWeight = left.suggestedAction === 'Ready for Offer Soon' ? 5
        : left.suggestedAction === 'Follow Up Next Week' ? 4
          : left.suggestedAction === 'Raise Priority' ? 3
            : 1;
      const rightWeight = right.suggestedAction === 'Ready for Offer Soon' ? 5
        : right.suggestedAction === 'Follow Up Next Week' ? 4
          : right.suggestedAction === 'Raise Priority' ? 3
            : 1;
      return rightWeight - leftWeight || sortTargets(left, right);
    })
    .slice(0, 5);
}

export function buildRecruitingPursuitDashboard(careerSave: CareerSave): RecruitingPursuitDashboardViewModel | null {
  const selectedTeam = careerSave.state.teams.find((team) => team.id === careerSave.selectedTeamId);
  if (!selectedTeam) {
    return null;
  }

  const activeTargets = getActiveRecruitingTargets(careerSave);
  return {
    teamName: selectedTeam.name,
    season: careerSave.state.season,
    week: careerSave.state.week,
    summary: getActiveRecruitingSummary(careerSave),
    activeTargets,
    warmLeads: getWarmLeads(careerSave),
    needsFollowUp: getNeedsFollowUpTargets(careerSave),
    stalledTargets: getStalledTargets(careerSave),
    highPriorityTargets: getHighPriorityActiveTargets(careerSave),
    bestTeamFitTargets: getBestTeamFitActiveTargets(careerSave),
    suggestedNextWeekFocus: getSuggestedNextWeekFocus(careerSave),
    offerReadyCount: activeTargets.filter((target) => target.offerReadinessLabel === 'Ready for Offer' || target.offerReadinessLabel === 'Almost Ready').length,
  };
}
