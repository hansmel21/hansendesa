import type { CareerSave } from '../models/CareerSave';
import type {
  RecruitingContactActionType,
  RecruitingContactHistoryEntry,
  RecruitingContactState,
  RecruitingContactStatus,
} from '../models/Recruiting';
import { updateCareerSaveRecruitingState } from '../state/careerStore';
import { clampNumber } from '../utils/math';
import { stableInt } from '../utils/random';
import { buildRecruitProfileViewModel, getRecruitById, getRecruitingEnvironmentLabel } from './recruitingHubEngine';
import { getRecruitReadiness } from './recruitingReadinessEngine';

export interface RecruitingContactActionResult {
  ok: boolean;
  message: string;
  nextCareerSave?: CareerSave;
}

export interface RecruitingContactViewModel {
  recruitId: string;
  status: RecruitingContactStatus;
  relationshipScore: number;
  interestMomentum: number;
  contactLevel: number;
  lastContactWeek: number | null;
  contactAttempts: number;
  latestContactNote: string;
  notes: string[];
  canContactThisWeek: boolean;
  contactedThisWeek: boolean;
  actionLabel: string;
  reminder: string;
}

export interface ActiveRecruitingSummary {
  activeRecruitCount: number;
  warmLeadsCount: number;
  needsFollowUpCount: number;
  stalledCount: number;
  latestContactNotes: string[];
}

interface RecruitContactContext {
  recruitId: string;
  currentWeek: number;
  interestScore: number;
  fitScore: number;
  confidence: number;
  needMatchCount: number;
  boardPriority: 'High' | 'Medium' | 'Low';
  readinessLabel: string;
  environment: ReturnType<typeof getRecruitingEnvironmentLabel>;
}

function getRecruitingState(careerSave: CareerSave) {
  return careerSave.state.recruitingState;
}

function getExistingContactState(careerSave: CareerSave, recruitId: string): RecruitingContactState | null {
  return getRecruitingState(careerSave)?.activeRecruiting?.[recruitId] || null;
}

function buildContactContext(careerSave: CareerSave, recruitId: string): RecruitContactContext | null {
  const recruit = getRecruitById(careerSave, recruitId);
  const profile = buildRecruitProfileViewModel(careerSave, recruitId);
  const readiness = getRecruitReadiness(careerSave, recruitId);
  if (!recruit || !profile || !readiness) {
    return null;
  }

  return {
    recruitId,
    currentWeek: careerSave.state.week,
    interestScore: profile.interestScore,
    fitScore: profile.fitScore,
    confidence: recruit.scouting.confidence,
    needMatchCount: profile.teamNeedMatches.length,
    boardPriority: careerSave.state.recruitingState?.boardPriorities?.[recruitId] || 'Medium',
    readinessLabel: readiness.label,
    environment: getRecruitingEnvironmentLabel(careerSave),
  };
}

function getEnvironmentBonus(environment: ReturnType<typeof getRecruitingEnvironmentLabel>): number {
  if (environment === 'Excellent') return 3;
  if (environment === 'Good') return 2;
  if (environment === 'Average') return 1;
  return 0;
}

function getContactLevelFromRelationship(relationshipScore: number): number {
  if (relationshipScore >= 85) return 5;
  if (relationshipScore >= 70) return 4;
  if (relationshipScore >= 50) return 3;
  if (relationshipScore >= 25) return 2;
  if (relationshipScore > 0) return 1;
  return 0;
}

