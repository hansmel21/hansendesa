import { DEFENSIVE_SCHEMES, OFFENSIVE_SCHEMES } from '../data/schemes';
import type { Player } from '../models/Player';
import type { TeamRotation } from '../models/Rotation';
import type { DefensiveSchemeId, OffensiveSchemeId, Position } from '../models/Ratings';
import { clampNumber } from '../utils/math';
import { getActiveRotation, getPositionFitScore, getStartingLineup as getRotationStartingLineup } from './rotationEngine';
import { getLineupDefensiveSchemeFit, getLineupOffensiveSchemeFit, getLineupProfile } from './teamRatingsEngine';

const LINEUP_POSITIONS: Position[] = ['PG', 'SG', 'SF', 'PF', 'C'];

export interface LineupAssignment {
  player: Player;
  assignedPosition: Position;
  minutes: number;
  isStarter: boolean;
  rotationOrder: number;
}

export interface LineupValidationResult {
  isValid: boolean;
  warnings: string[];
}

export interface PossessionLineupContext {
  possessionIndex: number;
  totalPossessions: number;
  preferDefense?: boolean;
  lateGame?: boolean;
}

function mapRosterById(roster: Player[]): Map<string, Player> {
  return new Map(roster.map((player) => [player.id, player]));
}

function resolveAssignments(rotation: TeamRotation, roster: Player[]): LineupAssignment[] {
  const rosterById = mapRosterById(roster);
  return rotation.slots
    .map((slot) => {
      const player = rosterById.get(slot.playerId);
      if (!player) {
        return null;
      }
      return {
        player,
        assignedPosition: slot.assignedPosition,
        minutes: slot.minutes,
        isStarter: slot.isStarter,
        rotationOrder: slot.rotationOrder,
      };
    })
    .filter((assignment): assignment is LineupAssignment => Boolean(assignment));
}

function compareAssignments(left: LineupAssignment, right: LineupAssignment): number {
  if (left.isStarter !== right.isStarter) {
    return left.isStarter ? -1 : 1;
  }
  if (left.rotationOrder !== right.rotationOrder) {
    return left.rotationOrder - right.rotationOrder;
  }
  return right.minutes - left.minutes;
}

function averageLineupMetric(lineup: Player[], resolver: (player: Player) => number): number {
  if (!lineup.length) {
    return 70;
  }
  return lineup.reduce((sum, player) => sum + resolver(player), 0) / lineup.length;
}

function scoreAssignmentForPossession(assignment: LineupAssignment, context: PossessionLineupContext): number {
  const player = assignment.player;
  const progress = context.totalPossessions > 0 ? context.possessionIndex / context.totalPossessions : 0;
  const summaryScore = player.overallRating * 0.9 + player.offenseRating * 0.5 + player.defenseRating * 0.42;
  const minuteScore = assignment.minutes * 1.8;
  const roleScore = assignment.isStarter ? 12 : assignment.minutes >= 20 ? 8 : assignment.minutes > 0 ? 4 : 0;
  const defensiveBias = context.preferDefense ? player.defenseRating * 0.4 + player.ratings.defensiveIQ * 0.22 : 0;
  const clutchBias = (context.lateGame || progress >= 0.82) ? player.ratings.clutch * 0.28 + player.ratings.offensiveIQ * 0.12 : 0;

  let phaseBias = 0;
  if (progress < 0.18) {
    phaseBias = assignment.isStarter ? 8 : Math.max(0, assignment.minutes - 10) * 0.12;
  } else if (progress < 0.78) {
    phaseBias = assignment.isStarter ? 4 : assignment.minutes * 0.18;
  } else {
    phaseBias = assignment.isStarter ? 9 : assignment.minutes * 0.08;
  }

  return summaryScore + minuteScore + roleScore + defensiveBias + clutchBias + phaseBias;
}

function buildPositionBalancedLineup(candidates: LineupAssignment[], desiredPositions: Position[] = LINEUP_POSITIONS): LineupAssignment[] {
  const remaining = [...candidates];
  const selected: LineupAssignment[] = [];

  desiredPositions.forEach((position) => {
    const best = remaining
      .map((assignment) => ({
        assignment,
        fitScore: getPositionFitScore(assignment.player, position) * 2 + assignment.player.overallRating,
      }))
      .sort((left, right) => right.fitScore - left.fitScore)[0];
    if (!best) {
      return;
    }
    selected.push({
      ...best.assignment,
      assignedPosition: position,
    });
    const index = remaining.findIndex((assignment) => assignment.player.id === best.assignment.player.id);
    if (index >= 0) {
      remaining.splice(index, 1);
    }
  });

  if (selected.length < desiredPositions.length) {
    selected.push(...remaining.slice(0, desiredPositions.length - selected.length));
  }

  return selected.slice(0, desiredPositions.length);
}

