import type { CareerSave } from '../models/CareerSave';
import type {
  RecruitingCloseReadinessLabel,
  RecruitingDecisionResponse,
  RecruitingDecisionResponseHistoryEntry,
  RecruitingOffer,
  RecruitingRecommendedClosingAction,
} from '../models/Recruiting';
import { updateCareerSaveRecruitingState } from '../state/careerStore';
import { clampNumber } from '../utils/math';
import { stableInt } from '../utils/random';
import {
  calculateFinalDecisionReadiness,
  getDecisionStageForOffer,
  getProjectedDecisionWindow,
} from './recruitingDecisionStageEngine';
import { buildRecruitingContactViewModel } from './recruitingContactEngine';
import { buildRecruitProfileViewModel, getRecruitingEnvironmentLabel } from './recruitingHubEngine';

export interface RecruitingDecisionResponseViewModel {
  offerId: string;
  recruitId: string;
  decisionResponse: RecruitingDecisionResponse;
  decisionResponseReason: string;
  closeReadinessScore: number;
  closeReadinessLabel: RecruitingCloseReadinessLabel;
  recommendedClosingAction: RecruitingRecommendedClosingAction;
  latestDecisionResponseNote: string;
  updatedWeek: number | null;
  isVeryClose: boolean;
  needsReassurance: boolean;
}

export interface RecruitingDecisionResponseSummary {
  veryCloseOffersCount: number;
  offersNeedingReassuranceCount: number;
  strongPositiveSignalsCount: number;
  losingMomentumCount: number;
  latestDecisionResponseNotes: string[];
}

