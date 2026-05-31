import type { CareerSave } from '../models/CareerSave';
import type {
  RecruitBoardPriority,
  RecruitingOfferStatus,
  RecruitingOfferQueueItem,
  RecruitingOfferQueueStatus,
} from '../models/Recruiting';
import { updateCareerSaveRecruitingState } from '../state/careerStore';
import { buildRecruitingContactViewModel, getRecruitingContactState } from './recruitingContactEngine';
import { canCreateDraftOffer, getOfferForRecruit } from './recruitingOfferEngine';
import { buildOfferReadinessViewModel } from './recruitingOfferReadinessEngine';
import { buildRecruitProfileViewModel } from './recruitingHubEngine';

export interface OfferQueueEligibilityResult {
  canAdd: boolean;
  warning: string | null;
}

export interface RecruitingOfferQueueCardViewModel {
  recruitId: string;
  name: string;
  positionLabel: string;
  archetypeLabel: string;
  relationshipScore: number;
  interestMomentum: number;
  scoutingConfidence: number;
  offerReadinessLabel: string;
  queueStatus: RecruitingOfferQueueStatus;
  plannedOfferPriority: RecruitBoardPriority;
  fitLabel: string;
  riskNote: string;
  suggestedNextStep: string;
  notes: string[];
  warnings: string[];
  offerStatus: RecruitingOfferStatus | null;
  canCreateDraftOffer: boolean;
  draftWarning: string | null;
}

export interface RecruitingOfferQueueSummaryViewModel {
  totalQueued: number;
  readyForOfferCount: number;
  almostReadyCount: number;
  highRiskCount: number;
  needsMoreWorkCount: number;
}

export interface RecruitingOfferQueueDashboardViewModel {
  teamName: string;
  season: number;
  week: number;
  summary: RecruitingOfferQueueSummaryViewModel;
  recruits: RecruitingOfferQueueCardViewModel[];
}

function getRecruitingState(careerSave: CareerSave) {
  return careerSave.state.recruitingState;
}

function getExistingOfferQueueItem(careerSave: CareerSave, recruitId: string): RecruitingOfferQueueItem | null {
  return getRecruitingState(careerSave)?.offerQueue?.[recruitId] || null;
}

export function getOfferQueueStatus(careerSave: CareerSave, recruitId: string): RecruitingOfferQueueStatus {
  const queueItem = getExistingOfferQueueItem(careerSave, recruitId);
  const readiness = buildOfferReadinessViewModel(careerSave, recruitId);
  if (queueItem) {
    return queueItem.queueStatus;
  }
  if (readiness?.label === 'Ready for Offer') return 'Ready for Offer';
  if (readiness?.label === 'Almost Ready') return 'Almost Ready';
  if (readiness?.label === 'High Risk Offer') return 'High Risk';
  if (readiness?.label === 'Build Relationship') return 'Preparing';
  return 'Needs More Work';
}

export function getOfferQueueWarnings(careerSave: CareerSave, recruitId: string): string[] {
  const warnings: string[] = [];
  const readiness = buildOfferReadinessViewModel(careerSave, recruitId);
  const contact = buildRecruitingContactViewModel(careerSave, recruitId);
  if (!contact) {
    warnings.push('Start active recruiting contact before planning an offer queue slot.');
  }
  if (readiness?.label === 'Scout More First') {
    warnings.push('Scout more before using this recruit as an offer target.');
  }
  if (readiness?.label === 'Not Ready') {
    warnings.push('This recruit is not ready for offer planning yet.');
  }
  if (readiness?.label === 'High Risk Offer') {
    warnings.push('This would be a high-risk offer path once offers are connected.');
  }
  return warnings;
}

export function canAddRecruitToOfferQueue(careerSave: CareerSave, recruitId: string): OfferQueueEligibilityResult {
  const contactState = getRecruitingContactState(careerSave, recruitId);
  const readiness = buildOfferReadinessViewModel(careerSave, recruitId);
  if (!contactState) {
    return {
      canAdd: false,
      warning: 'Start active recruiting contact before adding this recruit to the offer queue.',
    };
  }
  if (!readiness) {
    return {
      canAdd: false,
      warning: 'Offer readiness could not be calculated for this recruit yet.',
    };
  }
  if (readiness.label === 'Not Ready' || readiness.label === 'Scout More First') {
    return {
      canAdd: false,
      warning: 'This recruit is not ready for the offer queue yet. Scout more or build the relationship first.',
    };
  }
  return {
    canAdd: true,
    warning: readiness.label === 'High Risk Offer'
      ? 'This recruit can be queued, but the path is currently high risk.'
      : null,
  };
}

export function addRecruitToOfferQueue(careerSave: CareerSave, recruitId: string): CareerSave {
  const recruitingState = getRecruitingState(careerSave);
  if (!recruitingState) {
    return careerSave;
  }
  const eligibility = canAddRecruitToOfferQueue(careerSave, recruitId);
  if (!eligibility.canAdd) {
    return careerSave;
  }
  const nextItem: RecruitingOfferQueueItem = {
    recruitId,
    queueStatus: getOfferQueueStatus(careerSave, recruitId),
    plannedOfferPriority: 'Medium',
    addedWeek: careerSave.state.week,
    addedSeason: careerSave.state.season,
    notes: eligibility.warning ? [eligibility.warning] : ['Added to the offer preparation queue.'],
    updatedAt: new Date().toISOString(),
  };
  return updateCareerSaveRecruitingState(careerSave, {
    ...recruitingState,
    offerQueue: {
      ...(recruitingState.offerQueue || {}),
      [recruitId]: nextItem,
    },
  });
}

