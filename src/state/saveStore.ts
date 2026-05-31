import type { CareerDraft, CareerSave, UpcomingGameContext, WeeklyContextSnapshot, WeeklySummarySnapshot } from '../models/CareerSave';
import type { PlayerGameStats, SimpleScheduledGameResult } from '../models/Game';
import type {
  RecruitProspect,
  RecruitingBoardUpdate,
  RecruitingContactHistoryEntry,
  RecruitingContactState,
  RecruitingDecisionResponseHistoryEntry,
  RecruitingOffer,
  RecruitingDecisionStageHistoryEntry,
  RecruitingOfferFollowUpEntry,
  RecruitingOfferImpact,
  RecruitingOfferQueueItem,
  RecruitingOfferReviewEntry,
  RecruitingOfferReviewState,
  RecruitingStateSnapshot,
} from '../models/Recruiting';
import type { ProjectedGamePlan } from '../models/Schedule';
import { getStorageCapabilities, readJson, STORAGE_KEYS, writeJson } from '../utils/storage';

export interface SaveSlot {
  slotId: string;
  label: string;
  save: CareerSave | null;
  draft: CareerDraft | null;
}

export interface SaveStoreState {
  version: number;
  updatedAt: string;
  activeSlotId: string | null;
  slots: SaveSlot[];
}

export interface SaveStoreLoadResult {
  state: SaveStoreState;
  didRecover: boolean;
  errorMessage: string | null;
  isPersistentStorageAvailable: boolean;
}

export interface SaveStorePersistResult {
  ok: boolean;
  errorMessage: string | null;
  isPersistentStorageAvailable: boolean;
}

export const SAVE_STORE_VERSION = 1;

export function createEmptySaveSlot(slotId: string, label: string): SaveSlot {
  return {
    slotId,
    label,
    save: null,
    draft: null,
  };
}

export function createInitialSaveStore(slotCount = 3): SaveStoreState {
  return {
    version: SAVE_STORE_VERSION,
    updatedAt: new Date().toISOString(),
    activeSlotId: null,
    slots: Array.from({ length: slotCount }, (_, index) => createEmptySaveSlot(`slot_${index + 1}`, `Save Slot ${index + 1}`)),
  };
}

export function setActiveSaveSlot(state: SaveStoreState, slotId: string | null): SaveStoreState {
  return {
    ...state,
    activeSlotId: slotId,
    updatedAt: new Date().toISOString(),
  };
}

export function upsertSaveSlot(state: SaveStoreState, save: CareerSave): SaveStoreState {
  return {
    ...state,
    updatedAt: new Date().toISOString(),
    slots: state.slots.map((slot) => (slot.slotId === save.metadata.slotId ? { ...slot, save, draft: null } : slot)),
    activeSlotId: save.metadata.slotId,
  };
}

export function upsertDraftSlot(state: SaveStoreState, slotId: string, draft: CareerDraft): SaveStoreState {
  return {
    ...state,
    updatedAt: new Date().toISOString(),
    slots: state.slots.map((slot) => (slot.slotId === slotId ? { ...slot, draft } : slot)),
    activeSlotId: slotId,
  };
}

export function hasAnyCareerData(state: SaveStoreState): boolean {
  return state.slots.some((slot) => Boolean(slot.save) || Boolean(slot.draft));
}

function getSlotTimestamp(slot: SaveSlot): number {
  const value = slot.save?.metadata.updatedAt || slot.draft?.updatedAt;
  return value ? Date.parse(value) || 0 : 0;
}

export function getLatestCareerSlot(state: SaveStoreState): SaveSlot | null {
  return (
    state.slots
      .filter((slot) => Boolean(slot.save) || Boolean(slot.draft))
      .sort((left, right) => getSlotTimestamp(right) - getSlotTimestamp(left))[0] || null
  );
}

export function getPreferredDraftSlotId(state: SaveStoreState): string {
  if (state.activeSlotId) {
    return state.activeSlotId;
  }
  const emptySlot = state.slots.find((slot) => !slot.save && !slot.draft);
  return emptySlot?.slotId || state.slots[0]?.slotId || 'slot_1';
}

