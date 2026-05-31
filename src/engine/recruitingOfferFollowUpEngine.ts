import type { CareerSave } from '../models/CareerSave';
import type {
  RecruitingContactState,
  RecruitingOffer,
  RecruitingOfferFollowUpEntry,
  RecruitingOfferFollowUpType,
  RecruitingOfferReviewEntry,
  RecruitingOfferSoftResponseLabel,
  RecruitingOfferStatus,
} from '../models/Recruiting';
import { updateCareerSaveRecruitingState } from '../state/careerStore';
import { clampNumber } from '../utils/math';
import { stableInt } from '../utils/random';
import { buildRecruitingContactViewModel, buildContactHistoryEntry, getRecruitingContactState } from './recruitingContactEngine';
import {
  createOfferFollowUpHistoryEntry,
  getRecruitingOfferById,
  getRecruitingOffers,
} from './recruitingOfferEngine';
import { buildRecruitProfileViewModel, getRecruitingEnvironmentLabel } from './recruitingHubEngine';

export interface OfferFollowUpOption {
  type: RecruitingOfferFollowUpType;
  disabled: boolean;
  reason: string | null;
}

export interface OfferFollowUpImpact {
  followUpType: RecruitingOfferFollowUpType;
  relationshipDelta: number;
  offerInterestDelta: number;
  decisionMomentumDelta: number;
  softResponseLabel: RecruitingOfferSoftResponseLabel;
  softResponseReason: string;
  note: string;
}

export interface OfferFollowUpViewModel {
  offerId: string;
  status: RecruitingOfferStatus;
  canFollowUpThisWeek: boolean;
  followUpWarning: string | null;
  softResponseLabel: RecruitingOfferSoftResponseLabel;
  softResponseReason: string;
  latestFollowUpNote: string;
  latestReviewNote: string;
  lastFollowUpWeek: number | null;
  options: OfferFollowUpOption[];
  suggestedFollowUpAction: RecruitingOfferFollowUpType | null;
}

function getRecruitingState(careerSave: CareerSave) {
  return careerSave.state.recruitingState;
}

function getOffer(careerSave: CareerSave, offerId: string): RecruitingOffer | null {
  return getRecruitingOfferById(careerSave, offerId);
}

function isFollowUpEligibleStatus(status: RecruitingOfferStatus): boolean {
  return status === 'Sent' || status === 'Under Review' || status === 'Needs Follow Up';
}

export function canFollowUpOfferThisWeek(careerSave: CareerSave, offerId: string): { canFollowUp: boolean; warning: string | null } {
  const offer = getOffer(careerSave, offerId);
  if (!offer || !offer.reviewState) {
    return {
      canFollowUp: false,
      warning: 'This offer does not have an active review state yet.',
    };
  }
  if (!isFollowUpEligibleStatus(offer.status)) {
    return {
      canFollowUp: false,
      warning: 'Only sent or under-review offers can receive follow-up actions.',
    };
  }
  if (offer.reviewState.lastFollowUpWeek === careerSave.state.week) {
    return {
      canFollowUp: false,
      warning: 'You already followed up on this offer this week. Advance the week to follow up again.',
    };
  }
  return { canFollowUp: true, warning: null };
}

function getEnvironmentBonus(environment: ReturnType<typeof getRecruitingEnvironmentLabel>): number {
  if (environment === 'Excellent') return 2;
  if (environment === 'Good') return 1;
  return 0;
}

function getRolePromiseAggression(offer: RecruitingOffer): number {
  if (offer.rolePromise === 'Immediate Contributor') return 3;
  if (offer.rolePromise === 'Future Starter Path') return 2;
  if (offer.rolePromise === 'Rotation Opportunity') return 1;
  return 0;
}

function getPlayingTimeAggression(offer: RecruitingOffer): number {
  if (offer.playingTimePitch === 'Potential Starter Minutes') return 3;
  if (offer.playingTimePitch === 'Early Bench Minutes') return 2;
  if (offer.playingTimePitch === 'Compete for Rotation') return 1;
  return 0;
}

