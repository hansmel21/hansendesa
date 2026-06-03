import { DEFENSIVE_SCHEMES, OFFENSIVE_SCHEMES } from '../data/schemes';
import { generateBoardConfidenceReport } from './boardConfidenceEngine';
import { getCpuResultsForWeek, simulatePrimaryLeagueCpuGamesForWeek, simulateSecondaryLeagueCpuGamesForWeek } from './cpuWeeklySimulationEngine';
import { generateLeagueNews } from './leagueNewsEngine';
import { applySeasonStatsAccumulation } from './playerSeasonStatsEngine';
import {
  applyWeeklyRecruitingContactUpdates,
  getActiveRecruitingSummary,
} from './recruitingContactEngine';
import {
  applyWeeklyOfferReviewUpdates,
  getOfferReviewSummary,
} from './recruitingOfferEngine';
import { applyWeeklyOfferSoftResponseUpdates, getLatestOfferFollowUpNotes } from './recruitingOfferFollowUpEngine';
import { applyWeeklyDecisionStageUpdates, getDecisionStageSummary } from './recruitingDecisionStageEngine';
import { applyWeeklyCommitments } from './commitmentEngine';
import { applyWeeklyDecisionResponseUpdates, getDecisionResponseSummary } from './recruitingDecisionResponseEngine';
import {
  applyWeeklyRecruitingBoardUpdates,
  getLatestRecruitingBoardUpdates,
  getRecruitingBoardSummaryCounts,
} from './recruitingReadinessEngine';
import { applyWeeklyPlayerDiscovery, getDiscoveredRecruits } from './playerDiscoveryEngine';
import { canScoutRecruitThisWeek, scoutRecruit } from './scoutingProgressionEngine';
import {
  getCompletedGameResultForWeek,
  getCurrentSelectedTeamGameForWeek,
  resolveCurrentSelectedTeamGameForWeek,
} from './scheduleEngine';
import { getSelectedTeamStanding } from './standingsEngine';
import { advanceCareerSaveWeek } from '../state/careerStore';
import { validateRotation } from './rotationEngine';
import { canAdvanceWeek, getCurrentSeasonLabel, getMaxAdvanceWeek, getNextWeekNumber, isAwardsPhase } from './seasonEngine';
import { computeSeasonAwards } from './seasonAwardsEngine';
import type {
  CareerSave,
  WeeklyContextSnapshot,
  WeeklySummaryRotationStatus,
  WeeklySummarySnapshot,
} from '../models/CareerSave';
import {
  getSelectedTeamFromCareerSave,
  getSelectedTeamStandingFromCareerSave,
  updateCareerSaveWeeklyContext,
} from '../state/careerStore';

export interface RotationReadinessSummary {
  hasSavedRotation: boolean;
  isValid: boolean;
  status: 'missing' | 'warning' | 'ready';
  message: string;
  warnings: string[];
  totalMinutes: number | null;
  starterCount: number;
}

export interface SelectedTeamWeeklyContext {
  coachName: string;
  selectedTeamName: string;
  leagueLevel: string;
  currentSeason: number;
  currentSeasonLabel: string;
  currentWeek: number;
  nextWeek: number;
  canAdvanceWeek: boolean;
  currentStandingLabel: string;
  boardExpectations: string[];
  jobSecurity: string;
  preferredOffensiveSchemeLabel: string;
  preferredDefensiveSchemeLabel: string;
  hasSavedRotation: boolean;
}

export interface WeeklyPlaceholderEvents {
  recentResults: string[];
  otherResults: string[];
  leagueNews: string[];
  playerDevelopmentNotes: string[];
  recruitingUpdates: string[];
  boardConfidence: string[];
}

export interface CurrentWeekSummary {
  headline: string;
  subheadline: string;
  context: SelectedTeamWeeklyContext;
  weeklyContext: WeeklyContextSnapshot;
  rotationReadiness: RotationReadinessSummary;
  placeholders: WeeklyPlaceholderEvents;
}

