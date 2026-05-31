import type { CareerSave } from '../models/CareerSave';
import type { Player } from '../models/Player';
import { getSelectedTeamFromCareerSave } from '../state/careerStore';
import { buildLineupAnalysis } from './lineupAnalysisEngine';
import { getLatestSelectedTeamGameHistoryEntry } from './gameHistoryEngine';
import type { SelectedTeamPlayerSeasonStatsRow } from './playerSeasonStatsEngine';
import { getSelectedTeamSeasonStatsSummary } from './playerSeasonStatsEngine';
import { getSelectedTeamRecord } from './standingsEngine';
import { getPlayerFormLabel, getPlayerRecentAverages } from './playerTrendEngine';
import { getRotationReadiness } from './weeklySimulationEngine';

export interface TeamLeaderEntry {
  key:
    | 'points'
    | 'rebounds'
    | 'assists'
    | 'steals'
    | 'blocks'
    | 'minutes'
    | 'shooting'
    | 'hottest'
    | 'review';
  label: string;
  playerId: string;
  playerName: string;
  position: Player['primaryPosition'];
  value: string;
  note: string;
}

export interface TeamPerformanceSnapshotViewModel {
  teamName: string;
  recordLabel: string;
  currentWeek: number;
  lastResultLabel: string;
  topScorer: TeamLeaderEntry | null;
  topRebounder: TeamLeaderEntry | null;
  topPasser: TeamLeaderEntry | null;
  hottestPlayer: TeamLeaderEntry | null;
  playerNeedingReview: TeamLeaderEntry | null;
  rotationStatus: string;
  lineupSummary: string;
  performanceNote: string;
}

export interface TeamLeadersSummary {
  leaders: TeamLeaderEntry[];
  performanceSnapshot: TeamPerformanceSnapshotViewModel | null;
}

function findRow(summary: ReturnType<typeof getSelectedTeamSeasonStatsSummary>, playerId: string): SelectedTeamPlayerSeasonStatsRow | null {
  return summary?.players.find((player) => player.playerId === playerId) || null;
}

function createLeaderEntry(
  key: TeamLeaderEntry['key'],
  label: string,
  row: SelectedTeamPlayerSeasonStatsRow | null,
  value: string,
  note: string,
): TeamLeaderEntry | null {
  if (!row) {
    return null;
  }
  return {
    key,
    label,
    playerId: row.playerId,
    playerName: row.playerName,
    position: row.position,
    value,
    note,
  };
}

function getPlayersWithGames(careerSave: CareerSave): SelectedTeamPlayerSeasonStatsRow[] {
  return (getSelectedTeamSeasonStatsSummary(careerSave)?.players || []).filter((player) => player.gamesPlayed > 0);
}

function sortBy<T>(items: T[], selector: (item: T) => number): T[] {
  return [...items].sort((left, right) => selector(right) - selector(left));
}

export function getScoringLeader(careerSave: CareerSave): TeamLeaderEntry | null {
  const leader = sortBy(getPlayersWithGames(careerSave), (player) => player.averages.points)[0] || null;
  return createLeaderEntry('points', 'PPG Leader', leader, `${leader?.averages.points.toFixed(1) || '0.0'} PPG`, 'Leading scorer from saved team box scores.');
}

export function getReboundingLeader(careerSave: CareerSave): TeamLeaderEntry | null {
  const leader = sortBy(getPlayersWithGames(careerSave), (player) => player.averages.rebounds)[0] || null;
  return createLeaderEntry('rebounds', 'RPG Leader', leader, `${leader?.averages.rebounds.toFixed(1) || '0.0'} RPG`, 'Top rebounder from saved team games.');
}

export function getAssistLeader(careerSave: CareerSave): TeamLeaderEntry | null {
  const leader = sortBy(getPlayersWithGames(careerSave), (player) => player.averages.assists)[0] || null;
  return createLeaderEntry('assists', 'APG Leader', leader, `${leader?.averages.assists.toFixed(1) || '0.0'} APG`, 'Primary playmaker from saved team games.');
}