export function getStartingLineup(rotation: TeamRotation, roster: Player[]): LineupAssignment[] {
  const assignments = resolveAssignments(rotation, roster);
  const starterIds = new Set(getRotationStartingLineup(rotation).map((slot) => slot.playerId));
  return assignments
    .filter((assignment) => starterIds.has(assignment.player.id))
    .sort((left, right) => LINEUP_POSITIONS.indexOf(left.assignedPosition) - LINEUP_POSITIONS.indexOf(right.assignedPosition));
}

export function getBenchLineup(rotation: TeamRotation, roster: Player[], maxPlayers = 5): LineupAssignment[] {
  return resolveAssignments(rotation, roster)
    .filter((assignment) => !assignment.isStarter && assignment.minutes > 0)
    .sort((left, right) => right.minutes - left.minutes || compareAssignments(left, right))
    .slice(0, maxPlayers);
}

export function getActiveLineup(rotation: TeamRotation, roster: Player[], maxPlayers = 8): LineupAssignment[] {
  const activeIds = new Set(getActiveRotation(rotation).slice(0, maxPlayers).map((slot) => slot.playerId));
  return resolveAssignments(rotation, roster)
    .filter((assignment) => activeIds.has(assignment.player.id))
    .sort((left, right) => right.minutes - left.minutes || compareAssignments(left, right));
}

export function getLineupByPositions(
  rotation: TeamRotation,
  roster: Player[],
  desiredPositions: Position[] = LINEUP_POSITIONS,
  maxPlayers = 8,
): LineupAssignment[] {
  const activeAssignments = getActiveLineup(rotation, roster, Math.max(maxPlayers, desiredPositions.length));
  return buildPositionBalancedLineup(activeAssignments, desiredPositions);
}

export function getCurrentLineupForPossession(
  rotation: TeamRotation,
  roster: Player[],
  context: PossessionLineupContext,
): LineupAssignment[] {
  const activeAssignments = getActiveLineup(rotation, roster, 10)
    .map((assignment) => ({
      assignment,
      score: scoreAssignmentForPossession(assignment, context),
    }))
    .sort((left, right) => right.score - left.score)
    .map((entry) => entry.assignment);
  return buildPositionBalancedLineup(activeAssignments, LINEUP_POSITIONS);
}

export function validateLineup(lineup: LineupAssignment[]): LineupValidationResult {
  const warnings: string[] = [];
  const ids = new Set<string>();

  if (lineup.length !== 5) {
    warnings.push(`Lineup should contain 5 players. Current count: ${lineup.length}.`);
  }

  lineup.forEach((assignment) => {
    if (ids.has(assignment.player.id)) {
      warnings.push(`Duplicate player ${assignment.player.name} appears in the lineup.`);
    }
    ids.add(assignment.player.id);
    if (getPositionFitScore(assignment.player, assignment.assignedPosition) < 45) {
      warnings.push(`${assignment.player.name} is badly out of position at ${assignment.assignedPosition}.`);
    }
  });

  LINEUP_POSITIONS.forEach((position) => {
    if (!lineup.some((assignment) => assignment.assignedPosition === position)) {
      warnings.push(`Lineup is missing a ${position} assignment.`);
    }
  });

  return {
    isValid: warnings.length === 0,
    warnings,
  };
}

export function calculateLineupOffenseRating(lineup: LineupAssignment[]): number {
  const players = lineup.map((assignment) => assignment.player);
  return clampNumber(
    Math.round(
      averageLineupMetric(
        players,
        (player) =>
          player.offenseRating * 0.6
          + player.ratings.offensiveIQ * 0.15
          + player.ratings.passing * 0.12
          + player.ratings.ballHandling * 0.08
          + player.ratings.insideScoring * 0.05,
      ),
    ),
    40,
    99,
  );
}

export function calculateLineupDefenseRating(lineup: LineupAssignment[]): number {
  const players = lineup.map((assignment) => assignment.player);
  return clampNumber(
    Math.round(
      averageLineupMetric(
        players,
        (player) =>
          player.defenseRating * 0.66
          + player.ratings.defensiveIQ * 0.15
          + player.ratings.defensiveRebounding * 0.1
          + player.ratings.athleticism * 0.09,
      ),
    ),
    40,
    99,
  );
}

export function calculateLineupPaceRating(
  lineup: LineupAssignment[],
  offensiveScheme: OffensiveSchemeId,
  defensiveScheme: DefensiveSchemeId,
): number {
  const players = lineup.map((assignment) => assignment.player);
  const profile = getLineupProfile(players);
  return clampNumber(
    Math.round(72 + OFFENSIVE_SCHEMES[offensiveScheme].pace + DEFENSIVE_SCHEMES[defensiveScheme].paceImpact + (profile.stamina - 70) / 16),
    55,
    95,
  );
}

export function calculateLineupSchemeFit(
  lineup: LineupAssignment[],
  offensiveScheme: OffensiveSchemeId,
  defensiveScheme: DefensiveSchemeId,
): { offenseFit: number; defenseFit: number } {
  const players = lineup.map((assignment) => assignment.player);
  return {
    offenseFit: getLineupOffensiveSchemeFit(players, offensiveScheme),
    defenseFit: getLineupDefensiveSchemeFit(players, defensiveScheme),
  };
}
