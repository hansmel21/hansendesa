import type { Player } from '../models/Player';
import type { RotationSchemeFit, RotationSlot, RotationRole, TeamRotation } from '../models/Rotation';
import type { DefensiveSchemeId, OffensiveSchemeId, Position } from '../models/Ratings';
import { allocateIntegerShares, clampNumber } from '../utils/math';
import { getLineupDefensiveSchemeFit, getLineupOffensiveSchemeFit } from './teamRatingsEngine';

const TOTAL_TEAM_MINUTES = 200;
const MAX_PLAYER_MINUTES = 40;
const STARTER_POSITIONS: Position[] = ['PG', 'SG', 'SF', 'PF', 'C'];

const ADJACENT_POSITIONS: Record<Position, Position[]> = {
  PG: ['SG'],
  SG: ['PG', 'SF'],
  SF: ['SG', 'PF'],
  PF: ['SF', 'C'],
  C: ['PF'],
};

const DEFAULT_ROLE_MINUTES: Record<RotationRole, number> = {
  starPlayer: 34,
  starter: 28,
  sixthMan: 22,
  bench: 15,
  deepBench: 6,
  reserve: 0,
};

const AUTO_ROTATION_MINUTE_TEMPLATE = [34, 30, 29, 28, 27, 22, 16, 14, 0, 0, 0, 0, 0];

export interface AutoRotationOptions {
  offensiveScheme: OffensiveSchemeId;
  defensiveScheme: DefensiveSchemeId;
}

function getPrimaryPosition(player: Player): Position {
  return player.primaryPosition;
}

function getSecondaryPosition(player: Player): Position | null {
  return player.secondaryPosition || null;
}

function getPlayerSummary(player: Player) {
  return {
    overall: player.overallRating || 70,
    offense: player.offenseRating || 70,
    defense: player.defenseRating || 70,
    athleticism: player.athleticismRating || 70,
    potential: player.potentialRating || 70,
  };
}

function getRotationRoleBias(player: Player): number {
  if (player.role === 'starter') return 3;
  if (player.role === 'bench') return 1;
  return 0;
}

function getArchetypeLabel(player: Player): string {
  return player.primaryArchetype || '';
}

function compareRotationOrder(left: RotationSlot, right: RotationSlot): number {
  if (left.isStarter !== right.isStarter) {
    return left.isStarter ? -1 : 1;
  }
  return left.rotationOrder - right.rotationOrder;
}

function cloneRotation(rotation: TeamRotation): TeamRotation {
  return {
    ...rotation,
    slots: rotation.slots.map((slot) => ({ ...slot })),
    warnings: [...rotation.warnings],
  };
}

function mapRosterById(roster: Player[]): Map<string, Player> {
  return new Map(roster.map((player) => [player.id, player]));
}

function inferRotationRole(slot: RotationSlot, overallRank: number): RotationRole {
  if (slot.isStarter) {
    if (overallRank === 0 || slot.minutes >= 32) {
      return 'starPlayer';
    }
    return 'starter';
  }
  if (slot.minutes >= 20) return 'sixthMan';
  if (slot.minutes >= 10) return 'bench';
  if (slot.minutes > 0) return 'deepBench';
  return 'reserve';
}

function getDefaultAssignedPosition(player: Player): Position {
  return getPrimaryPosition(player) || getSecondaryPosition(player) || 'SF';
}

function withValidation(rotation: TeamRotation, roster: Player[]): TeamRotation {
  return validateRotation(rotation, roster);
}

export function getPositionFitScore(player: Player, assignedPosition: Position): number {
  const primary = getPrimaryPosition(player);
  const secondary = getSecondaryPosition(player);
  if (primary === assignedPosition) return 100;
  if (secondary === assignedPosition) return 84;
  if ((ADJACENT_POSITIONS[primary] || []).includes(assignedPosition)) return 68;
  if (secondary && (ADJACENT_POSITIONS[secondary] || []).includes(assignedPosition)) return 58;
  if ((primary === 'SG' && assignedPosition === 'PG') || (primary === 'PF' && assignedPosition === 'C')) return 62;
  return 28;
}