function normalizeDraft(draft: CareerDraft | null): CareerDraft | null {
  if (!draft) {
    return null;
  }
  const createdAt = draft.createdAt || draft.updatedAt || new Date().toISOString();
  return {
    ...draft,
    id: draft.id || `draft_${draft.coach?.id || 'unknown'}`,
    saveType: 'careerDraft',
    version: draft.version || 1,
    createdAt,
    updatedAt: draft.updatedAt || createdAt,
  };
}

function normalizeSave(save: CareerSave | null): CareerSave | null {
  if (!save) {
    return null;
  }
  const weeklySummaries = (save.state?.weeklySummaries || []).map(normalizeWeeklySummary);
  const completedGames = (save.state?.completedGames || []).map(normalizeCompletedGame);
  const weeklyContext = normalizeWeeklyContext(save.state?.weeklyContext ?? null);
  return {
    ...save,
    saveType: 'career',
    version: save.version || 1,
    state: {
      ...save.state,
      weeklySummaries,
      completedGames,
      weeklyContext,
      recruitingState: normalizeRecruitingState(save.state?.recruitingState ?? null),
    },
  };
}

function normalizeCompletedGame(game: Partial<SimpleScheduledGameResult>): SimpleScheduledGameResult {
  const createdAt = game.createdAt || new Date().toISOString();
  const gameId = game.gameId || `completed_game_${game.season || 2024}_${game.week || 1}_${game.homeTeamId || 'home'}_${game.awayTeamId || 'away'}`;
  const homeTeamId = game.homeTeamId || 'unknown_home';
  const awayTeamId = game.awayTeamId || 'unknown_away';
  const homeScore = Math.max(0, Math.round(game.homeScore ?? 0));
  const awayScore = Math.max(0, Math.round(game.awayScore ?? 0));
  const winnerTeamId = game.winnerTeamId || (homeScore >= awayScore ? homeTeamId : awayTeamId);
  const loserTeamId = game.loserTeamId || (winnerTeamId === homeTeamId ? awayTeamId : homeTeamId);

  return {
    gameId,
    season: game.season || 2024,
    week: game.week || 1,
    homeTeamId,
    awayTeamId,
    homeScore,
    awayScore,
    winnerTeamId,
    loserTeamId,
    selectedTeamWon: game.selectedTeamWon ?? null,
    summaryText: game.summaryText || 'Simple scheduled game result placeholder.',
    keyFactors: game.keyFactors || ['Simulation result placeholder.'],
    playerStats: (game.playerStats || []).map(normalizePlayerGameStats),
    teamStats: Object.fromEntries(
      Object.entries(game.teamStats || {}).map(([teamId, stat]) => [teamId, normalizeTeamGameStats(teamId, stat || {})]),
    ),
    playByPlay: (game.playByPlay || []).map((event, index) => normalizePlayByPlayEvent(event || {}, index)),
    selectedGamePlanUsed: normalizeProjectedGamePlan(game.selectedGamePlanUsed ?? null),
    simulationType: game.simulationType || 'selectedTeamSimple',
    createdAt,
  };
}

function normalizePlayerGameStats(stat: Partial<PlayerGameStats>): PlayerGameStats {
  return {
    playerId: stat.playerId || 'unknown_player',
    teamId: stat.teamId || 'unknown_team',
    playerName: stat.playerName || 'Unknown Player',
    position: stat.position || 'SF',
    minutes: Math.max(0, Math.round(stat.minutes ?? 0)),
    points: Math.max(0, Math.round(stat.points ?? 0)),
    rebounds: Math.max(0, Math.round(stat.rebounds ?? 0)),
    assists: Math.max(0, Math.round(stat.assists ?? 0)),
    steals: Math.max(0, Math.round(stat.steals ?? 0)),
    blocks: Math.max(0, Math.round(stat.blocks ?? 0)),
    turnovers: Math.max(0, Math.round(stat.turnovers ?? 0)),
    fouls: Math.max(0, Math.round(stat.fouls ?? 0)),
    fgm: Math.max(0, Math.round(stat.fgm ?? 0)),
    fga: Math.max(0, Math.round(stat.fga ?? 0)),
    threePm: Math.max(0, Math.round(stat.threePm ?? 0)),
    threePa: Math.max(0, Math.round(stat.threePa ?? 0)),
    ftm: Math.max(0, Math.round(stat.ftm ?? 0)),
    fta: Math.max(0, Math.round(stat.fta ?? 0)),
  };
}

