import type { CareerSave } from '../models/CareerSave';
import type {
  RecruitBoardPriority,
  RecruitingOffer,
  RecruitingOfferFollowUpEntry,
  RecruitingOfferFollowUpType,
  RecruitingOfferImpact,
  RecruitingOfferPackageType,
  RecruitingOfferQueueItem,
  RecruitingOfferReviewEntry,
  RecruitingOfferReviewLabel,
  RecruitingOfferReviewState,
  RecruitingOfferSoftResponseLabel,
  RecruitingOfferStatus,
  RecruitingPlayingTimePitch,
  RecruitingDevelopmentPitch,
  RecruitingRiskLevel,
  RecruitingRolePromise,
} from '../models/Recruiting';
import { updateCareerSaveRecruitingState } from '../state/careerStore';
import { clampNumber } from '../utils/math';
import { stableInt } from '../utils/random';
import { buildDecisionResponseViewModel, getDecisionResponseSummary } from './recruitingDecisionResponseEngine';
import { buildDecisionStageViewModel, getDecisionStageSummary } from './recruitingDecisionStageEngine';
import {
  buildRecruitingContactViewModel,
  buildContactHistoryEntry,
  getRecruitingContactState,
  getRecruitingContactStatus,
} from './recruitingContactEngine';
import { buildOfferReadinessViewModel } from './recruitingOfferReadinessEngine';
import { buildRecruitProfileViewModel, getRecruitById, getRecruitingEnvironmentLabel } from './recruitingHubEngine';
import { canAddRecruitToOfferQueue, getOfferQueuePriority } from './recruitingOfferQueueEngine';

export interface RecruitingOfferDraftInput {
  packageType: RecruitingOfferPackageType;
  priority: RecruitBoardPriority;
  rolePromise: RecruitingRolePromise;
  developmentPitch: RecruitingDevelopmentPitch;
  playingTimePitch: RecruitingPlayingTimePitch;
}

export interface RecruitingOfferActionResult {
  ok: boolean;
  message: string;
  nextCareerSave?: CareerSave;
}

export interface RecruitingOfferCardViewModel {
  offerId: string;
  recruitId: string;
  recruitName: string;
  positionLabel: string;
  archetypeLabel: string;
  packageType: RecruitingOfferPackageType;
  priority: RecruitBoardPriority;
  status: RecruitingOfferStatus;
  rolePromise: RecruitingRolePromise;
  developmentPitch: RecruitingDevelopmentPitch;
  playingTimePitch: RecruitingPlayingTimePitch;
  projectedImpact: RecruitingOfferImpact;
  reviewLabel: RecruitingOfferReviewLabel | null;
  offerInterest: number | null;
  warning: string | null;
  latestNote: string;
  canSend: boolean;
  canEdit: boolean;
  decisionStage: string | null;
  projectedDecisionWindow: string | null;
  finalDecisionReadinessScore: number | null;
  decisionResponse: string | null;
  closeReadinessLabel: string | null;
  recommendedClosingAction: string | null;
}

export interface RecruitingOfferDraftViewModel {
  recruitId: string;
  recruitName: string;
  positionLabel: string;
  archetypeLabel: string;
  estimatedOverallRange: string;
  estimatedPotentialRange: string;
  scoutingConfidence: number;
  relationshipScore: number;
  interestMomentum: number;
  offerReadinessLabel: string;
  teamFitLabel: string;
  teamNeedMatches: string[];
  currentOffer: RecruitingOffer | null;
  projectedImpact: RecruitingOfferImpact;
  warnings: string[];
}

export interface RecruitingOffersSummary {
  draftCount: number;
  preparedCount: number;
  sentCount: number;
  underReviewCount: number;
  needsFollowUpCount: number;
  withdrawnCount: number;
  latestReviewNotes: string[];
  followedUpThisWeekCount: number;
  positiveResponsesCount: number;
  coolingOffCount: number;
  latestFollowUpNotes: string[];
  offersNearDecisionCount: number;
  stalledDecisionOffersCount: number;
  leaningPositiveCount: number;
  leaningNegativeCount: number;
  decisionSoonCount: number;
  latestDecisionNotes: string[];
  veryCloseOffersCount: number;
  offersNeedingReassuranceCount: number;
  strongPositiveSignalsCount: number;
  losingMomentumCount: number;
  latestDecisionResponseNotes: string[];
}

export interface RecruitingOffersDashboardViewModel {
  teamName: string;
  season: number;
  week: number;
  summary: RecruitingOffersSummary;
  offers: RecruitingOfferCardViewModel[];
}

interface OfferContext {
  recruitId: string;
  fitScore: number;
  interestScore: number;
  confidence: number;
  relationshipScore: number;
  interestMomentum: number;
  teamNeedMatches: string[];
  offerReadinessLabel: string;
  boardPriority: RecruitBoardPriority;
  queuePriority: RecruitBoardPriority;
  environment: ReturnType<typeof getRecruitingEnvironmentLabel>;
  positionLabel: string;
  archetypeLabel: string;
  recruitName: string;
}

function getRecruitingState(careerSave: CareerSave) {
  return careerSave.state.recruitingState;
}

function getOffersMap(careerSave: CareerSave) {
  return getRecruitingState(careerSave)?.offers || {};
}

function getOfferById(careerSave: CareerSave, offerId: string): RecruitingOffer | null {
  return getOffersMap(careerSave)[offerId] || null;
}

export function getRecruitingOfferById(careerSave: CareerSave, offerId: string): RecruitingOffer | null {
  return getOfferById(careerSave, offerId);
}

function getActiveQueueItem(careerSave: CareerSave, recruitId: string): RecruitingOfferQueueItem | null {
  return careerSave.state.recruitingState?.offerQueue?.[recruitId] || null;
}