export function getPlayerOffensiveSchemeFit(player: Player, schemeKey: OffensiveSchemeId): number {
  const ratings = player.ratings;
  const summary = getPlayerSummary(player);
  const archetype = getArchetypeLabel(player);
  if (schemeKey === 'threePointHeavy') {
    return (ratings.threePointShooting - 70) * 0.45 + (ratings.offensiveIQ - 70) * 0.12 + (ratings.passing - 70) * 0.08 + (/Sharpshooter|Two-Way Guard/.test(archetype) ? 4 : 0);
  }
  if (schemeKey === 'insideFocus') {
    return (ratings.insideScoring - 70) * 0.34 + (ratings.athleticism - 70) * 0.18 + (ratings.strength - 70) * 0.1 + (ratings.offensiveRebounding - 70) * 0.08 + (/Slasher|Post Scorer|Glass Cleaner/.test(archetype) ? 5 : 0);
  }
  if (schemeKey === 'pickAndRoll') {
    return (ratings.ballHandling - 70) * 0.18 + (ratings.passing - 70) * 0.18 + (ratings.offensiveIQ - 70) * 0.14 + (ratings.insideScoring - 70) * 0.12 + (/Floor General|Stretch Big|Post Scorer/.test(archetype) ? 5 : 0);
  }
  if (schemeKey === 'fastPace') {
    return (ratings.speed - 70) * 0.24 + (ratings.athleticism - 70) * 0.22 + (ratings.passing - 70) * 0.12 + (ratings.stamina - 70) * 0.1 + (/Slasher|Athletic Wing|Two-Way Guard/.test(archetype) ? 4 : 0);
  }
  if (schemeKey === 'slowHalfCourt') {
    return (ratings.offensiveIQ - 70) * 0.24 + (ratings.passing - 70) * 0.16 + (ratings.midRangeShooting - 70) * 0.12 + (ratings.insideScoring - 70) * 0.08 + (/Floor General|Point Forward|Post Scorer/.test(archetype) ? 4 : 0);
  }
  if (schemeKey === 'starIsolation') {
    return (summary.overall - 70) * 0.26 + (ratings.ballHandling - 70) * 0.2 + (ratings.clutch - 70) * 0.16 + (Math.max(ratings.insideScoring, ratings.midRangeShooting, ratings.threePointShooting) - 70) * 0.12;
  }
  if (schemeKey === 'motionOffense') {
    return (ratings.passing - 70) * 0.22 + (ratings.offensiveIQ - 70) * 0.22 + (ratings.consistency - 70) * 0.1 + (ratings.threePointShooting - 70) * 0.08 + (/Floor General|Point Forward/.test(archetype) ? 4 : 0);
  }
  return (summary.overall - 70) * 0.12 + (ratings.offensiveIQ - 70) * 0.1;
}

export function getPlayerDefensiveSchemeFit(player: Player, schemeKey: DefensiveSchemeId): number {
  const ratings = player.ratings;
  const archetype = getArchetypeLabel(player);
  if (schemeKey === 'manToMan') {
    return (ratings.perimeterDefense - 70) * 0.15 + (ratings.interiorDefense - 70) * 0.15 + (ratings.defensiveIQ - 70) * 0.16;
  }
  if (schemeKey === 'zoneDefense') {
    return (ratings.interiorDefense - 70) * 0.24 + (ratings.blocking - 70) * 0.16 + (ratings.defensiveIQ - 70) * 0.18;
  }
  if (schemeKey === 'fullCourtPress') {
    return (ratings.stealing - 70) * 0.24 + (ratings.speed - 70) * 0.2 + (ratings.athleticism - 70) * 0.14 + (ratings.stamina - 70) * 0.08 + (/Two-Way Guard|Athletic Wing/.test(archetype) ? 4 : 0);
  }
  if (schemeKey === 'packThePaint') {
    return (ratings.interiorDefense - 70) * 0.28 + (ratings.blocking - 70) * 0.2 + (ratings.strength - 70) * 0.1 + (/Rim Protector|Glass Cleaner|Post Scorer/.test(archetype) ? 5 : 0);
  }
  if (schemeKey === 'perimeterPressure') {
    return (ratings.perimeterDefense - 70) * 0.26 + (ratings.stealing - 70) * 0.2 + (ratings.speed - 70) * 0.12 + (/Two-Way Guard|Lockdown Defender/.test(archetype) ? 4 : 0);
  }
  if (schemeKey === 'switchEverything') {
    return (ratings.athleticism - 70) * 0.18 + (ratings.speed - 70) * 0.16 + (ratings.defensiveIQ - 70) * 0.18 + ((player.secondaryPosition ? 1 : 0) * 3) + (/Lockdown Defender|Athletic Wing|All-Around Star/.test(archetype) ? 4 : 0);
  }
  if (schemeKey === 'protectTheRim') {
    return (ratings.blocking - 70) * 0.28 + (ratings.interiorDefense - 70) * 0.24 + (ratings.height - 70) * 0.1 + (ratings.strength - 70) * 0.08 + (/Rim Protector|Glass Cleaner/.test(archetype) ? 5 : 0);
  }
  return (ratings.defensiveIQ - 70) * 0.12 + (ratings.perimeterDefense - 70) * 0.1 + (ratings.interiorDefense - 70) * 0.1;
}

