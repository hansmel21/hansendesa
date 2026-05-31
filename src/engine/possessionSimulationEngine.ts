import type { PlayByPlayEvent, PlayerGameStats, TeamGameStats } from '../models/Game';
import type { ProjectedGamePlan } from '../models/Schedule';
import type { Team } from '../models/Team';
import { clampNumber } from '../utils/math';
import { createSeededRandom, defaultRandomSource, pickWeighted, randomBetween, type RandomSource } from '../utils/random';
import { createPlayByPlayEvent, formatGameClock } from './playByPlayEngine';
import {
  buildTeamSimulationContext,
  createInitialPlayerStatBook,
  createInitialTeamGameStats,
  finalizePlayerStats,
  type TeamSimulationPlayerContext,
} from './playerBoxScoreEngine';

interface SimulatedTeamState {
  team: Team;
  players: TeamSimulationPlayerContext[];
  plan: ProjectedGamePlan | null;
  playerStats: Record<string, PlayerGameStats>;
  teamStats: TeamGameStats;
  tendencies: TeamTendencies;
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
  rng?: RandomSource;
  seed?: string;
}

function getPlanText(plan: ProjectedGamePlan | null | undefined): string {
  return `${plan?.offensiveFocus || ''} ${plan?.defensiveFocus || ''} ${plan?.recommendedPace || ''} ${plan?.rotationEmphasis || ''}`.toLowerCase();
}

function deriveTeamTendencies(plan: ProjectedGamePlan | null | undefined): TeamTendencies {
  const text = getPlanText(plan);
  const tendencies: TeamTendencies = {
    paceAdjustment: 0,
    threeBias: 0,
    insideBias: 0,
    foulDrawBias: 0,
    offensiveReboundBias: 0,
    assistBias: 0,
    turnoverBias: 0,
    transitionBias: 0,
    blockBias: 0,
    defensiveDisruption: 0,
  };

  if (text.includes('three') || text.includes('space')) {
    tendencies.threeBias += 0.14;
    tendencies.insideBias -= 0.08;
  }
  if (text.includes('inside') || text.includes('paint') || text.includes('frontcourt')) {
    tendencies.insideBias += 0.14;
    tendencies.foulDrawBias += 0.08;
    tendencies.offensiveReboundBias += 0.08;
    tendencies.threeBias -= 0.08;
  }
  if (text.includes('pick')) {
    tendencies.insideBias += 0.08;
    tendencies.assistBias += 0.06;
  }
  if (text.includes('iso')) {
    tendencies.assistBias -= 0.04;
    tendencies.turnoverBias += 0.01;
  }
  if (text.includes('motion') || text.includes('balanced')) {
    tendencies.assistBias += 0.04;
  }
  if (text.includes('fast') || text.includes('up-tempo')) {
    tendencies.paceAdjustment += 8;
    tendencies.transitionBias += 0.08;
    tendencies.turnoverBias += 0.03;
  }
  if (text.includes('slow')) {
    tendencies.paceAdjustment -= 7;
  }
  if (text.includes('force turnovers') || text.includes('aggressive') || text.includes('pressure')) {
    tendencies.defensiveDisruption += 0.06;
    tendencies.turnoverBias -= 0.02;
  }
  if (text.includes('protect the rim') || text.includes('drop') || text.includes('paint')) {
    tendencies.blockBias += 0.05;
    tendencies.defensiveDisruption += 0.03;
  }
  if (text.includes('limit transition')) {
    tendencies.transitionBias -= 0.03;
    tendencies.paceAdjustment -= 4;
  }
  if (text.includes('crash glass')) {
    tendencies.offensiveReboundBias += 0.07;
  }

  return tendencies;
}