export interface AdvanceWeekResult {
  ok: boolean;
  blockedReason?: 'missingCareer' | 'missingTeam' | 'missingRotation' | 'seasonComplete' | 'pendingGame' | 'missingWeeklyContext';
  message: string;
  warnings: string[];
  nextCareerSave?: CareerSave;
  weeklySummary?: WeeklySummarySnapshot;
}

interface WeeklyCompletionSummary {
  cpuGamesSimulated: number;
  notableCpuResult: string | null;
}

export function getLatestWeeklySummary(careerSave: CareerSave): WeeklySummarySnapshot | null {
  return careerSave.state.weeklySummaries[careerSave.state.weeklySummaries.length - 1] || null;
}

export function buildWeeklyContextSnapshot(
  careerSave: CareerSave,
  week = careerSave.state.week,
  rotationReadinessOverride?: RotationReadinessSummary,
): WeeklyContextSnapshot {
  const rotationReadiness = rotationReadinessOverride || getRotationReadiness(careerSave);
  const gameResolution = resolveCurrentSelectedTeamGameForWeek(careerSave, week);
  const upcomingGame = gameResolution.game;

  return {
    currentWeek: week,
    generatedAt: new Date().toISOString(),
    upcomingGame,
    previewNotes: upcomingGame
      ? [
        upcomingGame.previewNote,
        upcomingGame.opponentProjectedStanding
          ? `${upcomingGame.opponentTeamName} is projected around rank #${upcomingGame.opponentProjectedStanding}.`
          : 'Projected standings context will improve once schedule and simulation are connected.',
      ]
      : [gameResolution.errorMessage || 'No upcoming opponent is available for this week yet.'],
    rotationReadiness: rotationReadiness.status,
    boardConfidencePlaceholder: 'Board confidence is being tracked, but performance evaluation will activate after real match results are connected.',
  };
}

export function getEffectiveWeeklyContext(careerSave: CareerSave): WeeklyContextSnapshot {
  const persistedContext = careerSave.state.weeklyContext;
  if (persistedContext && persistedContext.currentWeek === careerSave.state.week) {
    return {
      ...persistedContext,
      upcomingGame: resolveCurrentSelectedTeamGameForWeek(careerSave, careerSave.state.week).game,
      generatedAt: persistedContext.generatedAt || new Date().toISOString(),
    };
  }
  return buildWeeklyContextSnapshot(careerSave, careerSave.state.week);
}

export function getRotationReadiness(careerSave: CareerSave): RotationReadinessSummary {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam?.rotation) {
    return {
      hasSavedRotation: false,
      isValid: false,
      status: 'missing',
      message: 'No saved rotation yet. Set your rotation before simulating games.',
      warnings: ['No saved rotation yet. Set your rotation before simulating games.'],
      totalMinutes: null,
      starterCount: 0,
    };
  }

  const validatedRotation = validateRotation(selectedTeam.rotation, selectedTeam.roster || []);
  const starterCount = validatedRotation.slots.filter((slot) => slot.isStarter).length;
  if (validatedRotation.warnings.length) {
    return {
      hasSavedRotation: true,
      isValid: validatedRotation.isValid,
      status: 'warning',
      message: 'Rotation saved with warnings. Review before simulating games.',
      warnings: validatedRotation.warnings,
      totalMinutes: validatedRotation.totalMinutes,
      starterCount,
    };
  }

  return {
    hasSavedRotation: true,
    isValid: true,
    status: 'ready',
    message: 'Rotation ready.',
    warnings: [],
    totalMinutes: validatedRotation.totalMinutes,
    starterCount,
  };
}