export function buildOfferSoftResponse(careerSave: CareerSave, offerId: string): { label: RecruitingOfferSoftResponseLabel; reason: string } | null {
  const offer = getOffer(careerSave, offerId);
  const profile = offer ? buildRecruitProfileViewModel(careerSave, offer.recruitId) : null;
  const contact = offer ? buildRecruitingContactViewModel(careerSave, offer.recruitId) : null;
  const reviewState = offer?.reviewState;
  if (!offer || !profile || !contact || !reviewState) {
    return null;
  }

  const offerInterest = reviewState.offerInterest;
  const decisionMomentum = reviewState.decisionMomentum;
  const roleAggression = getRolePromiseAggression(offer);
  const playingTimeAggression = getPlayingTimeAggression(offer);

  if (offerInterest >= 78 && decisionMomentum >= 48) {
    return {
      label: 'Very Interested',
      reason: 'The recruit is showing strong interest, but commitments are still disabled in this pass.',
    };
  }
  if (offer.status === 'Needs Follow Up' || decisionMomentum < 24) {
    return {
      label: 'Wants More Contact',
      reason: 'The recruit appears to want another touch point before the offer gains more traction.',
    };
  }
  if (offer.packageType === 'Development Focus' && offerInterest >= 56 && offer.developmentPitch !== 'Standard Development') {
    return {
      label: 'Likes Development Plan',
      reason: 'The development angle seems to be helping keep this recruit engaged.',
    };
  }
  if (roleAggression >= 3 && profile.fitScore < 72) {
    return {
      label: 'Concerned About Role',
      reason: 'The promised role may feel too ambitious relative to current fit or trust.',
    };
  }
  if (playingTimeAggression >= 3 && !profile.teamNeedMatches.length) {
    return {
      label: 'Concerned About Playing Time',
      reason: 'The playing-time pitch may not fully line up with the current roster picture.',
    };
  }
  if (profile.fitScore < 58) {
    return {
      label: 'Unsure Fit',
      reason: 'The recruit still looks uncertain about how cleanly he fits the team.',
    };
  }
  if (reviewState.reviewLabel === 'Cooling Off' || offerInterest <= 34) {
    return {
      label: 'Cooling Off',
      reason: 'Momentum is cooling and the offer may need a more thoughtful follow-up path.',
    };
  }
  if (reviewState.reviewLabel === 'Positive Reaction' || offerInterest >= 60) {
    return {
      label: 'Positive Response',
      reason: 'The recruit is reacting positively, though no decision or commitment can happen yet.',
    };
  }
  if (offer.status === 'Sent' && !reviewState.followUpHistory.length) {
    return {
      label: 'No Response Yet',
      reason: 'The offer has been sent, but no meaningful response has surfaced yet.',
    };
  }
  return {
    label: 'Waiting',
    reason: 'The recruit is still reviewing the situation and no strong signal has emerged yet.',
  };
}

function getSuggestedActionFromSoftResponse(label: RecruitingOfferSoftResponseLabel): RecruitingOfferFollowUpType | null {
  if (label === 'Wants More Contact') return 'Check In';
  if (label === 'Concerned About Role') return 'Reinforce Role Promise';
  if (label === 'Concerned About Playing Time') return 'Discuss Playing Time';
  if (label === 'Likes Development Plan') return 'Emphasize Development Plan';
  if (label === 'Unsure Fit') return 'Reassure Team Fit';
  if (label === 'Cooling Off') return 'Cool Down / Give Space';
  if (label === 'No Response Yet' || label === 'Waiting') return 'Ask for Feedback';
  return null;
}

export function getFollowUpOptions(careerSave: CareerSave, offerId: string): OfferFollowUpOption[] {
  const gate = canFollowUpOfferThisWeek(careerSave, offerId);
  const types: RecruitingOfferFollowUpType[] = [
    'Check In',
    'Reinforce Role Promise',
    'Emphasize Development Plan',
    'Discuss Playing Time',
    'Reassure Team Fit',
    'Ask for Feedback',
    'Cool Down / Give Space',
  ];
  return types.map((type) => ({
    type,
    disabled: !gate.canFollowUp,
    reason: gate.warning,
  }));
}