export function createBaseRotation(teamId: string, roster: Player[]): TeamRotation {
  const sorted = [...roster].sort((left, right) => right.overallRating - left.overallRating);
  const slots: RotationSlot[] = sorted.map((player, index) => ({
    playerId: player.id,
    assignedPosition: getDefaultAssignedPosition(player),
    role: index === 0 ? 'starPlayer' : index < 5 ? 'starter' : index === 5 ? 'sixthMan' : index < 8 ? 'bench' : index < 10 ? 'deepBench' : 'reserve',
    minutes: AUTO_ROTATION_MINUTE_TEMPLATE[index] || 0,
    isStarter: index < 5,
    isActive: index < 8,
    rotationOrder: index,
  }));
  return withValidation(
    normalizeRotationMinutes({
      teamId,
      slots,
      totalMinutes: 0,
      isValid: false,
      warnings: [],
    }),
    roster,
  );
}

function getStarterScore(player: Player, position: Position, options: AutoRotationOptions): number {
  const summary = getPlayerSummary(player);
  const fitScore = getPositionFitScore(player, position);
  const offensiveFit = getPlayerOffensiveSchemeFit(player, options.offensiveScheme);
  const defensiveFit = getPlayerDefensiveSchemeFit(player, options.defensiveScheme);
  return summary.overall * 1.7
    + summary.offense * 0.42
    + summary.defense * 0.5
    + fitScore * 0.52
    + offensiveFit * 0.85
    + defensiveFit * 0.95
    + (player.ratings.stamina - 70) * 0.3
    + getRotationRoleBias(player);
}

function getBenchScore(player: Player, options: AutoRotationOptions): number {
  const summary = getPlayerSummary(player);
  return summary.overall * 1.45
    + summary.offense * 0.35
    + summary.defense * 0.35
    + getPlayerOffensiveSchemeFit(player, options.offensiveScheme) * 0.65
    + getPlayerDefensiveSchemeFit(player, options.defensiveScheme) * 0.7
    + (player.ratings.stamina - 70) * 0.2
    + getRotationRoleBias(player);
}

function assignRotationRolesAndOrder(slots: RotationSlot[], roster: Player[]): RotationSlot[] {
  const playersById = mapRosterById(roster);
  const starters = slots.filter((slot) => slot.isStarter).sort((left, right) => STARTER_POSITIONS.indexOf(left.assignedPosition) - STARTER_POSITIONS.indexOf(right.assignedPosition));
  const bench = slots.filter((slot) => !slot.isStarter).sort((left, right) => right.minutes - left.minutes || left.rotationOrder - right.rotationOrder);
  const overallRankedStarters = starters
    .map((slot) => ({ slot, overall: playersById.get(slot.playerId)?.overallRating || 0 }))
    .sort((left, right) => right.overall - left.overall);
  const starPlayerId = overallRankedStarters[0]?.slot.playerId;

  starters.forEach((slot, index) => {
    slot.rotationOrder = index;
    slot.isActive = slot.minutes > 0;
    slot.role = slot.playerId === starPlayerId ? 'starPlayer' : 'starter';
  });

  bench.forEach((slot, index) => {
    slot.rotationOrder = starters.length + index;
    slot.isActive = slot.minutes > 0;
    slot.role = inferRotationRole(slot, starPlayerId === slot.playerId ? 0 : index + starters.length);
  });

  return [...starters, ...bench];
}

