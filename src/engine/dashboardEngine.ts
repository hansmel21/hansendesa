import type { CareerSave } from '../models/CareerSave';
import { getSelectedTeamFromCareerSave } from '../state/careerStore';
import type { SelectedTeamGameHistoryEntry } from './gameHistoryEngine';
import { getLatestSelectedTeamGameHistoryEntry, getSelectedTeamGameHistory } from './gameHistoryEngine';
import { getSelectedTeamRecord, getSelectedTeamStanding } from './standingsEngine';
import { getCurrentWeekSummary, getSelectedTeamWeeklyContext } from './weeklySimulationEngine';

export interface DashboardRecordSummary {
  wins: number;
  losses: number;
  currentSeason: number;
  currentWeek: number;
  lastResultLabel: string;
  standingLabel: string;
}

export interface DashboardTimelineItem {
  id: string;
  season: number;
  week: number;
  headline: string;
  summaryText: string;
  opponentName: string | null;
  finalScoreLabel: string | null;
  resultLabel: 'Win' | 'Loss' | null;
  gameId: string | null;
  hasCompletedGame: boolean;
  actionLabel: string;
}

export interface DashboardSummary {
  coachName: string;
  coachAge: number | null;
  coachNationality: string;
  selectedTeamName: string;
  leagueLevel: string;
  currentSeason: number;
  currentWeek: number;
  jobSecurity: string;
  preferredOffense: string;
  preferredDefense: string;
  boardExpectations: string[];
  recordSummary: DashboardRecordSummary;
  latestResult: SelectedTeamGameHistoryEntry | null;
  recentTimeline: DashboardTimelineItem[];
}

function buildTimelineItemFromGame(entry: SelectedTeamGameHistoryEntry): DashboardTimelineItem {
  return {
    id: `timeline_${entry.season}_${entry.week}_${entry.gameId}`,
    season: entry.season,
    week: entry.week,
    headline: `Week ${entry.week} Summary`,
    summaryText: entry.resultSummary,
    opponentName: entry.opponentName,
    finalScoreLabel: entry.finalScoreLabel,
    resultLabel: entry.resultLabel,
    gameId: entry.gameId,
    hasCompletedGame: true,
    actionLabel: 'Open Recap',
  };
}

function getPlaceholderCurrentWeekTimelineItem(careerSave: CareerSave): DashboardTimelineItem {
  const weeklySummary = getCurrentWeekSummary(careerSave);
  const upcomingGame = weeklySummary.weeklyContext.upcomingGame;

  return {
    id: `timeline_current_${careerSave.state.season}_${careerSave.state.week}`,
    season: careerSave.state.season,
    week: careerSave.state.week,
    headline: weeklySummary.headline,
    summaryText: upcomingGame?.played || upcomingGame?.status === 'completed'
      ? upcomingGame.resultSummary || 'The current week game has been completed. Open Weekly Summary for more context.'
      : 'Current week is in progress. Open Weekly Summary to manage the scheduled game and weekly flow.',
    opponentName: upcomingGame?.opponentTeamName || null,
    finalScoreLabel: upcomingGame?.homeScore != null && upcomingGame.awayScore != null
      ? `${upcomingGame.homeScore}-${upcomingGame.awayScore}`
      : null,
    resultLabel: null,
    gameId: null,
    hasCompletedGame: false,
    actionLabel: 'Open Weekly Summary',
  };
}

export function getLatestResultForDashboard(careerSave: CareerSave): SelectedTeamGameHistoryEntry | null {
  return getLatestSelectedTeamGameHistoryEntry(careerSave);
}

export function getCareerRecordSummary(careerSave: CareerSave): DashboardRecordSummary {
  const history = getSelectedTeamGameHistory(careerSave);
  const selectedTeamRecord = getSelectedTeamRecord(careerSave);
  const standing = getSelectedTeamStanding(careerSave);
  const wins = selectedTeamRecord?.wins || 0;
  const losses = selectedTeamRecord?.losses || 0;
  const latestResult = history[0] || null;

  return {
    wins,
    losses,
    currentSeason: careerSave.state.season,
    currentWeek: careerSave.state.week,
    lastResultLabel: latestResult
      ? `${latestResult.resultLabel} vs ${latestResult.opponentName} (${latestResult.finalScoreLabel})`
      : 'No completed result yet',
    standingLabel: standing
      ? `#${standing.rank} · ${wins}-${losses}`
      : 'Not ranked yet',
  };
}

export function getRecentTimelineItems(careerSave: CareerSave, limit = 4): DashboardTimelineItem[] {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  const timelineMap = new Map<string, DashboardTimelineItem>();

  getSelectedTeamGameHistory(careerSave).forEach((entry) => {
    timelineMap.set(`${entry.season}:${entry.week}`, buildTimelineItemFromGame(entry));
  });

  careerSave.state.weeklySummaries
    .filter((summary) => !selectedTeam || summary.selectedTeamId === selectedTeam.id)
    .forEach((summary) => {
      const key = `${summary.season}:${summary.week}`;
      const existing = timelineMap.get(key);
      if (existing) {
        timelineMap.set(key, {
          ...existing,
          headline: summary.headline,
          summaryText: summary.summaryText,
        });
        return;
      }

      timelineMap.set(key, {
        id: `timeline_${summary.season}_${summary.week}_${summary.id}`,
        season: summary.season,
        week: summary.week,
        headline: summary.headline,
        summaryText: summary.summaryText,
        opponentName: null,
        finalScoreLabel: null,
        resultLabel: null,
        gameId: null,
        hasCompletedGame: false,
        actionLabel: 'Open Weekly Summary',
      });
    });

  if (!timelineMap.size) {
    return [];
  }

  const currentWeekKey = `${careerSave.state.season}:${careerSave.state.week}`;
  if (!timelineMap.has(currentWeekKey)) {
    timelineMap.set(currentWeekKey, getPlaceholderCurrentWeekTimelineItem(careerSave));
  }

  return [...timelineMap.values()]
    .sort((left, right) => {
      if (right.season !== left.season) {
        return right.season - left.season;
      }
      return right.week - left.week;
    })
    .slice(0, Math.max(1, limit));
}

export function getDashboardSummary(careerSave: CareerSave): DashboardSummary {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  const weeklyContext = getSelectedTeamWeeklyContext(careerSave);

  return {
    coachName: careerSave.coach.name,
    coachAge: careerSave.coach.age || null,
    coachNationality: careerSave.coach.nationality || '—',
    selectedTeamName: selectedTeam?.name || '—',
    leagueLevel: selectedTeam?.leagueLevel || '—',
    currentSeason: careerSave.state.season,
    currentWeek: careerSave.state.week,
    jobSecurity: weeklyContext.jobSecurity,
    preferredOffense: weeklyContext.preferredOffensiveSchemeLabel,
    preferredDefense: weeklyContext.preferredDefensiveSchemeLabel,
    boardExpectations: weeklyContext.boardExpectations,
    recordSummary: getCareerRecordSummary(careerSave),
    latestResult: getLatestResultForDashboard(careerSave),
    recentTimeline: getRecentTimelineItems(careerSave, 4),
  };
}