function normalizeTeamGameStats(teamId: string, stat: Partial<SimpleScheduledGameResult['teamStats'][string]>) {
  return {
    teamId: stat.teamId || teamId,
    points: Math.max(0, Math.round(stat.points ?? 0)),
    rebounds: Math.max(0, Math.round(stat.rebounds ?? 0)),
    assists: Math.max(0, Math.round(stat.assists ?? 0)),
    steals: Math.max(0, Math.round(stat.steals ?? 0)),
    blocks: Math.max(0, Math.round(stat.blocks ?? 0)),
    turnovers: Math.max(0, Math.round(stat.turnovers ?? 0)),
    fouls: Math.max(0, Math.round(stat.fouls ?? 0)),
    fgm: Math.max(0, Math.round(stat.fgm ?? 0)),
    fga: Math.max(0, Math.round(stat.fga ?? 0)),
    threePm: Math.max(0, Math.round(stat.threePm ?? 0)),
    threePa: Math.max(0, Math.round(stat.threePa ?? 0)),
    ftm: Math.max(0, Math.round(stat.ftm ?? 0)),
    fta: Math.max(0, Math.round(stat.fta ?? 0)),
  };
}

function normalizePlayByPlayEvent(event: Partial<SimpleScheduledGameResult['playByPlay'][number]>, index: number) {
  return {
    possessionNumber: Math.max(1, Math.round(event.possessionNumber ?? index + 1)),
    quarter: Math.max(1, Math.min(4, Math.round(event.quarter ?? 1))),
    clock: event.clock || '10:00',
    teamId: event.teamId || 'unknown_team',
    playerId: event.playerId || undefined,
    action: event.action || 'misc',
    result: event.result || 'logged',
    pointsAdded: Math.max(0, Math.round(event.pointsAdded ?? 0)),
    homeScore: Math.max(0, Math.round(event.homeScore ?? 0)),
    awayScore: Math.max(0, Math.round(event.awayScore ?? 0)),
    description: event.description || 'Play logged.',
  };
}

function normalizeWeeklySummary(summary: Partial<WeeklySummarySnapshot> & {
  userResult?: string;
  notablePerformances?: string[];
  recruitingUpdates?: string[];
}): WeeklySummarySnapshot {
  const createdAt = summary.createdAt || new Date().toISOString();
  const season = summary.season || 2024;
  const week = summary.week || 1;
  const selectedTeamId = summary.selectedTeamId || 'unknown_team';
  const selectedTeamName = summary.selectedTeamName || 'Unknown Team';
  return {
    id: summary.id || `weekly_summary_${season}_${week}_${selectedTeamId}`,
    season,
    week,
    createdAt,
    selectedTeamId,
    selectedTeamName,
    headline: summary.headline || `Week ${week} Summary`,
    summaryText: summary.summaryText || summary.userResult || 'Weekly summary placeholder.',
    rotationStatus: summary.rotationStatus || 'warning',
    events: summary.events || summary.notablePerformances || ['Weekly event placeholder'],
    notes: summary.notes || summary.recruitingUpdates || [],
  };
}

function normalizeUpcomingGameContext(game: Partial<UpcomingGameContext> | null): UpcomingGameContext | null {
  if (!game) {
    return null;
  }
  return {
    gameId: game.gameId || `placeholder_game_${game.season || 2024}_${game.week || 1}_${game.homeTeamId || 'home'}_${game.awayTeamId || 'away'}`,
    season: game.season || 2024,
    week: game.week || 1,
    leagueLevel: game.leagueLevel || 'primary',
    homeTeamId: game.homeTeamId || 'unknown_home',
    awayTeamId: game.awayTeamId || 'unknown_away',
    status: game.status || 'placeholder',
    played: game.played ?? false,
    homeScore: game.homeScore ?? null,
    awayScore: game.awayScore ?? null,
    resultSummary: game.resultSummary ?? null,
    opponentTeamId: game.opponentTeamId || 'unknown_opponent',
    opponentTeamName: game.opponentTeamName || 'Unknown Opponent',
    isHomeGame: game.isHomeGame ?? true,
    opponentLeagueLevel: game.opponentLeagueLevel || game.leagueLevel || 'primary',
    opponentProjectedStanding: game.opponentProjectedStanding ?? null,
    opponentRosterStrength: game.opponentRosterStrength ?? null,
    opponentPrestige: game.opponentPrestige ?? null,
    previewNote: game.previewNote || 'Upcoming game preview placeholder.',
  };
}

