import type { CareerSave } from '../models/CareerSave';
import type { PlayerGameStats, PlayByPlayEvent, TeamGameStats } from '../models/Game';
import type { ProjectedGamePlan } from '../models/Schedule';
import { getSelectedTeamFromCareerSave } from '../state/careerStore';
import { getSelectedTeamGameHistoryEntryById } from './gameHistoryEngine';
import { getPlayByPlayHighlights } from './playByPlayEngine';

export interface RecapStatSnapshot {
  label: string;
  value: string;
  tone: 'positive' | 'warning' | 'neutral';
  caption: string;
}

export interface PostGameRecapViewModel {
  gameId: string;
  headline: string;
  subheadline: string;
  selectedTeamName: string;
  opponentName: string;
  selectedTeamColor: string;
  opponentTeamColor: string;
  resultLabel: 'Win' | 'Loss';
  finalScoreLabel: string;
  selectedTeamScore: number;
  opponentScore: number;
  venueLabel: 'Home' | 'Away';
  season: number;
  week: number;
  summaryText: string;
  keyFactors: string[];
  statCards: RecapStatSnapshot[];
  gamePlanSummary: string;
  coachingReview: string;
  selectedTeamBoxScore: PlayerGameStats[];
  opponentBoxScore: PlayerGameStats[];
  selectedTeamTotals: TeamGameStats | null;
  opponentTeamTotals: TeamGameStats | null;
  playByPlayHighlights: PlayByPlayEvent[];
  nextStepNotes: string[];
}

function getMarginTone(margin: number): RecapStatSnapshot['tone'] {
  if (margin >= 1) return 'positive';
  if (margin <= -1) return 'warning';
  return 'neutral';
}

function getGamePlanSummary(selectedGamePlanUsed: ProjectedGamePlan | null): string {
  if (!selectedGamePlanUsed) {
    return 'No saved game plan was attached to this result. The simulation used the projected default coaching approach.';
  }
  return `Saved game plan: ${selectedGamePlanUsed.offensiveFocus} on offense, ${selectedGamePlanUsed.defensiveFocus} on defense, with ${selectedGamePlanUsed.rotationEmphasis.toLowerCase()}.`;
}

export function getPostGameRecap(
  careerSave: CareerSave,
  gameId: string | null | undefined,
): PostGameRecapViewModel | null {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  const entry = getSelectedTeamGameHistoryEntryById(careerSave, gameId);
  const completedGame = careerSave.state.completedGames.find((game) => game.gameId === gameId) || null;
  if (!selectedTeam || !entry) {
    return null;
  }

  const opponentTeam = careerSave.state.teams.find((team) => team.id === entry.opponentTeamId) || null;
  const margin = entry.selectedTeamScore - entry.opponentScore;
  const selectedTeamBoxScore = completedGame?.playerStats.filter((stat) => stat.teamId === entry.selectedTeamId) || [];
  const opponentBoxScore = completedGame?.playerStats.filter((stat) => stat.teamId === entry.opponentTeamId) || [];
  const selectedTeamTotals = completedGame?.teamStats?.[entry.selectedTeamId] || null;
  const opponentTeamTotals = completedGame?.teamStats?.[entry.opponentTeamId] || null;
  const playByPlayHighlights = completedGame?.playByPlay?.length ? getPlayByPlayHighlights(completedGame.playByPlay, 8) : [];

  return {
    gameId: entry.gameId,
    headline: `Week ${entry.week} Recap`,
    subheadline: `${entry.selectedTeamName} ${entry.resultLabel === 'Win' ? 'vs' : 'against'} ${entry.opponentName} · ${entry.venueLabel}`,
    selectedTeamName: entry.selectedTeamName,
    opponentName: entry.opponentName,
    selectedTeamColor: selectedTeam.primaryColor || '#1D1D22',
    opponentTeamColor: opponentTeam?.primaryColor || '#1D1D22',
    resultLabel: entry.resultLabel,
    finalScoreLabel: entry.finalScoreLabel,
    selectedTeamScore: entry.selectedTeamScore,
    opponentScore: entry.opponentScore,
    venueLabel: entry.venueLabel,
    season: entry.season,
    week: entry.week,
    summaryText: entry.resultSummary,
    keyFactors: entry.keyFactors,
    statCards: [
      {
        label: 'Margin',
        value: `${margin > 0 ? '+' : ''}${margin}`,
        tone: getMarginTone(margin),
        caption: 'Selected-team score minus opponent score.',
      },
      {
        label: 'FG',
        value: selectedTeamTotals ? `${selectedTeamTotals.fgm}/${selectedTeamTotals.fga}` : '—',
        tone: 'neutral',
        caption: 'Selected team field-goal line.',
      },
      {
        label: '3PT',
        value: selectedTeamTotals ? `${selectedTeamTotals.threePm}/${selectedTeamTotals.threePa}` : '—',
        tone: 'neutral',
        caption: 'Selected team three-point line.',
      },
      {
        label: 'FT',
        value: selectedTeamTotals ? `${selectedTeamTotals.ftm}/${selectedTeamTotals.fta}` : '—',
        tone: 'neutral',
        caption: 'Selected team free-throw line.',
      },
      {
        label: 'TO',
        value: selectedTeamTotals ? String(selectedTeamTotals.turnovers) : '—',
        tone: 'neutral',
        caption: 'Selected team turnovers.',
      },
    ],
    gamePlanSummary: getGamePlanSummary(entry.selectedGamePlanUsed),
    coachingReview: entry.selectedGamePlanUsed?.coachingNote || 'The simulation used the projected default coaching approach.',
    selectedTeamBoxScore,
    opponentBoxScore,
    selectedTeamTotals,
    opponentTeamTotals,
    playByPlayHighlights,
    nextStepNotes: [
      selectedTeamBoxScore.length
        ? 'Basic player box scores were saved at simulation time for this selected-team game.'
        : 'No player box score was saved for this game.',
      `The next scheduled week continues from the same saved career without altering the legacy prototype flow.`,
    ],
  };
}