function getEnvironmentBonus(environment: ReturnType<typeof getRecruitingEnvironmentLabel>): number {
  if (environment === 'Excellent') return 6;
  if (environment === 'Good') return 4;
  if (environment === 'Average') return 2;
  return 0;
}

function getPriorityWeight(priority: RecruitBoardPriority): number {
  if (priority === 'High') return 2;
  if (priority === 'Medium') return 1;
  return 0;
}

function getRolePromiseRisk(rolePromise: RecruitingRolePromise, fitScore: number, needMatches: string[]): number {
  if (rolePromise === 'Immediate Contributor') {
    return fitScore >= 74 || needMatches.length >= 2 ? 1 : 4;
  }
  if (rolePromise === 'Future Starter Path') {
    return fitScore >= 68 ? 1 : 3;
  }
  if (rolePromise === 'Rotation Opportunity') {
    return fitScore >= 60 ? 1 : 2;
  }
  if (rolePromise === 'Bench Role') {
    return 1;
  }
  return 0;
}

function getOfferContext(careerSave: CareerSave, recruitId: string): OfferContext | null {
  const recruit = getRecruitById(careerSave, recruitId);
  const profile = buildRecruitProfileViewModel(careerSave, recruitId);
  const contact = buildRecruitingContactViewModel(careerSave, recruitId);
  const readiness = buildOfferReadinessViewModel(careerSave, recruitId);
  if (!recruit || !profile || !contact || !readiness) {
    return null;
  }
  return {
    recruitId,
    fitScore: profile.fitScore,
    interestScore: profile.interestScore,
    confidence: recruit.scouting.confidence,
    relationshipScore: contact.relationshipScore,
    interestMomentum: contact.interestMomentum,
    teamNeedMatches: profile.teamNeedMatches,
    offerReadinessLabel: readiness.label,
    boardPriority: careerSave.state.recruitingState?.boardPriorities?.[recruitId] || 'Medium',
    queuePriority: getOfferQueuePriority(careerSave, recruitId) || 'Medium',
    environment: getRecruitingEnvironmentLabel(careerSave),
    positionLabel: profile.positionLabel,
    archetypeLabel: profile.archetypeLabel,
    recruitName: profile.name,
  };
}

function getOfferInputWeight(input: RecruitingOfferDraftInput, context: OfferContext) {
  let relationshipBoost = 4 + getPriorityWeight(input.priority) + getEnvironmentBonus(context.environment);
  let interestBoost = 6 + getPriorityWeight(input.priority) + Math.round(context.fitScore / 18);
  let riskScore = getRolePromiseRisk(input.rolePromise, context.fitScore, context.teamNeedMatches);
  let fitAlignmentScore = context.fitScore + context.teamNeedMatches.length * 5;

  if (input.packageType === 'Development Focus') {
    interestBoost += 3;
    relationshipBoost += 2;
  } else if (input.packageType === 'Playing Time Focus') {
    interestBoost += 2;
    riskScore += input.rolePromise === 'Immediate Contributor' ? 2 : 0;
  } else if (input.packageType === 'Star Opportunity') {
    interestBoost += 3;
    relationshipBoost += 1;
    riskScore += 3;
  } else if (input.packageType === 'Long-Term Project') {
    relationshipBoost += 1;
    interestBoost += 1;
  } else if (input.packageType === 'Team Need Fit') {
    fitAlignmentScore += 6;
    interestBoost += context.teamNeedMatches.length ? 4 : 1;
  }

  if (input.developmentPitch === 'High Development Focus') {
    relationshipBoost += 2;
    interestBoost += 2;
  } else if (input.developmentPitch === 'Long-Term Growth Plan') {
    relationshipBoost += 1;
    interestBoost += 2;
  } else if (input.developmentPitch === 'Skill-Specific Development') {
    interestBoost += 1;
  }

  if (input.playingTimePitch === 'Potential Starter Minutes') {
    interestBoost += 3;
    riskScore += 2;
  } else if (input.playingTimePitch === 'Early Bench Minutes') {
    interestBoost += 2;
  } else if (input.playingTimePitch === 'Compete for Rotation') {
    interestBoost += 1;
  }

  if (context.offerReadinessLabel === 'High Risk Offer') {
    riskScore += 2;
  }
  if (context.offerReadinessLabel === 'Ready for Offer') {
    relationshipBoost += 2;
    interestBoost += 2;
  }

  return {
    relationshipBoost: clampNumber(relationshipBoost, 2, 16),
    interestBoost: clampNumber(interestBoost, 4, 20),
    riskScore: clampNumber(riskScore, 0, 10),
    fitAlignmentScore: clampNumber(fitAlignmentScore, 0, 100),
  };
}

function mapRiskLevel(riskScore: number): RecruitingRiskLevel {
  if (riskScore >= 7) return 'High';
  if (riskScore >= 4) return 'Medium';
  return 'Low';
}

function labelImpact(value: number, low: string, medium: string, high: string): string {
  if (value >= 14) return high;
  if (value >= 9) return medium;
  return low;
}

function createDefaultOfferInput(careerSave: CareerSave, recruitId: string): RecruitingOfferDraftInput {
  const context = getOfferContext(careerSave, recruitId);
  return {
    packageType: context?.teamNeedMatches.length ? 'Team Need Fit' : 'Balanced Offer',
    priority: getOfferQueuePriority(careerSave, recruitId) || 'Medium',
    rolePromise: context?.teamNeedMatches.length ? 'Rotation Opportunity' : 'No Promise',
    developmentPitch: context?.offerReadinessLabel === 'Build Relationship' ? 'High Development Focus' : 'Standard Development',
    playingTimePitch: context?.teamNeedMatches.length ? 'Compete for Rotation' : 'Earned Minutes',
  };
}