function createTeamState(team: Team, plan: ProjectedGamePlan | null, useSavedRotation: boolean, rng: RandomSource): SimulatedTeamState {
  const players = buildTeamSimulationContext({
    team,
    selectedGamePlan: plan,
    useSavedRotation,
    rng,
  });
  return {
    team,
    players,
    plan,
    playerStats: createInitialPlayerStatBook(players),
    teamStats: createInitialTeamGameStats(team.id),
    tendencies: deriveTeamTendencies(plan),
  };
}

function pickPlayer(players: TeamSimulationPlayerContext[], resolver: (player: TeamSimulationPlayerContext) => number, rng: RandomSource) {
  return pickWeighted(players.map((player) => ({
    value: player,
    weight: Math.max(1, resolver(player)),
  })), rng) || players[0];
}

function getShotType(offense: SimulatedTeamState, player: TeamSimulationPlayerContext, rng: RandomSource): 'three' | 'inside' | 'mid' | 'foul' | 'turnover' {
  const threeWeight = 28 + (player.threeWeight - 70) * 0.5 + offense.tendencies.threeBias * 100;
  const insideWeight = 30 + (player.insideWeight - 70) * 0.45 + offense.tendencies.insideBias * 100;
  const midWeight = 18 + (player.player.ratings.midRangeShooting - 68) * 0.22;
  const foulWeight = 11 + offense.tendencies.foulDrawBias * 90 + (player.player.ratings.insideScoring - 70) * 0.1;
  const turnoverWeight = 15 + offense.tendencies.turnoverBias * 105 - (player.player.ratings.ballHandling - 70) * 0.08;
  return pickWeighted([
    { value: 'three', weight: threeWeight },
    { value: 'inside', weight: insideWeight },
    { value: 'mid', weight: midWeight },
    { value: 'foul', weight: foulWeight },
    { value: 'turnover', weight: turnoverWeight },
  ], rng) || 'inside';
}

function getShootingValue(player: TeamSimulationPlayerContext, shotType: 'three' | 'inside' | 'mid') {
  if (shotType === 'three') {
    return player.player.ratings.threePointShooting;
  }
  if (shotType === 'mid') {
    return player.player.ratings.midRangeShooting;
  }
  return player.player.ratings.insideScoring;
}

function getDefensiveResistance(defense: SimulatedTeamState, shotType: 'three' | 'inside' | 'mid') {
  const avg = defense.players.reduce((sum, player) => sum + (
    shotType === 'inside'
      ? player.player.ratings.interiorDefense
      : player.player.ratings.perimeterDefense
  ), 0) / Math.max(1, defense.players.length);
  return avg + defense.tendencies.defensiveDisruption * 35 + defense.tendencies.blockBias * (shotType === 'inside' ? 28 : 8);
}

function getMakeProbability(
  offense: SimulatedTeamState,
  defense: SimulatedTeamState,
  shooter: TeamSimulationPlayerContext,
  shotType: 'three' | 'inside' | 'mid',
  isFastBreak: boolean,
) {
  const shootingValue = getShootingValue(shooter, shotType);
  const defensiveValue = getDefensiveResistance(defense, shotType);
  const formBonus = shooter.form.shootingModifier * 0.55;
  const base = shotType === 'three'
    ? 0.335
    : shotType === 'mid'
      ? 0.405
      : 0.535;
  const paceBonus = isFastBreak && shotType !== 'three' ? 0.05 : isFastBreak ? 0.02 : 0;
  return clampNumber(
    base
      + (shootingValue - 72) / 165
      - (defensiveValue - 72) / 220
      + formBonus
      + offense.tendencies.assistBias * 0.12
      + paceBonus,
    shotType === 'three' ? 0.2 : 0.3,
    shotType === 'inside' ? 0.76 : 0.61,
  );
}

function chooseAssistPlayer(offense: SimulatedTeamState, shooterId: string, rng: RandomSource) {
  const teammates = offense.players.filter((player) => player.playerId !== shooterId);
  return pickPlayer(teammates, (player) => player.assistWeight + player.form.passingModifier * 50, rng);
}