export function calculateFollowUpImpact(
  careerSave: CareerSave,
  offer: RecruitingOffer,
  followUpType: RecruitingOfferFollowUpType,
): OfferFollowUpImpact {
  const profile = buildRecruitProfileViewModel(careerSave, offer.recruitId);
  const contact = buildRecruitingContactViewModel(careerSave, offer.recruitId);
  const reviewState = offer.reviewState;
  if (!profile || !contact || !reviewState) {
    return {
      followUpType,
      relationshipDelta: 0,
      offerInterestDelta: 0,
      decisionMomentumDelta: 0,
      softResponseLabel: 'Waiting',
      softResponseReason: 'This offer still needs more context before follow-up can move it.',
      note: 'Follow-up did not have a meaningful effect.',
    };
  }

  const envBonus = getEnvironmentBonus(getRecruitingEnvironmentLabel(careerSave));
  const fitBonus = profile.fitScore >= 72 ? 1 : profile.fitScore < 58 ? -1 : 0;
  const needBonus = profile.teamNeedMatches.length ? 1 : 0;
  const roleAggression = getRolePromiseAggression(offer);
  const playingTimeAggression = getPlayingTimeAggression(offer);
  const randomNudge = stableInt(`${careerSave.id}:${careerSave.state.week}:${offer.offerId}:${followUpType}`, -1, 2);

  let relationshipDelta = 0;
  let offerInterestDelta = 0;
  let decisionMomentumDelta = 0;

  if (followUpType === 'Check In') {
    relationshipDelta = 1 + envBonus;
    offerInterestDelta = 1 + fitBonus + randomNudge;
    decisionMomentumDelta = 1 + needBonus;
  } else if (followUpType === 'Reinforce Role Promise') {
    relationshipDelta = roleAggression >= 3 ? 0 : 1;
    offerInterestDelta = roleAggression >= 3 ? -1 : 2 + fitBonus;
    decisionMomentumDelta = roleAggression >= 3 ? 0 : 2;
  } else if (followUpType === 'Emphasize Development Plan') {
    relationshipDelta = 1 + envBonus;
    offerInterestDelta = offer.developmentPitch === 'Standard Development' ? 1 : 2 + envBonus;
    decisionMomentumDelta = profile.confidence >= 65 ? 2 : 1;
  } else if (followUpType === 'Discuss Playing Time') {
    relationshipDelta = 1;
    offerInterestDelta = playingTimeAggression >= 3 && !profile.teamNeedMatches.length ? -1 : 2 + needBonus;
    decisionMomentumDelta = playingTimeAggression >= 3 && !profile.teamNeedMatches.length ? 0 : 2;
  } else if (followUpType === 'Reassure Team Fit') {
    relationshipDelta = 1;
    offerInterestDelta = 1 + fitBonus + needBonus;
    decisionMomentumDelta = 2;
  } else if (followUpType === 'Ask for Feedback') {
    relationshipDelta = 1;
    offerInterestDelta = 1;
    decisionMomentumDelta = 1 + envBonus;
  } else {
    relationshipDelta = 0;
    offerInterestDelta = 0;
    decisionMomentumDelta = reviewState.decisionMomentum < 24 ? 1 : 0;
  }

  relationshipDelta = clampNumber(relationshipDelta, -1, 4);
  offerInterestDelta = clampNumber(offerInterestDelta, -2, 4);
  decisionMomentumDelta = clampNumber(decisionMomentumDelta, -1, 4);

  const projectedOfferInterest = clampNumber(reviewState.offerInterest + offerInterestDelta, 0, 100);
  const projectedDecisionMomentum = clampNumber(reviewState.decisionMomentum + decisionMomentumDelta, 0, 100);
  const softResponse = buildOfferSoftResponseForValues(
    offer,
    profile.fitScore,
    profile.teamNeedMatches.length,
    projectedOfferInterest,
    projectedDecisionMomentum,
    followUpType,
  );

  return {
    followUpType,
    relationshipDelta,
    offerInterestDelta,
    decisionMomentumDelta,
    softResponseLabel: softResponse.label,
    softResponseReason: softResponse.reason,
    note: buildFollowUpNote(followUpType, softResponse.label),
  };
}

