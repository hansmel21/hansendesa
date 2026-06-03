import type { PlayByPlayEvent, PlayerGameStats, ShotZone, TeamGameStats } from '../models/Game';
import type { ProjectedGamePlan } from '../models/Schedule';
import type { Team } from '../models/Team';
import { clampNumber } from '../utils/math';
import { createSeededRandom, defaultRandomSource, pickWeighted, randomBetween, type RandomSource } from '../utils/random';
import { createPlayByPlayEvent, formatGameClock } from './playByPlayEngine';
import {
  buildTeamSimulationContext,
  createInitialPlayerStatBook,
  createInitialTeamGameStats,
  drainEnergy,
  ENERGY_DRAIN_PER_POSSESSION,
  finalizePlayerStats,
  getFatigueDefensePenalty,
  getFatigueShootingPenalty,
  getFatigueTurnoverBoost,
  recoverEnergy,
  type TeamSimulationPlayerContext,
} from './playerBoxScoreEngine';

// ─── Game-state context (momentum, clutch, quarter) ──────────────────────────

interface GameContext {
  /** Consecutive unanswered points: positive = home run, negative = away run */
  runBalance: number;
  quarter: number;
  secondsRemaining: number;
  homeScore: number;
  awayScore: number;
}

interface SimulatedTeamState {
  team: Team;
  players: TeamSimulationPlayerContext[];
  plan: ProjectedGamePlan | null;
  playerStats: Record<string, PlayerGameStats>;
  teamStats: TeamGameStats;
  tendencies: TeamTendencies;
  /** Home court advantage shooting boost (0 for away team) */
  homeCourtBonus: number;
}

interface TeamTendencies {
  paceAdjustment: number;
  threeBias: number;
  insideBias: number;
  foulDrawBias: number;
  offensiveReboundBias: number;
  assistBias: number;
  turnoverBias: number;
  transitionBias: number;
  blockBias: number;
  defensiveDisruption: number;
}

export interface PossessionSimulationResult {
  homeScore: number;
  awayScore: number;
  playerStats: PlayerGameStats[];
  teamStats: Record<string, TeamGameStats>;
  playByPlay: PlayByPlayEvent[];
}

interface SimulatePossessionGameInput {
  homeTeam: Team;
  awayTeam: Team;
  selectedTeamId: string;
  selectedGamePlan?: ProjectedGamePlan | null;
  preferredOffensiveScheme?: string | null;
  preferredDefensiveScheme?: string | null;
  rng?: RandomSource;
  seed?: string;
}

function getPlanText(plan: ProjectedGamePlan | null | undefined): string {
  return `${plan?.offensiveFocus || ''} ${plan?.defensiveFocus || ''} ${plan?.recommendedPace || ''} ${plan?.rotationEmphasis || ''}`.toLowerCase();
}

function deriveTeamTendencies(plan: ProjectedGamePlan | null | undefined): TeamTendencies {
  const text = getPlanText(plan);
  const tendencies: TeamTendencies = {
    paceAdjustment: 0, threeBias: 0, insideBias: 0, foulDrawBias: 0,
    offensiveReboundBias: 0, assistBias: 0, turnoverBias: 0,
    transitionBias: 0, blockBias: 0, defensiveDisruption: 0,
  };
  if (text.includes('three') || text.includes('space')) { tendencies.threeBias += 0.14; tendencies.insideBias -= 0.08; }
  if (text.includes('inside') || text.includes('paint') || text.includes('frontcourt')) { tendencies.insideBias += 0.14; tendencies.foulDrawBias += 0.08; tendencies.offensiveReboundBias += 0.08; tendencies.threeBias -= 0.08; }
  if (text.includes('pick')) { tendencies.insideBias += 0.08; tendencies.assistBias += 0.06; }
  if (text.includes('iso')) { tendencies.assistBias -= 0.04; tendencies.turnoverBias += 0.01; }
  if (text.includes('motion') || text.includes('balanced')) { tendencies.assistBias += 0.04; }
  if (text.includes('fast') || text.includes('up-tempo')) { tendencies.paceAdjustment += 8; tendencies.transitionBias += 0.08; tendencies.turnoverBias += 0.03; }
  if (text.includes('slow half-court')) { tendencies.paceAdjustment -= 7; }
  if (text.includes('force turnovers') || text.includes('aggressive') || text.includes('pressure')) { tendencies.defensiveDisruption += 0.06; tendencies.turnoverBias -= 0.02; }
  if (text.includes('protect the rim') || text.includes('drop') || text.includes('paint')) { tendencies.blockBias += 0.05; tendencies.defensiveDisruption += 0.03; }
  if (text.includes('limit transition')) { tendencies.transitionBias -= 0.03; tendencies.paceAdjustment -= 4; }
  if (text.includes('crash glass')) { tendencies.offensiveReboundBias += 0.07; }
  if (text.includes('zone coverage')) { tendencies.blockBias += 0.06; tendencies.defensiveDisruption += 0.07; tendencies.offensiveReboundBias -= 0.04; }
  if (text.includes('switch all')) { tendencies.defensiveDisruption += 0.05; tendencies.blockBias += 0.03; tendencies.turnoverBias += 0.02; }
  if (text.includes('force long 2s') || text.includes('long 2')) { tendencies.insideBias -= 0.1; tendencies.foulDrawBias -= 0.07; tendencies.threeBias -= 0.04; }
  return tendencies;
}