export function removeRecruitFromOfferQueue(careerSave: CareerSave, recruitId: string): CareerSave {
  const recruitingState = getRecruitingState(careerSave);
  if (!recruitingState?.offerQueue?.[recruitId]) {
    return careerSave;
  }
  const nextOfferQueue = { ...(recruitingState.offerQueue || {}) };
  delete nextOfferQueue[recruitId];
  return updateCareerSaveRecruitingState(careerSave, {
    ...recruitingState,
    offerQueue: nextOfferQueue,
  });
}

export function updateOfferQueuePriority(
  careerSave: CareerSave,
  recruitId: string,
  priority: RecruitBoardPriority,
): CareerSave {
  const recruitingState = getRecruitingState(careerSave);
  const queueItem = recruitingState?.offerQueue?.[recruitId];
  if (!recruitingState || !queueItem) {
    return careerSave;
  }
  return updateCareerSaveRecruitingState(careerSave, {
    ...recruitingState,
    offerQueue: {
      ...(recruitingState.offerQueue || {}),
      [recruitId]: {
        ...queueItem,
        plannedOfferPriority: priority,
        queueStatus: getOfferQueueStatus(careerSave, recruitId),
        updatedAt: new Date().toISOString(),
      },
    },
  });
}

export function buildOfferQueueCard(careerSave: CareerSave, recruitId: string): RecruitingOfferQueueCardViewModel | null {
  const profile = buildRecruitProfileViewModel(careerSave, recruitId);
  const contact = buildRecruitingContactViewModel(careerSave, recruitId);
  const readiness = buildOfferReadinessViewModel(careerSave, recruitId);
  const queueItem = getExistingOfferQueueItem(careerSave, recruitId);
  if (!profile || !contact || !readiness || !queueItem) {
    return null;
  }
  const queueStatus = getOfferQueueStatus(careerSave, recruitId);
  const existingOffer = getOfferForRecruit(careerSave, recruitId);
  const draftEligibility = canCreateDraftOffer(careerSave, recruitId);
  return {
    recruitId,
    name: profile.name,
    positionLabel: profile.positionLabel,
    archetypeLabel: profile.archetypeLabel,
    relationshipScore: contact.relationshipScore,
    interestMomentum: contact.interestMomentum,
    scoutingConfidence: profile.confidence,
    offerReadinessLabel: readiness.label,
    queueStatus,
    plannedOfferPriority: queueItem.plannedOfferPriority,
    fitLabel: profile.fitLabel,
    riskNote: readiness.riskNote,
    suggestedNextStep: readiness.suggestedNextStep,
    notes: queueItem.notes,
    warnings: getOfferQueueWarnings(careerSave, recruitId),
    offerStatus: existingOffer?.status || null,
    canCreateDraftOffer: draftEligibility.canCreate,
    draftWarning: draftEligibility.warning,
  };
}

export function buildOfferQueueSummary(careerSave: CareerSave): RecruitingOfferQueueSummaryViewModel {
  const cards = Object.keys(careerSave.state.recruitingState?.offerQueue || {})
    .map((recruitId) => buildOfferQueueCard(careerSave, recruitId))
    .filter((entry): entry is RecruitingOfferQueueCardViewModel => Boolean(entry));
  return {
    totalQueued: cards.length,
    readyForOfferCount: cards.filter((card) => card.offerReadinessLabel === 'Ready for Offer').length,
    almostReadyCount: cards.filter((card) => card.offerReadinessLabel === 'Almost Ready').length,
    highRiskCount: cards.filter((card) => card.offerReadinessLabel === 'High Risk Offer').length,
    needsMoreWorkCount: cards.filter((card) => card.queueStatus === 'Needs More Work').length,
  };
}

export function getOfferQueue(careerSave: CareerSave): RecruitingOfferQueueItem[] {
  return Object.values(careerSave.state.recruitingState?.offerQueue || {});
}

export function buildOfferQueueDashboard(careerSave: CareerSave): RecruitingOfferQueueDashboardViewModel | null {
  const selectedTeam = careerSave.state.teams.find((team) => team.id === careerSave.selectedTeamId);
  if (!selectedTeam) {
    return null;
  }
  const recruits = Object.keys(careerSave.state.recruitingState?.offerQueue || {})
    .map((recruitId) => buildOfferQueueCard(careerSave, recruitId))
    .filter((entry): entry is RecruitingOfferQueueCardViewModel => Boolean(entry))
    .sort((left, right) => {
      const leftWeight = left.offerReadinessLabel === 'Ready for Offer' ? 4 : left.offerReadinessLabel === 'Almost Ready' ? 3 : left.offerReadinessLabel === 'High Risk Offer' ? 2 : 1;
      const rightWeight = right.offerReadinessLabel === 'Ready for Offer' ? 4 : right.offerReadinessLabel === 'Almost Ready' ? 3 : right.offerReadinessLabel === 'High Risk Offer' ? 2 : 1;
      return rightWeight - leftWeight || right.relationshipScore - left.relationshipScore || right.interestMomentum - left.interestMomentum;
    });
  return {
    teamName: selectedTeam.name,
    season: careerSave.state.season,
    week: careerSave.state.week,
    summary: buildOfferQueueSummary(careerSave),
    recruits,
  };
}

export function getOfferQueuePriority(careerSave: CareerSave, recruitId: string): RecruitBoardPriority | null {
  return getExistingOfferQueueItem(careerSave, recruitId)?.plannedOfferPriority || null;
}

export function isRecruitInOfferQueue(careerSave: CareerSave, recruitId: string): boolean {
  return Boolean(getExistingOfferQueueItem(careerSave, recruitId));
}