function normalizeWeeklyContext(context: Partial<WeeklyContextSnapshot> | null): WeeklyContextSnapshot | null {
  if (!context) {
    return null;
  }
  return {
    currentWeek: context.currentWeek || 1,
    generatedAt: context.generatedAt || new Date().toISOString(),
    upcomingGame: normalizeUpcomingGameContext(context.upcomingGame ?? null),
    previewNotes: context.previewNotes || [],
    rotationReadiness: context.rotationReadiness || 'warning',
    boardConfidencePlaceholder: context.boardConfidencePlaceholder || 'Board confidence placeholder.',
    selectedGamePlan: normalizeProjectedGamePlan(context.selectedGamePlan ?? null),
  };
}

function normalizeProjectedGamePlan(plan: Partial<ProjectedGamePlan> | null): ProjectedGamePlan | null {
  if (!plan) {
    return null;
  }
  return {
    recommendedPace: plan.recommendedPace || 'Balanced pace',
    offensiveFocus: plan.offensiveFocus || 'Move the ball through motion offense',
    defensiveFocus: plan.defensiveFocus || 'Stay balanced',
    rotationEmphasis: plan.rotationEmphasis || 'Keep rotation balanced',
    keyMatchupAdvantage: plan.keyMatchupAdvantage || 'Balanced',
    keyMatchupConcern: plan.keyMatchupConcern || 'Balanced',
    suggestedAdjustment: plan.suggestedAdjustment || 'Game plan selection will be connected to simulation later.',
    riskLevel: plan.riskLevel || 'Medium',
    confidenceLevel: plan.confidenceLevel || 'Moderate confidence',
    coachingNote: plan.coachingNote || 'Projected coaching note placeholder.',
  };
}

function normalizeRecruitProspect(recruit: Partial<RecruitProspect>): RecruitProspect {
  return {
    recruitId: recruit.recruitId || `recruit_${Date.now()}`,
    firstName: recruit.firstName || 'Unknown',
    lastName: recruit.lastName || 'Prospect',
    age: Math.max(17, Math.round(recruit.age ?? 18)),
    nationality: recruit.nationality || 'Spain',
    primaryPosition: recruit.primaryPosition || 'SF',
    secondaryPosition: recruit.secondaryPosition ?? null,
    primaryArchetype: recruit.primaryArchetype || 'Athletic Wing',
    secondaryArchetype: recruit.secondaryArchetype ?? null,
    height: Math.max(175, Math.round(recruit.height ?? 198)),
    trueProfile: {
      ratings: recruit.trueProfile?.ratings || {
        insideScoring: 60,
        midRangeShooting: 60,
        threePointShooting: 60,
        freeThrow: 60,
        passing: 60,
        ballHandling: 60,
        offensiveIQ: 60,
        offensiveRebounding: 60,
        perimeterDefense: 60,
        interiorDefense: 60,
        stealing: 60,
        blocking: 60,
        defensiveIQ: 60,
        defensiveRebounding: 60,
        speed: 60,
        strength: 60,
        stamina: 60,
        height: 60,
        athleticism: 60,
        potential: 70,
        consistency: 60,
        workEthic: 60,
        leadership: 60,
        clutch: 60,
      },
      overallRating: Math.max(40, Math.round(recruit.trueProfile?.overallRating ?? 60)),
      offenseRating: Math.max(40, Math.round(recruit.trueProfile?.offenseRating ?? 60)),
      defenseRating: Math.max(40, Math.round(recruit.trueProfile?.defenseRating ?? 60)),
      athleticismRating: Math.max(40, Math.round(recruit.trueProfile?.athleticismRating ?? 60)),
      potentialRating: Math.max(40, Math.round(recruit.trueProfile?.potentialRating ?? 70)),
    },
    scouting: {
      scoutingLevel: Math.max(1, Math.round(recruit.scouting?.scoutingLevel ?? 1)),
      scoutingVisits: Math.max(0, Math.round(recruit.scouting?.scoutingVisits ?? 0)),
      lastScoutedWeek: recruit.scouting?.lastScoutedWeek ?? null,
      estimatedOverall: {
        min: Math.max(40, Math.round(recruit.scouting?.estimatedOverall?.min ?? 55)),
        max: Math.max(40, Math.round(recruit.scouting?.estimatedOverall?.max ?? 65)),
      },
      estimatedPotential: {
        min: Math.max(40, Math.round(recruit.scouting?.estimatedPotential?.min ?? 65)),
        max: Math.max(40, Math.round(recruit.scouting?.estimatedPotential?.max ?? 75)),
      },
      letterGrades: {
        offense: recruit.scouting?.letterGrades?.offense || 'C',
        defense: recruit.scouting?.letterGrades?.defense || 'C',
        athleticism: recruit.scouting?.letterGrades?.athleticism || 'C',
        potential: recruit.scouting?.letterGrades?.potential || 'C',
      },
      confidence: Math.max(0, Math.round(recruit.scouting?.confidence ?? 35)),
      confidenceLabel: recruit.scouting?.confidenceLabel || 'Low',
      revealedDetails: recruit.scouting?.revealedDetails || [],
      strengths: recruit.scouting?.strengths || [],
      weaknesses: recruit.scouting?.weaknesses || [],
      scoutingNotes: recruit.scouting?.scoutingNotes || ['Initial report filed. Ranges are still broad and confidence is limited.'],
    },
  };
}