function chooseRebounder(team: SimulatedTeamState, rng: RandomSource) {
  return pickPlayer(team.players, (player) => player.reboundWeight + player.simulatedMinutes * 0.3, rng);
}

function chooseDefender(defense: SimulatedTeamState, shotType: 'three' | 'inside' | 'mid', rng: RandomSource) {
  return pickPlayer(defense.players, (player) => (
    player.defensivePlayWeight
    + (shotType === 'inside' ? player.player.ratings.blocking : player.player.ratings.stealing) * 0.3
  ), rng);
}

function addRebound(player: PlayerGameStats, teamStats: TeamGameStats) {
  player.rebounds += 1;
  teamStats.rebounds += 1;
}

function addSteal(player: PlayerGameStats, teamStats: TeamGameStats) {
  player.steals += 1;
  teamStats.steals += 1;
}

function addBlock(player: PlayerGameStats, teamStats: TeamGameStats) {
  player.blocks += 1;
  teamStats.blocks += 1;
}

function addTurnover(player: PlayerGameStats, teamStats: TeamGameStats) {
  player.turnovers += 1;
  teamStats.turnovers += 1;
}

function addFoul(player: PlayerGameStats, teamStats: TeamGameStats) {
  player.fouls += 1;
  teamStats.fouls += 1;
}

function addMadeFieldGoal(player: PlayerGameStats, teamStats: TeamGameStats, shotType: 'three' | 'inside' | 'mid', points: number) {
  player.fgm += 1;
  player.fga += 1;
  player.points += points;
  teamStats.fgm += 1;
  teamStats.fga += 1;
  teamStats.points += points;
  if (shotType === 'three') {
    player.threePm += 1;
    player.threePa += 1;
    teamStats.threePm += 1;
    teamStats.threePa += 1;
  }
}

function addMissedFieldGoal(player: PlayerGameStats, teamStats: TeamGameStats, shotType: 'three' | 'inside' | 'mid') {
  player.fga += 1;
  teamStats.fga += 1;
  if (shotType === 'three') {
    player.threePa += 1;
    teamStats.threePa += 1;
  }
}

function addFreeThrows(player: PlayerGameStats, teamStats: TeamGameStats, made: number, attempts: number) {
  player.ftm += made;
  player.fta += attempts;
  player.points += made;
  teamStats.ftm += made;
  teamStats.fta += attempts;
  teamStats.points += made;
}

function getOffensiveReboundChance(offense: SimulatedTeamState, defense: SimulatedTeamState, shotType: 'three' | 'inside' | 'mid') {
  const offenseAvg = offense.players.reduce((sum, player) => sum + player.player.ratings.offensiveRebounding, 0) / Math.max(1, offense.players.length);
  const defenseAvg = defense.players.reduce((sum, player) => sum + player.player.ratings.defensiveRebounding, 0) / Math.max(1, defense.players.length);
  const base = shotType === 'three' ? 0.23 : 0.29;
  return clampNumber(
    base
      + (offenseAvg - defenseAvg) / 240
      + offense.tendencies.offensiveReboundBias * 0.6,
    0.12,
    0.44,
  );
}

function getPossessionTime(offense: SimulatedTeamState, isExtended: boolean, rng: RandomSource) {
  const base = isExtended ? 6 : 15;
  return clampNumber(
    Math.round(base - offense.tendencies.paceAdjustment * 0.35 + randomBetween(-4, 4, rng)),
    isExtended ? 3 : 7,
    isExtended ? 10 : 22,
  );
}

