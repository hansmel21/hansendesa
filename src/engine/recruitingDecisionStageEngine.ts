import type { CareerSave } from '../models/CareerSave';
import type {
  RecruitingDecisionStage,
  RecruitingDecisionStageHistoryEntry,
  RecruitingOffer,
  RecruitingProjectedDecisionWindow,
} from '../models/Recruiting';
import { updateCareerSaveRecruitingState } from '../state/careerStore';
import { clampNumber } from '../utils/math';
import { stableInt } from '../utils/random';
import { buildRecruitingContactViewModel } from './recruitingContactEngine';
import { buildRecruitProfileViewModel, getRecruitingEnvironmentLabel } from './recruitingHubEngine';

export interface RecruitingDecisionStageViewModel {
  offerId: string;
  recruitId: string;
  decisionStage: RecruitingDecisionStage;
  decisionStageReason: string;
  projectedDecisionWindow: RecruitingProjectedDecisionWindow;
  finalDecisionReadinessScore: number;
  latestDecisionNote: string;
  updatedWeek: number | null;
  isNearDecision: boolean;
  isStalled: boolean;
}

export interface RecruitingDecisionStageSummary {
  offersNearDecisionCount: number;
  stalledDecisionOffersCount: number;
  leaningPositiveCount: number;
  leaningNegativeCount: number;
  decisionSoonCount: number;
  latestDecisionNotes: string[];
}

interface DecisionContext {
  offer: RecruitingOffer;
  offerInterest: number;
  decisionMomentum: number;
  relationshipScore: number;
  interestMomentum: number;
  fitScore: number;
  interestScore: number;
  scoutingConfidence: number;
  teamNeedMatchCount: number;
  boardPriority: 'High' | 'Medium' | 'Low';
  softResponseLabel: string;
  followUpCount: number;
  lastFollowUpWeek: number | null;
  contactStatus: string;
  environment: ReturnType<typeof getRecruitingEnvironmentLabel>;
}

function getOffersMap(careerSave: CareerSave) {
  return careerSave.state.recruitingState?.offers || {};
}

function getOfferById(careerSave: CareerSave, offerId: string): RecruitingOffer | null {
  return getOffersMap(careerSave)[offerId] || null;
}

function getAllOffers(careerSave: CareerSave): RecruitingOffer[] {
  return Object.values(getOffersMap(careerSave)).sort((left, right) => {
    const leftTime = Date.parse(left.updatedAt) || 0;
    const rightTime = Date.parse(right.updatedAt) || 0;
    return rightTime - leftTime;
  });
}

function isDecisionStageEligible(offer: RecruitingOffer): boolean {
  return offer.status === 'Sent' || offer.status === 'Under Review' || offer.status === 'Needs Follow Up';
}

function getPriorityBonus(priority: 'High' | 'Medium' | 'Low'): number {
  if (priority === 'High') return 5;
  if (priority === 'Medium') return 2;
  return 0;
}

function getEnvironmentBonus(environment: ReturnType<typeof getRecruitingEnvironmentLabel>): number {
  if (environment === 'Excellent') return 4;
  if (environment === 'Good') return 2;
  if (environment === 'Average') return 1;
  return 0;
}

function getRolePromisePenalty(offer: RecruitingOffer, fitScore: number, teamNeedMatchCount: number): number {
  if (offer.rolePromise === 'Immediate Contributor') {
    return fitScore >= 74 || teamNeedMatchCount >= 2 ? 0 : 6;
  }
  if (offer.rolePromise === 'Future Starter Path') {
    return fitScore >= 68 ? 1 : 4;
  }
  if (offer.rolePromise === 'Rotation Opportunity') {
    return fitScore >= 60 ? 0 : 2;
  }
  return 0;
}

function getPlayingTimePenalty(offer: RecruitingOffer, teamNeedMatchCount: number): number {
  if (offer.playingTimePitch === 'Potential Starter Minutes') {
    return teamNeedMatchCount ? 2 : 6;
  }
  if (offer.playingTimePitch === 'Early Bench Minutes') {
    return teamNeedMatchCount ? 1 : 3;
  }
  return 0;
}