export function getStealsLeader(careerSave: CareerSave): TeamLeaderEntry | null {
  const leader = sortBy(getPlayersWithGames(careerSave), (player) => player.averages.steals)[0] || null;
  return createLeaderEntry('steals', 'SPG Leader', leader, `${leader?.averages.steals.toFixed(1) || '0.0'} SPG`, 'Most disruptive perimeter defender so far.');
}

export function getBlocksLeader(careerSave: CareerSave): TeamLeaderEntry | null {
  const leader = sortBy(getPlayersWithGames(careerSave), (player) => player.averages.blocks)[0] || null;
  return createLeaderEntry('blocks', 'BPG Leader', leader, `${leader?.averages.blocks.toFixed(1) || '0.0'} BPG`, 'Top rim-protection line from saved games.');
}

export function getMinutesLeader(careerSave: CareerSave): TeamLeaderEntry | null {
  const leader = sortBy(getPlayersWithGames(careerSave), (player) => player.averages.minutes)[0] || null;
  return createLeaderEntry('minutes', 'MPG Leader', leader, `${leader?.averages.minutes.toFixed(1) || '0.0'} MPG`, 'Current workload leader from saved box scores.');
}

export function getShootingLeader(careerSave: CareerSave): TeamLeaderEntry | null {
  const qualified = getPlayersWithGames(careerSave).filter((player) => player.totals?.fga >= 15);
  const leader = sortBy(qualified, (player) => player.averages.fgPercentage || 0)[0] || null;
  return createLeaderEntry(
    'shooting',
    'FG% Leader',
    leader,
    leader?.averages.fgPercentage != null ? `${leader.averages.fgPercentage.toFixed(1)}%` : '—',
    'Best field-goal percentage among qualified team players.',
  );
}

export function getHottestPlayer(careerSave: CareerSave): TeamLeaderEntry | null {
  const summary = getSelectedTeamSeasonStatsSummary(careerSave);
  const players = getPlayersWithGames(careerSave);
  const ranked = [...players].sort((left, right) => {
    const leftLabel = getPlayerFormLabel(careerSave, left.playerId);
    const rightLabel = getPlayerFormLabel(careerSave, right.playerId);
    const leftWeight = leftLabel === 'Hot' ? 3 : leftLabel === 'Solid' ? 2 : leftLabel === 'Inconsistent' ? 1 : 0;
    const rightWeight = rightLabel === 'Hot' ? 3 : rightLabel === 'Solid' ? 2 : rightLabel === 'Inconsistent' ? 1 : 0;
    if (rightWeight !== leftWeight) {
      return rightWeight - leftWeight;
    }
    const leftRecent = getPlayerRecentAverages(careerSave, left.playerId, 3)?.points || 0;
    const rightRecent = getPlayerRecentAverages(careerSave, right.playerId, 3)?.points || 0;
    return rightRecent - leftRecent;
  });
  const leader = ranked[0] || null;
  if (!leader) {
    return null;
  }
  return createLeaderEntry(
    'hottest',
    'Hottest Player',
    findRow(summary, leader.playerId),
    getPlayerFormLabel(careerSave, leader.playerId),
    buildPlayerFormNote(careerSave, leader.playerId),
  );
}

function buildPlayerFormNote(careerSave: CareerSave, playerId: string): string {
  const last3 = getPlayerRecentAverages(careerSave, playerId, 3);
  const label = getPlayerFormLabel(careerSave, playerId);
  if (!last3) {
    return 'No recent selected-team sample yet.';
  }
  if (label === 'Hot') {
    return `${last3.points.toFixed(1)} PPG over the last 3 games with strong recent efficiency.`;
  }
  if (label === 'Cold') {
    return `Recent production has dipped to ${last3.points.toFixed(1)} PPG over the last 3 games.`;
  }
  if (label === 'Inconsistent') {
    return 'Recent production has fluctuated sharply from game to game.';
  }
  if (label === 'Limited sample') {
    return 'Only a small recent sample is available so far.';
  }
  return 'Recent production is tracking close to season norms.';
}