export function getRecruitingOffers(careerSave: CareerSave): RecruitingOffer[] {
  return Object.values(getOffersMap(careerSave)).sort((left, right) => {
    const leftTime = Date.parse(left.updatedAt) || 0;
    const rightTime = Date.parse(right.updatedAt) || 0;
    return rightTime - leftTime;
  });
}

export function getOfferForRecruit(careerSave: CareerSave, recruitId: string): RecruitingOffer | null {
  return getRecruitingOffers(careerSave).find((offer) => offer.recruitId === recruitId && offer.status !== 'Withdrawn') || null;
}

export function canCreateDraftOffer(careerSave: CareerSave, recruitId: string): { canCreate: boolean; warning: string | null } {
  const recruit = getRecruitById(careerSave, recruitId);
  const contact = getRecruitingContactState(careerSave, recruitId);
  const queueItem = getActiveQueueItem(careerSave, recruitId);
  const readiness = buildOfferReadinessViewModel(careerSave, recruitId);
  if (!recruit || !queueItem) {
    return { canCreate: false, warning: 'Add this recruit to the offer queue before creating a draft offer.' };
  }
  if (!contact || contact.relationshipScore <= 0) {
    return { canCreate: false, warning: 'Start active recruiting contact before building an offer package.' };
  }
  if (!readiness) {
    return { canCreate: false, warning: 'Offer readiness is not available for this recruit yet.' };
  }
  if (readiness.label === 'Not Ready' || readiness.label === 'Scout More First') {
    return { canCreate: false, warning: 'This recruit still needs more scouting or relationship work before an offer draft makes sense.' };
  }
  if (recruit.scouting.confidence < 48) {
    return { canCreate: false, warning: 'Scouting confidence is still too low to safely build an offer package.' };
  }
  const existingOffer = getOfferForRecruit(careerSave, recruitId);
  if (existingOffer) {
    return { canCreate: false, warning: `An offer already exists for this recruit with status ${existingOffer.status}.` };
  }
  return {
    canCreate: true,
    warning: readiness.label === 'High Risk Offer'
      ? 'This recruit can be drafted into the offer system, but the current path is still high risk.'
      : null,
  };
}

export function getOfferWarnings(
  careerSave: CareerSave,
  recruitId: string,
  offerInput: RecruitingOfferDraftInput,
): string[] {
  const context = getOfferContext(careerSave, recruitId);
  if (!context) {
    return ['Offer context is not available for this recruit yet.'];
  }
  const { riskScore } = getOfferInputWeight(offerInput, context);
  const warnings: string[] = [];
  if (context.confidence < 55) {
    warnings.push('Scouting confidence is still modest, so the offer package is based on a broad evaluation range.');
  }
  if (riskScore >= 7) {
    warnings.push('The current role or playing-time promise may be too aggressive for this recruit.');
  }
  if (!context.teamNeedMatches.length) {
    warnings.push('This recruit does not map cleanly to a top current roster need.');
  }
  if (context.offerReadinessLabel === 'High Risk Offer') {
    warnings.push('Offer readiness is high risk, so a patient follow-up path would still be safer.');
  }
  return warnings;
}

export function buildOfferImpact(
  careerSave: CareerSave,
  recruitId: string,
  offerInput: RecruitingOfferDraftInput,
): RecruitingOfferImpact {
  const context = getOfferContext(careerSave, recruitId);
  if (!context) {
    return {
      relationshipImpact: 'Offer context is not available.',
      interestImpact: 'Offer context is not available.',
      risk: 'Medium',
      fitAlignment: 'General roster fit.',
      boardRecommendation: 'Review the recruit again before preparing an offer.',
    };
  }
  const weighting = getOfferInputWeight(offerInput, context);
  const risk = mapRiskLevel(weighting.riskScore);
  const fitAlignment = weighting.fitAlignmentScore >= 78
    ? 'Strong alignment with team need and current board direction.'
    : weighting.fitAlignmentScore >= 62
      ? 'Solid fit with the current roster plan.'
      : 'Only partial fit with the current roster direction.';

  return {
    relationshipImpact: labelImpact(
      weighting.relationshipBoost,
      'Small relationship boost projected.',
      'Moderate relationship boost projected.',
      'Strong relationship boost projected.',
    ),
    interestImpact: labelImpact(
      weighting.interestBoost,
      'Small interest bump projected.',
      'Moderate interest bump projected.',
      'Strong interest bump projected.',
    ),
    risk,
    fitAlignment,
    boardRecommendation: risk === 'High'
      ? 'Prepare carefully and keep following up before expecting a strong offer reaction.'
      : context.offerReadinessLabel === 'Ready for Offer'
        ? 'This package lines up well with the current board recommendation.'
        : 'This package is viable, but more relationship work may still help before sending it.',
  };
}

function buildOfferNote(status: RecruitingOfferStatus, recruitName: string): string {
  if (status === 'Draft') {
    return `Draft offer package created for ${recruitName}.`;
  }
  if (status === 'Prepared') {
    return `Offer package is prepared for ${recruitName} and can be sent later.`;
  }
  if (status === 'Sent') {
    return `Non-binding offer package was sent to ${recruitName} for review.`;
  }
  if (status === 'Needs Follow Up') {
    return `${recruitName} needs more follow-up before the offer gains traction.`;
  }
  if (status === 'Under Review') {
    return `${recruitName} is actively reviewing the non-binding offer package.`;
  }
  return `Offer package was withdrawn for ${recruitName}.`;
}

