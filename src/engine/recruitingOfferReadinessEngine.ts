import type { CareerSave } from '../models/CareerSave';
import { buildRecruitingContactViewModel, getRecruitingContactState } from './recruitingContactEngine';
import { buildRecruitProfileViewModel, getRecruitById, getRecruitingEnvironmentLabel } from './recruitingHubEngine';
import { getRecruitReadiness } from './recruitingReadinessEngine';

export type OfferReadinessLabel =
  | 'Not Ready'
  | 'Scout More First'
  | 'Build Relationship'
  | 'Almost Ready'
  | 'Ready for Offer'
  | 'High Risk Offer';

interface OfferReadinessContext {
  recruitId: string;
  confidence: number;
  relationshipScore: number;
  interestMomentum: number;
  fitScore: number;
  interestScore: number;
  needMatchCount: number;
  boardPriority: 'High' | 'Medium' | 'Low';
  readinessLabel: string;
  contactStatus: string;
  estimatedOverallMidpoint: number;
  estimatedPotentialMidpoint: number;
  recruitingEnvironment: ReturnType<typeof getRecruitingEnvironmentLabel>;
}

export interface OfferReadinessViewModel {
  recruitId: string;
  label: OfferReadinessLabel;
  reason: string;
  riskNote: string;
  suggestedNextStep: string;
}

function midpoint(rangeText: string): number {
  const [min, max] = rangeText.split('-').map(Number);
  return ((min || 0) + (max || 0)) / 2;
}

function buildOfferReadinessContext(careerSave: CareerSave, recruitId: string): OfferReadinessContext | null {
  const recruit = getRecruitById(careerSave, recruitId);
  const profile = buildRecruitProfileViewModel(careerSave, recruitId);
  const readiness = getRecruitReadiness(careerSave, recruitId);
  const contact = buildRecruitingContactViewModel(careerSave, recruitId);
  if (!recruit || !profile || !readiness || !contact) {
    return null;
  }

  return {
    recruitId,
    confidence: recruit.scouting.confidence,
    relationshipScore: contact.relationshipScore,
    interestMomentum: contact.interestMomentum,
    fitScore: profile.fitScore,
    interestScore: profile.interestScore,
    needMatchCount: profile.teamNeedMatches.length,
    boardPriority: careerSave.state.recruitingState?.boardPriorities?.[recruitId] || 'Medium',
    readinessLabel: readiness.label,
    contactStatus: contact.status,
    estimatedOverallMidpoint: midpoint(profile.estimatedOverallRange),
    estimatedPotentialMidpoint: midpoint(profile.estimatedPotentialRange),
    recruitingEnvironment: getRecruitingEnvironmentLabel(careerSave),
  };
}

export function getOfferReadinessLabel(context: OfferReadinessContext): OfferReadinessLabel {
  if (context.confidence < 48 || context.readinessLabel === 'Scout More First') {
    return 'Scout More First';
  }
  if (context.relationshipScore < 28 || context.contactStatus === 'Not Ready') {
    return 'Not Ready';
  }
  if (context.relationshipScore >= 72
    && context.interestMomentum >= 42
    && context.confidence >= 66
    && context.fitScore >= 68
    && context.interestScore >= 56) {
    if (context.fitScore < 58 || context.interestScore < 46) {
      return 'High Risk Offer';
    }
    return 'Ready for Offer';
  }
  if (context.relationshipScore >= 56
    && context.interestMomentum >= 30
    && context.confidence >= 58
    && context.fitScore >= 62) {
    return 'Almost Ready';
  }
  if (context.fitScore < 54 || context.interestScore < 42) {
    return 'High Risk Offer';
  }
  return 'Build Relationship';
}

export function getOfferReadinessReason(context: OfferReadinessContext): string {
  const label = getOfferReadinessLabel(context);
  if (label === 'Scout More First') {
    return 'The scouting report is still too broad to justify offer planning.';
  }
  if (label === 'Not Ready') {
    return 'The relationship is still too early for serious offer preparation.';
  }
  if (label === 'Build Relationship') {
    return 'The profile is promising, but more relationship growth is needed before an offer should be considered.';
  }
  if (label === 'Almost Ready') {
    return 'The relationship and scouting picture are improving enough that this target is moving toward offer range.';
  }
  if (label === 'Ready for Offer') {
    return 'On paper, this recruit is approaching the point where an offer system could logically activate later.';
  }
  return 'This target has some attraction, but fit, interest, or confidence still make an eventual offer risky.';
}

export function getOfferRiskNote(context: OfferReadinessContext): string {
  const label = getOfferReadinessLabel(context);
  if (label === 'Ready for Offer') {
    return 'Offer risk is manageable if the relationship stays warm.';
  }
  if (label === 'High Risk Offer') {
    return 'This would be a risky pursuit because fit, interest, or confidence remain too shaky.';
  }
  if (label === 'Scout More First') {
    return 'Risk remains high while the estimate ranges are still broad.';
  }
  return 'There is still enough uncertainty that this target should be monitored rather than rushed.';
}

export function getOfferSuggestedNextStep(context: OfferReadinessContext): string {
  const label = getOfferReadinessLabel(context);
  if (label === 'Scout More First') return 'Scout More First';
  if (label === 'Not Ready') return 'Start or deepen weekly contact';
  if (label === 'Build Relationship') return 'Keep building relationship';
  if (label === 'Almost Ready') return 'Prepare for possible offer window';
  if (label === 'Ready for Offer') return 'Ready for Offer Soon';
  return 'Review fit and risk before planning an offer';
}

export function buildOfferReadinessViewModel(careerSave: CareerSave, recruitId: string): OfferReadinessViewModel | null {
  const context = buildOfferReadinessContext(careerSave, recruitId);
  if (!context) {
    return null;
  }
  return {
    recruitId,
    label: getOfferReadinessLabel(context),
    reason: getOfferReadinessReason(context),
    riskNote: getOfferRiskNote(context),
    suggestedNextStep: getOfferSuggestedNextStep(context),
  };
}

export function getRecruitOfferReadiness(careerSave: CareerSave, recruitId: string): OfferReadinessViewModel | null {
  return buildOfferReadinessViewModel(careerSave, recruitId);
}