export function getSelectedTeamWeeklyContext(careerSave: CareerSave): SelectedTeamWeeklyContext {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  const standing = getSelectedTeamStanding(careerSave) || getSelectedTeamStandingFromCareerSave(careerSave);
  const rotationReadiness = getRotationReadiness(careerSave);

  return {
    coachName: careerSave.coach.name,
    selectedTeamName: selectedTeam?.name || 'No selected team',
    leagueLevel: selectedTeam?.leagueLevel || 'unknown',
    currentSeason: careerSave.state.season,
    currentSeasonLabel: getCurrentSeasonLabel(careerSave),
    currentWeek: careerSave.state.week,
    nextWeek: getNextWeekNumber(careerSave),
    canAdvanceWeek: canAdvanceWeek(careerSave),
    currentStandingLabel: standing ? `#${standing.rank} · ${standing.wins}-${standing.losses}` : 'Not available yet',
    boardExpectations: careerSave.acceptedContract.boardExpectations || [],
    jobSecurity: careerSave.acceptedContract.jobSecurityLabel || careerSave.state.jobState?.jobSecurity || 'Not assigned',
    preferredOffensiveSchemeLabel: careerSave.preferredOffensiveScheme
      ? OFFENSIVE_SCHEMES[careerSave.preferredOffensiveScheme].label
      : '—',
    preferredDefensiveSchemeLabel: careerSave.preferredDefensiveScheme
      ? DEFENSIVE_SCHEMES[careerSave.preferredDefensiveScheme].label
      : '—',
    hasSavedRotation: rotationReadiness.hasSavedRotation,
  };
}

export function buildWeeklyPlaceholderEvents(careerSave: CareerSave): WeeklyPlaceholderEvents {
  const context = getSelectedTeamWeeklyContext(careerSave);
  const latestSummary = getLatestWeeklySummary(careerSave);
  const currentWeekResult = getCompletedGameResultForWeek(careerSave, careerSave.state.week);
  const latestCompletedResult = careerSave.state.completedGames[careerSave.state.completedGames.length - 1] || null;
  const latestResolvedWeek = latestSummary?.week || (currentWeekResult ? careerSave.state.week : null);
  const cpuResults = latestResolvedWeek ? getCpuResultsForWeek(careerSave, latestResolvedWeek) : [];
  const recruitingCounts = getRecruitingBoardSummaryCounts(careerSave);
  const discoveredPlayers = getDiscoveredRecruits(careerSave);
  const activeRecruitingSummary = getActiveRecruitingSummary(careerSave);
  const offerReviewSummary = getOfferReviewSummary(careerSave);
  const latestFollowUpNotes = getLatestOfferFollowUpNotes(careerSave, 3);
  const decisionStageSummary = getDecisionStageSummary(careerSave);
  const decisionResponseSummary = getDecisionResponseSummary(careerSave);
  const recruitingUpdates = getLatestRecruitingBoardUpdates(careerSave, 3);

  return {
    recentResults: currentWeekResult
      ? [
        currentWeekResult.summaryText,
        ...currentWeekResult.keyFactors,
      ]
      : latestCompletedResult
        ? [
          `Latest completed game: ${latestCompletedResult.homeScore}-${latestCompletedResult.awayScore}`,
          latestCompletedResult.summaryText,
        ]
        : latestSummary
          ? [`Latest summary: ${latestSummary.headline}`, latestSummary.summaryText]
          : ['No official results yet for the selected team.', 'Recent results will populate after you complete the scheduled game.'],
    otherResults: cpuResults.length
      ? cpuResults.slice(0, 3).map((result) => `${result.summaryText}`)
      : ['Other league results will appear here once CPU weekly simulation runs for the completed week.'],
    leagueNews: generateLeagueNews(careerSave),
    playerDevelopmentNotes: [
      'Player development notes will appear here once weekly progression is connected.',
      'No player ratings are being changed in this pass.',
    ],
    recruitingUpdates: recruitingCounts.watchlistedCount
      ? [
        `Discovered players: ${discoveredPlayers.length}.`,
        `Watchlisted recruits: ${recruitingCounts.watchlistedCount}.`,
        `Ready to pursue: ${recruitingCounts.readyToPursueCount}.`,
        `Need more scouting: ${recruitingCounts.scoutMoreFirstCount}.`,
        `Active recruiting threads: ${activeRecruitingSummary.activeRecruitCount}.`,
        `Warm leads: ${activeRecruitingSummary.warmLeadsCount}.`,
        `Needs follow-up: ${activeRecruitingSummary.needsFollowUpCount}.`,
        `Draft offers: ${offerReviewSummary.draftCount}.`,
        `Prepared offers: ${offerReviewSummary.preparedCount}.`,
        `Sent or under review offers: ${offerReviewSummary.sentCount + offerReviewSummary.underReviewCount}.`,
        `Offer follow-up targets: ${offerReviewSummary.needsFollowUpCount}.`,
        `Offers near decision: ${decisionStageSummary.offersNearDecisionCount}.`,
        `Stalled decision offers: ${decisionStageSummary.stalledDecisionOffersCount}.`,
        `Very-close offers: ${decisionResponseSummary.veryCloseOffersCount}.`,
        `Offers needing reassurance: ${decisionResponseSummary.offersNeedingReassuranceCount}.`,
        ...recruitingUpdates.map((update) => `${update.recruitName}: ${update.suggestedAction}. ${update.readinessLabel}.`),
        ...activeRecruitingSummary.latestContactNotes.map((note) => note),
        ...offerReviewSummary.latestReviewNotes,
        ...latestFollowUpNotes,
        ...decisionStageSummary.latestDecisionNotes,
        ...decisionResponseSummary.latestDecisionResponseNotes,
      ]
      : [
        discoveredPlayers.length
          ? `Scouting has surfaced ${discoveredPlayers.length} discovered player${discoveredPlayers.length === 1 ? '' : 's'}.`
          : 'Hire a scout and start an assignment to build your discovered-player pool.',
      ],
    boardConfidence: generateBoardConfidenceReport(careerSave).messages,
  };
}