function buildOfferSoftResponseForValues(
  offer: RecruitingOffer,
  fitScore: number,
  teamNeedMatchCount: number,
  offerInterest: number,
  decisionMomentum: number,
  followUpType: RecruitingOfferFollowUpType | null,
): { label: RecruitingOfferSoftResponseLabel; reason: string } {
  if (offerInterest >= 80 && decisionMomentum >= 50) {
    return {
      label: 'Very Interested',
      reason: 'The recruit is responding very well to the current offer path, but commitments remain disabled.',
    };
  }
  if (followUpType === 'Emphasize Development Plan' && offerInterest >= 58 && offer.developmentPitch !== 'Standard Development') {
    return {
      label: 'Likes Development Plan',
      reason: 'The development message appears to be landing well with this recruit.',
    };
  }
  if (followUpType === 'Reinforce Role Promise' && getRolePromiseAggression(offer) >= 3 && fitScore < 72) {
    return {
      label: 'Concerned About Role',
      reason: 'The recruit still looks wary about the promised role path.',
    };
  }
  if (followUpType === 'Discuss Playing Time' && getPlayingTimeAggression(offer) >= 3 && !teamNeedMatchCount) {
    return {
      label: 'Concerned About Playing Time',
      reason: 'The recruit may still question whether the playing-time pitch is realistic.',
    };
  }
  if (fitScore < 58) {
    return {
      label: 'Unsure Fit',
      reason: 'The fit question is still a meaningful part of this conversation.',
    };
  }
  if (decisionMomentum < 22 || offerInterest < 36) {
    return {
      label: 'Cooling Off',
      reason: 'Momentum is still cooling and this offer may need a slower touch.',
    };
  }
  if (offerInterest >= 60 && decisionMomentum >= 34) {
    return {
      label: 'Positive Response',
      reason: 'The latest contact seems to have moved the recruit in a positive direction.',
    };
  }
  if (followUpType === 'Ask for Feedback' || decisionMomentum < 28) {
    return {
      label: 'Wants More Contact',
      reason: 'The recruit appears to want more conversation before moving further.',
    };
  }
  return {
    label: 'Waiting',
    reason: 'The recruit is still weighing the offer and has not given a strong signal yet.',
  };
}

function buildFollowUpNote(
  followUpType: RecruitingOfferFollowUpType,
  softResponseLabel: RecruitingOfferSoftResponseLabel,
): string {
  if (softResponseLabel === 'Very Interested') {
    return `The ${followUpType.toLowerCase()} follow-up strengthened the recruit's interest.`;
  }
  if (softResponseLabel === 'Positive Response') {
    return `The ${followUpType.toLowerCase()} follow-up generated a positive response.`;
  }
  if (softResponseLabel === 'Wants More Contact') {
    return `The recruit wants more contact after the ${followUpType.toLowerCase()} follow-up.`;
  }
  if (softResponseLabel === 'Concerned About Role') {
    return 'The recruit still has role concerns after this follow-up.';
  }
  if (softResponseLabel === 'Concerned About Playing Time') {
    return 'The recruit still questions the playing-time path after this follow-up.';
  }
  if (softResponseLabel === 'Likes Development Plan') {
    return 'The development message seems to be helping keep the recruit engaged.';
  }
  if (softResponseLabel === 'Cooling Off') {
    return 'The recruit remains cool on the offer and may need a slower approach.';
  }
  if (softResponseLabel === 'Unsure Fit') {
    return 'The recruit is still uncertain about team fit after this follow-up.';
  }
  return 'The recruit is still processing the offer and has not shown a strong new signal yet.';
}

function updateContactStateFromOfferFollowUp(
  careerSave: CareerSave,
  contactState: RecruitingContactState,
  offer: RecruitingOffer,
  impact: OfferFollowUpImpact,
): RecruitingContactState {
  const note = `${impact.note} Non-binding offer follow-up logged.`;
  return {
    ...contactState,
    relationshipScore: clampNumber(contactState.relationshipScore + impact.relationshipDelta, 0, 100),
    interestMomentum: clampNumber(contactState.interestMomentum + Math.max(0, impact.decisionMomentumDelta), 0, 100),
    lastContactWeek: careerSave.state.week,
    contactAttempts: contactState.contactAttempts + 1,
    updatedAt: new Date().toISOString(),
    contactHistory: [
      buildContactHistoryEntry(careerSave, offer.recruitId, 'followUp', note, impact.relationshipDelta, Math.max(0, impact.decisionMomentumDelta)),
      ...contactState.contactHistory,
    ].slice(0, 20),
    notes: [note, ...contactState.notes].slice(0, 10),
  };
}