export function getRecruitingContactStatus(
  contactState: RecruitingContactState,
  recruitContext: RecruitContactContext,
): RecruitingContactStatus {
  if (recruitContext.confidence < 48 || recruitContext.readinessLabel === 'Scout More First') {
    return 'Not Ready';
  }
  if (contactState.contactAttempts >= 3 && recruitContext.interestScore < 42 && recruitContext.fitScore < 56) {
    return 'Stalled';
  }
  if (contactState.relationshipScore >= 70) {
    return 'Warm Lead';
  }
  if (contactState.relationshipScore >= 50) {
    return 'Interested';
  }
  if (contactState.lastContactWeek !== recruitContext.currentWeek && contactState.relationshipScore >= 25) {
    return 'Needs Follow Up';
  }
  if (contactState.relationshipScore >= 25) {
    return 'Building Relationship';
  }
  if (contactState.relationshipScore > 0) {
    return 'Initial Contact';
  }
  return 'Not Contacted';
}

export function canContactRecruitThisWeek(careerSave: CareerSave, recruitId: string): boolean {
  const state = getExistingContactState(careerSave, recruitId);
  if (!state) {
    return true;
  }
  return state.lastContactWeek !== careerSave.state.week;
}

export function calculateContactProgressGain(careerSave: CareerSave, recruitId: string): number {
  const context = buildContactContext(careerSave, recruitId);
  if (!context) {
    return 0;
  }

  const priorityBonus = context.boardPriority === 'High' ? 2 : context.boardPriority === 'Medium' ? 1 : 0;
  const readinessBonus = context.readinessLabel === 'Ready to Pursue' ? 2 : context.readinessLabel === 'High Priority Target' ? 1 : 0;
  const fitBonus = context.fitScore >= 74 ? 2 : context.fitScore >= 62 ? 1 : 0;
  const interestBonus = context.interestScore >= 60 ? 2 : context.interestScore >= 46 ? 1 : 0;
  const needBonus = context.needMatchCount ? 1 : 0;
  const confidenceBonus = context.confidence >= 70 ? 1 : 0;
  const randomNudge = stableInt(`${careerSave.id}:${careerSave.state.week}:${recruitId}:contact_gain`, -1, 2);
  return clampNumber(4 + priorityBonus + readinessBonus + fitBonus + interestBonus + needBonus + confidenceBonus + getEnvironmentBonus(context.environment) + randomNudge, 2, 11);
}

function calculateMomentumDelta(careerSave: CareerSave, recruitId: string, actionType: RecruitingContactActionType): number {
  const context = buildContactContext(careerSave, recruitId);
  if (!context) {
    return 0;
  }
  if (actionType === 'passiveUpdate') {
    if (context.readinessLabel === 'Scout More First') {
      return -1;
    }
    return context.fitScore >= 72 ? 1 : 0;
  }
  const base = Math.max(1, Math.round(calculateContactProgressGain(careerSave, recruitId) / 3));
  return clampNumber(base + (context.interestScore >= 60 ? 1 : 0), 1, 5);
}

export function buildContactHistoryEntry(
  careerSave: CareerSave,
  recruitId: string,
  actionType: RecruitingContactActionType,
  noteOverride?: string,
  relationshipDelta = 0,
  interestMomentumDelta = 0,
): RecruitingContactHistoryEntry {
  const createdAt = new Date().toISOString();
  const label = actionType === 'start'
    ? 'Initial recruiting contact logged.'
    : actionType === 'contact'
      ? 'Recruiting contact completed for the week.'
      : actionType === 'followUp'
        ? 'Follow-up contact completed for the week.'
        : 'Passive weekly recruiting update logged.';

  return {
    id: `contact_history_${careerSave.state.season}_${careerSave.state.week}_${recruitId}_${actionType}_${createdAt}`,
    season: careerSave.state.season,
    week: careerSave.state.week,
    createdAt,
    actionType,
    note: noteOverride || label,
    relationshipDelta,
    interestMomentumDelta,
  };
}