function buildDecisionContext(careerSave: CareerSave, offerId: string): DecisionContext | null {
  const offer = getOfferById(careerSave, offerId);
  const reviewState = offer?.reviewState;
  const profile = offer ? buildRecruitProfileViewModel(careerSave, offer.recruitId) : null;
  const contact = offer ? buildRecruitingContactViewModel(careerSave, offer.recruitId) : null;
  if (!offer || !reviewState || !profile || !contact) {
    return null;
  }

  return {
    offer,
    offerInterest: reviewState.offerInterest,
    decisionMomentum: reviewState.decisionMomentum,
    relationshipScore: contact.relationshipScore,
    interestMomentum: contact.interestMomentum,
    fitScore: profile.fitScore,
    interestScore: profile.interestScore,
    scoutingConfidence: profile.confidence,
    teamNeedMatchCount: profile.teamNeedMatches.length,
    boardPriority: careerSave.state.recruitingState?.boardPriorities?.[offer.recruitId] || 'Medium',
    softResponseLabel: reviewState.softResponseLabel,
    followUpCount: reviewState.followUpHistory.length,
    lastFollowUpWeek: reviewState.lastFollowUpWeek ?? null,
    contactStatus: contact.status,
    environment: getRecruitingEnvironmentLabel(careerSave),
  };
}

export function calculateFinalDecisionReadiness(careerSave: CareerSave, offerId: string): number {
  const context = buildDecisionContext(careerSave, offerId);
  if (!context) {
    return 0;
  }

  const rolePenalty = getRolePromisePenalty(context.offer, context.fitScore, context.teamNeedMatchCount);
  const playingTimePenalty = getPlayingTimePenalty(context.offer, context.teamNeedMatchCount);
  const followUpPenalty = context.lastFollowUpWeek === careerSave.state.week || context.followUpCount > 0 ? 0 : 5;
  const softResponseAdjustment = context.softResponseLabel === 'Very Interested' ? 8
    : context.softResponseLabel === 'Positive Response' || context.softResponseLabel === 'Likes Development Plan' ? 5
      : context.softResponseLabel === 'Wants More Contact' ? -2
        : context.softResponseLabel === 'Concerned About Role' || context.softResponseLabel === 'Concerned About Playing Time' ? -6
          : context.softResponseLabel === 'Unsure Fit' ? -8
            : context.softResponseLabel === 'Cooling Off' ? -10
              : 0;
  const statusAdjustment = context.offer.status === 'Needs Follow Up' ? -6
    : context.offer.status === 'Under Review' ? 3
      : 1;
  const randomNudge = stableInt(`${careerSave.id}:${offerId}:${careerSave.state.week}:decision_stage`, -2, 3);

  return clampNumber(
    Math.round(
      (context.offerInterest * 0.35)
      + (context.decisionMomentum * 0.18)
      + (context.relationshipScore * 0.16)
      + (context.interestMomentum * 0.1)
      + (context.fitScore * 0.1)
      + (context.scoutingConfidence * 0.06)
      + (context.teamNeedMatchCount * 2)
      + getPriorityBonus(context.boardPriority)
      + getEnvironmentBonus(context.environment)
      + softResponseAdjustment
      + statusAdjustment
      - rolePenalty
      - playingTimePenalty
      - followUpPenalty
      + randomNudge,
    ),
    0,
    100,
  );
}

export function getProjectedDecisionWindow(careerSave: CareerSave, offerId: string): RecruitingProjectedDecisionWindow {
  const context = buildDecisionContext(careerSave, offerId);
  const readiness = calculateFinalDecisionReadiness(careerSave, offerId);
  if (!context) {
    return 'Not Soon';
  }
  if (context.softResponseLabel === 'Wants More Contact' || context.offer.status === 'Needs Follow Up') {
    return 'Needs More Contact';
  }
  if (readiness >= 80 && context.offerInterest >= 68 && context.decisionMomentum >= 50) {
    return 'Decision Window Opening';
  }
  if (readiness >= 68 && context.offerInterest >= 58) {
    return 'Could Decide Soon';
  }
  if (readiness >= 45) {
    return 'Several Weeks Away';
  }
  return 'Not Soon';
}