export function getCurrentWeekSummary(careerSave: CareerSave): CurrentWeekSummary {
  const context = getSelectedTeamWeeklyContext(careerSave);
  const weeklyContext = getEffectiveWeeklyContext(careerSave);
  const rotationReadiness = getRotationReadiness(careerSave);
  const placeholders = buildWeeklyPlaceholderEvents(careerSave);

  return {
    headline: `${context.selectedTeamName} · Week ${context.currentWeek}`,
    subheadline: `${context.coachName} · ${context.currentSeasonLabel} · ${context.currentStandingLabel}`,
    context,
    weeklyContext,
    rotationReadiness,
    placeholders,
  };
}

function buildAdvanceWeekEvents(
  rotationReadiness: RotationReadinessSummary,
  hasCompletedGame: boolean,
  completionSummary: WeeklyCompletionSummary,
  scoutingMissionCount: number,
): string[] {
  return [
    'Rotation checked',
    'Board reviewed team direction',
    scoutingMissionCount ? `${scoutingMissionCount} scouting assignment${scoutingMissionCount === 1 ? '' : 's'} progressed.` : 'Scouting department waiting for assignments',
    hasCompletedGame ? 'Native quick game simulation completed and saved' : 'No official match simulation yet',
    completionSummary.cpuGamesSimulated
      ? `${completionSummary.cpuGamesSimulated} additional primary league CPU games were simulated`
      : 'No additional primary league CPU games were needed before advancing',
    completionSummary.notableCpuResult || 'Notable CPU league results will become richer in a later pass.',
    rotationReadiness.status === 'warning'
      ? 'Rotation warnings were carried into the next week'
      : 'Rotation state preserved for the next week',
  ];
}

function buildAdvanceWeekNotes(rotationReadiness: RotationReadinessSummary): string[] {
  if (rotationReadiness.warnings.length) {
    return [...rotationReadiness.warnings];
  }
  return [
    'Selected team result, roster, and saved rotation were preserved.',
    'Primary league CPU games were checked before the week advanced.',
  ];
}