function createBaseContactState(careerSave: CareerSave, recruitId: string): RecruitingContactState | null {
  const context = buildContactContext(careerSave, recruitId);
  if (!context) {
    return null;
  }
  const relationshipScore = clampNumber(
    10 + getEnvironmentBonus(context.environment) + (context.fitScore >= 68 ? 3 : 0) + stableInt(`${careerSave.id}:${recruitId}:start_relationship`, -1, 3),
    6,
    20,
  );
  const interestMomentum = clampNumber(
    8 + (context.interestScore >= 58 ? 3 : 0) + (context.needMatchCount ? 2 : 0),
    5,
    18,
  );
  const provisional: RecruitingContactState = {
    recruitId,
    status: context.confidence < 48 || context.readinessLabel === 'Scout More First' ? 'Not Ready' : 'Initial Contact',
    contactLevel: getContactLevelFromRelationship(relationshipScore),
    relationshipScore,
    interestMomentum,
    lastContactWeek: careerSave.state.week,
    contactAttempts: 1,
    contactHistory: [],
    notes: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  provisional.status = getRecruitingContactStatus(provisional, context);
  return provisional;
}

function withWatchlist(careerSave: CareerSave, recruitId: string): CareerSave {
  const recruitingState = getRecruitingState(careerSave);
  if (!recruitingState) {
    return careerSave;
  }
  if (recruitingState.watchlistIds.includes(recruitId)) {
    return careerSave;
  }
  return updateCareerSaveRecruitingState(careerSave, {
    ...recruitingState,
    watchlistIds: [...recruitingState.watchlistIds, recruitId],
  });
}

export function startRecruitingContact(careerSave: CareerSave | null, recruitId: string): RecruitingContactActionResult {
  if (!careerSave) {
    return { ok: false, message: 'No active career save is loaded.' };
  }
  const recruitingState = getRecruitingState(careerSave);
  const recruit = getRecruitById(careerSave, recruitId);
  if (!recruitingState || !recruit) {
    return { ok: false, message: 'The selected recruit could not be found in the active recruiting pool.' };
  }

  const alreadyActive = getExistingContactState(careerSave, recruitId);
  if (alreadyActive) {
    return { ok: true, message: 'Recruiting contact is already active for this prospect.', nextCareerSave: careerSave };
  }

  const watchlistedCareerSave = withWatchlist(careerSave, recruitId);
  const baseState = createBaseContactState(watchlistedCareerSave, recruitId);
  if (!baseState) {
    return { ok: false, message: 'Recruiting contact could not be started for this prospect.' };
  }

  const context = buildContactContext(watchlistedCareerSave, recruitId);
  if (!context) {
    return { ok: false, message: 'Recruiting context could not be built for this prospect.' };
  }

  const startNote = baseState.status === 'Not Ready'
    ? 'Recruiting contact started, but this prospect still needs more scouting before serious pursuit.'
    : 'Initial recruiting contact logged. Relationship building has started.';
  const historyEntry = buildContactHistoryEntry(
    watchlistedCareerSave,
    recruitId,
    'start',
    startNote,
    baseState.relationshipScore,
    baseState.interestMomentum,
  );

  const nextContactState: RecruitingContactState = {
    ...baseState,
    status: getRecruitingContactStatus(baseState, context),
    contactHistory: [historyEntry],
    notes: [startNote],
    updatedAt: new Date().toISOString(),
  };

  const nextCareerSave = updateCareerSaveRecruitingState(watchlistedCareerSave, {
    ...watchlistedCareerSave.state.recruitingState!,
    activeRecruiting: {
      ...(watchlistedCareerSave.state.recruitingState?.activeRecruiting || {}),
      [recruitId]: nextContactState,
    },
  });

  return {
    ok: true,
    message: watchlistedCareerSave === careerSave
      ? 'Recruiting contact started for this prospect.'
      : 'Recruit added to your watchlist and initial recruiting contact started.',
    nextCareerSave,
  };
}

export function contactRecruit(careerSave: CareerSave | null, recruitId: string): RecruitingContactActionResult {
  if (!careerSave) {
    return { ok: false, message: 'No active career save is loaded.' };
  }
  const recruitingState = getRecruitingState(careerSave);
  const existing = getExistingContactState(careerSave, recruitId);
  const recruit = getRecruitById(careerSave, recruitId);
  if (!recruitingState || !existing || !recruit) {
    return { ok: false, message: 'Start recruiting this prospect before following up.' };
  }
  if (!canContactRecruitThisWeek(careerSave, recruitId)) {
    return { ok: false, message: 'You already contacted this recruit this week. Advance the week to follow up again.' };
  }

  const context = buildContactContext(careerSave, recruitId);
  if (!context) {
    return { ok: false, message: 'Recruiting context could not be built for this prospect.' };
  }

  const relationshipGain = calculateContactProgressGain(careerSave, recruitId);
  const momentumGain = calculateMomentumDelta(careerSave, recruitId, existing.contactAttempts > 0 ? 'followUp' : 'contact');
  const relationshipScore = clampNumber(existing.relationshipScore + relationshipGain, 0, 100);
  const interestMomentum = clampNumber(existing.interestMomentum + momentumGain, 0, 100);
  const provisional: RecruitingContactState = {
    ...existing,
    relationshipScore,
    interestMomentum,
    lastContactWeek: careerSave.state.week,
    contactAttempts: existing.contactAttempts + 1,
    contactLevel: getContactLevelFromRelationship(relationshipScore),
    updatedAt: new Date().toISOString(),
  };
  const status = getRecruitingContactStatus(provisional, context);
  const actionType: RecruitingContactActionType = existing.contactAttempts > 0 ? 'followUp' : 'contact';
  const note = status === 'Warm Lead'
    ? 'Relationship momentum is building. This recruit is becoming a warm lead.'
    : status === 'Interested'
      ? 'The recruit responded well to this week’s follow-up.'
      : status === 'Not Ready'
        ? 'Contact was logged, but more scouting is still needed before serious pursuit.'
        : 'Weekly contact was logged and the relationship remains on track.';
  const historyEntry = buildContactHistoryEntry(careerSave, recruitId, actionType, note, relationshipGain, momentumGain);
  const nextState: RecruitingContactState = {
    ...provisional,
    status,
    contactHistory: [historyEntry, ...existing.contactHistory].slice(0, 20),
    notes: [note, ...existing.notes].slice(0, 10),
  };

  const nextCareerSave = updateCareerSaveRecruitingState(careerSave, {
    ...recruitingState,
    activeRecruiting: {
      ...(recruitingState.activeRecruiting || {}),
      [recruitId]: nextState,
    },
  });

  return {
    ok: true,
    message: status === 'Warm Lead'
      ? 'Follow-up logged. This recruit is warming up as a serious target.'
      : 'Recruiting follow-up logged for this week.',
    nextCareerSave,
  };
}

export function getRecruitingContactState(careerSave: CareerSave, recruitId: string): RecruitingContactState | null {
  return getExistingContactState(careerSave, recruitId);
}

export function buildRecruitingContactViewModel(careerSave: CareerSave, recruitId: string): RecruitingContactViewModel | null {
  const state = getExistingContactState(careerSave, recruitId);
  if (!state) {
    return null;
  }
  const latestContactNote = state.contactHistory[0]?.note || state.notes[0] || 'No recruiting contact notes yet.';
  const canContactThisWeek = canContactRecruitThisWeek(careerSave, recruitId);
  return {
    recruitId,
    status: state.status,
    relationshipScore: state.relationshipScore,
    interestMomentum: state.interestMomentum,
    contactLevel: state.contactLevel,
    lastContactWeek: state.lastContactWeek,
    contactAttempts: state.contactAttempts,
    latestContactNote,
    notes: state.notes,
    canContactThisWeek,
    contactedThisWeek: !canContactThisWeek,
    actionLabel: state.contactAttempts > 0 ? 'Follow Up' : 'Contact Recruit',
    reminder: 'Signing is not implemented yet. Contact progress only builds early relationship context.',
  };
}

function hasPassiveUpdateForWeek(state: RecruitingContactState, season: number, week: number): boolean {
  return state.contactHistory.some((entry) => entry.actionType === 'passiveUpdate' && entry.season === season && entry.week === week);
}

export function applyWeeklyRecruitingContactUpdates(careerSave: CareerSave): CareerSave {
  const recruitingState = getRecruitingState(careerSave);
  if (!recruitingState || !Object.keys(recruitingState.activeRecruiting || {}).length) {
    return careerSave;
  }

  let changed = false;
  const nextActiveRecruiting = Object.fromEntries(
    Object.entries(recruitingState.activeRecruiting || {}).map(([recruitId, existing]) => {
      if (hasPassiveUpdateForWeek(existing, careerSave.state.season, careerSave.state.week)) {
        return [recruitId, existing];
      }
      const context = buildContactContext(careerSave, recruitId);
      if (!context) {
        return [recruitId, existing];
      }

      let relationshipDelta = 0;
      let momentumDelta = 0;
      let note = 'Relationship remains steady.';
      let nextStatus = existing.status;

      if (existing.lastContactWeek !== careerSave.state.week) {
        momentumDelta = context.fitScore >= 74 ? 0 : -2;
        nextStatus = existing.relationshipScore >= 25 ? 'Needs Follow Up' : existing.status;
        note = nextStatus === 'Needs Follow Up'
          ? 'Recruit is waiting for more contact next week.'
          : 'Relationship remains steady, but no direct follow-up happened this week.';
      } else if (context.fitScore >= 74 && context.interestScore >= 58) {
        momentumDelta = 1;
        note = 'Interest is improving due to strong team fit.';
      } else if (context.readinessLabel === 'Scout More First') {
        nextStatus = 'Not Ready';
        momentumDelta = -1;
        note = 'Recruit still needs more scouting before serious pursuit.';
      }

      const relationshipScore = clampNumber(existing.relationshipScore + relationshipDelta, 0, 100);
      const interestMomentum = clampNumber(existing.interestMomentum + momentumDelta, 0, 100);
      const provisional: RecruitingContactState = {
        ...existing,
        relationshipScore,
        interestMomentum,
        contactLevel: getContactLevelFromRelationship(relationshipScore),
        updatedAt: new Date().toISOString(),
      };
      const computedStatus = nextStatus === 'Needs Follow Up'
        ? 'Needs Follow Up'
        : getRecruitingContactStatus(provisional, context);
      const historyEntry = buildContactHistoryEntry(careerSave, recruitId, 'passiveUpdate', note, relationshipDelta, momentumDelta);
      const nextState: RecruitingContactState = {
        ...provisional,
        status: computedStatus,
        contactHistory: [historyEntry, ...existing.contactHistory].slice(0, 20),
        notes: [note, ...existing.notes].slice(0, 10),
      };
      changed = true;
      return [recruitId, nextState];
    }),
  );

  if (!changed) {
    return careerSave;
  }

  return updateCareerSaveRecruitingState(careerSave, {
    ...recruitingState,
    activeRecruiting: nextActiveRecruiting,
  });
}

export function getActiveRecruitingSummary(careerSave: CareerSave): ActiveRecruitingSummary {
  const activeRecruiting = Object.values(careerSave.state.recruitingState?.activeRecruiting || {});
  const latestContactNotes = [...activeRecruiting]
    .flatMap((contact) => contact.contactHistory.slice(0, 1).map((entry) => entry.note))
    .slice(0, 3);

  return {
    activeRecruitCount: activeRecruiting.length,
    warmLeadsCount: activeRecruiting.filter((contact) => contact.status === 'Warm Lead').length,
    needsFollowUpCount: activeRecruiting.filter((contact) => contact.status === 'Needs Follow Up').length,
    stalledCount: activeRecruiting.filter((contact) => contact.status === 'Stalled').length,
    latestContactNotes,
  };
}