function normalizeRecruitingBoardUpdate(update: Partial<RecruitingBoardUpdate>): RecruitingBoardUpdate {
  const createdAt = update.createdAt || new Date().toISOString();
  const season = Math.max(2024, Math.round(update.season ?? 2024));
  const week = Math.max(1, Math.round(update.week ?? 1));
  const recruitId = update.recruitId || 'unknown_recruit';
  return {
    id: update.id || `board_update_${season}_${week}_${recruitId}`,
    season,
    week,
    createdAt,
    recruitId,
    recruitName: update.recruitName || 'Unknown Recruit',
    readinessLabel: update.readinessLabel || 'Scout More First',
    suggestedAction: update.suggestedAction || 'Scout More',
    riskLevel: update.riskLevel || 'Medium',
    headline: update.headline || 'Board update available.',
    summaryText: update.summaryText || 'No meaningful change was recorded for this recruiting update.',
  };
}

function normalizeRecruitingContactHistoryEntry(
  entry: Partial<RecruitingContactHistoryEntry>,
  recruitId: string,
): RecruitingContactHistoryEntry {
  const createdAt = entry.createdAt || new Date().toISOString();
  const season = Math.max(2024, Math.round(entry.season ?? 2024));
  const week = Math.max(1, Math.round(entry.week ?? 1));
  return {
    id: entry.id || `contact_history_${season}_${week}_${recruitId}`,
    season,
    week,
    createdAt,
    actionType: entry.actionType || 'passiveUpdate',
    note: entry.note || 'No meaningful recruiting contact note was recorded.',
    relationshipDelta: Math.round(entry.relationshipDelta ?? 0),
    interestMomentumDelta: Math.round(entry.interestMomentumDelta ?? 0),
  };
}

function normalizeRecruitingContactState(
  state: Partial<RecruitingContactState>,
  recruitId: string,
): RecruitingContactState {
  const createdAt = state.createdAt || new Date().toISOString();
  const updatedAt = state.updatedAt || createdAt;
  return {
    recruitId: state.recruitId || recruitId,
    status: state.status || 'Not Contacted',
    contactLevel: Math.max(0, Math.round(state.contactLevel ?? 0)),
    relationshipScore: Math.max(0, Math.min(100, Math.round(state.relationshipScore ?? 0))),
    interestMomentum: Math.max(0, Math.min(100, Math.round(state.interestMomentum ?? 0))),
    lastContactWeek: state.lastContactWeek ?? null,
    contactAttempts: Math.max(0, Math.round(state.contactAttempts ?? 0)),
    contactHistory: (state.contactHistory || []).map((entry) => normalizeRecruitingContactHistoryEntry(entry, recruitId)),
    notes: state.notes || [],
    createdAt,
    updatedAt,
  };
}

