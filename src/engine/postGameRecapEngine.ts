import type { CareerSave } from '../models/CareerSave';
import type { PlayerGameStats } from '../models/Game';
import type { ProjectedGamePlan } from '../models/Schedule';
import { getSelectedTeamFromCareerSave } from '../state/careerStore';
import { getSelectedTeamGameHistoryEntryById } from './gameHistoryEngine';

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
  resultLabel: 'Win' | 'Loss';
  finalScoreLabel: string;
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

  const margin = entry.selectedTeamScore - entry.opponentScore;
  const totalPoints = entry.selectedTeamScore + entry.opponentScore;
  const selectedTeamBoxScore = (completedGame?.playerStats || []).filter((stat) => stat.teamId === entry.selectedTeamId);
  const opponentBoxScore = (completedGame?.playerStats || []).filter((stat) => stat.teamId === entry.opponentTeamId);

  return {
    gameId: entry.gameId,
    headline: `Week ${entry.week} Recap`,
    subheadline: `${entry.selectedTeamName} ${entry.resultLabel === 'Win' ? 'vs' : 'against'} ${entry.opponentName} · ${entry.venueLabel}`,
    selectedTeamName: entry.selectedTeamName,
    opponentName: entry.opponentName,
    resultLabel: entry.resultLabel,
    finalScoreLabel: entry.finalScoreLabel,
    venueLabel: entry.venueLabel,
    season: entry.season,
    week: entry.week,
    summaryText: entry.resultSummary,
    keyFactors: entry.keyFactors,
    statCards: [
      {
        label: 'Result',
        value: entry.resultLabel,
        tone: entry.resultLabel === 'Win' ? 'positive' : 'warning',
        caption: `${entry.selectedTeamName} ${entry.resultLabel === 'Win' ? 'closed the game out' : 'came up short'} in the native quick sim.`,
      },
      {
        label: 'Margin',
        value: `${margin > 0 ? '+' : ''}${margin}`,
        tone: getMarginTone(margin),
        caption: 'Selected-team score minus opponent score.',
      },
      {
        label: 'Points Scored',
        value: String(entry.selectedTeamScore),
        tone: entry.selectedTeamScore >= 85 ? 'positive' : entry.selectedTeamScore <= 70 ? 'warning' : 'neutral',
        caption: 'Selected-team output in the 40-minute quick simulation.',
      },
      {
        label: 'Points Allowed',
        value: String(entry.opponentScore),
        tone: entry.opponentScore <= 72 ? 'positive' : entry.opponentScore >= 85 ? 'warning' : 'neutral',
        caption: 'Opponent scoring allowed in the quick simulation.',
      },
      {
        label: 'Total Points',
        value: String(totalPoints),
        tone: totalPoints >= 175 ? 'positive' : totalPoints <= 145 ? 'warning' : 'neutral',
        caption: 'Combined scoring environment for the game shell.',
      },
      {
        label: 'Venue',
        value: entry.venueLabel,
        tone: 'neutral',
        caption: `The selected team played this game on the ${entry.venueLabel.toLowerCase()} floor.`,
      },
    ],
    gamePlanSummary: getGamePlanSummary(entry.selectedGamePlanUsed),
    coachingReview: entry.selectedGamePlanUsed?.coachingNote || 'Detailed tactical review is still lightweight, but saved box scores are now connected for completed selected-team games.',
    selectedTeamBoxScore,
    opponentBoxScore,
    nextStepNotes: [
      selectedTeamBoxScore.length
        ? 'Basic player box scores were saved at simulation time for this selected-team game.'
        : 'No player box score was saved for this game.',
      'Possession-by-possession flow and live visuals remain intentionally deferred.',
      `The next scheduled week continues from the same saved career without altering the legacy prototype flow.`,
    ],
  };
}