function buildWeeklySummarySnapshot(
  careerSave: CareerSave,
  rotationReadiness: RotationReadinessSummary,
  completionSummary: WeeklyCompletionSummary,
): WeeklySummarySnapshot {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  const currentWeekResult = getCompletedGameResultForWeek(careerSave, careerSave.state.week);
  const selectedTeamName = selectedTeam?.name || 'Unknown Team';
  const selectedTeamId = selectedTeam?.id || careerSave.selectedTeamId;
  const currentWeek = careerSave.state.week;
  const createdAt = new Date().toISOString();
  const rotationStatus: WeeklySummaryRotationStatus = rotationReadiness.status;

  return {
    id: `weekly_summary_${careerSave.state.season}_${currentWeek}_${selectedTeamId}_${createdAt}`,
    season: careerSave.state.season,
    week: currentWeek,
    createdAt,
    selectedTeamId,
    selectedTeamName,
    headline: `Week ${currentWeek} Summary`,
    summaryText: currentWeekResult
      ? currentWeekResult.summaryText
      : 'Your team completed the week and the native weekly state was preserved.',
    rotationStatus,
    events: currentWeekResult
      ? [...currentWeekResult.keyFactors, ...buildAdvanceWeekEvents(rotationReadiness, true, completionSummary, careerSave.state.scoutingMissions.length)]
      : buildAdvanceWeekEvents(rotationReadiness, false, completionSummary, careerSave.state.scoutingMissions.length),
    notes: currentWeekResult
      ? [
        currentWeekResult.selectedGamePlanUsed
          ? 'A saved projected game plan was used in the quick simulation.'
          : 'The quick simulation used the projected default coaching approach.',
        completionSummary.cpuGamesSimulated
          ? `Primary league CPU results were added for Week ${currentWeek}.`
          : `No new primary league CPU results were needed for Week ${currentWeek}.`,
        ...buildAdvanceWeekNotes(rotationReadiness),
      ]
      : buildAdvanceWeekNotes(rotationReadiness),
  };
}

function applyWeeklyScoutingProgression(careerSave: CareerSave): CareerSave {
  const missions = careerSave.state.scoutingMissions || [];
  let current = careerSave;
  for (const mission of missions) {
    if (mission.status !== 'active') continue;
    for (const recruitId of mission.visiblePlayerIds) {
      if (canScoutRecruitThisWeek(current, recruitId)) {
        const result = scoutRecruit(current, recruitId);
        if (result.ok && result.nextCareerSave) {
          current = result.nextCareerSave;
        }
      }
    }
  }
  return current;
}