function upsertOffer(careerSave: CareerSave, offer: RecruitingOffer): CareerSave {
  const recruitingState = getRecruitingState(careerSave);
  if (!recruitingState) {
    return careerSave;
  }
  return updateCareerSaveRecruitingState(careerSave, {
    ...recruitingState,
    offers: {
      ...(recruitingState.offers || {}),
      [offer.offerId]: offer,
    },
  });
}

export function createDraftOffer(
  careerSave: CareerSave,
  recruitId: string,
  offerInput: RecruitingOfferDraftInput,
): RecruitingOfferActionResult {
  const context = getOfferContext(careerSave, recruitId);
  const recruit = getRecruitById(careerSave, recruitId);
  const eligibility = canCreateDraftOffer(careerSave, recruitId);
  if (!context || !recruit || !eligibility.canCreate) {
    return {
      ok: false,
      message: eligibility.warning || 'This recruit is not eligible for a draft offer yet.',
    };
  }
  const impact = buildOfferImpact(careerSave, recruitId, offerInput);
  const offerId = `offer_${careerSave.state.season}_${careerSave.state.week}_${recruitId}_${Object.keys(getOffersMap(careerSave)).length + 1}`;
  const warnings = getOfferWarnings(careerSave, recruitId, offerInput);
  const offer: RecruitingOffer = {
    offerId,
    recruitId,
    status: 'Draft',
    packageType: offerInput.packageType,
    priority: offerInput.priority,
    rolePromise: offerInput.rolePromise,
    developmentPitch: offerInput.developmentPitch,
    playingTimePitch: offerInput.playingTimePitch,
    createdSeason: careerSave.state.season,
    createdWeek: careerSave.state.week,
    updatedAt: new Date().toISOString(),
    notes: [
      buildOfferNote('Draft', context.recruitName),
      ...warnings,
      ...(eligibility.warning ? [eligibility.warning] : []),
    ],
    projectedImpact: impact,
  };
  return {
    ok: true,
    message: 'Draft offer saved for this recruit.',
    nextCareerSave: upsertOffer(careerSave, offer),
  };
}

export function updateDraftOffer(
  careerSave: CareerSave,
  offerId: string,
  updates: Partial<RecruitingOfferDraftInput>,
): RecruitingOfferActionResult {
  const offer = getOfferById(careerSave, offerId);
  if (!offer) {
    return { ok: false, message: 'The selected offer draft could not be found.' };
  }
  if (offer.status === 'Sent' || offer.status === 'Under Review' || offer.status === 'Needs Follow Up' || offer.status === 'Withdrawn') {
    return { ok: false, message: `Offer edits are locked once the package reaches ${offer.status}.` };
  }
  const nextInput: RecruitingOfferDraftInput = {
    packageType: updates.packageType || offer.packageType,
    priority: updates.priority || offer.priority,
    rolePromise: updates.rolePromise || offer.rolePromise,
    developmentPitch: updates.developmentPitch || offer.developmentPitch,
    playingTimePitch: updates.playingTimePitch || offer.playingTimePitch,
  };
  const impact = buildOfferImpact(careerSave, offer.recruitId, nextInput);
  const warnings = getOfferWarnings(careerSave, offer.recruitId, nextInput);
  const nextOffer: RecruitingOffer = {
    ...offer,
    ...nextInput,
    updatedAt: new Date().toISOString(),
    projectedImpact: impact,
    notes: [buildOfferNote(offer.status, getOfferContext(careerSave, offer.recruitId)?.recruitName || 'This recruit'), ...warnings],
  };
  return {
    ok: true,
    message: 'Draft offer updated.',
    nextCareerSave: upsertOffer(careerSave, nextOffer),
  };
}

export function markOfferPrepared(careerSave: CareerSave, offerId: string): RecruitingOfferActionResult {
  const offer = getOfferById(careerSave, offerId);
  if (!offer) {
    return { ok: false, message: 'The selected offer draft could not be found.' };
  }
  if (offer.status === 'Prepared') {
    return { ok: true, message: 'Offer package is already prepared.', nextCareerSave: careerSave };
  }
  if (offer.status !== 'Draft') {
    return { ok: false, message: `Only draft offers can be marked prepared. Current status: ${offer.status}.` };
  }
  const recruitName = getOfferContext(careerSave, offer.recruitId)?.recruitName || 'This recruit';
  const nextOffer: RecruitingOffer = {
    ...offer,
    status: 'Prepared',
    updatedAt: new Date().toISOString(),
    notes: [buildOfferNote('Prepared', recruitName), ...offer.notes].slice(0, 8),
  };
  return {
    ok: true,
    message: 'Offer package marked as prepared.',
    nextCareerSave: upsertOffer(careerSave, nextOffer),
  };
}

