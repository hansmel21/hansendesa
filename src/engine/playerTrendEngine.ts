import type { CareerSave } from '../models/CareerSave';
import type { PlayerGameStats, SimpleScheduledGameResult } from '../models/Game';
import { getSelectedTeamFromCareerSave } from '../state/careerStore';
import type { SelectedTeamPlayerSeasonStatsRow } from './playerSeasonStatsEngine';
import { getSelectedTeamPlayerSeasonStats } from './playerSeasonStatsEngine';

export type PlayerFormLabel = 'Hot' | 'Solid' | 'Cold' | 'Inconsistent' | 'Limited sample' | 'No games yet';
export type PlayerTrendDirection = 'up' | 'steady' | 'down' | 'volatile' | 'limited' | 'none';

export interface PlayerRecentAverages {
  sampleSize: number;
  minutes: number;
  points: number;
  rebounds: number;
  assists: number;
  fgPercentage: number | null;
  threePointPercentage: number | null;
}

export interface PlayerTrendComparison {
  scoringDelta: number;
  reboundsDelta: number;
  assistsDelta: number;
  minutesDelta: number;
  fgPercentageDelta: number | null;
  threePointPercentageDelta: number | null;
  scoringTrend: PlayerTrendDirection;
  minutesTrend: PlayerTrendDirection;
  efficiencyTrend: PlayerTrendDirection;
  consistencyGap: number;
}

export interface PlayerTrendViewModel {
  formLabel: PlayerFormLabel;
  summary: string;
  last3: PlayerRecentAverages | null;
  last5: PlayerRecentAverages | null;
  minutesTrend: string;
  scoringTrend: string;
  efficiencyTrend: string;
  coachingNote: string;
}

interface PlayerRecentGameEntry {
  gameId: string;
  season: number;
  week: number;
  createdAt: string;
  statLine: PlayerGameStats;
}

function getSelectedTeamGames(careerSave: CareerSave): SimpleScheduledGameResult[] {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) {
    return [];
  }
  return careerSave.state.completedGames.filter(
    (game) => (game.homeTeamId === selectedTeam.id || game.awayTeamId === selectedTeam.id) && game.simulationType === 'selectedTeamSimple',
  );
}

function calculatePercentage(made: number, attempted: number): number | null {
  if (!attempted) {
    return null;
  }
  return Math.round((made / attempted) * 1000) / 10;
}

function roundAverage(value: number): number {
  return Math.round(value * 10) / 10;
}

function variance(values: number[]): number {
  if (values.length < 2) {
    return 0;
  }
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  return values.reduce((sum, value) => sum + Math.pow(value - mean, 2), 0) / values.length;
}

function getDirectionLabel(direction: PlayerTrendDirection, positive: string, neutral: string, negative: string): string {
  if (direction === 'up') return positive;
  if (direction === 'down') return negative;
  if (direction === 'volatile') return 'Inconsistent';
  if (direction === 'limited') return 'Limited sample';
  if (direction === 'none') return 'No games yet';
  return neutral;
}

function buildRecentAverages(recentGames: PlayerRecentGameEntry[]): PlayerRecentAverages | null {
  if (!recentGames.length) {
    return null;
  }

  const totals = recentGames.reduce(
    (sum, game) => ({
      minutes: sum.minutes + game.statLine.minutes,
      points: sum.points + game.statLine.points,
      rebounds: sum.rebounds + game.statLine.rebounds,
      assists: sum.assists + game.statLine.assists,
      fgm: sum.fgm + game.statLine.fgm,
      fga: sum.fga + game.statLine.fga,
      threePm: sum.threePm + game.statLine.threePm,
      threePa: sum.threePa + game.statLine.threePa,
    }),
    { minutes: 0, points: 0, rebounds: 0, assists: 0, fgm: 0, fga: 0, threePm: 0, threePa: 0 },
  );

  return {
    sampleSize: recentGames.length,
    minutes: roundAverage(totals.minutes / recentGames.length),
    points: roundAverage(totals.points / recentGames.length),
    rebounds: roundAverage(totals.rebounds / recentGames.length),
    assists: roundAverage(totals.assists / recentGames.length),
    fgPercentage: calculatePercentage(totals.fgm, totals.fga),
    threePointPercentage: calculatePercentage(totals.threePm, totals.threePa),
  };
}