export function advanceWeek(careerSave: CareerSave | null): AdvanceWeekResult {
  if (!careerSave) {
    return {
      ok: false,
      blockedReason: 'missingCareer',
      message: 'No active career save is loaded.',
      warnings: [],
    };
  }

  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) {
    return {
      ok: false,
      blockedReason: 'missingTeam',
      message: 'The selected team could not be found in this career save.',
      warnings: [],
    };
  }

  if (!canAdvanceWeek(careerSave)) {
    return {
      ok: false,
      blockedReason: 'seasonComplete',
      message: `The placeholder regular season currently ends at Week ${getMaxAdvanceWeek(careerSave)}.`,
      warnings: [],
    };
  }

  const rotationReadiness = getRotationReadiness(careerSave);
  if (!rotationReadiness.hasSavedRotation) {
    return {
      ok: false,
      blockedReason: 'missingRotation',
      message: 'Set your rotation before advancing the week.',
      warnings: rotationReadiness.warnings,
    };
  }

  const currentWeekGame = getCurrentSelectedTeamGameForWeek(careerSave, careerSave.state.week);
  if (!currentWeekGame) {
    return {
      ok: false,
      blockedReason: 'missingWeeklyContext',
      message: 'A valid scheduled game context could not be confirmed for the current week. Reopen Weekly Summary or Scheduled Game Details before advancing.',
      warnings: [],
    };
  }

  const hasCompletedSelectedTeamGame = Boolean(
    getCompletedGameResultForWeek(careerSave, careerSave.state.week)
    || currentWeekGame.played
    || currentWeekGame.status === 'completed',
  );
  if (!hasCompletedSelectedTeamGame) {
    return {
      ok: false,
      blockedReason: 'pendingGame',
      message: 'Simulate the scheduled game before advancing the week.',
      warnings: [],
    };
  }

  const selectedTeamForSim = getSelectedTeamFromCareerSave(careerSave);
  const cpuSimulation = selectedTeamForSim?.leagueLevel === 'secondary'
    ? simulateSecondaryLeagueCpuGamesForWeek(careerSave, careerSave.state.week)
    : simulatePrimaryLeagueCpuGamesForWeek(careerSave, careerSave.state.week);
  const completionSummary: WeeklyCompletionSummary = {
    cpuGamesSimulated: cpuSimulation.simulatedGames,
    notableCpuResult: cpuSimulation.notableResult,
  };

  const discoveryUpdatedCareerSave = applyWeeklyPlayerDiscovery(cpuSimulation.nextCareerSave);
  const scoutingProgressedCareerSave = applyWeeklyScoutingProgression(discoveryUpdatedCareerSave.nextCareerSave);
  const recruitingUpdatedCareerSave = applyWeeklyRecruitingBoardUpdates(scoutingProgressedCareerSave);
  const recruitingContactUpdatedCareerSave = applyWeeklyRecruitingContactUpdates(recruitingUpdatedCareerSave);
  const offerReviewedCareerSave = applyWeeklyOfferReviewUpdates(recruitingContactUpdatedCareerSave);
  const offerSoftResponseCareerSave = applyWeeklyOfferSoftResponseUpdates(offerReviewedCareerSave);
  const decisionStageUpdatedCareerSave = applyWeeklyDecisionStageUpdates(offerSoftResponseCareerSave);
  const decisionResponseUpdatedCareerSave = applyWeeklyDecisionResponseUpdates(decisionStageUpdatedCareerSave);
  const commitmentUpdatedCareerSave = applyWeeklyCommitments(decisionResponseUpdatedCareerSave);
  const statsAccumulatedCareerSave = applySeasonStatsAccumulation(commitmentUpdatedCareerSave);
  const weeklySummary = buildWeeklySummarySnapshot(statsAccumulatedCareerSave, rotationReadiness, completionSummary);
  const nextWeek = getNextWeekNumber(careerSave);
  const advancedCareerSave = advanceCareerSaveWeek(statsAccumulatedCareerSave, nextWeek, weeklySummary);
  const refreshedWeeklyContext = buildWeeklyContextSnapshot(advancedCareerSave, nextWeek);
  const contextCareerSave = updateCareerSaveWeeklyContext(advancedCareerSave, refreshedWeeklyContext);

  // Compute season awards when regular season ends (week 34)
  const nextCareerSave = isAwardsPhase(contextCareerSave)
    ? { ...contextCareerSave, state: { ...contextCareerSave.state, seasonAwards: computeSeasonAwards(contextCareerSave), seasonPhase: 'awardsAndSigning' as const } }
    : contextCareerSave;
  return {
    ok: true,
    message: rotationReadiness.warnings.length
      ? `Advanced to Week ${nextWeek}. Rotation warnings were preserved, ${cpuSimulation.simulatedGames} primary league CPU games were finalized, and scouting progressed.`
      : `Advanced to Week ${nextWeek}. ${cpuSimulation.simulatedGames} primary league CPU games were finalized and scouting progressed.`,
    warnings: rotationReadiness.warnings,
    nextCareerSave,
    weeklySummary,
  };
}
