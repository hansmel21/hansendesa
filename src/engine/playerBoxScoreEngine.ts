import type { Player } from '../models/Player';
import type { PlayerGameStats, TeamGameStats } from '../models/Game';
import type { Position } from '../models/Ratings';
import type { ProjectedGamePlan } from '../models/Schedule';
import type { Team } from '../models/Team';
import { allocateIntegerShares, clampNumber } from '../utils/math';
import { defaultRandomSource, pickWeighted, randomBetween, type RandomSource } from '../utils/random';
import { autoSetBestRotation, getActiveRotation, getPositionFitScore } from './rotationEngine';

export interface SimulationPlayerForm {
  label: 'hot' | 'cold' | 'benchSpark' | 'playmaker' | 'dominantBig' | 'defensiveImpact' | 'foulTrouble' | 'steady';
  usageModifier: number;
  shootingModifier: number;
  passingModifier: number;
  reboundModifier: number;
  defenseModifier: number;
  foulModifier: number;
  minuteModifier: number;
}

export interface TeamSimulationPlayerContext {
  player: Player;
  playerId: string;
  teamId: string;
  playerName: string;
  position: PlayerGameStats['position'];
  listedMinutes: number;
  simulatedMinutes: number;
  isStarter: boolean;
  isBenchUnit: boolean;
  role: string;
  form: SimulationPlayerForm;
  usageWeight: number;
  // Shot zone tendency weights
  atRimWeight: number;
  lowPostWeight: number;
  threeWeight: number;
  insideWeight: number; // kept for backwards compat — equals atRimWeight + lowPostWeight
  assistWeight: number;
  reboundWeight: number;
  defensivePlayWeight: number;
  /** 0.0–1.0. Drains while on court, recovers on bench. Affects shooting, turnovers, defense. */
  energy: number;
}

// ─── Fatigue helpers (exported for possessionSimulationEngine) ─────────────────

/** Energy drained per possession while on the court */
export const ENERGY_DRAIN_PER_POSSESSION = 0.0048;
/** Energy recovered per possession while on the bench */
export const ENERGY_RECOVERY_PER_POSSESSION = 0.0095;

export function drainEnergy(ctx: TeamSimulationPlayerContext): void {
  ctx.energy = Math.max(0.12, ctx.energy - ENERGY_DRAIN_PER_POSSESSION);
}

export function recoverEnergy(ctx: TeamSimulationPlayerContext): void {
  ctx.energy = Math.min(1.0, ctx.energy + ENERGY_RECOVERY_PER_POSSESSION);
}

/** Shooting penalty when energy drops below 0.7 — scales to −0.28 when fully gassed */
export function getFatigueShootingPenalty(energy: number): number {
  return -0.28 * Math.max(0, 0.70 - energy);
}

/** Extra turnover weight when fatigued — kicks in below 0.65 energy */
export function getFatigueTurnoverBoost(energy: number): number {
  return 0.05 * Math.max(0, 0.65 - energy);
}

/** Defensive rating reduction when fatigued — up to −9 pts at zero energy */
export function getFatigueDefensePenalty(energy: number): number {
  return -9.0 * Math.max(0, 0.65 - energy);
}

interface BuildTeamSimulationContextInput {
  team: Team;
  selectedGamePlan?: ProjectedGamePlan | null;
  useSavedRotation: boolean;
  rng?: RandomSource;
}

const BENCH_FORM_OPTIONS: SimulationPlayerForm[] = [
  { label: 'benchSpark', usageModifier: 0.28, shootingModifier: 0.1, passingModifier: 0.03, reboundModifier: 0.04, defenseModifier: 0.02, foulModifier: 0, minuteModifier: 0.2 },
  { label: 'steady', usageModifier: 0, shootingModifier: 0, passingModifier: 0, reboundModifier: 0, defenseModifier: 0, foulModifier: 0, minuteModifier: 0 },
];

const GENERAL_FORM_OPTIONS: SimulationPlayerForm[] = [
  { label: 'hot', usageModifier: 0.24, shootingModifier: 0.14, passingModifier: 0.02, reboundModifier: 0.02, defenseModifier: 0, foulModifier: 0, minuteModifier: 0.1 },
  { label: 'cold', usageModifier: -0.14, shootingModifier: -0.13, passingModifier: -0.02, reboundModifier: 0, defenseModifier: 0, foulModifier: 0.04, minuteModifier: -0.05 },
  { label: 'playmaker', usageModifier: 0.08, shootingModifier: -0.01, passingModifier: 0.18, reboundModifier: 0, defenseModifier: 0.01, foulModifier: 0, minuteModifier: 0.05 },
  { label: 'dominantBig', usageModifier: 0.18, shootingModifier: 0.08, passingModifier: 0, reboundModifier: 0.2, defenseModifier: 0.06, foulModifier: 0.02, minuteModifier: 0.1 },
  { label: 'defensiveImpact', usageModifier: -0.01, shootingModifier: 0, passingModifier: 0.01, reboundModifier: 0.08, defenseModifier: 0.16, foulModifier: 0.05, minuteModifier: 0.05 },
  { label: 'foulTrouble', usageModifier: -0.08, shootingModifier: -0.03, passingModifier: 0, reboundModifier: -0.05, defenseModifier: -0.04, foulModifier: 0.24, minuteModifier: -0.22 },
  { label: 'steady', usageModifier: 0, shootingModifier: 0, passingModifier: 0, reboundModifier: 0, defenseModifier: 0, foulModifier: 0, minuteModifier: 0 },
];