interface ResponseContext {
  offer: RecruitingOffer;
  decisionStage: string;
  projectedDecisionWindow: string;
  finalDecisionReadinessScore: number;
  softResponseLabel: string;
  offerInterest: number;
  decisionMomentum: number;
  relationshipScore: number;
  interestMomentum: number;
  latestFollowUpType: string | null;
  fitScore: number;
  scoutingConfidence: number;
  teamNeedMatchCount: number;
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

function isEligibleOffer(offer: RecruitingOffer): boolean {
  return offer.status === 'Sent' || offer.status === 'Under Review' || offer.status === 'Needs Follow Up';
}

function getRolePromisePenalty(offer: RecruitingOffer, fitScore: number, needMatchCount: number): number {
  if (offer.rolePromise === 'Immediate Contributor') {
    return fitScore >= 74 || needMatchCount >= 2 ? 0 : 8;
  }
  if (offer.rolePromise === 'Future Starter Path') {
    return fitScore >= 68 ? 1 : 5;
  }
  if (offer.rolePromise === 'Rotation Opportunity') {
    return fitScore >= 60 ? 0 : 2;
  }
  return 0;
}

function getPlayingTimePenalty(offer: RecruitingOffer, needMatchCount: number): number {
  if (offer.playingTimePitch === 'Potential Starter Minutes') {
    return needMatchCount ? 2 : 7;
  }
  if (offer.playingTimePitch === 'Early Bench Minutes') {
    return needMatchCount ? 0 : 3;
  }
  return 0;
}

function getDevelopmentAdjustment(offer: RecruitingOffer): number {
  if (offer.developmentPitch === 'High Development Focus') return 4;
  if (offer.developmentPitch === 'Long-Term Growth Plan') return 3;
  if (offer.developmentPitch === 'Skill-Specific Development') return 2;
  return 0;
}

function buildResponseContext(careerSave: CareerSave, offerId: string): ResponseContext | null {
  const offer = getOfferById(careerSave, offerId);
  const reviewState = offer?.reviewState;
  const profile = offer ? buildRecruitProfileViewModel(careerSave, offer.recruitId) : null;
  const contact = offer ? buildRecruitingContactViewModel(careerSave, offer.recruitId) : null;
  if (!offer || !reviewState || !profile || !contact) {
    return null;
  }

  return {
    offer,
    decisionStage: reviewState.decisionStage || getDecisionStageForOffer(careerSave, offerId),
    projectedDecisionWindow: reviewState.projectedDecisionWindow || getProjectedDecisionWindow(careerSave, offerId),
    finalDecisionReadinessScore: reviewState.finalDecisionReadinessScore ?? calculateFinalDecisionReadiness(careerSave, offerId),
    softResponseLabel: reviewState.softResponseLabel,
    offerInterest: reviewState.offerInterest,
    decisionMomentum: reviewState.decisionMomentum,
    relationshipScore: contact.relationshipScore,
    interestMomentum: contact.interestMomentum,
    latestFollowUpType: reviewState.followUpHistory?.[0]?.followUpType || null,
    fitScore: profile.fitScore,
    scoutingConfidence: profile.confidence,
    teamNeedMatchCount: profile.teamNeedMatches.length,
    environment: getRecruitingEnvironmentLabel(careerSave),
  };
}

export function calculateCloseReadiness(careerSave: CareerSave, offerId: string): number {
  const context = buildResponseContext(careerSave, offerId);
  if (!context) {
    return 0;
  }

  const rolePenalty = getRolePromisePenalty(context.offer, context.fitScore, context.teamNeedMatchCount);
  const playingTimePenalty = getPlayingTimePenalty(context.offer, context.teamNeedMatchCount);
  const developmentAdjustment = getDevelopmentAdjustment(context.offer);
  const stageAdjustment = context.decisionStage === 'Decision Soon' ? 12
    : context.decisionStage === 'Seriously Considering' ? 9
      : context.decisionStage === 'Leaning Positive' ? 5
        : context.decisionStage === 'Waiting on Follow-Up' ? 0
          : context.decisionStage === 'Leaning Negative' ? -7
            : context.decisionStage === 'Stalled' ? -12
              : -2;
  const windowAdjustment = context.projectedDecisionWindow === 'Decision Window Opening' ? 8
    : context.projectedDecisionWindow === 'Could Decide Soon' ? 5
      : context.projectedDecisionWindow === 'Needs More Contact' ? -3
        : context.projectedDecisionWindow === 'Not Soon' ? -8
          : 0;
  const softResponseAdjustment = context.softResponseLabel === 'Very Interested' ? 10
    : context.softResponseLabel === 'Positive Response' ? 6
      : context.softResponseLabel === 'Likes Development Plan' ? 5
        : context.softResponseLabel === 'Wants More Contact' ? 1
          : context.softResponseLabel === 'Concerned About Role' ? -7
            : context.softResponseLabel === 'Concerned About Playing Time' ? -8
              : context.softResponseLabel === 'Unsure Fit' ? -7
                : context.softResponseLabel === 'Cooling Off' ? -10
                  : 0;
  const environmentBonus = context.environment === 'Excellent' ? 4 : context.environment === 'Good' ? 2 : 0;
  const randomNudge = stableInt(`${careerSave.id}:${offerId}:${careerSave.state.week}:close_readiness`, -2, 3);

  return clampNumber(
    Math.round(
      (context.finalDecisionReadinessScore * 0.42)
      + (context.offerInterest * 0.18)
      + (context.decisionMomentum * 0.14)
      + (context.relationshipScore * 0.08)
      + (context.interestMomentum * 0.06)
      + (context.fitScore * 0.05)
      + (context.scoutingConfidence * 0.04)
      + (context.teamNeedMatchCount * 2)
      + developmentAdjustment
      + environmentBonus
      + stageAdjustment
      + windowAdjustment
      + softResponseAdjustment
      - rolePenalty
      - playingTimePenalty
      + randomNudge
    ),
    0,
    100,
  );
}

export function getCloseReadinessLabel(score: number): RecruitingCloseReadinessLabel {
  if (score >= 82) return 'Very Close';
  if (score >= 66) return 'Close';
  if (score >= 48) return 'Building';
  if (score >= 28) return 'Needs Work';
  return 'Not Close';
}

export function getDecisionResponseForOffer(careerSave: CareerSave, offerId: string): RecruitingDecisionResponse {
  const context = buildResponseContext(careerSave, offerId);
  const score = calculateCloseReadiness(careerSave, offerId);
  if (!context) {
    return 'No Clear Response';
  }
  if (context.softResponseLabel === 'Concerned About Role') {
    return 'Needs Role Clarity';
  }
  if (context.softResponseLabel === 'Concerned About Playing Time') {
    return 'Needs Playing Time Clarity';
  }
  if (context.softResponseLabel === 'Likes Development Plan' && score < 76) {
    return 'Needs Development Clarity';
  }
  if (context.decisionStage === 'Decision Soon' && score >= 82) {
    return 'Close to Choosing';
  }
  if (context.softResponseLabel === 'Very Interested' || (context.decisionStage === 'Seriously Considering' && score >= 74)) {
    return 'Strong Positive Signal';
  }
  if (context.softResponseLabel === 'Wants More Contact' || context.decisionStage === 'Waiting on Follow-Up') {
    return 'Wants One More Follow-Up';
  }
  if (context.decisionStage === 'Stalled' || context.softResponseLabel === 'Cooling Off') {
    return 'Losing Momentum';
  }
  if (context.decisionStage === 'Leaning Negative' || context.softResponseLabel === 'Unsure Fit') {
    return 'Waiting for Reassurance';
  }
  if (context.decisionStage === 'Considering Options' || context.projectedDecisionWindow === 'Several Weeks Away') {
    return 'Still Comparing Options';
  }
  return 'No Clear Response';
}

export function getRecommendedClosingAction(careerSave: CareerSave, offerId: string): RecruitingRecommendedClosingAction {
  const context = buildResponseContext(careerSave, offerId);
  const response = getDecisionResponseForOffer(careerSave, offerId);
  const closeLabel = getCloseReadinessLabel(calculateCloseReadiness(careerSave, offerId));
  if (!context) {
    return 'Maintain Contact';
  }
  if (response === 'Needs Role Clarity') return 'Reassure Role';
  if (response === 'Needs Playing Time Clarity') return 'Reassure Playing Time';
  if (response === 'Needs Development Clarity') return 'Emphasize Development';
  if (response === 'Wants One More Follow-Up') return 'Follow Up Again';
  if (response === 'Waiting for Reassurance') return 'Review Offer Fit';
  if (response === 'Losing Momentum') return 'Do Not Push Yet';
  if (response === 'Strong Positive Signal' && closeLabel === 'Very Close') return 'Wait One More Week';
  if (response === 'Close to Choosing') return 'Maintain Contact';
  return closeLabel === 'Close' || closeLabel === 'Very Close' ? 'Wait One More Week' : 'Maintain Contact';
}

export function buildDecisionResponseReason(careerSave: CareerSave, offerId: string): string {
  const response = getDecisionResponseForOffer(careerSave, offerId);
  const context = buildResponseContext(careerSave, offerId);
  if (!context) {
    return 'Decision response context is not available for this offer yet.';
  }
  if (response === 'Close to Choosing') {
    return 'The recruit is close to choosing, but this remains a pre-commitment signal only and no decision can finalize yet.';
  }
  if (response === 'Strong Positive Signal') {
    return 'Recent follow-up and decision-stage signals are strongly positive, though the process is still non-binding.';
  }
  if (response === 'Wants One More Follow-Up') {
    return 'The recruit still appears to want one more reassuring contact before moving closer to a final decision window.';
  }
  if (response === 'Waiting for Reassurance') {
    return 'The recruit is not pulling away, but he still needs reassurance before the offer can feel secure.';
  }
  if (response === 'Needs Role Clarity') {
    return 'Role expectations are still a concern and the current promise does not look fully settled from the recruit’s side.';
  }
  if (response === 'Needs Playing Time Clarity') {
    return 'Playing-time expectations still look unclear relative to the roster picture and current pitch.';
  }
  if (response === 'Needs Development Clarity') {
    return 'The recruit is engaged by the development pitch, but the long-term growth message still needs clearer reinforcement.';
  }
  if (response === 'Still Comparing Options') {
    return 'The recruit remains engaged, but he still looks like he is weighing multiple paths rather than narrowing to one.';
  }
  if (response === 'Losing Momentum') {
    return 'The offer path is cooling and pushing harder right now would likely be less effective than stabilizing the relationship first.';
  }
  return 'The recruit has not given a clear pre-commitment signal yet, so steady contact remains the safest approach.';
}

export function buildDecisionResponseHistoryEntry(careerSave: CareerSave, offerId: string): RecruitingDecisionResponseHistoryEntry | null {
  const offer = getOfferById(careerSave, offerId);
  if (!offer?.reviewState) {
    return null;
  }
  const decisionResponse = getDecisionResponseForOffer(careerSave, offerId);
  const closeReadinessLabel = getCloseReadinessLabel(calculateCloseReadiness(careerSave, offerId));
  const recommendedClosingAction = getRecommendedClosingAction(careerSave, offerId);
  const note = buildDecisionResponseReason(careerSave, offerId);
  const createdAt = new Date().toISOString();
  return {
    id: `decision_response_${careerSave.state.season}_${careerSave.state.week}_${offerId}_${createdAt}`,
    season: careerSave.state.season,
    week: careerSave.state.week,
    createdAt,
    decisionResponse,
    closeReadinessLabel,
    recommendedClosingAction,
    note,
  };
}

export function buildDecisionResponseViewModel(careerSave: CareerSave, offerId: string): RecruitingDecisionResponseViewModel | null {
  const offer = getOfferById(careerSave, offerId);
  const reviewState = offer?.reviewState;
  if (!offer || !reviewState) {
    return null;
  }
  const closeReadinessScore = calculateCloseReadiness(careerSave, offerId);
  const closeReadinessLabel = reviewState.closeReadinessLabel || getCloseReadinessLabel(closeReadinessScore);
  const decisionResponse = reviewState.decisionResponse || getDecisionResponseForOffer(careerSave, offerId);
  const latestHistory = reviewState.decisionResponseHistory?.[0];
  return {
    offerId,
    recruitId: offer.recruitId,
    decisionResponse,
    decisionResponseReason: reviewState.decisionResponseReason || buildDecisionResponseReason(careerSave, offerId),
    closeReadinessScore,
    closeReadinessLabel,
    recommendedClosingAction: reviewState.recommendedClosingAction || getRecommendedClosingAction(careerSave, offerId),
    latestDecisionResponseNote: latestHistory?.note || reviewState.decisionResponseReason || buildDecisionResponseReason(careerSave, offerId),
    updatedWeek: reviewState.decisionResponseUpdatedWeek ?? null,
    isVeryClose: closeReadinessLabel === 'Very Close',
    needsReassurance: decisionResponse === 'Waiting for Reassurance'
      || decisionResponse === 'Needs Role Clarity'
      || decisionResponse === 'Needs Playing Time Clarity'
      || decisionResponse === 'Needs Development Clarity',
  };
}

export function getVeryCloseOffers(careerSave: CareerSave): RecruitingDecisionResponseViewModel[] {
  return getAllOffers(careerSave)
    .filter(isEligibleOffer)
    .map((offer) => buildDecisionResponseViewModel(careerSave, offer.offerId))
    .filter((entry): entry is RecruitingDecisionResponseViewModel => Boolean(entry) && entry.isVeryClose)
    .sort((left, right) => right.closeReadinessScore - left.closeReadinessScore);
}

export function getOffersNeedingReassurance(careerSave: CareerSave): RecruitingDecisionResponseViewModel[] {
  return getAllOffers(careerSave)
    .filter(isEligibleOffer)
    .map((offer) => buildDecisionResponseViewModel(careerSave, offer.offerId))
    .filter((entry): entry is RecruitingDecisionResponseViewModel => Boolean(entry) && entry.needsReassurance)
    .sort((left, right) => right.closeReadinessScore - left.closeReadinessScore);
}

export function getDecisionResponseSummary(careerSave: CareerSave): RecruitingDecisionResponseSummary {
  const responses = getAllOffers(careerSave)
    .filter(isEligibleOffer)
    .map((offer) => buildDecisionResponseViewModel(careerSave, offer.offerId))
    .filter((entry): entry is RecruitingDecisionResponseViewModel => Boolean(entry));
  return {
    veryCloseOffersCount: responses.filter((entry) => entry.isVeryClose).length,
    offersNeedingReassuranceCount: responses.filter((entry) => entry.needsReassurance).length,
    strongPositiveSignalsCount: responses.filter((entry) => entry.decisionResponse === 'Strong Positive Signal').length,
    losingMomentumCount: responses.filter((entry) => entry.decisionResponse === 'Losing Momentum').length,
    latestDecisionResponseNotes: responses
      .map((entry) => entry.latestDecisionResponseNote)
      .filter(Boolean)
      .slice(0, 3),
  };
}

export function applyWeeklyDecisionResponseUpdates(careerSave: CareerSave): CareerSave {
  const recruitingState = careerSave.state.recruitingState;
  if (!recruitingState) {
    return careerSave;
  }

  const nextOffers = { ...(recruitingState.offers || {}) };
  let changed = false;

  for (const offer of getAllOffers(careerSave)) {
    if (!isEligibleOffer(offer) || !offer.reviewState) {
      continue;
    }
    if (offer.reviewState.decisionResponseUpdatedWeek === careerSave.state.week) {
      continue;
    }

    const historyEntry = buildDecisionResponseHistoryEntry(careerSave, offer.offerId);
    if (!historyEntry) {
      continue;
    }

    nextOffers[offer.offerId] = {
      ...offer,
      updatedAt: new Date().toISOString(),
      notes: [historyEntry.note, ...offer.notes].slice(0, 12),
      reviewState: {
        ...offer.reviewState,
        decisionResponse: historyEntry.decisionResponse,
        decisionResponseReason: historyEntry.note,
        decisionResponseUpdatedWeek: careerSave.state.week,
        decisionResponseHistory: [historyEntry, ...(offer.reviewState.decisionResponseHistory || [])].slice(0, 16),
        recommendedClosingAction: historyEntry.recommendedClosingAction,
        closeReadinessLabel: historyEntry.closeReadinessLabel,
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