const SCHEME_OFFENSE_KEYWORDS: Record<string, string> = {
  threePointHeavy: 'three', insideFocus: 'paint', pickAndRoll: 'pick',
  starIsolation: 'iso', motionOffense: 'motion', fastPace: 'guards', slowHalfCourt: 'frontcourt',
};
const SCHEME_DEFENSE_KEYWORDS: Record<string, string> = {
  protectTheRim: 'protect the rim', perimeterPressure: 'pressure', packThePaint: 'pack',
  fullCourtPress: 'force turnovers', zoneDefense: 'zone', switchEverything: 'switch all', manToMan: 'avoid foul',
};

function applyCoachAlignmentBonus(tendencies: TeamTendencies, plan: ProjectedGamePlan | null, preferredOffensiveScheme: string | null | undefined, preferredDefensiveScheme: string | null | undefined): void {
  if (!plan) return;
  const text = getPlanText(plan);
  const offKw = preferredOffensiveScheme ? SCHEME_OFFENSE_KEYWORDS[preferredOffensiveScheme] : null;
  const defKw = preferredDefensiveScheme ? SCHEME_DEFENSE_KEYWORDS[preferredDefensiveScheme] : null;
  const offMatch = offKw ? text.includes(offKw) : false;
  const defMatch = defKw ? text.includes(defKw) : false;
  if (!offMatch && !defMatch) return;
  const boost = offMatch && defMatch ? 0.05 : 0.025;
  if (offMatch) {
    if (preferredOffensiveScheme === 'threePointHeavy') { tendencies.threeBias += boost; }
    else if (preferredOffensiveScheme === 'insideFocus') { tendencies.insideBias += boost; }
    else if (preferredOffensiveScheme === 'pickAndRoll') { tendencies.insideBias += boost * 0.5; tendencies.assistBias += boost * 0.5; }
    else if (preferredOffensiveScheme === 'motionOffense') { tendencies.assistBias += boost; }
    else if (preferredOffensiveScheme === 'fastPace') { tendencies.transitionBias += boost; }
    else { tendencies.assistBias += boost; }
  }
  if (defMatch) {
    tendencies.defensiveDisruption += boost;
    if (preferredDefensiveScheme === 'protectTheRim' || preferredDefensiveScheme === 'packThePaint' || preferredDefensiveScheme === 'zoneDefense') { tendencies.blockBias += boost; }
  }
}

function createTeamState(team: Team, plan: ProjectedGamePlan | null, useSavedRotation: boolean, rng: RandomSource, isHomeTeam: boolean, opponentOverallRating: number, preferredOffensiveScheme?: string | null, preferredDefensiveScheme?: string | null): SimulatedTeamState {
  const players = buildTeamSimulationContext({ team, selectedGamePlan: plan, useSavedRotation, rng });
  const tendencies = deriveTeamTendencies(plan);
  applyCoachAlignmentBonus(tendencies, plan, preferredOffensiveScheme, preferredDefensiveScheme);
  const homeCourtBonus = isHomeTeam ? clampNumber(0.018 + (team.teamOverallRating - opponentOverallRating) / 3500, 0.010, 0.030) : 0;
  return { team, players, plan, playerStats: createInitialPlayerStatBook(players), teamStats: createInitialTeamGameStats(team.id), tendencies, homeCourtBonus };
}

function pickPlayer(players: TeamSimulationPlayerContext[], resolver: (player: TeamSimulationPlayerContext) => number, rng: RandomSource) {
  return pickWeighted(players.map((player) => ({ value: player, weight: Math.max(1, resolver(player)) })), rng) || players[0];
}

function playerIndex(players: TeamSimulationPlayerContext[], playerId: string): number {
  const idx = players.findIndex((p) => p.playerId === playerId);
  return idx >= 0 ? idx : 0;
}

// ─── 4-Zone Shot System ──────────────────────────────────────────────────────