function getTrendDirection(delta: number, limited: boolean, threshold: number): PlayerTrendDirection {
  if (limited) {
    return 'limited';
  }
  if (delta >= threshold) {
    return 'up';
  }
  if (delta <= -threshold) {
    return 'down';
  }
  return 'steady';
}

export function getPlayerRecentGames(careerSave: CareerSave, playerId: string, limit: number): PlayerRecentGameEntry[] {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) {
    return [];
  }

  return getSelectedTeamGames(careerSave)
    .map((game) => {
      const statLine = (game.playerStats || []).find(
        (stat) => stat.teamId === selectedTeam.id && stat.playerId === playerId,
      );
      if (!statLine) {
        return null;
      }
      return {
        gameId: game.gameId,
        season: game.season,
        week: game.week,
        createdAt: game.createdAt,
        statLine,
      };
    })
    .filter((entry): entry is PlayerRecentGameEntry => Boolean(entry))
    .sort((left, right) => {
      if (right.season !== left.season) {
        return right.season - left.season;
      }
      if (right.week !== left.week) {
        return right.week - left.week;
      }
      return Date.parse(right.createdAt) - Date.parse(left.createdAt);
    })
    .slice(0, limit);
}

export function getPlayerRecentAverages(careerSave: CareerSave, playerId: string, limit: number): PlayerRecentAverages | null {
  return buildRecentAverages(getPlayerRecentGames(careerSave, playerId, limit));
}

export function compareRecentToSeason(
  playerSeasonStats: SelectedTeamPlayerSeasonStatsRow | null,
  recentStats: PlayerRecentAverages | null,
): PlayerTrendComparison {
  if (!playerSeasonStats || !recentStats) {
    return {
      scoringDelta: 0,
      reboundsDelta: 0,
      assistsDelta: 0,
      minutesDelta: 0,
      fgPercentageDelta: null,
      threePointPercentageDelta: null,
      scoringTrend: recentStats ? 'limited' : 'none',
      minutesTrend: recentStats ? 'limited' : 'none',
      efficiencyTrend: recentStats ? 'limited' : 'none',
      consistencyGap: 0,
    };
  }

  const limited = recentStats.sampleSize < 3;
  return {
    scoringDelta: roundAverage(recentStats.points - playerSeasonStats.averages.points),
    reboundsDelta: roundAverage(recentStats.rebounds - playerSeasonStats.averages.rebounds),
    assistsDelta: roundAverage(recentStats.assists - playerSeasonStats.averages.assists),
    minutesDelta: roundAverage(recentStats.minutes - playerSeasonStats.averages.minutes),
    fgPercentageDelta: recentStats.fgPercentage == null || playerSeasonStats.averages.fgPercentage == null
      ? null
      : roundAverage(recentStats.fgPercentage - playerSeasonStats.averages.fgPercentage),
    threePointPercentageDelta: recentStats.threePointPercentage == null || playerSeasonStats.averages.threePointPercentage == null
      ? null
      : roundAverage(recentStats.threePointPercentage - playerSeasonStats.averages.threePointPercentage),
    scoringTrend: getTrendDirection(recentStats.points - playerSeasonStats.averages.points, limited, 2),
    minutesTrend: getTrendDirection(recentStats.minutes - playerSeasonStats.averages.minutes, limited, 3),
    efficiencyTrend: getTrendDirection(
      (recentStats.fgPercentage ?? playerSeasonStats.averages.fgPercentage ?? 0)
        - (playerSeasonStats.averages.fgPercentage ?? 0),
      limited,
      4,
    ),
    consistencyGap: 0,
  };
}

function getConsistencyGap(careerSave: CareerSave, playerId: string, sampleSize: number): number {
  const recentPoints = getPlayerRecentGames(careerSave, playerId, sampleSize).map((game) => game.statLine.points);
  return variance(recentPoints);
}

export function getPlayerFormLabel(careerSave: CareerSave, playerId: string): PlayerFormLabel {
  const seasonStats = getSelectedTeamPlayerSeasonStats(careerSave).find((row) => row.playerId === playerId) || null;
  const last3 = getPlayerRecentAverages(careerSave, playerId, 3);
  if (!last3 || !seasonStats || !seasonStats.gamesPlayed) {
    return 'No games yet';
  }
  if (seasonStats.gamesPlayed <= 2 || last3.sampleSize <= 2) {
    return 'Limited sample';
  }

  const consistencyGap = getConsistencyGap(careerSave, playerId, 5);
  const scoringDelta = last3.points - seasonStats.averages.points;
  const fgDelta = (last3.fgPercentage ?? seasonStats.averages.fgPercentage ?? 0) - (seasonStats.averages.fgPercentage ?? 0);

  if (consistencyGap >= 40) {
    return 'Inconsistent';
  }
  if (scoringDelta >= 3 && fgDelta >= 3) {
    return 'Hot';
  }
  if (scoringDelta <= -3 || fgDelta <= -5) {
    return 'Cold';
  }
  return 'Solid';
}