export function getDecisionStageForOffer(careerSave: CareerSave, offerId: string): RecruitingDecisionStage {
  const context = buildDecisionContext(careerSave, offerId);
  const readiness = calculateFinalDecisionReadiness(careerSave, offerId);
  if (!context) {
    return 'Not Close Yet';
  }
  if (context.softResponseLabel === 'Cooling Off' || (context.offerInterest <= 34 && context.decisionMomentum <= 24)) {
    return 'Stalled';
  }
  if (context.softResponseLabel === 'Concerned About Role' || context.softResponseLabel === 'Concerned About Playing Time' || context.softResponseLabel === 'Unsure Fit') {
    return readiness >= 45 ? 'Leaning Negative' : 'Not Close Yet';
  }
  if (context.offer.status === 'Needs Follow Up' || context.softResponseLabel === 'Wants More Contact') {
    return 'Waiting on Follow-Up';
  }
  if (readiness >= 84 && context.offerInterest >= 72 && context.decisionMomentum >= 54) {
    return 'Decision Soon';
  }
  if (readiness >= 72 && (context.softResponseLabel === 'Very Interested' || context.softResponseLabel === 'Positive Response')) {
    return 'Seriously Considering';
  }
  if (readiness >= 62) {
    return 'Leaning Positive';
  }
  if (readiness >= 48) {
    return 'Considering Options';
  }
  if (context.offerInterest >= 40 || context.decisionMomentum >= 28) {
    return 'Monitoring Offer';
  }
  return 'Not Close Yet';
}

export function buildDecisionStageReason(careerSave: CareerSave, offerId: string): string {
  const context = buildDecisionContext(careerSave, offerId);
  const stage = getDecisionStageForOffer(careerSave, offerId);
  const readiness = calculateFinalDecisionReadiness(careerSave, offerId);
  if (!context) {
    return 'Decision staging is not available for this offer yet.';
  }
  if (stage === 'Decision Soon') {
    return 'Offer interest, relationship strength, and recent follow-up all point toward a near-term decision window, but no commitment can happen in this pass.';
  }
  if (stage === 'Seriously Considering') {
    return 'The recruit is taking the offer seriously and current signals are mostly positive, though the process is still non-binding.';
  }
  if (stage === 'Leaning Positive') {
    return 'The offer is trending in a good direction, but the recruit still needs more time or reassurance before a final-stage choice.';
  }
  if (stage === 'Considering Options') {
    return 'The recruit is engaged enough to keep the offer alive, but the path is still developing and other concerns remain.';
  }
  if (stage === 'Waiting on Follow-Up') {
    return 'The offer is alive, but current signals show the recruit wants another touch point before moving closer to a decision.';
  }
  if (stage === 'Leaning Negative') {
    return 'Fit, role realism, or playing-time questions are holding this offer back and making a later decision less favorable.';
  }
  if (stage === 'Stalled') {
    return 'Momentum has cooled off and the recruit is not moving closer to a decision without a stronger next step.';
  }
  if (stage === 'Monitoring Offer') {
    return readiness >= 40
      ? 'The offer has some traction, but the recruit is still in a watch-and-wait phase.'
      : 'The offer is still being monitored and has not built enough pressure for a near decision.';
  }
  return 'The recruit is not close to a decision yet and more relationship or scouting work is still needed.';
}

export function buildDecisionStageHistoryEntry(careerSave: CareerSave, offerId: string): RecruitingDecisionStageHistoryEntry | null {
  const offer = getOfferById(careerSave, offerId);
  if (!offer?.reviewState) {
    return null;
  }
  const decisionStage = getDecisionStageForOffer(careerSave, offerId);
  const projectedDecisionWindow = getProjectedDecisionWindow(careerSave, offerId);
  const finalDecisionReadinessScore = calculateFinalDecisionReadiness(careerSave, offerId);
  const note = buildDecisionStageReason(careerSave, offerId);
  const createdAt = new Date().toISOString();
  return {
    id: `decision_stage_${careerSave.state.season}_${careerSave.state.week}_${offerId}_${createdAt}`,
    season: careerSave.state.season,
    week: careerSave.state.week,
    createdAt,
    decisionStage,
    projectedDecisionWindow,
    finalDecisionReadinessScore,
    note,
  };
}

