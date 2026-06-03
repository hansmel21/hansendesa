import type { CareerSave } from '../models/CareerSave';
import type { PlayerGameStats, SimpleScheduledGameResult, TeamGameStats } from '../models/Game';
import type { ScheduledGame } from '../models/Schedule';
import type { Team } from '../models/Team';
import { updateCareerSaveCompletedGames } from '../state/careerStore';
import { allocateIntegerShares, clampNumber } from '../utils/math';
import { createSeededRandom, randomBetween, type RandomSource } from '../utils/random';
import { buildTeamSimulationContext } from './playerBoxScoreEngine';
import { getPrimaryLeagueScheduleForWeek } from './scheduleEngine';
import { calculatePlayerGroupStrength, resolveTeamRatings } from './teamRatingsEngine';

export interface CpuWeeklySimulationSummary {
  simulatedGames: number;
  cpuResults: SimpleScheduledGameResult[];
  notableResult: string | null;
  nextCareerSave: CareerSave;
}

function hasCompletedGameForPair(
  completedGames: SimpleScheduledGameResult[],
  season: number,
  week: number,
  homeTeamId: string,
  awayTeamId: string,
): boolean {
  return completedGames.some((game) => (
    game.season === season
    && game.week === week
    && (
      (game.homeTeamId === homeTeamId && game.awayTeamId === awayTeamId)
      || (game.homeTeamId === awayTeamId && game.awayTeamId === homeTeamId)
    )
  ));
}

function createCpuTeamStatLine(
  team: Team,
  score: number,
  opponentScore: number,
  rng: RandomSource,
): TeamGameStats & { twoPm: number; twoPa: number } {
  const ratings = resolveTeamRatings(team);
  const paceFactor = (ratings.teamPaceRating - 72) * 0.22;
  const offenseFactor = (ratings.teamOffenseRating - 72) * 0.12;
  const scoreFactor = (score - 78) * 0.18;

  const threePa = clampNumber(Math.round(22 + paceFactor + offenseFactor + randomBetween(-5, 5, rng)), 12, 34);
  const fta = clampNumber(Math.round(18 + scoreFactor + randomBetween(-5, 6, rng)), 8, 32);
  let ftm = clampNumber(
    Math.round(fta * clampNumber(0.72 + (ratings.teamOffenseRating - 72) / 450 + randomBetween(-0.06, 0.06, rng), 0.58, 0.88)),
    0,
    fta,
  );

  const threePct = clampNumber(0.34 + (ratings.teamOffenseRating - 72) / 520 + randomBetween(-0.055, 0.055, rng), 0.24, 0.46);
  let threePm = clampNumber(Math.round(threePa * threePct), 0, threePa);

  while (score - ftm - threePm * 3 < 0 && threePm > 0) {
    threePm -= 1;
  }

  let remainingTwoPointPoints = score - ftm - threePm * 3;
  if (remainingTwoPointPoints % 2 !== 0) {
    if (ftm < fta) {
      ftm += 1;
    } else if (ftm > 0) {
      ftm -= 1;
    }
    remainingTwoPointPoints = score - ftm - threePm * 3;
  }

  const twoPm = Math.max(0, Math.round(remainingTwoPointPoints / 2));
  const twoMisses = clampNumber(Math.round(12 + randomBetween(-3, 6, rng) + (opponentScore - score) * 0.04), 5, 26);
  const threeMisses = Math.max(0, threePa - threePm);
  const twoPa = twoPm + twoMisses;
  const fgm = twoPm + threePm;
  const fga = twoPa + threePa;

  return {
    teamId: team.id,
    points: score,
    rebounds: clampNumber(Math.round(32 + (ratings.teamOverallRating - 72) * 0.18 + randomBetween(-6, 7, rng)), 22, 48),
    assists: clampNumber(Math.round(fgm * clampNumber(0.54 + (ratings.teamOffenseRating - 72) / 520 + randomBetween(-0.08, 0.08, rng), 0.38, 0.74)), 6, 30),
    steals: clampNumber(Math.round(6 + (ratings.teamDefenseRating - 72) * 0.08 + randomBetween(-2, 4, rng)), 2, 14),
    blocks: clampNumber(Math.round(3 + (ratings.teamDefenseRating - 72) * 0.06 + randomBetween(-2, 3, rng)), 0, 10),
    turnovers: clampNumber(Math.round(12 + (opponentScore - score) * 0.05 + randomBetween(-4, 5, rng)), 5, 22),
    fouls: clampNumber(Math.round(15 + randomBetween(-4, 7, rng)), 8, 28),
    fgm,
    fga,
    threePm,
    threePa,
    ftm,
    fta,
    twoPm,
    twoPa,
  };
}