export function buildInitialOfferReviewState(careerSave: CareerSave, offer: RecruitingOffer): RecruitingOfferReviewState {
  const context = getOfferContext(careerSave, offer.recruitId);
  const impact = buildOfferImpact(careerSave, offer.recruitId, {
    packageType: offer.packageType,
    priority: offer.priority,
    rolePromise: offer.rolePromise,
    developmentPitch: offer.developmentPitch,
    playingTimePitch: offer.playingTimePitch,
  });
  if (!context) {
    return {
      reviewScore: 25,
      reviewLabel: 'Just Sent',
      offerInterest: 25,
      decisionMomentum: 10,
      lastReviewedWeek: Math.max(0, careerSave.state.week - 1),
      reviewHistory: [],
    latestNote: 'Offer package was sent and is waiting for a future review.',
    lastFollowUpWeek: null,
    followUpHistory: [],
    softResponseLabel: 'No Response Yet',
    softResponseReason: 'The recruit has not responded to the offer package yet.',
      latestFollowUpNote: 'No direct offer follow-up has been logged yet.',
      decisionStage: 'Monitoring Offer',
      decisionStageReason: 'The recruit is still early in the offer review process.',
      decisionStageUpdatedWeek: null,
      decisionStageHistory: [],
      projectedDecisionWindow: 'Several Weeks Away',
      finalDecisionReadinessScore: 22,
      decisionResponse: 'No Clear Response',
      decisionResponseReason: 'The recruit has not shown a clear pre-decision response yet.',
      decisionResponseUpdatedWeek: null,
      decisionResponseHistory: [],
      recommendedClosingAction: 'Maintain Contact',
      closeReadinessLabel: 'Needs Work',
    };
  }

  const weighting = getOfferInputWeight(
    {
      packageType: offer.packageType,
      priority: offer.priority,
      rolePromise: offer.rolePromise,
      developmentPitch: offer.developmentPitch,
      playingTimePitch: offer.playingTimePitch,
    },
    context,
  );
  const initialInterest = clampNumber(
    18
      + Math.round(context.relationshipScore / 2)
      + Math.round(context.interestMomentum / 3)
      + Math.round(context.fitScore / 6)
      + Math.round(context.confidence / 10)
      + weighting.interestBoost
      - weighting.riskScore
      + stableInt(`${careerSave.id}:${offer.recruitId}:${careerSave.state.week}:offer_initial`, -3, 4),
    20,
    78,
  );
  const decisionMomentum = clampNumber(
    10
      + Math.round(context.interestMomentum / 3)
      + Math.round(context.relationshipScore / 5)
      + getPriorityWeight(offer.priority) * 3
      + stableInt(`${careerSave.id}:${offer.recruitId}:${careerSave.state.week}:offer_momentum`, -2, 3),
    8,
    52,
  );

  return {
    reviewScore: clampNumber(initialInterest + Math.round(decisionMomentum / 2), 20, 85),
    reviewLabel: 'Just Sent',
    offerInterest: initialInterest,
    decisionMomentum,
    lastReviewedWeek: Math.max(0, careerSave.state.week - 1),
    reviewHistory: [],
    latestNote: impact.risk === 'High'
      ? 'Offer package was sent, but the path still carries noticeable risk.'
      : 'Offer package was sent and is waiting for the recruit’s early reaction.',
    lastFollowUpWeek: null,
    followUpHistory: [],
    softResponseLabel: 'No Response Yet',
    softResponseReason: 'The recruit has not shown a clear response to the offer package yet.',
    latestFollowUpNote: 'No direct offer follow-up has been logged yet.',
    decisionStage: 'Monitoring Offer',
    decisionStageReason: 'The recruit is still early in the offer review process.',
    decisionStageUpdatedWeek: null,
    decisionStageHistory: [],
    projectedDecisionWindow: 'Several Weeks Away',
    finalDecisionReadinessScore: 22,
    decisionResponse: 'No Clear Response',
    decisionResponseReason: 'The recruit has not shown a clear pre-decision response yet.',
    decisionResponseUpdatedWeek: null,
    decisionResponseHistory: [],
    recommendedClosingAction: 'Maintain Contact',
    closeReadinessLabel: 'Needs Work',
  };
}

export function sendPreparedOffer(careerSave: CareerSave, offerId: string): RecruitingOfferActionResult {
  const offer = getOfferById(careerSave, offerId);
  if (!offer) {
    return { ok: false, message: 'The selected offer could not be found.' };
  }
  const recruit = getRecruitById(careerSave, offer.recruitId);
  const contactState = getRecruitingContactState(careerSave, offer.recruitId);
  if (!recruit || !contactState) {
    return { ok: false, message: 'This recruit no longer has valid recruiting context for sending an offer.' };
  }
  if (offer.status !== 'Prepared') {
    return { ok: false, message: 'Only prepared offers can be sent.' };
  }

  const reviewState = buildInitialOfferReviewState(careerSave, offer);
  const recruitName = getOfferContext(careerSave, offer.recruitId)?.recruitName || 'This recruit';
  const nextOffer: RecruitingOffer = {
    ...offer,
    status: 'Sent',
    sentSeason: careerSave.state.season,
    sentWeek: careerSave.state.week,
    updatedAt: new Date().toISOString(),
    notes: [buildOfferNote('Sent', recruitName), ...offer.notes].slice(0, 10),
    reviewState,
  };

  const recruitingState = getRecruitingState(careerSave);
  if (!recruitingState) {
    return { ok: false, message: 'Recruiting state is unavailable.' };
  }

  const contactNote = 'A non-binding offer package was sent and is now under review.';
  const context = getOfferContext(careerSave, offer.recruitId);
  const updatedContactState = context
    ? {
        ...contactState,
        lastContactWeek: careerSave.state.week,
        contactAttempts: contactState.contactAttempts + 1,
        updatedAt: new Date().toISOString(),
        contactHistory: [
          buildContactHistoryEntry(careerSave, offer.recruitId, 'followUp', contactNote, 0, 0),
          ...contactState.contactHistory,
        ].slice(0, 20),
        notes: [contactNote, ...contactState.notes].slice(0, 10),
        status: getRecruitingContactStatus(
          {
            ...contactState,
            lastContactWeek: careerSave.state.week,
            contactAttempts: contactState.contactAttempts + 1,
          },
          {
            recruitId: context.recruitId,
            currentWeek: careerSave.state.week,
            interestScore: context.interestScore,
            fitScore: context.fitScore,
            confidence: context.confidence,
            needMatchCount: context.teamNeedMatches.length,
            boardPriority: context.boardPriority,
            readinessLabel: context.offerReadinessLabel,
            environment: context.environment,
          },
        ),
      }
    : contactState;

  const nextCareerSave = updateCareerSaveRecruitingState(careerSave, {
    ...recruitingState,
    activeRecruiting: {
      ...(recruitingState.activeRecruiting || {}),
      [offer.recruitId]: updatedContactState,
    },
    offers: {
      ...(recruitingState.offers || {}),
      [offer.offerId]: nextOffer,
    },
  });

  return {
    ok: true,
    message: 'Non-binding offer sent. The recruit is now reviewing the package.',
    nextCareerSave,
  };
}