export function buildDecisionStageViewModel(careerSave: CareerSave, offerId: string): RecruitingDecisionStageViewModel | null {
  const offer = getOfferById(careerSave, offerId);
  const reviewState = offer?.reviewState;
  if (!offer || !reviewState) {
    return null;
  }
  const decisionStage = reviewState.decisionStage || getDecisionStageForOffer(careerSave, offerId);
  const projectedDecisionWindow = reviewState.projectedDecisionWindow || getProjectedDecisionWindow(careerSave, offerId);
  const finalDecisionReadinessScore = reviewState.finalDecisionReadinessScore ?? calculateFinalDecisionReadiness(careerSave, offerId);
  const latestHistoryEntry = reviewState.decisionStageHistory?.[0];
  const latestDecisionNote = latestHistoryEntry?.note || reviewState.decisionStageReason || buildDecisionStageReason(careerSave, offerId);
  return {
    offerId,
    recruitId: offer.recruitId,
    decisionStage,
    decisionStageReason: reviewState.decisionStageReason || buildDecisionStageReason(careerSave, offerId),
    projectedDecisionWindow,
    finalDecisionReadinessScore,
    latestDecisionNote,
    updatedWeek: reviewState.decisionStageUpdatedWeek ?? null,
    isNearDecision: decisionStage === 'Decision Soon' || decisionStage === 'Seriously Considering' || decisionStage === 'Leaning Positive',
    isStalled: decisionStage === 'Stalled' || decisionStage === 'Leaning Negative',
  };
}

export function getOffersNearDecision(careerSave: CareerSave): RecruitingDecisionStageViewModel[] {
  return getAllOffers(careerSave)
    .filter(isDecisionStageEligible)
    .map((offer) => buildDecisionStageViewModel(careerSave, offer.offerId))
    .filter((entry): entry is RecruitingDecisionStageViewModel => Boolean(entry) && entry.isNearDecision)
    .sort((left, right) => right.finalDecisionReadinessScore - left.finalDecisionReadinessScore);
}

export function getStalledDecisionOffers(careerSave: CareerSave): RecruitingDecisionStageViewModel[] {
  return getAllOffers(careerSave)
    .filter(isDecisionStageEligible)
    .map((offer) => buildDecisionStageViewModel(careerSave, offer.offerId))
    .filter((entry): entry is RecruitingDecisionStageViewModel => Boolean(entry) && entry.isStalled)
    .sort((left, right) => right.finalDecisionReadinessScore - left.finalDecisionReadinessScore);
}

export function getDecisionStageSummary(careerSave: CareerSave): RecruitingDecisionStageSummary {
  const stages = getAllOffers(careerSave)
    .filter(isDecisionStageEligible)
    .map((offer) => buildDecisionStageViewModel(careerSave, offer.offerId))
    .filter((entry): entry is RecruitingDecisionStageViewModel => Boolean(entry));
  return {
    offersNearDecisionCount: stages.filter((entry) => entry.isNearDecision).length,
    stalledDecisionOffersCount: stages.filter((entry) => entry.isStalled).length,
    leaningPositiveCount: stages.filter((entry) => entry.decisionStage === 'Leaning Positive' || entry.decisionStage === 'Seriously Considering').length,
    leaningNegativeCount: stages.filter((entry) => entry.decisionStage === 'Leaning Negative').length,
    decisionSoonCount: stages.filter((entry) => entry.decisionStage === 'Decision Soon').length,
    latestDecisionNotes: stages
      .map((entry) => entry.latestDecisionNote)
      .filter(Boolean)
      .slice(0, 3),
  };
}

export function applyWeeklyDecisionStageUpdates(careerSave: CareerSave): CareerSave {
  const recruitingState = careerSave.state.recruitingState;
  if (!recruitingState) {
    return careerSave;
  }

  const nextOffers = { ...(recruitingState.offers || {}) };
  let changed = false;

  for (const offer of getAllOffers(careerSave)) {
    if (!isDecisionStageEligible(offer) || !offer.reviewState) {
      continue;
    }
    if (offer.reviewState.decisionStageUpdatedWeek === careerSave.state.week) {
      continue;
    }

    const historyEntry = buildDecisionStageHistoryEntry(careerSave, offer.offerId);
    if (!historyEntry) {
      continue;
    }

    nextOffers[offer.offerId] = {
      ...offer,
      updatedAt: new Date().toISOString(),
      notes: [historyEntry.note, ...offer.notes].slice(0, 12),
      reviewState: {
        ...offer.reviewState,
        decisionStage: historyEntry.decisionStage,
        decisionStageReason: historyEntry.note,
        decisionStageUpdatedWeek: careerSave.state.week,
        decisionStageHistory: [historyEntry, ...(offer.reviewState.decisionStageHistory || [])].slice(0, 16),
        projectedDecisionWindow: historyEntry.projectedDecisionWindow,
        finalDecisionReadinessScore: historyEntry.finalDecisionReadinessScore,
      },
    };
    changed = true;
  }

  if (!changed) {
    return careerSave;
  }

  return updateCareerSaveRecruitingState(careerSave, {
    ...recruitingState,
    offers: nextOffers,
  });
}