function normalizeRecruitingOfferQueueItem(
  item: Partial<RecruitingOfferQueueItem>,
  recruitId: string,
): RecruitingOfferQueueItem {
  return {
    recruitId: item.recruitId || recruitId,
    queueStatus: item.queueStatus || 'Monitoring',
    plannedOfferPriority: item.plannedOfferPriority || 'Medium',
    addedWeek: Math.max(1, Math.round(item.addedWeek ?? 1)),
    addedSeason: Math.max(2024, Math.round(item.addedSeason ?? 2024)),
    notes: item.notes || [],
    updatedAt: item.updatedAt || new Date().toISOString(),
  };
}

function normalizeRecruitingOfferImpact(impact: Partial<RecruitingOfferImpact> | null | undefined): RecruitingOfferImpact {
  return {
    relationshipImpact: impact?.relationshipImpact || 'Minimal relationship impact projected.',
    interestImpact: impact?.interestImpact || 'Minimal interest movement projected.',
    risk: impact?.risk || 'Medium',
    fitAlignment: impact?.fitAlignment || 'General roster fit.',
    boardRecommendation: impact?.boardRecommendation || 'Keep monitoring this target before escalating the offer path.',
  };
}

function normalizeRecruitingOfferReviewEntry(
  entry: Partial<RecruitingOfferReviewEntry>,
  recruitId: string,
): RecruitingOfferReviewEntry {
  const createdAt = entry.createdAt || new Date().toISOString();
  const season = Math.max(2024, Math.round(entry.season ?? 2024));
  const week = Math.max(1, Math.round(entry.week ?? 1));
  return {
    id: entry.id || `offer_review_${season}_${week}_${recruitId}`,
    season,
    week,
    createdAt,
    reviewLabel: entry.reviewLabel || 'Under Review',
    note: entry.note || 'Offer review update placeholder.',
    offerInterestDelta: Math.round(entry.offerInterestDelta ?? 0),
    decisionMomentumDelta: Math.round(entry.decisionMomentumDelta ?? 0),
  };
}

function normalizeRecruitingOfferFollowUpEntry(
  entry: Partial<RecruitingOfferFollowUpEntry>,
  recruitId: string,
): RecruitingOfferFollowUpEntry {
  const createdAt = entry.createdAt || new Date().toISOString();
  const season = Math.max(2024, Math.round(entry.season ?? 2024));
  const week = Math.max(1, Math.round(entry.week ?? 1));
  return {
    id: entry.id || `offer_follow_up_${season}_${week}_${recruitId}`,
    season,
    week,
    createdAt,
    followUpType: entry.followUpType || 'Check In',
    note: entry.note || 'Offer follow-up note placeholder.',
    offerInterestDelta: Math.round(entry.offerInterestDelta ?? 0),
    decisionMomentumDelta: Math.round(entry.decisionMomentumDelta ?? 0),
    softResponseLabel: entry.softResponseLabel || 'Waiting',
  };
}

function normalizeRecruitingDecisionStageHistoryEntry(
  entry: Partial<RecruitingDecisionStageHistoryEntry>,
  recruitId: string,
): RecruitingDecisionStageHistoryEntry {
  const createdAt = entry.createdAt || new Date().toISOString();
  const season = Math.max(2024, Math.round(entry.season ?? 2024));
  const week = Math.max(1, Math.round(entry.week ?? 1));
  return {
    id: entry.id || `decision_stage_${season}_${week}_${recruitId}`,
    season,
    week,
    createdAt,
    decisionStage: entry.decisionStage || 'Monitoring Offer',
    projectedDecisionWindow: entry.projectedDecisionWindow || 'Several Weeks Away',
    finalDecisionReadinessScore: Math.max(0, Math.min(100, Math.round(entry.finalDecisionReadinessScore ?? 20))),
    note: entry.note || 'Decision stage context is still building for this offer.',
  };
}