function buildSummaryDescription(
  shooterName: string,
  shotType: 'three' | 'inside' | 'mid',
  made: boolean,
  isFastBreak: boolean,
  assisterName?: string | null,
  rebounderName?: string | null,
  blockerName?: string | null,
) {
  if (made) {
    if (shotType === 'three') {
      return assisterName
        ? `${shooterName} hits a three from the wing. Assist ${assisterName}.`
        : `${shooterName} hits a three from the wing.`;
    }
    if (shotType === 'inside') {
      return isFastBreak
        ? `${shooterName} finishes the fast break at the rim.`
        : assisterName
          ? `${shooterName} converts inside off a feed from ${assisterName}.`
          : `${shooterName} scores at the rim.`;
    }
    return assisterName
      ? `${shooterName} buries the pull-up jumper. Assist ${assisterName}.`
      : `${shooterName} knocks down the mid-range jumper.`;
  }

  if (rebounderName && blockerName) {
    return `${blockerName} blocks ${shooterName}'s attempt. ${rebounderName} secures the rebound.`;
  }
  if (rebounderName) {
    return shotType === 'three'
      ? `${shooterName} misses from deep. ${rebounderName} grabs the rebound.`
      : `${shooterName} misses inside. ${rebounderName} grabs the rebound.`;
  }
  return `${shooterName} comes up empty.`;
}