function getPlayerForSlot(rosterById: Map<string, Player>, slot: RotationSlot): Player | null {
  return rosterById.get(slot.playerId) || null;
}

export function normalizeRotationMinutes(rotation: TeamRotation): TeamRotation {
  const nextRotation = cloneRotation(rotation);
  const hasPositiveMinutes = nextRotation.slots.some((slot) => slot.minutes > 0);
  const weights = nextRotation.slots.map((slot) => {
    if (hasPositiveMinutes) {
      return Math.max(0, slot.minutes);
    }
    return DEFAULT_ROLE_MINUTES[slot.role];
  });
  const normalizedMinutes = allocateIntegerShares(TOTAL_TEAM_MINUTES, weights);
  nextRotation.slots = nextRotation.slots.map((slot, index) => {
    const minutes = clampNumber(normalizedMinutes[index] || 0, 0, MAX_PLAYER_MINUTES);
    return {
      ...slot,
      minutes,
      isActive: minutes > 0,
    };
  });
  nextRotation.totalMinutes = nextRotation.slots.reduce((sum, slot) => sum + slot.minutes, 0);
  return nextRotation;
}

export function getStartingLineup(rotation: TeamRotation): RotationSlot[] {
  return [...rotation.slots]
    .filter((slot) => slot.isStarter)
    .sort((left, right) => STARTER_POSITIONS.indexOf(left.assignedPosition) - STARTER_POSITIONS.indexOf(right.assignedPosition));
}

export function getBenchPlayers(rotation: TeamRotation): RotationSlot[] {
  return [...rotation.slots]
    .filter((slot) => !slot.isStarter)
    .sort(compareRotationOrder);
}

export function getActiveRotation(rotation: TeamRotation): RotationSlot[] {
  return [...rotation.slots]
    .filter((slot) => slot.isActive || slot.minutes > 0)
    .sort((left, right) => right.minutes - left.minutes || compareRotationOrder(left, right));
}

export function validateRotation(rotation: TeamRotation, roster: Player[]): TeamRotation {
  const nextRotation = cloneRotation(rotation);
  const rosterById = mapRosterById(roster);
  const warnings: string[] = [];
  const starterSlots = getStartingLineup(nextRotation);
  const seenIds = new Set<string>();
  let isValid = true;

  nextRotation.slots.forEach((slot) => {
    if (!rosterById.has(slot.playerId)) {
      warnings.push(`Rotation references missing player ${slot.playerId}.`);
      isValid = false;
    }
    if (seenIds.has(slot.playerId)) {
      warnings.push(`Duplicate player ${slot.playerId} appears multiple times in the rotation.`);
      isValid = false;
    }
    seenIds.add(slot.playerId);
    if (slot.minutes < 0) {
      warnings.push(`Player ${slot.playerId} has negative minutes.`);
      isValid = false;
    }
    if (slot.minutes > MAX_PLAYER_MINUTES) {
      warnings.push(`Player ${slot.playerId} exceeds ${MAX_PLAYER_MINUTES} minutes.`);
      isValid = false;
    }
    const player = rosterById.get(slot.playerId);
    if (player && (slot.minutes > 0 || slot.isStarter)) {
      const fitScore = getPositionFitScore(player, slot.assignedPosition);
      if (fitScore < 45) {
        warnings.push(`${player.name} is badly out of position at ${slot.assignedPosition}.`);
      }
    }
  });

  if (starterSlots.length !== 5) {
    warnings.push(`Rotation must have exactly 5 starters. Current starters: ${starterSlots.length}.`);
    isValid = false;
  }

  STARTER_POSITIONS.forEach((position) => {
    const hasStarter = starterSlots.some((slot) => slot.assignedPosition === position);
    if (!hasStarter) {
      warnings.push(`Starting lineup is missing a natural ${position} slot.`);
    }
    const hasRosterFit = roster.some((player) => getPositionFitScore(player, position) >= 68);
    if (!hasRosterFit) {
      warnings.push(`Roster has no true ${position} option.`);
    }
  });

  const totalMinutes = nextRotation.slots.reduce((sum, slot) => sum + slot.minutes, 0);
  if (totalMinutes !== TOTAL_TEAM_MINUTES) {
    warnings.push(`Rotation minutes must total ${TOTAL_TEAM_MINUTES}. Current total: ${totalMinutes}.`);
    isValid = false;
  }

  const activeBenchPlayers = nextRotation.slots.filter((slot) => !slot.isStarter && slot.minutes > 0);
  if (activeBenchPlayers.length < 3) {
    warnings.push('Bench depth is low. Fewer than 3 bench players are active in the rotation.');
  }

  nextRotation.totalMinutes = totalMinutes;
  nextRotation.isValid = isValid;
  nextRotation.warnings = warnings;
  return nextRotation;
}