function getPlanText(plan: ProjectedGamePlan | null | undefined): string {
  return `${plan?.offensiveFocus || ''} ${plan?.defensiveFocus || ''} ${plan?.recommendedPace || ''} ${plan?.rotationEmphasis || ''}`.toLowerCase();
}

function getRotationSlots(input: BuildTeamSimulationContextInput) {
  return input.useSavedRotation && input.team.rotation
    ? getActiveRotation(input.team.rotation)
    : getActiveRotation(autoSetBestRotation(input.team.id, input.team.roster, {
      offensiveScheme: input.team.offensiveScheme,
      defensiveScheme: input.team.defensiveScheme,
    }));
}

function chooseForm(player: Player, isStarter: boolean, rng: RandomSource): SimulationPlayerForm {
  if (!isStarter && randomBetween(0, 1, rng) < 0.2) {
    return BENCH_FORM_OPTIONS[0];
  }
  const options = [...GENERAL_FORM_OPTIONS];
  if ((player.primaryPosition === 'PF' || player.primaryPosition === 'C') && randomBetween(0, 1, rng) < 0.32) {
    return GENERAL_FORM_OPTIONS[3];
  }
  if ((player.primaryPosition === 'PG' || player.primaryPosition === 'SG') && randomBetween(0, 1, rng) < 0.28) {
    return GENERAL_FORM_OPTIONS[2];
  }
  return pickWeighted(options.map((form) => ({
    value: form,
    weight: form.label === 'steady' ? 4.4 : form.label === 'hot' || form.label === 'cold' ? 1.15 : 0.9,
  })), rng) || GENERAL_FORM_OPTIONS[GENERAL_FORM_OPTIONS.length - 1];
}

function getThreePlanBonus(player: Player, planText: string): number {
  let bonus = 0;
  if (planText.includes('three') || planText.includes('space')) {
    bonus += 10;
  }
  if (planText.includes('inside') || planText.includes('paint') || planText.includes('frontcourt')) {
    bonus -= 8;
  }
  if (/Sharpshooter|Stretch/.test(player.primaryArchetype)) {
    bonus += 8;
  }
  return bonus;
}

function getInsidePlanBonus(player: Player, planText: string): number {
  let bonus = 0;
  if (planText.includes('inside') || planText.includes('paint') || planText.includes('pick')) {
    bonus += 10;
  }
  if (planText.includes('three')) {
    bonus -= 6;
  }
  if (player.primaryPosition === 'PF' || player.primaryPosition === 'C') {
    bonus += 5;
  }
  return bonus;
}

function getOutOfPositionMultiplier(fitScore: number): number {
  if (fitScore >= 75) return 1.0;
  if (fitScore >= 55) return 0.92;
  if (fitScore >= 45) return 0.84;
  return 0.74;
}

function getRoleUsageMultiplier(role: string, isStarter: boolean, form: SimulationPlayerForm): number {
  let multiplier = isStarter ? 1.08 : 0.92;
  if (role === 'starPlayer') multiplier += 0.28;
  if (role === 'sixthMan') multiplier += 0.12;
  if (form.label === 'hot' || form.label === 'benchSpark' || form.label === 'dominantBig') multiplier += 0.08;
  if (form.label === 'cold' || form.label === 'foulTrouble') multiplier -= 0.1;
  return Math.max(0.68, multiplier);
}