export function buildOfferFollowUpHistoryEntry(
  careerSave: CareerSave,
  offer: RecruitingOffer,
  followUpType: RecruitingOfferFollowUpType,
): RecruitingOfferFollowUpEntry {
  const impact = calculateFollowUpImpact(careerSave, offer, followUpType);
  return createOfferFollowUpHistoryEntry(
    careerSave,
    offer,
    followUpType,
    impact.note,
    impact.offerInterestDelta,
    impact.decisionMomentumDelta,
    impact.softResponseLabel,
  );
}

export function updateOfferReviewFromFollowUp(
  careerSave: CareerSave,
  offer: RecruitingOffer,
  followUpImpact: OfferFollowUpImpact,
): RecruitingOffer {
  const reviewState = offer.reviewState;
  if (!reviewState) {
    return offer;
  }
  const offerInterest = clampNumber(reviewState.offerInterest + followUpImpact.offerInterestDelta, 0, 100);
  const decisionMomentum = clampNumber(reviewState.decisionMomentum + followUpImpact.decisionMomentumDelta, 0, 100);
  const nextReviewLabel = followUpImpact.softResponseLabel === 'Wants More Contact'
    ? 'Needs Follow Up'
    : followUpImpact.softResponseLabel === 'Positive Response' || followUpImpact.softResponseLabel === 'Very Interested'
      ? 'Positive Reaction'
      : followUpImpact.softResponseLabel === 'Cooling Off'
        ? 'Cooling Off'
        : 'Under Review';
  const followUpHistoryEntry = createOfferFollowUpHistoryEntry(
    careerSave,
    offer,
    followUpImpact.followUpType,
    followUpImpact.note,
    followUpImpact.offerInterestDelta,
    followUpImpact.decisionMomentumDelta,
    followUpImpact.softResponseLabel,
  );
  const reviewHistoryEntry: RecruitingOfferReviewEntry = {
    id: `offer_review_manual_${careerSave.state.season}_${careerSave.state.week}_${offer.offerId}`,
    season: careerSave.state.season,
    week: careerSave.state.week,
    createdAt: new Date().toISOString(),
    reviewLabel: nextReviewLabel,
    note: followUpImpact.note,
    offerInterestDelta: followUpImpact.offerInterestDelta,
    decisionMomentumDelta: followUpImpact.decisionMomentumDelta,
  };
  return {
    ...offer,
    status: nextReviewLabel === 'Needs Follow Up' ? 'Needs Follow Up' : 'Under Review',
    updatedAt: new Date().toISOString(),
    notes: [followUpImpact.note, ...offer.notes].slice(0, 12),
    reviewState: {
      ...reviewState,
      reviewScore: clampNumber(Math.round((offerInterest * 0.7) + (decisionMomentum * 0.3)), 10, 95),
      reviewLabel: nextReviewLabel,
      offerInterest,
      decisionMomentum,
      lastReviewedWeek: careerSave.state.week,
      reviewHistory: [
        reviewHistoryEntry,
        ...reviewState.reviewHistory,
      ].slice(0, 16),
      latestNote: followUpImpact.note,
      lastFollowUpWeek: careerSave.state.week,
      followUpHistory: [followUpHistoryEntry, ...(reviewState.followUpHistory || [])].slice(0, 16),
      softResponseLabel: followUpImpact.softResponseLabel,
      softResponseReason: followUpImpact.softResponseReason,
      latestFollowUpNote: followUpImpact.note,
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
    },
  };
}