type ShotOutcome = ShotZone | 'foul' | 'turnover';

function getShotZone(offense: SimulatedTeamState, player: TeamSimulationPlayerContext, rng: RandomSource): ShotOutcome {
  const fatigueTOBoost = getFatigueTurnoverBoost(player.energy);
  const atRimW = Math.max(1, player.atRimWeight + offense.tendencies.insideBias * 80);
  const lowPostW = Math.max(1, player.lowPostWeight + offense.tendencies.insideBias * 60);
  const midW = Math.max(1, 20 + (player.player.ratings.midRangeShooting - 68) * 0.22);
  const threeW = Math.max(1, player.threeWeight + offense.tendencies.threeBias * 100);
  const foulW = Math.max(1, 11 + offense.tendencies.foulDrawBias * 90 + (player.player.ratings.insideScoring - 70) * 0.1);
  const turnoverW = Math.max(1, 15 + (offense.tendencies.turnoverBias + fatigueTOBoost) * 105 - (player.player.ratings.ballHandling - 70) * 0.08);
  return pickWeighted([
    { value: 'atRim' as ShotOutcome, weight: atRimW },
    { value: 'lowPost' as ShotOutcome, weight: lowPostW },
    { value: 'midRange' as ShotOutcome, weight: midW },
    { value: 'threePointer' as ShotOutcome, weight: threeW },
    { value: 'foul' as ShotOutcome, weight: foulW },
    { value: 'turnover' as ShotOutcome, weight: turnoverW },
  ], rng) || 'atRim';
}

function getShootingValue(player: TeamSimulationPlayerContext, zone: ShotZone): number {
  if (zone === 'threePointer') return player.player.ratings.threePointShooting;
  if (zone === 'midRange') return player.player.ratings.midRangeShooting;
  return player.player.ratings.insideScoring;
}

function getDefensiveResistance(defense: SimulatedTeamState, zone: ShotZone): number {
  const onFloor = defense.players.filter((p) => p.isStarter).slice(0, 5);
  const activePlayers = onFloor.length > 0 ? onFloor : defense.players.slice(0, 5);
  const isInterior = zone === 'atRim' || zone === 'lowPost';
  const avgDef = activePlayers.reduce((sum, player) => sum + (isInterior ? player.player.ratings.interiorDefense : player.player.ratings.perimeterDefense), 0) / Math.max(1, activePlayers.length);
  const avgEnergy = activePlayers.reduce((sum, p) => sum + p.energy, 0) / Math.max(1, activePlayers.length);
  return avgDef + getFatigueDefensePenalty(avgEnergy) + defense.tendencies.defensiveDisruption * 35 + defense.tendencies.blockBias * (isInterior ? 28 : 8);
}

function getMakeProbability(offense: SimulatedTeamState, defense: SimulatedTeamState, shooter: TeamSimulationPlayerContext, zone: ShotZone, isFastBreak: boolean, ctx: GameContext, isOffenseHome: boolean): number {
  const shootingValue = getShootingValue(shooter, zone);
  const defensiveValue = getDefensiveResistance(defense, zone);
  const base = zone === 'threePointer' ? 0.335 : zone === 'midRange' ? 0.405 : zone === 'lowPost' ? 0.505 : 0.545;
  const paceBonus = isFastBreak && zone !== 'threePointer' ? 0.06 : isFastBreak ? 0.02 : 0;
  const runForOffense = isOffenseHome ? ctx.runBalance : -ctx.runBalance;
  const momentumBonus = runForOffense >= 8 ? 0.028 : runForOffense >= 4 ? 0.014 : 0;
  const momentumPenalty = runForOffense <= -8 ? -0.018 : runForOffense <= -4 ? -0.009 : 0;
  const isClutch = ctx.quarter >= 4 && ctx.secondsRemaining <= 120 && Math.abs(ctx.homeScore - ctx.awayScore) <= 6;
  const clutchMod = isClutch ? (shooter.player.ratings.clutch - 70) / 350 : 0;
  const homeCourtBonus = isOffenseHome ? offense.homeCourtBonus : 0;
  return clampNumber(
    base
      + (shootingValue - 72) / 165
      - (defensiveValue - 72) / 220
      + shooter.form.shootingModifier * 0.55
      + getFatigueShootingPenalty(shooter.energy)
      + offense.tendencies.assistBias * 0.12
      + paceBonus + momentumBonus + momentumPenalty + clutchMod + homeCourtBonus,
    zone === 'threePointer' ? 0.2 : 0.3,
    zone === 'atRim' ? 0.78 : zone === 'lowPost' ? 0.72 : 0.61,
  );
}