export function getPlayerNeedingReview(careerSave: CareerSave): TeamLeaderEntry | null {
  const summary = getSelectedTeamSeasonStatsSummary(careerSave);
  const candidates = getPlayersWithGames(careerSave)
    .filter((player) => {
      const label = getPlayerFormLabel(careerSave, player.playerId);
      return label === 'Cold' || label === 'Inconsistent';
    })
    .sort((left, right) => {
      const leftMinutes = left.averages.minutes;
      const rightMinutes = right.averages.minutes;
      if (rightMinutes !== leftMinutes) {
        return rightMinutes - leftMinutes;
      }
      return left.averages.points - right.averages.points;
    });

  const player = candidates[0] || null;
  if (!player) {
    return null;
  }
  return createLeaderEntry(
    'review',
    'Needs Review',
    findRow(summary, player.playerId),
    getPlayerFormLabel(careerSave, player.playerId),
    player.averages.minutes >= 18
      ? 'Rotation minutes remain significant, but recent form has slipped.'
      : 'Recent form suggests the current role should be monitored.',
  );
}

export function getTeamLeaders(careerSave: CareerSave): TeamLeadersSummary {
  return {
    leaders: [
      getScoringLeader(careerSave),
      getReboundingLeader(careerSave),
      getAssistLeader(careerSave),
      getStealsLeader(careerSave),
      getBlocksLeader(careerSave),
      getMinutesLeader(careerSave),
      getShootingLeader(careerSave),
      getHottestPlayer(careerSave),
      getPlayerNeedingReview(careerSave),
    ].filter((entry): entry is TeamLeaderEntry => Boolean(entry)),
    performanceSnapshot: buildTeamPerformanceSnapshot(careerSave),
  };
}

function buildPerformanceNote(careerSave: CareerSave): string {
  const scoringLeader = getScoringLeader(careerSave);
  const reboundingLeader = getReboundingLeader(careerSave);
  const hottestPlayer = getHottestPlayer(careerSave);
  const lineup = buildLineupAnalysis(careerSave);

  if (!scoringLeader || !reboundingLeader) {
    return 'Your team has not played enough games to identify reliable trends yet.';
  }
  if (lineup && lineup.units[0]?.shootingRating >= 76 && lineup.units[0]?.reboundingRating <= 68) {
    return 'Your offense is being carried by perimeter skill, while rebounding remains a concern.';
  }
  if (lineup && lineup.units[1]?.overallStrength <= lineup.units[0]?.overallStrength - 8) {
    return 'Your starters are producing consistently, but the bench has not contributed much yet.';
  }
  if (hottestPlayer) {
    return `${hottestPlayer.playerName} is in strong form and may deserve more touches.`;
  }
  return 'The early selected-team sample is steady, but deeper trends will improve as more games are simulated.';
}

export function buildTeamPerformanceSnapshot(careerSave: CareerSave): TeamPerformanceSnapshotViewModel | null {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) {
    return null;
  }
  const latestResult = getLatestSelectedTeamGameHistoryEntry(careerSave);
  const leaders = {
    topScorer: getScoringLeader(careerSave),
    topRebounder: getReboundingLeader(careerSave),
    topPasser: getAssistLeader(careerSave),
    hottestPlayer: getHottestPlayer(careerSave),
    playerNeedingReview: getPlayerNeedingReview(careerSave),
  };
  const lineup = buildLineupAnalysis(careerSave);
  const rotation = getRotationReadiness(careerSave);
  const record = getSelectedTeamRecord(careerSave);

  return {
    teamName: selectedTeam.name,
    recordLabel: `${record.wins}-${record.losses}`,
    currentWeek: careerSave.state.week,
    lastResultLabel: latestResult ? `${latestResult.resultLabel} vs ${latestResult.opponentName} (${latestResult.finalScoreLabel})` : 'No completed result yet',
    ...leaders,
    rotationStatus: rotation.hasSavedRotation ? rotation.message : 'No saved rotation yet.',
    lineupSummary: lineup
      ? `Starting unit ${lineup.units.find((unit) => unit.key === 'startingLineup')?.overallStrength || '—'} · Bench ${lineup.units.find((unit) => unit.key === 'benchUnit')?.overallStrength || '—'}`
      : 'No lineup analysis available yet.',
    performanceNote: buildPerformanceNote(careerSave),
  };
}