export function buildPlayerTrendSummary(careerSave: CareerSave, playerId: string): string {
  const seasonStats = getSelectedTeamPlayerSeasonStats(careerSave).find((row) => row.playerId === playerId) || null;
  const last3 = getPlayerRecentAverages(careerSave, playerId, 3);
  const formLabel = getPlayerFormLabel(careerSave, playerId);

  if (formLabel === 'No games yet') {
    return 'No recent form is available because this player does not have a saved selected-team game log yet.';
  }
  if (formLabel === 'Limited sample') {
    return 'Only a small sample of selected-team games is available, so recent form should be treated cautiously.';
  }

  const scoringDelta = (last3?.points || 0) - (seasonStats?.averages.points || 0);
  const fgDelta = (last3?.fgPercentage ?? seasonStats?.averages.fgPercentage ?? 0) - (seasonStats?.averages.fgPercentage ?? 0);

  if (formLabel === 'Hot') {
    return `Recent scoring is up ${scoringDelta.toFixed(1)} points per game, and efficiency is trending above his season baseline.`;
  }
  if (formLabel === 'Cold') {
    return `Recent scoring and efficiency are below his season averages, with a ${Math.abs(scoringDelta).toFixed(1)} PPG drop in the last stretch.`;
  }
  if (formLabel === 'Inconsistent') {
    return 'Recent production has swung sharply game to game, even though the broader season line is still intact.';
  }
  return fgDelta >= 0
    ? 'Recent production is holding close to season averages with stable shot quality.'
    : 'Recent production is near season averages, but efficiency has softened a bit.';
}

export function buildPlayerTrendViewModel(careerSave: CareerSave, playerId: string): PlayerTrendViewModel {
  const seasonStats = getSelectedTeamPlayerSeasonStats(careerSave).find((row) => row.playerId === playerId) || null;
  const last3 = getPlayerRecentAverages(careerSave, playerId, 3);
  const last5 = getPlayerRecentAverages(careerSave, playerId, 5);
  const formLabel = getPlayerFormLabel(careerSave, playerId);
  const consistencyGap = getConsistencyGap(careerSave, playerId, 5);
  const comparison = {
    ...compareRecentToSeason(seasonStats, last3),
    consistencyGap,
  };

  const scoringTrend = consistencyGap >= 40 && formLabel !== 'Limited sample'
    ? 'Inconsistent'
    : getDirectionLabel(comparison.scoringTrend, 'Upward', 'Stable', 'Downward');
  const minutesTrend = getDirectionLabel(comparison.minutesTrend, 'Growing role', 'Stable role', 'Reduced role');
  const efficiencyTrend = consistencyGap >= 40 && formLabel !== 'Limited sample'
    ? 'Volatile efficiency'
    : getDirectionLabel(comparison.efficiencyTrend, 'Efficient', 'Stable efficiency', 'Efficiency down');

  let coachingNote = 'No recent form note is available yet.';
  if (formLabel === 'Hot') {
    coachingNote = 'His scoring is trending upward, and the recent shot profile supports keeping his current role steady.';
  } else if (formLabel === 'Cold') {
    coachingNote = 'Recent form is below his season average. Consider reviewing his minutes or role.';
  } else if (formLabel === 'Inconsistent') {
    coachingNote = 'His scoring is swinging game to game, so monitor role stability before making rotation changes.';
  } else if (formLabel === 'Limited sample') {
    coachingNote = 'He has been productive in limited minutes, but the sample is still too small for a firm adjustment.';
  } else if (formLabel === 'Solid') {
    coachingNote = 'He is holding close to season norms and looks stable in his current role.';
  } else if (formLabel === 'No games yet') {
    coachingNote = 'Simulate selected-team games to start building recent form context.';
  }

  return {
    formLabel,
    summary: buildPlayerTrendSummary(careerSave, playerId),
    last3,
    last5,
    minutesTrend,
    scoringTrend,
    efficiencyTrend,
    coachingNote,
  };
}
