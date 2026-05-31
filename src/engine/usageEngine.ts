import type { Player } from '../models/Player';
import type { OffensiveSchemeId } from '../models/Ratings';
import { clampNumber } from '../utils/math';
import { pickWeighted, pickWeightedStable } from '../utils/random';
import type { LineupAssignment } from './lineupEngine';
import { getPlayerOffensiveSchemeFit } from './rotationEngine';

export interface UsageOption {
  playerId: string;
  weight: number;
  reason: string;
}

export interface UsageMatchupContext {
  directDefensePenalty?: number;
  paintCrowdingPenalty?: number;
  perimeterAttentionPenalty?: number;
  creationAdvantageBonus?: number;
}

export interface UsageContext {
  offensiveScheme: OffensiveSchemeId;
  action?: string;
  lateGame?: boolean;
  scoreMargin?: number;
  baseUsageMap?: Record<string, number>;
  matchupByPlayerId?: Record<string, UsageMatchupContext>;
}

function getRoleWeight(player: Player, minutes: number): number {
  if (minutes >= 30 || player.role === 'starter') return 1.18;
  if (minutes >= 20) return 1.08;
  if (minutes >= 10) return 0.96;
  return 0.72;
}

function getMinuteFactor(minutes: number): number {
  return Math.max(0.25, minutes / 18);
}

function getBaseUsageValue(player: Player, baseUsageMap?: Record<string, number>): number {
  if (baseUsageMap?.[player.id] != null) {
    return baseUsageMap[player.id];
  }
  return Math.max(2, Math.round((player.overallRating - 55) / 4));
}

export function getBaseUsageMapForRoster(roster: Player[]): Record<string, number> {
  return Object.fromEntries(
    roster.map((player) => [player.id, Math.max(2, Math.round((player.overallRating - 55) / 4))]),
  );
}

export function buildUsageMapFromLineup(
  lineup: LineupAssignment[],
  baseUsageMap?: Record<string, number>,
): Record<string, number> {
  return Object.fromEntries(
    lineup.map((assignment) => {
      const baseUsage = getBaseUsageValue(assignment.player, baseUsageMap);
      const minuteFactor = getMinuteFactor(assignment.minutes);
      return [assignment.player.id, Math.max(0.5, baseUsage * minuteFactor)];
    }),
  );
}

export function getPlayerActionFit(player: Player, action = 'balanced'): number {
  const ratings = player.ratings;
  const summary = player.overallRating || 70;
  const archetype = player.primaryArchetype || '';
  if (action === 'three') return ratings.threePointShooting * 1.1 + ratings.offensiveIQ * 0.4 + (/Sharpshooter/.test(archetype) ? 10 : 0);
  if (action === 'mid') return ratings.midRangeShooting * 1.05 + ratings.offensiveIQ * 0.4 + (/Scoring First Guard/.test(archetype) ? 6 : 0);
  if (action === 'drive') return ratings.insideScoring * 0.9 + ratings.speed * 0.6 + ratings.athleticism * 0.55 + ratings.ballHandling * 0.45 + (/Slasher/.test(archetype) ? 10 : 0);
  if (action === 'post') return ratings.insideScoring * 0.95 + ratings.strength * 0.45 + ratings.offensiveIQ * 0.25 + (/Post Scorer|Glass Cleaner/.test(archetype) ? 9 : 0);
  if (action === 'pnr') return ratings.ballHandling * 0.8 + ratings.passing * 0.55 + ratings.offensiveIQ * 0.35 + ratings.insideScoring * 0.25;
  if (action === 'iso') return Math.max(ratings.insideScoring, ratings.midRangeShooting, ratings.threePointShooting) * 0.8 + ratings.ballHandling * 0.5 + ratings.clutch * 0.25;
  if (action === 'assist') return ratings.passing * 0.9 + ratings.offensiveIQ * 0.45 + ratings.ballHandling * 0.25;
  if (action === 'putback') return ratings.offensiveRebounding * 0.85 + ratings.insideScoring * 0.55 + ratings.strength * 0.35;
  if (action === 'fastbreak' || action === 'transition') return ratings.speed * 0.65 + ratings.athleticism * 0.55 + ratings.ballHandling * 0.3 + ratings.passing * 0.15;
  return summary;
}