// ─── Substitution logic ──────────────────────────────────────────────────────

const FOUL_OUT_LIMIT = 5;

function maybeSubstitute(state: SimulatedTeamState): void {
  for (let i = 0; i < state.players.length; i += 1) {
    const player = state.players[i];
    if (!player.isStarter) continue;
    const fouls = state.playerStats[player.playerId]?.fouls ?? 0;
    const gasedOut = player.energy <= 0.52;
    const fouledOut = fouls >= FOUL_OUT_LIMIT;
    if (!gasedOut && !fouledOut) continue;
    const benchIdx = state.players.findIndex(
      (p, j) => j !== i && !p.isStarter && p.isBenchUnit
        && p.energy > (fouledOut ? 0.30 : 0.65)
        && (state.playerStats[p.playerId]?.fouls ?? 0) < FOUL_OUT_LIMIT,
    );
    if (benchIdx === -1) continue;
    const bench = state.players[benchIdx];
    state.players[i] = { ...bench, isStarter: true, isBenchUnit: false };
    state.players[benchIdx] = { ...player, isStarter: false, isBenchUnit: true };
    break;
  }
}

// ─── Stat helpers ────────────────────────────────────────────────────────────

function addRebound(player: PlayerGameStats, teamStats: TeamGameStats) { player.rebounds += 1; teamStats.rebounds += 1; }
function addSteal(player: PlayerGameStats, teamStats: TeamGameStats) { player.steals += 1; teamStats.steals += 1; }
function addBlock(player: PlayerGameStats, teamStats: TeamGameStats) { player.blocks += 1; teamStats.blocks += 1; }
function addTurnover(player: PlayerGameStats, teamStats: TeamGameStats) { player.turnovers += 1; teamStats.turnovers += 1; }
function addFoul(player: PlayerGameStats, teamStats: TeamGameStats) { player.fouls += 1; teamStats.fouls += 1; }

function addMadeFieldGoal(player: PlayerGameStats, teamStats: TeamGameStats, zone: ShotZone, points: number) {
  player.fgm += 1; player.fga += 1; player.points += points;
  teamStats.fgm += 1; teamStats.fga += 1; teamStats.points += points;
  if (zone === 'threePointer') { player.threePm += 1; player.threePa += 1; teamStats.threePm += 1; teamStats.threePa += 1; }
}

function addMissedFieldGoal(player: PlayerGameStats, teamStats: TeamGameStats, zone: ShotZone) {
  player.fga += 1; teamStats.fga += 1;
  if (zone === 'threePointer') { player.threePa += 1; teamStats.threePa += 1; }
}

function addFreeThrows(player: PlayerGameStats, teamStats: TeamGameStats, made: number, attempts: number) {
  player.ftm += made; player.fta += attempts; player.points += made;
  teamStats.ftm += made; teamStats.fta += attempts; teamStats.points += made;
}

function getOffensiveReboundChance(offense: SimulatedTeamState, defense: SimulatedTeamState, zone: ShotZone) {
  const offenseAvg = offense.players.reduce((sum, p) => sum + p.player.ratings.offensiveRebounding, 0) / Math.max(1, offense.players.length);
  const defenseAvg = defense.players.reduce((sum, p) => sum + p.player.ratings.defensiveRebounding, 0) / Math.max(1, defense.players.length);
  const base = zone === 'threePointer' ? 0.21 : zone === 'midRange' ? 0.25 : 0.30;
  return clampNumber(base + (offenseAvg - defenseAvg) / 240 + offense.tendencies.offensiveReboundBias * 0.6, 0.12, 0.44);
}

function getPossessionTime(offense: SimulatedTeamState, isExtended: boolean, rng: RandomSource) {
  const base = isExtended ? 6 : 15;
  return clampNumber(Math.round(base - offense.tendencies.paceAdjustment * 0.35 + randomBetween(-4, 4, rng)), isExtended ? 3 : 10, isExtended ? 10 : 24);
}

function chooseAssistPlayer(offense: SimulatedTeamState, shooterId: string, rng: RandomSource) {
  return pickPlayer(offense.players.filter((p) => p.playerId !== shooterId), (p) => p.assistWeight + p.form.passingModifier * 50, rng);
}

function chooseRebounder(team: SimulatedTeamState, rng: RandomSource) {
  return pickPlayer(team.players, (p) => p.reboundWeight + p.simulatedMinutes * 0.3, rng);
}

function chooseDefender(defense: SimulatedTeamState, zone: ShotZone, rng: RandomSource) {
  const isInterior = zone === 'atRim' || zone === 'lowPost';
  return pickPlayer(defense.players, (p) => p.defensivePlayWeight + (isInterior ? p.player.ratings.blocking : p.player.ratings.stealing) * 0.3, rng);
}

