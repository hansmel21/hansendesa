import type { CareerSave } from '../models/CareerSave';
import type { RecruitingOffer } from '../models/Recruiting';
import { updateCareerSaveRecruitingState } from '../state/careerStore';
import { stableInt } from '../utils/random';
import { calculateCloseReadiness, getCloseReadinessLabel } from './recruitingDecisionResponseEngine';
import { getDecisionStageForOffer } from './recruitingDecisionStageEngine';

export interface CommitmentEvent {
  id: string;
  season: number;
  week: number;
  createdAt: string;
  offerId: string;
  recruitId: string;
  recruitName: string;
  outcome: 'committed' | 'rejected';
  reason: string;
}

function getOffersMap(careerSave: CareerSave): Record<string, RecruitingOffer> {
  return careerSave.state.recruitingState?.offers || {};
}

function isEligibleForDecision(offer: RecruitingOffer): boolean {
  return offer.status === 'Sent' || offer.status === 'Under Review' || offer.status === 'Needs Follow Up';
}

function getRecruitName(careerSave: CareerSave, recruitId: string): string {
  const recruit = careerSave.state.recruitingState?.recruitPool?.find((r) => r.recruitId === recruitId);
  if (!recruit) return recruitId;
  return `${recruit.firstName} ${recruit.lastName}`;
}

/**
 * Determines if a recruit commits, rejects, or waits this week.
 * Returns 'commit' | 'reject' | 'wait'.
 */
function evaluateDecision(
  careerSave: CareerSave,
  offer: RecruitingOffer,
): 'commit' | 'reject' | 'wait' {
  const closeReadiness = calculateCloseReadiness(careerSave, offer.offerId);
  const closeLabel = getCloseReadinessLabel(closeReadiness);
  const decisionStage = offer.reviewState?.decisionStage || getDecisionStageForOffer(careerSave, offer.offerId);
  const softResponse = offer.reviewState?.softResponseLabel || 'No Response Yet';
  const seed = `${careerSave.id}:${offer.offerId}:commit:week${careerSave.state.week}`;
  const roll = stableInt(seed, 0, 99);

  // Determine commit threshold based on readiness
  let commitThreshold: number;
  let rejectThreshold: number;

  if (closeLabel === 'Very Close' && decisionStage === 'Decision Soon') {
    commitThreshold = 42;   // ~58% chance to commit
    rejectThreshold = 8;    // ~8% chance to reject
  } else if (closeLabel === 'Very Close') {
    commitThreshold = 62;   // ~38% chance to commit
    rejectThreshold = 6;
  } else if (closeLabel === 'Close' && decisionStage === 'Decision Soon') {
    commitThreshold = 72;   // ~28% chance to commit
    rejectThreshold = 5;
  } else if (closeLabel === 'Close') {
    commitThreshold = 82;
    rejectThreshold = 3;
  } else if (decisionStage === 'Stalled' || softResponse === 'Cooling Off') {
    commitThreshold = 101;  // never commits
    rejectThreshold = 18;   // 18% chance to reject/withdraw interest
  } else {
    return 'wait'; // not close enough
  }

  if (roll <= rejectThreshold) return 'reject';
  if (roll <= commitThreshold) return 'commit';
  return 'wait';
}

function buildCommitReason(outcome: 'committed' | 'rejected', offer: RecruitingOffer, closeReadiness: number): string {
  const stage = offer.reviewState?.decisionStage || 'Considering Options';
  const softResponse = offer.reviewState?.softResponseLabel || 'No Response Yet';
  if (outcome === 'committed') {
    if (softResponse === 'Very Interested') return 'The recruit had shown very strong interest and decided to commit after careful consideration.';
    if (stage === 'Seriously Considering') return 'After weighing his options seriously, the recruit decided to accept the offer.';
    if (stage === 'Decision Soon') return 'The recruit had been close to a decision for some time and finally pulled the trigger.';
    return `The recruit (readiness ${closeReadiness}) accepted the offer and will join the organisation.`;
  } else {
    if (softResponse === 'Cooling Off') return 'The recruit had been cooling off for several weeks and ultimately decided to go a different direction.';
    if (stage === 'Stalled') return 'Momentum had stalled and the recruit chose not to commit after the extended process.';
    return 'The recruit decided not to accept the offer and is no longer available for signing.';
  }
}

export function applyWeeklyCommitments(careerSave: CareerSave): CareerSave {
  const recruitingState = careerSave.state.recruitingState;
  if (!recruitingState) return careerSave;

  const allOffers = Object.values(recruitingState.offers || {});
  const eligibleOffers = allOffers.filter(isEligibleForDecision);

  if (!eligibleOffers.length) return careerSave;

  const nextOffers = { ...recruitingState.offers };
  const newCommittedIds = [...(recruitingState.committedOfferIds || [])];
  const newEvents: CommitmentEvent[] = [...(recruitingState.commitmentEvents || [])];
  let changed = false;

  for (const offer of eligibleOffers) {
    const outcome = evaluateDecision(careerSave, offer);
    if (outcome === 'wait') continue;

    const closeReadiness = calculateCloseReadiness(careerSave, offer.offerId);
    const recruitName = getRecruitName(careerSave, offer.recruitId);
    const reason = buildCommitReason(outcome, offer, closeReadiness);
    const createdAt = new Date().toISOString();
    const event: CommitmentEvent = {
      id: `commitment_${offer.offerId}_${careerSave.state.season}_${careerSave.state.week}`,
      season: careerSave.state.season,
      week: careerSave.state.week,
      createdAt,
      offerId: offer.offerId,
      recruitId: offer.recruitId,
      recruitName,
      outcome,
      reason,
    };
    newEvents.unshift(event);

    if (outcome === 'committed') {
      newCommittedIds.push(offer.offerId);
      nextOffers[offer.offerId] = {
        ...offer,
        status: 'Accepted',
        updatedAt: createdAt,
        notes: [reason, ...offer.notes].slice(0, 12),
      };
    } else {
      nextOffers[offer.offerId] = {
        ...offer,
        status: 'Rejected',
        updatedAt: createdAt,
        notes: [reason, ...offer.notes].slice(0, 12),
      };
    }
    changed = true;
  }

  if (!changed) return careerSave;

  return updateCareerSaveRecruitingState(careerSave, {
    ...recruitingState,
    offers: nextOffers,
    committedOfferIds: newCommittedIds,
    commitmentEvents: newEvents.slice(0, 30),
  });
}

export function getCommitmentEvents(careerSave: CareerSave): CommitmentEvent[] {
  return careerSave.state.recruitingState?.commitmentEvents || [];
}

export function getCommittedOffers(careerSave: CareerSave): RecruitingOffer[] {
  const committedIds = careerSave.state.recruitingState?.committedOfferIds || [];
  const offersMap = careerSave.state.recruitingState?.offers || {};
  return committedIds
    .map((id) => offersMap[id])
    .filter((offer): offer is RecruitingOffer => Boolean(offer) && offer.status === 'Accepted');
}

export function getRejectedThisSeason(careerSave: CareerSave): CommitmentEvent[] {
  const events = getCommitmentEvents(careerSave);
  return events.filter((e) => e.season === careerSave.state.season && e.outcome === 'rejected');
}