function getSchemeUsageMultiplier(player: Player, context: UsageContext): number {
  const ratings = player.ratings;
  const offensiveFit = getPlayerOffensiveSchemeFit(player, context.offensiveScheme);
  const bestScoringRating = Math.max(ratings.insideScoring, ratings.midRangeShooting, ratings.threePointShooting);
  let multiplier = Math.max(0.72, 1 + offensiveFit / 80);

  if (context.offensiveScheme === 'threePointHeavy') {
    multiplier *= 1 + (ratings.threePointShooting - 70) / 180;
  } else if (context.offensiveScheme === 'insideFocus') {
    multiplier *= 1 + ((ratings.insideScoring + ratings.strength + ratings.offensiveRebounding) / 3 - 70) / 180;
  } else if (context.offensiveScheme === 'pickAndRoll') {
    multiplier *= 1 + ((ratings.ballHandling + ratings.passing + ratings.offensiveIQ) / 3 - 70) / 190;
    if (player.primaryPosition === 'PF' || player.primaryPosition === 'C') {
      multiplier *= 1 + ((ratings.insideScoring + ratings.athleticism) / 2 - 70) / 220;
    }
  } else if (context.offensiveScheme === 'fastPace') {
    multiplier *= 1 + ((ratings.speed + ratings.athleticism + ratings.passing) / 3 - 70) / 190;
  } else if (context.offensiveScheme === 'slowHalfCourt') {
    multiplier *= 1 + ((ratings.offensiveIQ + ratings.passing + ratings.midRangeShooting) / 3 - 70) / 210;
  } else if (context.offensiveScheme === 'starIsolation') {
    multiplier *= 1 + ((bestScoringRating + ratings.ballHandling + ratings.clutch) / 3 - 70) / 150;
  } else if (context.offensiveScheme === 'motionOffense') {
    multiplier *= 1 + ((ratings.passing + ratings.offensiveIQ + ratings.consistency) / 3 - 70) / 190;
  }

  return multiplier;
}

function getLateGameMultiplier(player: Player, context: UsageContext): number {
  if (!context.lateGame) {
    return 1;
  }
  const scorePressure = context.scoreMargin != null && Math.abs(context.scoreMargin) <= 8 ? 1.06 : 1;
  return scorePressure * (1 + ((player.ratings.clutch + player.offenseRating) / 2 - 70) / 180);
}

function getMatchupMultiplier(playerId: string, context: UsageContext): number {
  const matchup = context.matchupByPlayerId?.[playerId];
  if (!matchup) {
    return 1;
  }
  const penalty = (matchup.directDefensePenalty || 0) + (matchup.paintCrowdingPenalty || 0) + (matchup.perimeterAttentionPenalty || 0);
  const bonus = matchup.creationAdvantageBonus || 0;
  return clampNumber(1 + (bonus - penalty) / 100, 0.55, 1.35);
}

export function getUsageOptions(lineup: LineupAssignment[], context: UsageContext): UsageOption[] {
  const baseUsageMap = buildUsageMapFromLineup(lineup, context.baseUsageMap);
  const highestOverall = Math.max(...lineup.map((assignment) => assignment.player.overallRating || 70), 70);

  return lineup.map((assignment) => {
    const player = assignment.player;
    const ratings = player.ratings;
    const baseUsage = Math.max(1, baseUsageMap[player.id] || 2);
    const actionFit = Math.max(1, getPlayerActionFit(player, context.action) / 18);
    const schemeMultiplier = getSchemeUsageMultiplier(player, context);
    const lateGameMultiplier = getLateGameMultiplier(player, context);
    const matchupMultiplier = getMatchupMultiplier(player.id, context);
    const roleMultiplier = getRoleWeight(player, assignment.minutes);
    let weight = baseUsage * actionFit * schemeMultiplier * lateGameMultiplier * matchupMultiplier * roleMultiplier;

    if (context.offensiveScheme === 'starIsolation' && (player.overallRating || 70) === highestOverall) {
      weight *= 1.22;
    }
    if (context.offensiveScheme === 'motionOffense') {
      weight *= 1 + ((ratings.passing + ratings.offensiveIQ) / 2 - 70) / 240;
    }
    if (context.offensiveScheme === 'pickAndRoll' && (context.action === 'pnr' || context.action === 'assist')) {
      weight *= 1 + (((ratings.ballHandling || 70) + (ratings.passing || 70)) / 2 - 70) / 160;
    }
    if (context.offensiveScheme === 'insideFocus' && (context.action === 'drive' || context.action === 'post' || context.action === 'putback')) {
      weight *= 1 + (((ratings.insideScoring || 70) + (ratings.strength || 70)) / 2 - 70) / 180;
    }
    if (context.offensiveScheme === 'threePointHeavy' && context.action === 'three') {
      weight *= 1 + (ratings.threePointShooting - 70) / 170;
    }

    const reasonParts = [
      `${context.offensiveScheme} fit ${Math.round(getPlayerOffensiveSchemeFit(player, context.offensiveScheme)) >= 0 ? '+' : ''}${Math.round(getPlayerOffensiveSchemeFit(player, context.offensiveScheme))}`,
      `minutes ${assignment.minutes}`,
      `${context.action || 'touch'} fit ${Math.round(actionFit * 18)}`,
    ];
    if (context.lateGame) {
      reasonParts.push(`clutch ${ratings.clutch}`);
    }

    return {
      playerId: player.id,
      weight: Math.max(0.25, weight),
      reason: reasonParts.join(' · '),
    };
  });
}

export function selectPlayerFromUsageOptions(options: UsageOption[], seed?: string): string | undefined {
  const weightedItems = options.map((option) => ({
    value: option.playerId,
    weight: option.weight,
  }));
  return seed ? pickWeightedStable(seed, weightedItems) : pickWeighted(weightedItems);
}