export function simulatePossessionGame(input: SimulatePossessionGameInput): PossessionSimulationResult {
  const rng = input.rng || (input.seed ? createSeededRandom(input.seed) : defaultRandomSource);
  const homePlan = input.selectedTeamId === input.homeTeam.id ? input.selectedGamePlan || null : null;
  const awayPlan = input.selectedTeamId === input.awayTeam.id ? input.selectedGamePlan || null : null;
  const home = createTeamState(input.homeTeam, homePlan, true, rng);
  const away = createTeamState(input.awayTeam, awayPlan, Boolean(input.awayTeam.rotation), rng);
  const playByPlay: PlayByPlayEvent[] = [];

  const totalPossessions = clampNumber(
    Math.round(154 + home.tendencies.paceAdjustment + away.tendencies.paceAdjustment + randomBetween(-9, 9, rng)),
    138,
    174,
  );

  let homeScore = 0;
  let awayScore = 0;
  let totalSecondsRemaining = 2400;
  let offenseKey: 'home' | 'away' = randomBetween(0, 1, rng) >= 0.5 ? 'home' : 'away';
  let previousTurnover = false;

  function pushEvent(teamId: string, playerId: string | undefined, action: string, result: string, pointsAdded: number, description: string, possessionNumber: number) {
    const { quarter, clock } = formatGameClock(totalSecondsRemaining);
    playByPlay.push(createPlayByPlayEvent({
      possessionNumber,
      quarter,
      clock,
      teamId,
      playerId,
      action,
      result,
      pointsAdded,
      homeScore,
      awayScore,
      description: `Q${quarter} ${clock} - ${description}`,
    }));
  }

  function getStates(key: 'home' | 'away') {
    return key === 'home'
      ? { offense: home, defense: away }
      : { offense: away, defense: home };
  }

  function updateScore(teamKey: 'home' | 'away', points: number) {
    if (teamKey === 'home') {
      homeScore += points;
    } else {
      awayScore += points;
    }
  }

  for (let possessionNumber = 1; possessionNumber <= totalPossessions && totalSecondsRemaining > 0; possessionNumber += 1) {
    let continuationCount = 0;
    let possessionComplete = false;

    while (!possessionComplete && continuationCount < 3 && totalSecondsRemaining > 0) {
      const { offense, defense } = getStates(offenseKey);
      const shooter = pickPlayer(offense.players, (player) => player.usageWeight + (player.isStarter ? 18 : 0), rng);
      const defender = chooseDefender(defense, 'inside', rng);
      const shotType = getShotType(offense, shooter, rng);
      const isFastBreak = previousTurnover && randomBetween(0, 1, rng) < 0.42 + offense.tendencies.transitionBias;
      const offenseStats = offense.playerStats[shooter.playerId];
      const defenseStats = defense.playerStats[defender.playerId];

      if (shotType === 'turnover') {
        addTurnover(offenseStats, offense.teamStats);
        if (randomBetween(0, 1, rng) < 0.62) {
          addSteal(defenseStats, defense.teamStats);
          pushEvent(defense.team.id, defender.playerId, 'steal', 'turnoverForced', 0, `${defender.playerName} strips ${shooter.playerName} and forces the turnover.`, possessionNumber);
        } else {
          pushEvent(offense.team.id, shooter.playerId, 'turnover', 'lostBall', 0, `${shooter.playerName} turns it over under pressure.`, possessionNumber);
        }
        if (randomBetween(0, 1, rng) < 0.18) {
          addFoul(offenseStats, offense.teamStats);
        }
        totalSecondsRemaining -= getPossessionTime(offense, false, rng);
        previousTurnover = true;
        possessionComplete = true;
        offenseKey = offenseKey === 'home' ? 'away' : 'home';
        continue;
      }

      if (shotType === 'foul') {
        const defenderOnFoul = chooseDefender(defense, 'inside', rng);
        const defenderStat = defense.playerStats[defenderOnFoul.playerId];
        const attempts = randomBetween(0, 1, rng) < 0.14 && shooter.player.ratings.threePointShooting >= 78 ? 3 : 2;
        const made = Array.from({ length: attempts }).reduce<number>((sum) => (
          sum + (randomBetween(0, 1, rng) < clampNumber((shooter.player.ratings.freeThrow / 100) + shooter.form.shootingModifier * 0.18, 0.46, 0.94) ? 1 : 0)
        ), 0);
        addFoul(defenderStat, defense.teamStats);
        addFreeThrows(offenseStats, offense.teamStats, made, attempts);
        updateScore(offenseKey, made);
        pushEvent(offense.team.id, shooter.playerId, 'freeThrows', `${made}of${attempts}`, made, `${shooter.playerName} goes to the line and makes ${made} of ${attempts}.`, possessionNumber);
        totalSecondsRemaining -= getPossessionTime(offense, false, rng);
        previousTurnover = false;
        possessionComplete = true;
        offenseKey = offenseKey === 'home' ? 'away' : 'home';
        continue;
      }

      const makeProbability = getMakeProbability(offense, defense, shooter, shotType, isFastBreak);
      const made = randomBetween(0, 1, rng) < makeProbability;
      const shotPoints = shotType === 'three' ? 3 : 2;
      if (made) {
        addMadeFieldGoal(offenseStats, offense.teamStats, shotType, shotPoints);
        updateScore(offenseKey, shotPoints);
        let pointsAddedOnPlay = shotPoints;
        let andOneText = '';
        if (shotType !== 'three' && randomBetween(0, 1, rng) < 0.08) {
          const defenderOnFoul = chooseDefender(defense, shotType, rng);
          const defenderStat = defense.playerStats[defenderOnFoul.playerId];
          const freeThrowMade = randomBetween(0, 1, rng) < clampNumber((shooter.player.ratings.freeThrow / 100) + shooter.form.shootingModifier * 0.18, 0.46, 0.94) ? 1 : 0;

          addFoul(defenderStat, defense.teamStats);
          addFreeThrows(offenseStats, offense.teamStats, freeThrowMade, 1);
          updateScore(offenseKey, freeThrowMade);
          pointsAddedOnPlay += freeThrowMade;
          andOneText = freeThrowMade ? ' Adds the and-one free throw.' : ' Misses the and-one free throw.';
        }
        const assistChance = clampNumber(
          0.52
          + offense.tendencies.assistBias * 0.45
          + (shotType === 'inside' ? 0.1 : shotType === 'three' ? 0.06 : 0.02)
          + (shooter.form.label === 'playmaker' ? -0.05 : 0),
          0.28,
          0.84,
        );
        const assister = randomBetween(0, 1, rng) < assistChance ? chooseAssistPlayer(offense, shooter.playerId, rng) : null;
        if (assister) {
          offense.playerStats[assister.playerId].assists += 1;
          offense.teamStats.assists += 1;
        }
        pushEvent(
          offense.team.id,
          shooter.playerId,
          shotType === 'three' ? 'madeThree' : 'madeTwo',
          'made',
          pointsAddedOnPlay,
          `${buildSummaryDescription(shooter.playerName, shotType, true, isFastBreak, assister?.playerName || null)}${andOneText}`,
          possessionNumber,
        );
        totalSecondsRemaining -= getPossessionTime(offense, false, rng);
        previousTurnover = false;
        possessionComplete = true;
        offenseKey = offenseKey === 'home' ? 'away' : 'home';
        continue;
      }

      addMissedFieldGoal(offenseStats, offense.teamStats, shotType);
      const blockChance = clampNumber(
        (shotType === 'inside' ? 0.08 : 0.03)
        + defense.tendencies.blockBias * 0.6
        + (defender.player.ratings.blocking - 70) / 260,
        0.01,
        shotType === 'inside' ? 0.2 : 0.08,
      );
      const blocked = randomBetween(0, 1, rng) < blockChance;
      if (blocked) {
        addBlock(defenseStats, defense.teamStats);
      }
      if (randomBetween(0, 1, rng) < 0.06) {
        addFoul(defenseStats, defense.teamStats);
      }
      const offensiveRebound = randomBetween(0, 1, rng) < getOffensiveReboundChance(offense, defense, shotType);
      if (offensiveRebound && continuationCount < 2) {
        const rebounder = chooseRebounder(offense, rng);
        addRebound(offense.playerStats[rebounder.playerId], offense.teamStats);
        pushEvent(
          offense.team.id,
          rebounder.playerId,
          'offensiveRebound',
          'extended',
          0,
          `${shooter.playerName} misses. ${rebounder.playerName} grabs the offensive rebound.`,
          possessionNumber,
        );
        totalSecondsRemaining -= getPossessionTime(offense, true, rng);
        previousTurnover = false;
        continuationCount += 1;
        continue;
      }

      const rebounder = chooseRebounder(defense, rng);
      addRebound(defense.playerStats[rebounder.playerId], defense.teamStats);
      pushEvent(
        defense.team.id,
        rebounder.playerId,
        blocked ? 'block' : shotType === 'three' ? 'missedThree' : 'missedTwo',
        'defensiveRebound',
        0,
        buildSummaryDescription(
          shooter.playerName,
          shotType,
          false,
          isFastBreak,
          null,
          rebounder.playerName,
          blocked ? defender.playerName : null,
        ),
        possessionNumber,
      );
      totalSecondsRemaining -= getPossessionTime(offense, false, rng);
      previousTurnover = false;
      possessionComplete = true;
      offenseKey = offenseKey === 'home' ? 'away' : 'home';
    }
  }

  if (homeScore === awayScore) {
    const winner = randomBetween(0, 1, rng) >= 0.5 ? home : away;
    const loser = winner.team.id === home.team.id ? away : home;
    const scorer = pickPlayer(winner.players, (player) => player.usageWeight + player.form.shootingModifier * 80, rng);
    const statLine = winner.playerStats[scorer.playerId];
    addMadeFieldGoal(statLine, winner.teamStats, 'inside', 2);
    if (winner.team.id === home.team.id) {
      homeScore += 2;
    } else {
      awayScore += 2;
    }
    pushEvent(winner.team.id, scorer.playerId, 'madeTwo', 'gameWinner', 2, `${scorer.playerName} breaks the tie late with the decisive basket.`, totalPossessions + 1);
    const rebounder = chooseRebounder(loser, rng);
    addRebound(loser.playerStats[rebounder.playerId], loser.teamStats);
  }

  home.teamStats.points = homeScore;
  away.teamStats.points = awayScore;

  return {
    homeScore,
    awayScore,
    playerStats: [
      ...finalizePlayerStats(home.playerStats, home.players),
      ...finalizePlayerStats(away.playerStats, away.players),
    ],
    teamStats: {
      [home.team.id]: home.teamStats,
      [away.team.id]: away.teamStats,
    },
    playByPlay,
  };
}