export function setStarter(rotation: TeamRotation, roster: Player[], playerId: string, position: Position): TeamRotation {
  const nextRotation = cloneRotation(rotation);
  const slot = nextRotation.slots.find((entry) => entry.playerId === playerId);
  if (!slot) {
    return withValidation(nextRotation, roster);
  }
  const currentStarter = nextRotation.slots.find((entry) => entry.isStarter && entry.assignedPosition === position && entry.playerId !== playerId);
  if (currentStarter) {
    const currentPlayer = roster.find((player) => player.id === currentStarter.playerId);
    currentStarter.isStarter = false;
    currentStarter.assignedPosition = currentPlayer ? getDefaultAssignedPosition(currentPlayer) : currentStarter.assignedPosition;
  }
  slot.isStarter = true;
  slot.assignedPosition = position;
  slot.isActive = true;
  if (slot.minutes <= 0) {
    slot.minutes = DEFAULT_ROLE_MINUTES.starter;
  }
  const ordered = assignRotationRolesAndOrder(nextRotation.slots, roster);
  return withValidation(normalizeRotationMinutes({ ...nextRotation, slots: ordered }), roster);
}

export function moveToBench(rotation: TeamRotation, roster: Player[], playerId: string): TeamRotation {
  const nextRotation = cloneRotation(rotation);
  const slot = nextRotation.slots.find((entry) => entry.playerId === playerId);
  const player = roster.find((entry) => entry.id === playerId);
  if (!slot || !player) {
    return withValidation(nextRotation, roster);
  }
  slot.isStarter = false;
  slot.assignedPosition = getDefaultAssignedPosition(player);
  const ordered = assignRotationRolesAndOrder(nextRotation.slots, roster);
  return withValidation({ ...nextRotation, slots: ordered }, roster);
}

export function swapPlayers(rotation: TeamRotation, roster: Player[], playerAId: string, playerBId: string): TeamRotation {
  const nextRotation = cloneRotation(rotation);
  const slotA = nextRotation.slots.find((entry) => entry.playerId === playerAId);
  const slotB = nextRotation.slots.find((entry) => entry.playerId === playerBId);
  if (!slotA || !slotB) {
    return withValidation(nextRotation, roster);
  }
  const snapshotA = { ...slotA };
  slotA.assignedPosition = slotB.assignedPosition;
  slotA.role = slotB.role;
  slotA.minutes = slotB.minutes;
  slotA.isStarter = slotB.isStarter;
  slotA.isActive = slotB.isActive;
  slotA.rotationOrder = slotB.rotationOrder;

  slotB.assignedPosition = snapshotA.assignedPosition;
  slotB.role = snapshotA.role;
  slotB.minutes = snapshotA.minutes;
  slotB.isStarter = snapshotA.isStarter;
  slotB.isActive = snapshotA.isActive;
  slotB.rotationOrder = snapshotA.rotationOrder;

  const ordered = assignRotationRolesAndOrder(nextRotation.slots, roster);
  return withValidation({ ...nextRotation, slots: ordered }, roster);
}

export function updatePlayerMinutes(rotation: TeamRotation, roster: Player[], playerId: string, minutes: number): TeamRotation {
  const nextRotation = cloneRotation(rotation);
  const slot = nextRotation.slots.find((entry) => entry.playerId === playerId);
  if (!slot) {
    return withValidation(nextRotation, roster);
  }
  slot.minutes = clampNumber(Math.round(minutes), 0, MAX_PLAYER_MINUTES);
  slot.isActive = slot.minutes > 0;
  const ordered = assignRotationRolesAndOrder(nextRotation.slots, roster);
  return withValidation({ ...nextRotation, slots: ordered }, roster);
}