function normalizeRecruitingDecisionResponseHistoryEntry(
  entry: Partial<RecruitingDecisionResponseHistoryEntry>,
  recruitId: string,
): RecruitingDecisionResponseHistoryEntry {
  const createdAt = entry.createdAt || new Date().toISOString();
  const season = Math.max(2024, Math.round(entry.season ?? 2024));
  const week = Math.max(1, Math.round(entry.week ?? 1));
  return {
    id: entry.id || `decision_response_${season}_${week}_${recruitId}`,
    season,
    week,
    createdAt,
    decisionResponse: entry.decisionResponse || 'No Clear Response',
    closeReadinessLabel: entry.closeReadinessLabel || 'Needs Work',
    recommendedClosingAction: entry.recommendedClosingAction || 'Maintain Contact',
    note: entry.note || 'Decision response guidance is still forming for this offer.',
  };
}

function normalizeRecruitingOfferReviewState(
  state: Partial<RecruitingOfferReviewState>,
  recruitId: string,
): RecruitingOfferReviewState {
  return {
    reviewScore: Math.max(0, Math.min(100, Math.round(state.reviewScore ?? 0))),
    reviewLabel: state.reviewLabel || 'Under Review',
    offerInterest: Math.max(0, Math.min(100, Math.round(state.offerInterest ?? 0))),
    decisionMomentum: Math.max(0, Math.min(100, Math.round(state.decisionMomentum ?? 0))),
    lastReviewedWeek: Math.max(0, Math.round(state.lastReviewedWeek ?? 0)),
    reviewHistory: (state.reviewHistory || []).map((entry) => normalizeRecruitingOfferReviewEntry(entry, recruitId)),
    latestNote: state.latestNote || 'Offer review is waiting for a future update.',
    lastFollowUpWeek: state.lastFollowUpWeek ?? null,
    followUpHistory: (state.followUpHistory || []).map((entry) => normalizeRecruitingOfferFollowUpEntry(entry, recruitId)),
    softResponseLabel: state.softResponseLabel || 'No Response Yet',
    softResponseReason: state.softResponseReason || 'The recruit has not shown a clear response yet.',
    latestFollowUpNote: state.latestFollowUpNote || 'No direct offer follow-up has been logged yet.',
    decisionStage: state.decisionStage || 'Monitoring Offer',
    decisionStageReason: state.decisionStageReason || 'The recruit is still reviewing the offer and no final decision path is available yet.',
    decisionStageUpdatedWeek: state.decisionStageUpdatedWeek ?? null,
    decisionStageHistory: (state.decisionStageHistory || []).map((entry) => normalizeRecruitingDecisionStageHistoryEntry(entry, recruitId)),
    projectedDecisionWindow: state.projectedDecisionWindow || 'Several Weeks Away',
    finalDecisionReadinessScore: Math.max(0, Math.min(100, Math.round(state.finalDecisionReadinessScore ?? 20))),
    decisionResponse: state.decisionResponse || 'No Clear Response',
    decisionResponseReason: state.decisionResponseReason || 'The recruit has not shown a clear pre-decision response yet.',
    decisionResponseUpdatedWeek: state.decisionResponseUpdatedWeek ?? null,
    decisionResponseHistory: (state.decisionResponseHistory || []).map((entry) => normalizeRecruitingDecisionResponseHistoryEntry(entry, recruitId)),
    recommendedClosingAction: state.recommendedClosingAction || 'Maintain Contact',
    closeReadinessLabel: state.closeReadinessLabel || 'Needs Work',
  };
}

function normalizeRecruitingOffer(
  offer: Partial<RecruitingOffer>,
  offerId: string,
): RecruitingOffer {
  const recruitId = offer.recruitId || 'unknown_recruit';
  return {
    offerId: offer.offerId || offerId,
    recruitId,
    status: offer.status || 'Draft',
    packageType: offer.packageType || 'Balanced Offer',
    priority: offer.priority || 'Medium',
    rolePromise: offer.rolePromise || 'No Promise',
    developmentPitch: offer.developmentPitch || 'Standard Development',
    playingTimePitch: offer.playingTimePitch || 'Earned Minutes',
    createdSeason: Math.max(2024, Math.round(offer.createdSeason ?? 2024)),
    createdWeek: Math.max(1, Math.round(offer.createdWeek ?? 1)),
    sentSeason: offer.sentSeason != null ? Math.max(2024, Math.round(offer.sentSeason)) : undefined,
    sentWeek: offer.sentWeek != null ? Math.max(1, Math.round(offer.sentWeek)) : undefined,
    updatedAt: offer.updatedAt || new Date().toISOString(),
    notes: offer.notes || [],
    projectedImpact: normalizeRecruitingOfferImpact(offer.projectedImpact),
    reviewState: offer.reviewState ? normalizeRecruitingOfferReviewState(offer.reviewState, recruitId) : undefined,
  };
}