export function followUpOffer(
  careerSave: CareerSave,
  offerId: string,
  followUpType: RecruitingOfferFollowUpType,
): { ok: boolean; message: string; nextCareerSave?: CareerSave } {
  const offer = getOffer(careerSave, offerId);
  const gate = canFollowUpOfferThisWeek(careerSave, offerId);
  const recruitingState = getRecruitingState(careerSave);
  const contactState = offer ? getRecruitingContactState(careerSave, offer.recruitId) : null;
  if (!offer || !recruitingState || !contactState || !offer.reviewState) {
    return {
      ok: false,
      message: 'The selected offer could not be found for follow-up.',
    };
  }
  if (!gate.canFollowUp) {
    return {
      ok: false,
      message: gate.warning || 'This offer cannot be followed up right now.',
    };
  }

  const impact = calculateFollowUpImpact(careerSave, offer, followUpType);
  const nextOffer = updateOfferReviewFromFollowUp(careerSave, offer, impact);
  const nextContact = updateContactStateFromOfferFollowUp(careerSave, contactState, offer, impact);

  const nextCareerSave = updateCareerSaveRecruitingState(careerSave, {
    ...recruitingState,
    activeRecruiting: {
      ...(recruitingState.activeRecruiting || {}),
      [offer.recruitId]: nextContact,
    },
    offers: {
      ...(recruitingState.offers || {}),
      [offer.offerId]: nextOffer,
    },
  });

  return {
    ok: true,
    message: impact.note,
    nextCareerSave,
  };
}

export function buildFollowUpViewModel(careerSave: CareerSave, offerId: string): OfferFollowUpViewModel | null {
  const offer = getOffer(careerSave, offerId);
  const gate = canFollowUpOfferThisWeek(careerSave, offerId);
  const softResponse = buildOfferSoftResponse(careerSave, offerId);
  if (!offer || !offer.reviewState || !softResponse) {
    return null;
  }
  return {
    offerId: offer.offerId,
    status: offer.status,
    canFollowUpThisWeek: gate.canFollowUp,
    followUpWarning: gate.warning,
    softResponseLabel: offer.reviewState.softResponseLabel || softResponse.label,
    softResponseReason: offer.reviewState.softResponseReason || softResponse.reason,
    latestFollowUpNote: offer.reviewState.latestFollowUpNote || 'No direct offer follow-up has been logged yet.',
    latestReviewNote: offer.reviewState.latestNote,
    lastFollowUpWeek: offer.reviewState.lastFollowUpWeek ?? null,
    options: getFollowUpOptions(careerSave, offerId),
    suggestedFollowUpAction: getSuggestedActionFromSoftResponse(offer.reviewState.softResponseLabel || softResponse.label),
  };
}

export function getLatestOfferFollowUpNotes(careerSave: CareerSave, limit = 3): string[] {
  return getRecruitingOffers(careerSave)
    .filter((offer) => offer.reviewState?.latestFollowUpNote)
    .map((offer) => offer.reviewState?.latestFollowUpNote as string)
    .filter((note) => note !== 'No direct offer follow-up has been logged yet.')
    .slice(0, limit);
}

export function applyWeeklyOfferSoftResponseUpdates(careerSave: CareerSave): CareerSave {
  const recruitingState = getRecruitingState(careerSave);
  const offers = getRecruitingOffers(careerSave).filter((offer) => offer.reviewState && isFollowUpEligibleStatus(offer.status));
  if (!recruitingState || !offers.length) {
    return careerSave;
  }

  let changed = false;
  const nextOffers = { ...(recruitingState.offers || {}) };

  for (const offer of offers) {
    const reviewState = offer.reviewState;
    if (!reviewState || reviewState.lastReviewedWeek !== careerSave.state.week) {
      continue;
    }
    const softResponse = buildOfferSoftResponse(careerSave, offer.offerId);
    if (!softResponse) {
      continue;
    }
    const passiveNote = reviewState.lastFollowUpWeek === careerSave.state.week
      ? reviewState.latestFollowUpNote
      : softResponse.label === 'Wants More Contact'
        ? 'Recruit still wants more contact before the offer meaningfully moves.'
        : softResponse.label === 'Cooling Off'
          ? 'Recruit is cooling off slightly and may need a calmer follow-up path.'
          : softResponse.label === 'No Response Yet'
            ? 'No clear response has surfaced yet from this offer package.'
            : softResponse.reason;
    nextOffers[offer.offerId] = {
      ...offer,
      reviewState: {
        ...reviewState,
        softResponseLabel: softResponse.label,
        softResponseReason: softResponse.reason,
        latestFollowUpNote: passiveNote,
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