function distributeTotal(total: number, weights: number[]): number[] {
  return allocateIntegerShares(Math.max(0, Math.round(total)), weights.map((weight) => Math.max(0.1, weight)));
}

function buildCpuPlayerStats(
  team: Team,
  teamStats: TeamGameStats & { twoPm: number; twoPa: number },
  rng: RandomSource,
): PlayerGameStats[] {
  const players = buildTeamSimulationContext({
    team,
    useSavedRotation: Boolean(team.rotation),
    rng,
  });

  const usageWeights = players.map((player) => player.usageWeight);
  const twoMakeWeights = players.map((player) => player.insideWeight + player.usageWeight * 0.015);
  const threeWeights = players.map((player) => player.threeWeight + player.usageWeight * 0.008);
  const assistWeights = players.map((player) => player.assistWeight + player.simulatedMinutes * 0.6);
  const reboundWeights = players.map((player) => player.reboundWeight + player.simulatedMinutes * 0.4);
  const defenseWeights = players.map((player) => player.defensivePlayWeight + player.simulatedMinutes * 0.3);
  const foulWeights = players.map((player) => player.simulatedMinutes * (player.form.foulModifier + 1.1));

  const twoPm = distributeTotal(teamStats.twoPm, twoMakeWeights);
  const twoMisses = distributeTotal(Math.max(0, teamStats.twoPa - teamStats.twoPm), twoMakeWeights);
  const threePm = distributeTotal(teamStats.threePm, threeWeights);
  const threeMisses = distributeTotal(Math.max(0, teamStats.threePa - teamStats.threePm), threeWeights);
  const ftm = distributeTotal(teamStats.ftm, usageWeights);
  const ftMisses = distributeTotal(Math.max(0, teamStats.fta - teamStats.ftm), usageWeights);
  const rebounds = distributeTotal(teamStats.rebounds, reboundWeights);
  const assists = distributeTotal(teamStats.assists, assistWeights);
  const steals = distributeTotal(teamStats.steals, defenseWeights);
  const blocks = distributeTotal(teamStats.blocks, defenseWeights);
  const turnovers = distributeTotal(teamStats.turnovers, usageWeights);
  const fouls = distributeTotal(teamStats.fouls, foulWeights);

  return players.map((player, index) => {
    const playerTwoPm = twoPm[index] || 0;
    const playerThreePm = threePm[index] || 0;
    const playerFtm = ftm[index] || 0;

    return {
      playerId: player.playerId,
      teamId: player.teamId,
      playerName: player.playerName,
      position: player.position,
      minutes: player.simulatedMinutes,
      points: playerTwoPm * 2 + playerThreePm * 3 + playerFtm,
      rebounds: rebounds[index] || 0,
      assists: assists[index] || 0,
      steals: steals[index] || 0,
      blocks: blocks[index] || 0,
      turnovers: turnovers[index] || 0,
      fouls: fouls[index] || 0,
      fgm: playerTwoPm + playerThreePm,
      fga: playerTwoPm + (twoMisses[index] || 0) + playerThreePm + (threeMisses[index] || 0),
      threePm: playerThreePm,
      threePa: playerThreePm + (threeMisses[index] || 0),
      ftm: playerFtm,
      fta: playerFtm + (ftMisses[index] || 0),
    };
  });
}