function normalizeRecruitingState(state: Partial<RecruitingStateSnapshot> | null): RecruitingStateSnapshot {
  return {
    recruitPool: (state?.recruitPool || []).map(normalizeRecruitProspect),
    discoveredRecruitIds: state?.discoveredRecruitIds || [],
    watchlistIds: state?.watchlistIds || [],
    boardPriorities: state?.boardPriorities || {},
    boardUpdates: (state?.boardUpdates || []).map(normalizeRecruitingBoardUpdate),
    activeRecruiting: Object.fromEntries(
      Object.entries(state?.activeRecruiting || {}).map(([recruitId, contactState]) => [
        recruitId,
        normalizeRecruitingContactState(contactState || {}, recruitId),
      ]),
    ),
    offerQueue: Object.fromEntries(
      Object.entries(state?.offerQueue || {}).map(([recruitId, queueItem]) => [
        recruitId,
        normalizeRecruitingOfferQueueItem(queueItem || {}, recruitId),
      ]),
    ),
    offers: Object.fromEntries(
      Object.entries(state?.offers || {}).map(([offerId, offer]) => [
        offerId,
        normalizeRecruitingOffer(offer || {}, offerId),
      ]),
    ),
    generatedSeason: state?.generatedSeason ?? null,
    generatedWeek: state?.generatedWeek ?? null,
    generatedAt: state?.generatedAt || new Date().toISOString(),
    notes: state?.notes || 'Recruiting hub will be added next.',
  };
}

function normalizeSaveStoreState(raw: Partial<SaveStoreState> | null): SaveStoreState {
  const fallback = createInitialSaveStore();
  if (!raw) {
    return fallback;
  }
  return {
    version: raw.version || SAVE_STORE_VERSION,
    updatedAt: raw.updatedAt || new Date().toISOString(),
    activeSlotId: raw.activeSlotId ?? null,
    slots: raw.slots?.length
      ? raw.slots.map((slot, index) => ({
          slotId: slot.slotId || `slot_${index + 1}`,
          label: slot.label || `Save Slot ${index + 1}`,
          save: normalizeSave(slot.save ?? null),
          draft: normalizeDraft(slot.draft ?? null),
        }))
      : fallback.slots,
  };
}

export async function loadSaveStore(): Promise<SaveStoreLoadResult> {
  const capabilities = getStorageCapabilities();
  const parsed = await readJson<SaveStoreState>(STORAGE_KEYS.saveStore);
  if (!parsed) {
    return {
      state: createInitialSaveStore(),
      didRecover: false,
      errorMessage: null,
      isPersistentStorageAvailable: capabilities.isPersistent,
    };
  }
  try {
    return {
      state: normalizeSaveStoreState(parsed),
      didRecover: true,
      errorMessage: null,
      isPersistentStorageAvailable: capabilities.isPersistent,
    };
  } catch {
    return {
      state: createInitialSaveStore(),
      didRecover: false,
      errorMessage: 'Saved data could not be read and was reset to defaults.',
      isPersistentStorageAvailable: capabilities.isPersistent,
    };
  }
}

export async function persistSaveStore(state: SaveStoreState): Promise<SaveStorePersistResult> {
  const capabilities = getStorageCapabilities();
  const normalized = normalizeSaveStoreState({
    ...state,
    updatedAt: new Date().toISOString(),
  });
  const ok = await writeJson(STORAGE_KEYS.saveStore, normalized);
  return {
    ok,
    errorMessage: ok ? null : 'Failed to write save data.',
    isPersistentStorageAvailable: capabilities.isPersistent,
  };
}