// ─── Zone-aware descriptions ─────────────────────────────────────────────────

function buildShotDescription(shooterName: string, zone: ShotZone, made: boolean, isFastBreak: boolean, assisterName?: string | null, rebounderName?: string | null, blockerName?: string | null): string {
  if (made) {
    if (zone === 'threePointer') return assisterName ? `${shooterName} knocks down the three. Assist ${assisterName}.` : `${shooterName} hits the three-pointer.`;
    if (zone === 'atRim') return isFastBreak ? `${shooterName} finishes the fast break at the rim.` : assisterName ? `${shooterName} finishes at the rim off a feed from ${assisterName}.` : `${shooterName} drives and scores at the rim.`;
    if (zone === 'lowPost') return assisterName ? `${shooterName} converts the post move. Assist ${assisterName}.` : `${shooterName} scores in the low post.`;
    return assisterName ? `${shooterName} buries the mid-range jumper. Assist ${assisterName}.` : `${shooterName} knocks down the pull-up jumper.`;
  }
  if (blockerName && rebounderName) return `${blockerName} blocks ${shooterName}'s attempt. ${rebounderName} secures the board.`;
  if (rebounderName) {
    if (zone === 'threePointer') return `${shooterName} misses from deep. ${rebounderName} grabs the rebound.`;
    if (zone === 'atRim') return `${shooterName} can't finish at the rim. ${rebounderName} grabs the board.`;
    if (zone === 'lowPost') return `${shooterName} misses the post attempt. ${rebounderName} grabs the rebound.`;
    return `${shooterName} misses the mid-range look. ${rebounderName} rebounds.`;
  }
  return `${shooterName} comes up empty.`;
}

// ─── Main simulation ─────────────────────────────────────────────────────────