function stripInternalTeamStats(stats: TeamGameStats & { twoPm: number; twoPa: number }): TeamGameStats {
  return {
    teamId: stats.teamId,
    points: stats.points,
    rebounds: stats.rebounds,
    assists: stats.assists,
    steals: stats.steals,
    blocks: stats.blocks,
    turnovers: stats.turnovers,
    fouls: stats.fouls,
    fgm: stats.fgm,
    fga: stats.fga,
    threePm: stats.threePm,
    threePa: stats.threePa,
    ftm: stats.ftm,
    fta: stats.fta,
  };
}

function simulateCpuGameResult(careerSave: CareerSave, scheduledGame: ScheduledGame, rng: RandomSource): SimpleScheduledGameResult | null {
  const homeTeam = careerSave.state.teams.find((team) => team.id === scheduledGame.homeTeamId) || null;
  const awayTeam = careerSave.state.teams.find((team) => team.id === scheduledGame.awayTeamId) || null;
  if (!homeTeam || !awayTeam) {
    return null;
  }

  const homeRatings = resolveTeamRatings(homeTeam);
  const awayRatings = resolveTeamRatings(awayTeam);
  const homeRosterStrength = calculatePlayerGroupStrength(homeTeam.roster);
  const awayRosterStrength = calculatePlayerGroupStrength(awayTeam.roster);
  const paceBase = ((homeRatings.teamPaceRating + awayRatings.teamPaceRating) / 2 - 72) * 0.42;

  const homeExpectedScore = 76
    + paceBase
    + (homeRatings.teamOffenseRating - awayRatings.teamDefenseRating) * 0.5
    + (homeRatings.teamOverallRating - awayRatings.teamOverallRating) * 0.15
    + (homeRosterStrength - awayRosterStrength) * 0.08
    + 2.6
    + randomBetween(-6, 6, rng);

  const awayExpectedScore = 76
    + paceBase
    + (awayRatings.teamOffenseRating - homeRatings.teamDefenseRating) * 0.5
    + (awayRatings.teamOverallRating - homeRatings.teamOverallRating) * 0.15
    + (awayRosterStrength - homeRosterStrength) * 0.08
    - 2.6
    + randomBetween(-6, 6, rng);

  let homeScore = clampNumber(Math.round(homeExpectedScore), 60, 102);
  let awayScore = clampNumber(Math.round(awayExpectedScore), 60, 102);

  if (homeScore === awayScore) {
    if (homeExpectedScore >= awayExpectedScore) {
      homeScore += 2;
    } else {
      awayScore += 2;
    }
  }

  const homeWon = homeScore > awayScore;
  const homeTeamStats = createCpuTeamStatLine(homeTeam, homeScore, awayScore, rng);
  const awayTeamStats = createCpuTeamStatLine(awayTeam, awayScore, homeScore, rng);
  const homePlayerStats = buildCpuPlayerStats(homeTeam, homeTeamStats, rng);
  const awayPlayerStats = buildCpuPlayerStats(awayTeam, awayTeamStats, rng);

  return {
    gameId: scheduledGame.gameId,
    season: scheduledGame.season,
    week: scheduledGame.week,
    homeTeamId: scheduledGame.homeTeamId,
    awayTeamId: scheduledGame.awayTeamId,
    homeScore,
    awayScore,
    winnerTeamId: homeWon ? homeTeam.id : awayTeam.id,
    loserTeamId: homeWon ? awayTeam.id : homeTeam.id,
    selectedTeamWon: null,
    summaryText: `${homeWon ? homeTeam.name : awayTeam.name} beat ${homeWon ? awayTeam.name : homeTeam.name} ${homeScore}-${awayScore} in the native CPU quick simulation.`,
    keyFactors: [
      homeRatings.teamOverallRating >= awayRatings.teamOverallRating
        ? `${homeTeam.name} entered with the stronger overall profile.`
        : `${awayTeam.name} entered with the stronger overall profile.`,
      homeRatings.teamOffenseRating >= awayRatings.teamDefenseRating
        ? `${homeTeam.name} found enough offense to tilt the game.`
        : `${awayTeam.name} handled the tougher offensive stretches better.`,
      'Home court and medium randomness were applied in the quick CPU simulation.',
    ],
    playerStats: [
      ...homePlayerStats,
      ...awayPlayerStats,
    ],
    teamStats: {
      [homeTeam.id]: stripInternalTeamStats(homeTeamStats),
      [awayTeam.id]: stripInternalTeamStats(awayTeamStats),
    },
    playByPlay: [],
    selectedGamePlanUsed: null,
    simulationType: 'cpuSimple',
    createdAt: new Date().toISOString(),
  };
}