export function withdrawOffer(careerSave: CareerSave, offerId: string): RecruitingOfferActionResult {
  const offer = getOfferById(careerSave, offerId);
  if (!offer) {
    return { ok: false, message: 'The selected offer could not be found.' };
  }
  if (offer.status === 'Withdrawn') {
    return { ok: true, message: 'Offer is already withdrawn.', nextCareerSave: careerSave };
  }
  const recruitName = getOfferContext(careerSave, offer.recruitId)?.recruitName || 'This recruit';
  const nextOffer: RecruitingOffer = {
    ...offer,
    status: 'Withdrawn',
    updatedAt: new Date().toISOString(),
    notes: [buildOfferNote('Withdrawn', recruitName), ...offer.notes].slice(0, 10),
  };
  return {
    ok: true,
    message: 'Offer withdrawn. No commitment or roster change was created.',
    nextCareerSave: upsertOffer(careerSave, nextOffer),
  };
}

function createReviewHistoryEntry(
  careerSave: CareerSave,
  offer: RecruitingOffer,
  reviewLabel: RecruitingOfferReviewLabel,
  note: string,
  offerInterestDelta: number,
  decisionMomentumDelta: number,
): RecruitingOfferReviewEntry {
  const createdAt = new Date().toISOString();
  return {
    id: `offer_review_${careerSave.state.season}_${careerSave.state.week}_${offer.recruitId}_${createdAt}`,
    season: careerSave.state.season,
    week: careerSave.state.week,
    createdAt,
    reviewLabel,
    note,
    offerInterestDelta,
    decisionMomentumDelta,
  };
}

export function createOfferFollowUpHistoryEntry(
  careerSave: CareerSave,
  offer: RecruitingOffer,
  followUpType: RecruitingOfferFollowUpType,
  note: string,
  offerInterestDelta: number,
  decisionMomentumDelta: number,
  softResponseLabel: RecruitingOfferSoftResponseLabel,
): RecruitingOfferFollowUpEntry {
  const createdAt = new Date().toISOString();
  return {
    id: `offer_follow_up_${careerSave.state.season}_${careerSave.state.week}_${offer.offerId}_${createdAt}`,
    season: careerSave.state.season,
    week: careerSave.state.week,
    createdAt,
    followUpType,
    note,
    offerInterestDelta,
    decisionMomentumDelta,
    softResponseLabel,
  };
}

function getWeeklyReviewLabel(
  offerInterest: number,
  decisionMomentum: number,
  contactStateLastWeek: number | null,
  currentWeek: number,
): RecruitingOfferReviewLabel {
  if (offerInterest >= 78 && decisionMomentum >= 52) {
    return 'Very Interested';
  }
  if (offerInterest >= 64 && decisionMomentum >= 40) {
    return 'Positive Reaction';
  }
  if (contactStateLastWeek !== currentWeek && decisionMomentum < 26) {
    return 'Needs Follow Up';
  }
  if (offerInterest <= 34) {
    return 'Not Convinced';
  }
  if (decisionMomentum <= 18) {
    return 'Cooling Off';
  }
  return 'Under Review';
}

function buildWeeklyReviewNote(reviewLabel: RecruitingOfferReviewLabel, offer: RecruitingOffer): string {
  if (reviewLabel === 'Very Interested') {
    return 'Recruit remains very interested, but no commitment is possible in this pass.';
  }
  if (reviewLabel === 'Positive Reaction') {
    return 'Recruit reacted positively to the offer package.';
  }
  if (reviewLabel === 'Needs Follow Up') {
    return 'Recruit wants more follow-up before making a decision.';
  }
  if (reviewLabel === 'Cooling Off') {
    return 'Offer is under review, but interest is not moving much right now.';
  }
  if (reviewLabel === 'Not Convinced') {
    return 'Recruit is not convinced yet and may need a stronger relationship or a better fit story.';
  }
  return offer.playingTimePitch === 'Potential Starter Minutes'
    ? 'Playing time pitch appears to match his expectations, but more follow-up is still needed.'
    : 'Offer remains under review and no decision is expected yet.';
}