export function reorderBench(rotation: TeamRotation, roster: Player[], playerId: string, newOrder: number): TeamRotation {
  const nextRotation = cloneRotation(rotation);
  const bench = getBenchPlayers(nextRotation);
  const currentIndex = bench.findIndex((slot) => slot.playerId === playerId);
  if (currentIndex < 0) {
    return withValidation(nextRotation, roster);
  }
  const targetIndex = clampNumber(Math.round(newOrder), 0, Math.max(0, bench.length - 1));
  const [moved] = bench.splice(currentIndex, 1);
  bench.splice(targetIndex, 0, moved);

  const starters = getStartingLineup(nextRotation);
  const slotsById = new Map(nextRotation.slots.map((slot) => [slot.playerId, slot]));
  starters.forEach((slot, index) => {
    const target = slotsById.get(slot.playerId);
    if (target) {
      target.rotationOrder = index;
    }
  });
  bench.forEach((slot, index) => {
    const target = slotsById.get(slot.playerId);
    if (target) {
      target.rotationOrder = starters.length + index;
    }
  });
  const ordered = assignRotationRolesAndOrder(nextRotation.slots, roster);
  return withValidation({ ...nextRotation, slots: ordered }, roster);
}

export function getRotationPlayers(rotation: TeamRotation, roster: Player[]): Player[] {
  const rosterById = mapRosterById(roster);
  return rotation.slots
    .map((slot) => getPlayerForSlot(rosterById, slot))
    .filter((player): player is Player => Boolean(player));
}

export function getRotationSchemeFit(
  rotation: TeamRotation,
  roster: Player[],
  offensiveScheme: OffensiveSchemeId,
  defensiveScheme: DefensiveSchemeId,
): RotationSchemeFit {
  const rosterById = mapRosterById(roster);
  const activePlayers = getActiveRotation(rotation)
    .slice(0, 8)
    .map((slot) => getPlayerForSlot(rosterById, slot))
    .filter((player): player is Player => Boolean(player));
  return {
    offensiveScheme,
    defensiveScheme,
    offenseFit: activePlayers.length ? getLineupOffensiveSchemeFit(activePlayers, offensiveScheme) : 0,
    defenseFit: activePlayers.length ? getLineupDefensiveSchemeFit(activePlayers, defensiveScheme) : 0,
  };
}

export function autoSetBestRotation(teamId: string, roster: Player[], options: AutoRotationOptions): TeamRotation {
  const remaining = [...roster];
  const starters = STARTER_POSITIONS.map((position) => {
    const best = remaining
      .map((player) => ({ player, score: getStarterScore(player, position, options) }))
      .sort((left, right) => right.score - left.score)[0];
    if (!best) {
      return null;
    }
    const index = remaining.findIndex((player) => player.id === best.player.id);
    if (index >= 0) {
      remaining.splice(index, 1);
    }
    return { player: best.player, position };
  }).filter((entry): entry is { player: Player; position: Position } => Boolean(entry));

  const benchPlayers = [...remaining].sort((left, right) => getBenchScore(right, options) - getBenchScore(left, options));
  const rotationPlayers = [...starters.map((entry) => entry.player), ...benchPlayers];
  const starPlayerId = [...roster].sort((left, right) => right.overallRating - left.overallRating)[0]?.id;

  const slots: RotationSlot[] = rotationPlayers.map((player, index) => {
    const starterEntry = starters.find((entry) => entry.player.id === player.id);
    const assignedPosition = starterEntry?.position || getDefaultAssignedPosition(player);
    const minutes = AUTO_ROTATION_MINUTE_TEMPLATE[index] || 0;
    const isStarter = Boolean(starterEntry);
    let role: RotationRole = 'reserve';
    if (isStarter) {
      role = player.id === starPlayerId && minutes >= 32 ? 'starPlayer' : 'starter';
    } else if (index === starters.length) {
      role = 'sixthMan';
    } else if (minutes >= 10) {
      role = 'bench';
    } else if (minutes > 0) {
      role = 'deepBench';
    }
    return {
      playerId: player.id,
      assignedPosition,
      role,
      minutes,
      isStarter,
      isActive: minutes > 0,
      rotationOrder: index,
    };
  });

  const normalized = normalizeRotationMinutes({
    teamId,
    slots: assignRotationRolesAndOrder(slots, roster),
    totalMinutes: 0,
    isValid: false,
    warnings: [],
  });
  return withValidation(normalized, roster);
}