export function getCpuResultsForWeek(careerSave: CareerSave, week: number): SimpleScheduledGameResult[] {
  return careerSave.state.completedGames.filter((game) => game.week === week && game.simulationType === 'cpuSimple');
}

export function simulatePrimaryLeagueCpuGamesForWeek(
  careerSave: CareerSave,
  week = careerSave.state.week,
): CpuWeeklySimulationSummary {
  const scheduledGames = getPrimaryLeagueScheduleForWeek(careerSave, week);
  const missingGames = scheduledGames.filter((scheduledGame) => !hasCompletedGameForPair(
    careerSave.state.completedGames,
    careerSave.state.season,
    week,
    scheduledGame.homeTeamId,
    scheduledGame.awayTeamId,
  ));

  const cpuResults = missingGames
    .map((scheduledGame) => simulateCpuGameResult(
      careerSave,
      scheduledGame,
      createSeededRandom(`${careerSave.id}:${careerSave.state.season}:${week}:${scheduledGame.gameId}:cpu`),
    ))
    .filter((game): game is SimpleScheduledGameResult => Boolean(game));

  const nextCareerSave = cpuResults.length
    ? updateCareerSaveCompletedGames(careerSave, cpuResults)
    : careerSave;

  const notableResult = [...cpuResults]
    .sort((left, right) => Math.abs((right.homeScore - right.awayScore)) - Math.abs((left.homeScore - left.awayScore)))[0]?.summaryText || null;

  return {
    simulatedGames: cpuResults.length,
    cpuResults,
    notableResult,
    nextCareerSave,
  };
}

export function simulateSecondaryLeagueCpuGamesForWeek(
  careerSave: CareerSave,
  week = careerSave.state.week,
): CpuWeeklySimulationSummary {
  const scheduledGames = getSecondaryLeagueScheduleForWeek(careerSave, week);
  const missingGames = scheduledGames.filter((scheduledGame) => !hasCompletedGameForPair(
    careerSave.state.completedGames,
    careerSave.state.season,
    week,
    scheduledGame.homeTeamId,
    scheduledGame.awayTeamId,
  ));

  const cpuResults = missingGames
    .map((scheduledGame) => simulateCpuGameResult(
      careerSave,
      scheduledGame,
      createSeededRandom(`${careerSave.id}:${careerSave.state.season}:${week}:${scheduledGame.gameId}:cpu:secondary`),
    ))
    .filter((game): game is SimpleScheduledGameResult => Boolean(game));

  const nextCareerSave = cpuResults.length
    ? updateCareerSaveCompletedGames(careerSave, cpuResults)
    : careerSave;

  const notableResult = [...cpuResults]
    .sort((left, right) => Math.abs((right.homeScore - right.awayScore)) - Math.abs((left.homeScore - left.awayScore)))[0]?.summaryText || null;

  return {
    simulatedGames: cpuResults.length,
    cpuResults,
    notableResult,
    nextCareerSave,
  };
}