export function applyWeeklyOfferReviewUpdates(careerSave: CareerSave): CareerSave {
  const recruitingState = getRecruitingState(careerSave);
  const offers = getRecruitingOffers(careerSave).filter((offer) => offer.status === 'Sent' || offer.status === 'Under Review' || offer.status === 'Needs Follow Up');
  if (!recruitingState || !offers.length) {
    return careerSave;
  }

  let changed = false;
  const nextOffers = { ...(recruitingState.offers || {}) };

  for (const offer of offers) {
    const reviewState = offer.reviewState;
    if (!reviewState || reviewState.lastReviewedWeek === careerSave.state.week) {
      continue;
    }
    const context = getOfferContext(careerSave, offer.recruitId);
    const contact = getRecruitingContactState(careerSave, offer.recruitId);
    if (!context || !contact) {
      continue;
    }
    const weighting = getOfferInputWeight(
      {
        packageType: offer.packageType,
        priority: offer.priority,
        rolePromise: offer.rolePromise,
        developmentPitch: offer.developmentPitch,
        playingTimePitch: offer.playingTimePitch,
      },
      context,
    );
    const offerInterestDelta = clampNumber(
      Math.round((context.relationshipScore - 45) / 18)
        + Math.round((context.interestMomentum - 28) / 20)
        + Math.round((context.fitScore - 60) / 25)
        - weighting.riskScore
        + stableInt(`${careerSave.id}:${careerSave.state.week}:${offer.offerId}:offer_interest`, -2, 3),
      -3,
      4,
    );
    const decisionMomentumDelta = clampNumber(
      Math.round((context.interestMomentum - 26) / 18)
        + (contact.lastContactWeek === careerSave.state.week ? 1 : -1)
        + stableInt(`${careerSave.id}:${careerSave.state.week}:${offer.offerId}:offer_momentum`, -1, 2),
      -2,
      3,
    );
    const offerInterest = clampNumber(reviewState.offerInterest + offerInterestDelta, 10, 90);
    const decisionMomentum = clampNumber(reviewState.decisionMomentum + decisionMomentumDelta, 4, 80);
    const reviewLabel = getWeeklyReviewLabel(offerInterest, decisionMomentum, contact.lastContactWeek, careerSave.state.week);
    const note = buildWeeklyReviewNote(reviewLabel, offer);
    const nextReviewState: RecruitingOfferReviewState = {
      reviewScore: clampNumber(Math.round((offerInterest * 0.7) + (decisionMomentum * 0.3)), 10, 92),
      reviewLabel,
      offerInterest,
      decisionMomentum,
      lastReviewedWeek: careerSave.state.week,
      reviewHistory: [
        createReviewHistoryEntry(careerSave, offer, reviewLabel, note, offerInterestDelta, decisionMomentumDelta),
        ...(reviewState.reviewHistory || []),
      ].slice(0, 16),
      latestNote: note,
      lastFollowUpWeek: reviewState.lastFollowUpWeek ?? null,
      followUpHistory: reviewState.followUpHistory || [],
      softResponseLabel: reviewState.softResponseLabel || 'Waiting',
      softResponseReason: reviewState.softResponseReason || 'The offer is still waiting on a clearer response.',
      latestFollowUpNote: reviewState.latestFollowUpNote || 'No direct offer follow-up has been logged yet.',
      decisionStage: reviewState.decisionStage || 'Monitoring Offer',
      decisionStageReason: reviewState.decisionStageReason || 'The recruit is still reviewing the offer and no decision stage is established yet.',
      decisionStageUpdatedWeek: reviewState.decisionStageUpdatedWeek ?? null,
      decisionStageHistory: reviewState.decisionStageHistory || [],
      projectedDecisionWindow: reviewState.projectedDecisionWindow || 'Several Weeks Away',
      finalDecisionReadinessScore: reviewState.finalDecisionReadinessScore ?? 22,
      decisionResponse: reviewState.decisionResponse || 'No Clear Response',
      decisionResponseReason: reviewState.decisionResponseReason || 'The recruit has not shown a clear pre-decision response yet.',
      decisionResponseUpdatedWeek: reviewState.decisionResponseUpdatedWeek ?? null,
      decisionResponseHistory: reviewState.decisionResponseHistory || [],
      recommendedClosingAction: reviewState.recommendedClosingAction || 'Maintain Contact',
      closeReadinessLabel: reviewState.closeReadinessLabel || 'Needs Work',
    };
    nextOffers[offer.offerId] = {
      ...offer,
      status: reviewLabel === 'Needs Follow Up' ? 'Needs Follow Up' : 'Under Review',
      updatedAt: new Date().toISOString(),
      notes: [note, ...offer.notes].slice(0, 12),
      reviewState: nextReviewState,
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

export function buildRecruitingOfferCard(careerSave: CareerSave, offerId: string): RecruitingOfferCardViewModel | null {
  const offer = getOfferById(careerSave, offerId);
  const context = offer ? getOfferContext(careerSave, offer.recruitId) : null;
  const decisionStage = offer ? buildDecisionStageViewModel(careerSave, offer.offerId) : null;
  const decisionResponse = offer ? buildDecisionResponseViewModel(careerSave, offer.offerId) : null;
  if (!offer || !context) {
    return null;
  }
  return {
    offerId: offer.offerId,
    recruitId: offer.recruitId,
    recruitName: context.recruitName,
    positionLabel: context.positionLabel,
    archetypeLabel: context.archetypeLabel,
    packageType: offer.packageType,
    priority: offer.priority,
    status: offer.status,
    rolePromise: offer.rolePromise,
    developmentPitch: offer.developmentPitch,
    playingTimePitch: offer.playingTimePitch,
    projectedImpact: offer.projectedImpact,
    reviewLabel: offer.reviewState?.reviewLabel || null,
    offerInterest: offer.reviewState?.offerInterest ?? null,
    warning: getOfferWarnings(careerSave, offer.recruitId, {
      packageType: offer.packageType,
      priority: offer.priority,
      rolePromise: offer.rolePromise,
      developmentPitch: offer.developmentPitch,
      playingTimePitch: offer.playingTimePitch,
    })[0] || null,
    latestNote: offer.reviewState?.latestNote || offer.notes[0] || 'No offer notes yet.',
    canSend: offer.status === 'Prepared',
    canEdit: offer.status === 'Draft' || offer.status === 'Prepared',
    decisionStage: decisionStage?.decisionStage || null,
    projectedDecisionWindow: decisionStage?.projectedDecisionWindow || null,
    finalDecisionReadinessScore: decisionStage?.finalDecisionReadinessScore ?? null,
    decisionResponse: decisionResponse?.decisionResponse || null,
    closeReadinessLabel: decisionResponse?.closeReadinessLabel || null,
    recommendedClosingAction: decisionResponse?.recommendedClosingAction || null,
  };
}

export function getOfferReviewSummary(careerSave: CareerSave): RecruitingOffersSummary {
  const offers = getRecruitingOffers(careerSave);
  const decisionStageSummary = getDecisionStageSummary(careerSave);
  const decisionResponseSummary = getDecisionResponseSummary(careerSave);
  const latestReviewNotes = offers
    .filter((offer) => offer.reviewState?.latestNote)
    .map((offer) => offer.reviewState?.latestNote as string)
    .slice(0, 3);
  const latestFollowUpNotes = offers
    .filter((offer) => offer.reviewState?.latestFollowUpNote)
    .map((offer) => offer.reviewState?.latestFollowUpNote as string)
    .filter((note) => note !== 'No direct offer follow-up has been logged yet.')
    .slice(0, 3);
  return {
    draftCount: offers.filter((offer) => offer.status === 'Draft').length,
    preparedCount: offers.filter((offer) => offer.status === 'Prepared').length,
    sentCount: offers.filter((offer) => offer.status === 'Sent').length,
    underReviewCount: offers.filter((offer) => offer.status === 'Under Review').length,
    needsFollowUpCount: offers.filter((offer) => offer.status === 'Needs Follow Up').length,
    withdrawnCount: offers.filter((offer) => offer.status === 'Withdrawn').length,
    latestReviewNotes,
    followedUpThisWeekCount: offers.filter((offer) => offer.reviewState?.lastFollowUpWeek === careerSave.state.week).length,
    positiveResponsesCount: offers.filter((offer) => offer.reviewState?.softResponseLabel === 'Positive Response' || offer.reviewState?.softResponseLabel === 'Very Interested').length,
    coolingOffCount: offers.filter((offer) => offer.reviewState?.softResponseLabel === 'Cooling Off').length,
    latestFollowUpNotes,
    offersNearDecisionCount: decisionStageSummary.offersNearDecisionCount,
    stalledDecisionOffersCount: decisionStageSummary.stalledDecisionOffersCount,
    leaningPositiveCount: decisionStageSummary.leaningPositiveCount,
    leaningNegativeCount: decisionStageSummary.leaningNegativeCount,
    decisionSoonCount: decisionStageSummary.decisionSoonCount,
    latestDecisionNotes: decisionStageSummary.latestDecisionNotes,
    veryCloseOffersCount: decisionResponseSummary.veryCloseOffersCount,
    offersNeedingReassuranceCount: decisionResponseSummary.offersNeedingReassuranceCount,
    strongPositiveSignalsCount: decisionResponseSummary.strongPositiveSignalsCount,
    losingMomentumCount: decisionResponseSummary.losingMomentumCount,
    latestDecisionResponseNotes: decisionResponseSummary.latestDecisionResponseNotes,
  };
}

export function buildRecruitingOffersDashboard(careerSave: CareerSave): RecruitingOffersDashboardViewModel | null {
  const selectedTeam = careerSave.state.teams.find((team) => team.id === careerSave.selectedTeamId);
  if (!selectedTeam) {
    return null;
  }
  return {
    teamName: selectedTeam.name,
    season: careerSave.state.season,
    week: careerSave.state.week,
    summary: getOfferReviewSummary(careerSave),
    offers: getRecruitingOffers(careerSave)
      .map((offer) => buildRecruitingOfferCard(careerSave, offer.offerId))
      .filter((offer): offer is RecruitingOfferCardViewModel => Boolean(offer)),
  };
}

export function buildOfferDraftViewModel(
  careerSave: CareerSave,
  recruitId: string,
  draftInput?: RecruitingOfferDraftInput,
): RecruitingOfferDraftViewModel | null {
  const profile = buildRecruitProfileViewModel(careerSave, recruitId);
  const contact = buildRecruitingContactViewModel(careerSave, recruitId);
  const readiness = buildOfferReadinessViewModel(careerSave, recruitId);
  const offer = getOfferForRecruit(careerSave, recruitId);
  if (!profile || !contact || !readiness) {
    return null;
  }
  const input = draftInput || (offer
    ? {
        packageType: offer.packageType,
        priority: offer.priority,
        rolePromise: offer.rolePromise,
        developmentPitch: offer.developmentPitch,
        playingTimePitch: offer.playingTimePitch,
      }
    : createDefaultOfferInput(careerSave, recruitId));

  return {
    recruitId,
    recruitName: profile.name,
    positionLabel: profile.positionLabel,
    archetypeLabel: profile.archetypeLabel,
    estimatedOverallRange: profile.estimatedOverallRange,
    estimatedPotentialRange: profile.estimatedPotentialRange,
    scoutingConfidence: profile.confidence,
    relationshipScore: contact.relationshipScore,
    interestMomentum: contact.interestMomentum,
    offerReadinessLabel: readiness.label,
    teamFitLabel: profile.fitLabel,
    teamNeedMatches: profile.teamNeedMatches,
    currentOffer: offer,
    projectedImpact: buildOfferImpact(careerSave, recruitId, input),
    warnings: getOfferWarnings(careerSave, recruitId, input),
  };
}

export function getDefaultOfferDraftInput(careerSave: CareerSave, recruitId: string): RecruitingOfferDraftInput {
  const existing = getOfferForRecruit(careerSave, recruitId);
  if (existing) {
    return {
      packageType: existing.packageType,
      priority: existing.priority,
      rolePromise: existing.rolePromise,
      developmentPitch: existing.developmentPitch,
      playingTimePitch: existing.playingTimePitch,
    };
  }
  return createDefaultOfferInput(careerSave, recruitId);
}