export function simulatePossessionGame(input: SimulatePossessionGameInput): PossessionSimulationResult {
  const rng = input.rng || (input.seed ? createSeededRandom(input.seed) : defaultRandomSource);
  const homePlan = input.selectedTeamId === input.homeTeam.id ? input.selectedGamePlan || null : null;
  const awayPlan = input.selectedTeamId === input.awayTeam.id ? input.selectedGamePlan || null : null;
  const isHomeSelected = input.selectedTeamId === input.homeTeam.id;
  const home = createTeamState(input.homeTeam, homePlan, true, rng, true, input.awayTeam.teamOverallRating, isHomeSelected ? input.preferredOffensiveScheme : null, isHomeSelected ? input.preferredDefensiveScheme : null);
  const away = createTeamState(input.awayTeam, awayPlan, Boolean(input.awayTeam.rotation), rng, false, input.homeTeam.teamOverallRating, !isHomeSelected ? input.preferredOffensiveScheme : null, !isHomeSelected ? input.preferredDefensiveScheme : null);
  const playByPlay: PlayByPlayEvent[] = [];

  const ctx: GameContext = { runBalance: 0, quarter: 1, secondsRemaining: 2400, homeScore: 0, awayScore: 0 };
  let lastQuarter = 1;

  const totalPossessions = clampNumber(Math.round(140 + home.tendencies.paceAdjustment + away.tendencies.paceAdjustment + randomBetween(-8, 8, rng)), 126, 158);

  let homeScore = 0;
  let awayScore = 0;
  let totalSecondsRemaining = 2400;
  let offenseKey: 'home' | 'away' = randomBetween(0, 1, rng) >= 0.5 ? 'home' : 'away';
  let previousTurnover = false;

  function pushEvent(teamId: string, playerId: string | undefined, action: string, result: string, pointsAdded: number, description: string, possessionNumber: number, zone?: ShotZone, ballCarrierIndex?: number, isFastBreak?: boolean) {
    const { quarter, clock } = formatGameClock(totalSecondsRemaining);
    playByPlay.push(createPlayByPlayEvent({ possessionNumber, quarter, clock, teamId, playerId, action, result, pointsAdded, homeScore, awayScore, description: `Q${quarter} ${clock} - ${description}`, zone, ballCarrierIndex, isFastBreak }));
  }

  function getStates(key: 'home' | 'away') {
    return key === 'home' ? { offense: home, defense: away } : { offense: away, defense: home };
  }

  function updateScore(teamKey: 'home' | 'away', points: number) {
    if (teamKey === 'home') { homeScore += points; ctx.runBalance = Math.min(ctx.runBalance + points, 14); }
    else { awayScore += points; ctx.runBalance = Math.max(ctx.runBalance - points, -14); }
    ctx.homeScore = homeScore;
    ctx.awayScore = awayScore;
  }

  function resetRunOnStop() {
    if (ctx.runBalance > 0) ctx.runBalance = Math.max(0, ctx.runBalance - 2);
    else if (ctx.runBalance < 0) ctx.runBalance = Math.min(0, ctx.runBalance + 2);
  }

  for (let possessionNumber = 1; possessionNumber <= totalPossessions && totalSecondsRemaining > 0; possessionNumber += 1) {
    let continuationCount = 0;
    let possessionComplete = false;

    const { quarter: currentQuarter } = formatGameClock(totalSecondsRemaining);
    if (currentQuarter !== lastQuarter) {
      lastQuarter = currentQuarter;
      ctx.quarter = currentQuarter;
      if (currentQuarter === 3) {
        [...home.players, ...away.players].forEach((p) => { p.energy = Math.min(1.0, p.energy + 0.28); });
      }
    }
    ctx.secondsRemaining = totalSecondsRemaining;
    ctx.homeScore = homeScore;
    ctx.awayScore = awayScore;

    while (!possessionComplete && continuationCount < 3 && totalSecondsRemaining > 0) {
      const { offense, defense } = getStates(offenseKey);
      const isOffenseHome = offenseKey === 'home';
      const shooter = pickPlayer(offense.players, (player) => player.usageWeight + (player.isStarter ? 18 : 0), rng);
      const outcome = getShotZone(offense, shooter, rng);
      const isFastBreak = previousTurnover && randomBetween(0, 1, rng) < 0.42 + offense.tendencies.transitionBias;
      const offenseStats = offense.playerStats[shooter.playerId];
      const shooterIdx = playerIndex(offense.players, shooter.playerId);
      const q4Multiplier = ctx.quarter >= 4 ? 1.25 : 1.0;

      offense.players.forEach((p) => {
        if (p.playerId === shooter.playerId) { p.energy = Math.max(0.12, p.energy - ENERGY_DRAIN_PER_POSSESSION * q4Multiplier); }
        else if (!p.isStarter) recoverEnergy(p);
      });
      defense.players.filter((p) => p.isStarter).slice(0, 5).forEach((p) => { p.energy = Math.max(0.12, p.energy - ENERGY_DRAIN_PER_POSSESSION * q4Multiplier); });
      defense.players.filter((p) => !p.isStarter).forEach((p) => recoverEnergy(p));

      if (outcome === 'turnover') {
        addTurnover(offenseStats, offense.teamStats);
        const defender = pickPlayer(defense.players, (p) => p.defensivePlayWeight, rng);
        const defenseStats = defense.playerStats[defender.playerId];
        if (randomBetween(0, 1, rng) < 0.62) {
          addSteal(defenseStats, defense.teamStats);
          pushEvent(defense.team.id, defender.playerId, 'steal', 'turnoverForced', 0, `${defender.playerName} strips ${shooter.playerName} and forces the turnover.`, possessionNumber, undefined, playerIndex(defense.players, defender.playerId));
        } else {
          pushEvent(offense.team.id, shooter.playerId, 'turnover', 'lostBall', 0, `${shooter.playerName} turns it over under pressure.`, possessionNumber, undefined, shooterIdx);
        }
        if (randomBetween(0, 1, rng) < 0.03) addFoul(offenseStats, offense.teamStats);
        resetRunOnStop();
        totalSecondsRemaining -= getPossessionTime(offense, false, rng);
        previousTurnover = true;
        possessionComplete = true;
        offenseKey = offenseKey === 'home' ? 'away' : 'home';
        continue;
      }

      if (outcome === 'foul') {
        const defenderOnFoul = pickPlayer(defense.players, (p) => p.defensivePlayWeight, rng);
        const defenderStat = defense.playerStats[defenderOnFoul.playerId];
        const attempts = randomBetween(0, 1, rng) < 0.14 && shooter.player.ratings.threePointShooting >= 78 ? 3 : 2;
        const made = Array.from({ length: attempts }).reduce<number>((sum) => sum + (randomBetween(0, 1, rng) < clampNumber((shooter.player.ratings.freeThrow / 100) + shooter.form.shootingModifier * 0.18, 0.46, 0.94) ? 1 : 0), 0);
        addFoul(defenderStat, defense.teamStats);
        addFreeThrows(offenseStats, offense.teamStats, made, attempts);
        updateScore(offenseKey, made);
        pushEvent(offense.team.id, shooter.playerId, 'freeThrows', `${made}of${attempts}`, made, `${shooter.playerName} goes to the line and makes ${made} of ${attempts}.`, possessionNumber, undefined, shooterIdx);
        totalSecondsRemaining -= getPossessionTime(offense, false, rng);
        previousTurnover = false;
        possessionComplete = true;
        offenseKey = offenseKey === 'home' ? 'away' : 'home';
        continue;
      }

      const zone = outcome;
      const defender = chooseDefender(defense, zone, rng);
      const defenseStats = defense.playerStats[defender.playerId];
      const makeProbability = getMakeProbability(offense, defense, shooter, zone, isFastBreak, ctx, isOffenseHome);
      const made = randomBetween(0, 1, rng) < makeProbability;
      const shotPoints = zone === 'threePointer' ? 3 : 2;

      if (made) {
        addMadeFieldGoal(offenseStats, offense.teamStats, zone, shotPoints);
        updateScore(offenseKey, shotPoints);
        let pointsAddedOnPlay = shotPoints;
        let andOneText = '';
        if (zone !== 'threePointer' && randomBetween(0, 1, rng) < (zone === 'atRim' ? 0.10 : 0.06)) {
          const foulDefender = chooseDefender(defense, zone, rng);
          const foulDefStat = defense.playerStats[foulDefender.playerId];
          const ftMade = randomBetween(0, 1, rng) < clampNumber((shooter.player.ratings.freeThrow / 100) + shooter.form.shootingModifier * 0.18, 0.46, 0.94) ? 1 : 0;
          addFoul(foulDefStat, defense.teamStats);
          addFreeThrows(offenseStats, offense.teamStats, ftMade, 1);
          updateScore(offenseKey, ftMade);
          pointsAddedOnPlay += ftMade;
          andOneText = ftMade ? ' Adds the and-one.' : ' Misses the and-one.';
        }
        const assistChance = clampNumber(0.52 + offense.tendencies.assistBias * 0.45 + (zone === 'atRim' || zone === 'lowPost' ? 0.1 : zone === 'threePointer' ? 0.06 : 0.02) + (shooter.form.label === 'playmaker' ? -0.05 : 0), 0.28, 0.84);
        const assister = randomBetween(0, 1, rng) < assistChance ? chooseAssistPlayer(offense, shooter.playerId, rng) : null;
        if (assister) { offense.playerStats[assister.playerId].assists += 1; offense.teamStats.assists += 1; }
        pushEvent(offense.team.id, shooter.playerId, zone === 'threePointer' ? 'madeThree' : 'madeTwo', 'made', pointsAddedOnPlay, `${buildShotDescription(shooter.playerName, zone, true, isFastBreak, assister?.playerName || null)}${andOneText}`, possessionNumber, zone, shooterIdx, isFastBreak);
        totalSecondsRemaining -= getPossessionTime(offense, false, rng);
        previousTurnover = false;
        possessionComplete = true;
        offenseKey = offenseKey === 'home' ? 'away' : 'home';
        continue;
      }

      addMissedFieldGoal(offenseStats, offense.teamStats, zone);
      const blockChance = clampNumber((zone === 'atRim' ? 0.10 : zone === 'lowPost' ? 0.07 : 0.03) + defense.tendencies.blockBias * 0.6 + (defender.player.ratings.blocking - 70) / 260, 0.01, zone === 'atRim' ? 0.22 : zone === 'lowPost' ? 0.16 : 0.08);
      const blocked = randomBetween(0, 1, rng) < blockChance;
      if (blocked) addBlock(defenseStats, defense.teamStats);
      if (randomBetween(0, 1, rng) < 0.06) addFoul(defenseStats, defense.teamStats);

      const offensiveRebound = randomBetween(0, 1, rng) < getOffensiveReboundChance(offense, defense, zone);
      if (offensiveRebound && continuationCount < 2) {
        const rebounder = chooseRebounder(offense, rng);
        addRebound(offense.playerStats[rebounder.playerId], offense.teamStats);
        pushEvent(offense.team.id, rebounder.playerId, 'offensiveRebound', 'extended', 0, `${shooter.playerName} misses. ${rebounder.playerName} grabs the offensive board.`, possessionNumber, zone, playerIndex(offense.players, rebounder.playerId));
        totalSecondsRemaining -= getPossessionTime(offense, true, rng);
        previousTurnover = false;
        continuationCount += 1;
        continue;
      }

      const rebounder = chooseRebounder(defense, rng);
      addRebound(defense.playerStats[rebounder.playerId], defense.teamStats);
      pushEvent(defense.team.id, rebounder.playerId, blocked ? 'block' : zone === 'threePointer' ? 'missedThree' : 'missedTwo', 'defensiveRebound', 0, buildShotDescription(shooter.playerName, zone, false, isFastBreak, null, rebounder.playerName, blocked ? defender.playerName : null), possessionNumber, zone, playerIndex(defense.players, rebounder.playerId));
      resetRunOnStop();
      totalSecondsRemaining -= getPossessionTime(offense, false, rng);
      previousTurnover = false;
      possessionComplete = true;
      offenseKey = offenseKey === 'home' ? 'away' : 'home';
    }

    maybeSubstitute(home);
    maybeSubstitute(away);
  }

  // Overtime
  let otPeriod = 0;
  while (homeScore === awayScore) {
    otPeriod += 1;
    const otPossessions = 12;
    let otOffenseKey: 'home' | 'away' = randomBetween(0, 1, rng) >= 0.5 ? 'home' : 'away';
    pushEvent('', undefined, 'period', 'overtime', 0, `Overtime period ${otPeriod} begins. Score is tied at ${homeScore}.`, totalPossessions + (otPeriod - 1) * otPossessions);

    for (let otP = 1; otP <= otPossessions; otP += 1) {
      const { offense, defense } = getStates(otOffenseKey);
      const shooter = pickPlayer(offense.players, (p) => p.usageWeight + (p.isStarter ? 18 : 0), rng);
      const rawOutcome = getShotZone(offense, shooter, rng);
      const zone: ShotZone = (rawOutcome === 'foul' || rawOutcome === 'turnover') ? 'atRim' : rawOutcome;
      const defender = chooseDefender(defense, zone, rng);
      const defStat = defense.playerStats[defender.playerId];
      const shooterStat = offense.playerStats[shooter.playerId];
      const shooterIdx = playerIndex(offense.players, shooter.playerId);
      const otCtx: GameContext = { runBalance: 0, quarter: 5, secondsRemaining: 60, homeScore, awayScore };
      const madeChance = getMakeProbability(offense, defense, shooter, zone, false, otCtx, otOffenseKey === 'home');
      const made = randomBetween(0, 1, rng) < madeChance;
      const pNum = totalPossessions + (otPeriod - 1) * otPossessions + otP;
      if (made) {
        const pts = zone === 'threePointer' ? 3 : 2;
        addMadeFieldGoal(shooterStat, offense.teamStats, zone, pts);
        updateScore(otOffenseKey, pts);
        pushEvent(offense.team.id, shooter.playerId, zone === 'threePointer' ? 'madeThree' : 'madeTwo', 'score', pts, `OT${otPeriod}: ${shooter.playerName} scores ${pts}.`, pNum, zone, shooterIdx);
      } else {
        addMissedFieldGoal(shooterStat, offense.teamStats, zone);
        const gotBlock = randomBetween(0, 1, rng) < (defense.tendencies.blockBias + 0.04);
        if (gotBlock) { addBlock(defStat, defense.teamStats); pushEvent(defense.team.id, defender.playerId, 'block', 'defensiveStop', 0, `OT${otPeriod}: ${defender.playerName} swats the shot.`, pNum, zone, playerIndex(defense.players, defender.playerId)); }
        const offReb = randomBetween(0, 1, rng) < getOffensiveReboundChance(offense, defense, zone);
        if (offReb) { addRebound(offense.playerStats[chooseRebounder(offense, rng).playerId], offense.teamStats); }
        else { addRebound(defense.playerStats[chooseRebounder(defense, rng).playerId], defense.teamStats); otOffenseKey = otOffenseKey === 'home' ? 'away' : 'home'; }
      }
      if (made) otOffenseKey = otOffenseKey === 'home' ? 'away' : 'home';
      if (homeScore !== awayScore) break;
    }

    if (homeScore === awayScore) {
      const winner = randomBetween(0, 1, rng) >= 0.5 ? home : away;
      const scorer = pickPlayer(winner.players, (p) => p.usageWeight + p.form.shootingModifier * 80, rng);
      addMadeFieldGoal(winner.playerStats[scorer.playerId], winner.teamStats, 'atRim', 2);
      if (winner.team.id === home.team.id) { homeScore += 2; } else { awayScore += 2; }
      pushEvent(winner.team.id, scorer.playerId, 'madeTwo', 'gameWinner', 2, `OT${otPeriod}: ${scorer.playerName} hits the game-winner at the buzzer.`, totalPossessions + otPeriod * otPossessions, 'atRim', playerIndex(winner.players, scorer.playerId));
    }
  }

  home.teamStats.points = homeScore;
  away.teamStats.points = awayScore;

  return {
    homeScore,
    awayScore,
    playerStats: [...finalizePlayerStats(home.playerStats, home.players), ...finalizePlayerStats(away.playerStats, away.players)],
    teamStats: { [home.team.id]: home.teamStats, [away.team.id]: away.teamStats },
    playByPlay,
  };
}