function buildContextFromPlayer(
  teamId: string,
  player: Player,
  listedMinutes: number,
  simulatedMinutes: number,
  isStarter: boolean,
  role: string,
  planText: string,
  form: SimulationPlayerForm,
  assignedPosition?: Position,
): TeamSimulationPlayerContext {
  const usageBase = (
    player.offenseRating * 0.55
    + player.overallRating * 0.3
    + player.ratings.offensiveIQ * 0.14
    + player.ratings.ballHandling * 0.12
  );
  const threeWeight = player.ratings.threePointShooting + getThreePlanBonus(player, planText) + form.shootingModifier * 60;
  const insideWeight = player.ratings.insideScoring + getInsidePlanBonus(player, planText) + form.shootingModifier * 50;
  const assistWeight = player.ratings.passing + player.ratings.ballHandling * 0.5 + form.passingModifier * 70;
  const reboundWeight = (
    player.ratings.offensiveRebounding * 0.48
    + player.ratings.defensiveRebounding * 0.52
    + player.ratings.height * 0.2
    + form.reboundModifier * 70
  );
  const defensivePlayWeight = (
    player.ratings.perimeterDefense * 0.24
    + player.ratings.interiorDefense * 0.24
    + player.ratings.stealing * 0.2
    + player.ratings.blocking * 0.2
    + form.defenseModifier * 75
  );

  const positionPenalty = isStarter && assignedPosition
    ? getOutOfPositionMultiplier(getPositionFitScore(player, assignedPosition))
    : 1.0;

  // At-rim: athletic finishers, guards/wings attacking the basket
  const atRimWeight = (
    player.ratings.insideScoring * 0.6
    + (player.ratings.speed ?? 70) * 0.2
    + getInsidePlanBonus(player, planText) * 0.5
    + form.shootingModifier * 30
    + (player.primaryPosition === 'PG' || player.primaryPosition === 'SG' ? 8 : 0)
  ) * positionPenalty;

  // Low post: bigs backing down defenders
  const lowPostWeight = (
    player.ratings.insideScoring * 0.55
    + (player.ratings.strength ?? 70) * 0.15
    + getInsidePlanBonus(player, planText) * 0.5
    + form.shootingModifier * 25
    + (player.primaryPosition === 'PF' || player.primaryPosition === 'C' ? 18 : -4)
  ) * positionPenalty;

  return {
    player,
    playerId: player.id,
    teamId,
    playerName: player.name,
    position: player.primaryPosition,
    listedMinutes,
    simulatedMinutes,
    isStarter,
    isBenchUnit: !isStarter && simulatedMinutes > 0,
    role,
    form,
    usageWeight: Math.max(1, simulatedMinutes * (usageBase + form.usageModifier * 72) * getRoleUsageMultiplier(role, isStarter, form) * positionPenalty),
    atRimWeight: Math.max(1, atRimWeight),
    lowPostWeight: Math.max(1, lowPostWeight),
    threeWeight: Math.max(1, threeWeight * positionPenalty),
    insideWeight: Math.max(1, insideWeight * positionPenalty), // backwards compat
    assistWeight: Math.max(1, assistWeight),
    reboundWeight: Math.max(1, reboundWeight),
    defensivePlayWeight: Math.max(1, defensivePlayWeight * positionPenalty),
    energy: isStarter ? 1.0 : 0.88, // bench players are already rested pre-game
  };
}

export function buildTeamSimulationContext(input: BuildTeamSimulationContextInput): TeamSimulationPlayerContext[] {
  const planText = getPlanText(input.selectedGamePlan);
  const rng = input.rng || defaultRandomSource;
  const slots = getRotationSlots(input)
    .filter((slot) => slot.minutes > 0)
    .slice(0, 10);
  const forms = slots.map((slot) => {
    const player = input.team.roster.find((entry) => entry.id === slot.playerId);
    return player ? chooseForm(player, slot.isStarter, rng) : GENERAL_FORM_OPTIONS[GENERAL_FORM_OPTIONS.length - 1];
  });
  const slotWeights = slots.map((slot, index) => {
    const form = forms[index];
    const raw = slot.minutes * (1 + ((form?.minuteModifier || 0) * 0.65));
    return Math.max(0.2, raw);
  });
  const adjustedMinutes = allocateIntegerShares(200, slotWeights);
  return slots
    .map((slot, index) => {
      const player = input.team.roster.find((entry) => entry.id === slot.playerId);
      if (!player) return null;
      return buildContextFromPlayer(input.team.id, player, slot.minutes, clampNumber(adjustedMinutes[index] || slot.minutes, 0, 40), slot.isStarter, slot.role, planText, forms[index], slot.assignedPosition);
    })
    .filter((entry): entry is TeamSimulationPlayerContext => Boolean(entry))
    .sort((left, right) => right.simulatedMinutes - left.simulatedMinutes || right.usageWeight - left.usageWeight);
}

export function createInitialPlayerStatBook(players: TeamSimulationPlayerContext[]): Record<string, PlayerGameStats> {
  return Object.fromEntries(players.map((player) => [player.playerId, { playerId: player.playerId, teamId: player.teamId, playerName: player.playerName, position: player.position, minutes: player.simulatedMinutes, points: 0, rebounds: 0, assists: 0, steals: 0, blocks: 0, turnovers: 0, fouls: 0, fgm: 0, fga: 0, threePm: 0, threePa: 0, ftm: 0, fta: 0 }]));
}

export function createInitialTeamGameStats(teamId: string): TeamGameStats {
  return { teamId, points: 0, rebounds: 0, assists: 0, steals: 0, blocks: 0, turnovers: 0, fouls: 0, fgm: 0, fga: 0, threePm: 0, threePa: 0, ftm: 0, fta: 0 };
}

export function finalizePlayerStats(statBook: Record<string, PlayerGameStats>, players: TeamSimulationPlayerContext[]): PlayerGameStats[] {
  return players
    .map((player) => statBook[player.playerId])
    .filter((entry): entry is PlayerGameStats => Boolean(entry))
    .sort((left, right) => right.minutes - left.minutes || right.points - left.points || right.rebounds - left.rebounds);
}
