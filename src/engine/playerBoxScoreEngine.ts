import type { Player } from '../models/Player';
import type { ProjectedGamePlan } from '../models/Schedule';
import type { Team } from '../models/Team';
import type { PlayerGameStats } from '../models/Game';
import { clampNumber, allocateIntegerShares } from '../utils/math';
import { randomBetween } from '../utils/random';
import { autoSetBestRotation, getActiveRotation, getPlayerOffensiveSchemeFit } from './rotationEngine';
import { resolveTeamRatings } from './teamRatingsEngine';

interface BoxScoreGenerationInput {
  team: Team;
  opponent: Team;
  finalScore: number;
  selectedGamePlan?: ProjectedGamePlan | null;
  useSavedRotation: boolean;
}

interface RotationPlayerContext {
  player: Player;
  playerId: string;
  teamId: string;
  playerName: string;
  position: PlayerGameStats['position'];
  minutes: number;
  overallRating: number;
  offenseRating: number;
  defenseRating: number;
  primaryArchetype: string;
  ratings: Team['roster'][number]['ratings'];
}

function getRotationPlayers(input: BoxScoreGenerationInput): RotationPlayerContext[] {
  const rotation = input.useSavedRotation && input.team.rotation
    ? input.team.rotation
    : autoSetBestRotation(input.team.id, input.team.roster, {
      offensiveScheme: input.team.offensiveScheme,
      defensiveScheme: input.team.defensiveScheme,
    });

  return getActiveRotation(rotation)
    .filter((slot) => slot.minutes > 0)
    .map((slot) => {
      const player = input.team.roster.find((entry) => entry.id === slot.playerId)!;
      return {
        player,
        playerId: player.id,
        teamId: input.team.id,
        playerName: player.name,
        position: player.primaryPosition,
        minutes: slot.minutes,
        overallRating: player.overallRating,
        offenseRating: player.offenseRating,
        defenseRating: player.defenseRating,
        primaryArchetype: player.primaryArchetype,
        ratings: player.ratings,
      };
    });
}

function getThreePointPreference(player: RotationPlayerContext, selectedGamePlan?: ProjectedGamePlan | null): number {
  let preference = player.ratings.threePointShooting / 100;
  if (/Sharpshooter|Stretch/.test(player.primaryArchetype)) {
    preference += 0.12;
  }
  if (selectedGamePlan?.offensiveFocus === 'Prioritize three-point shots') {
    preference += 0.08;
  }
  if (selectedGamePlan?.offensiveFocus === 'Attack the paint' || selectedGamePlan?.offensiveFocus === 'Play through the frontcourt') {
    preference -= 0.07;
  }
  return clampNumber(preference, 0.08, 0.62);
}

function getFreeThrowPreference(player: RotationPlayerContext, selectedGamePlan?: ProjectedGamePlan | null): number {
  let preference = (
    player.ratings.insideScoring * 0.35
    + player.ratings.athleticism * 0.2
    + player.ratings.ballHandling * 0.15
    + player.ratings.freeThrow * 0.15
  ) / 100;
  if (selectedGamePlan?.offensiveFocus === 'Attack the paint') {
    preference += 0.12;
  }
  return clampNumber(preference / 2, 0.04, 0.28);
}

function splitPointsIntoShooting(
  points: number,
  player: RotationPlayerContext,
  selectedGamePlan?: ProjectedGamePlan | null,
) {
  const targetThreeRate = getThreePointPreference(player, selectedGamePlan);
  const targetFtRate = getFreeThrowPreference(player, selectedGamePlan);
  let best = { ftm: 0, threePm: 0, twoPm: 0, cost: Number.POSITIVE_INFINITY };

  for (let ftm = 0; ftm <= Math.min(points, 12); ftm += 1) {
    for (let threePm = 0; threePm <= Math.floor((points - ftm) / 3); threePm += 1) {
      const remaining = points - ftm - (threePm * 3);
      if (remaining < 0 || remaining % 2 !== 0) {
        continue;
      }
      const twoPm = remaining / 2;
      const fgm = twoPm + threePm;
      const threeRate = fgm ? threePm / fgm : 0;
      const ftRate = points ? ftm / points : 0;
      const usageBias = Math.abs(fgm - Math.max(0, Math.round(points / 2.1)));
      const cost = Math.abs(threeRate - targetThreeRate) * 4 + Math.abs(ftRate - targetFtRate) * 3 + usageBias * 0.12;
      if (cost < best.cost) {
        best = { ftm, threePm, twoPm, cost };
      }
    }
  }

  return best;
}

function buildPlayerStatLine(
  player: RotationPlayerContext,
  points: number,
  selectedGamePlan: ProjectedGamePlan | null | undefined,
  opponentDefenseRating: number,
): PlayerGameStats {
  const shootingSplit = splitPointsIntoShooting(points, player, selectedGamePlan);
  const fgm = shootingSplit.twoPm + shootingSplit.threePm;
  const twoPtEfficiency = clampNumber(
    0.4 + ((player.ratings.insideScoring + player.offenseRating - opponentDefenseRating) / 260),
    0.36,
    0.7,
  );
  const threePtEfficiency = clampNumber(
    0.24 + ((player.ratings.threePointShooting - opponentDefenseRating) / 180),
    0.2,
    0.52,
  );
  const ftEfficiency = clampNumber(player.ratings.freeThrow / 100, 0.5, 0.93);
  const twoPa = shootingSplit.twoPm ? Math.max(shootingSplit.twoPm, Math.round(shootingSplit.twoPm / twoPtEfficiency)) : 0;
  const threePa = shootingSplit.threePm ? Math.max(shootingSplit.threePm, Math.round(shootingSplit.threePm / threePtEfficiency)) : 0;
  const fta = shootingSplit.ftm ? Math.max(shootingSplit.ftm, Math.round(shootingSplit.ftm / ftEfficiency)) : 0;

  return {
    playerId: player.playerId,
    teamId: player.teamId,
    playerName: player.playerName,
    position: player.position,
    minutes: player.minutes,
    points,
    rebounds: 0,
    assists: 0,
    steals: 0,
    blocks: 0,
    turnovers: 0,
    fouls: 0,
    fgm,
    fga: twoPa + threePa,
    threePm: shootingSplit.threePm,
    threePa,
    ftm: shootingSplit.ftm,
    fta,
  };
}

function allocateCategory(
  playerStats: PlayerGameStats[],
  total: number,
  weights: number[],
  key: keyof Pick<PlayerGameStats, 'rebounds' | 'assists' | 'steals' | 'blocks' | 'turnovers' | 'fouls'>,
) {
  const shares = allocateIntegerShares(total, weights);
  shares.forEach((value, index) => {
    playerStats[index][key] = value as never;
  });
}

function buildTeamTotals(finalScore: number, team: Team, opponent: Team) {
  const teamRatings = resolveTeamRatings(team);
  const opponentRatings = resolveTeamRatings(opponent);
  return {
    rebounds: clampNumber(Math.round(28 + (teamRatings.teamPaceRating / 9) + randomBetween(-4, 5)), 24, 46),
    assists: clampNumber(Math.round((finalScore * 0.23) + ((team.coach.ratings.offense - 70) / 8) + randomBetween(-2, 2)), 9, 28),
    steals: clampNumber(Math.round(4 + ((teamRatings.teamDefenseRating - opponentRatings.teamOffenseRating) / 18) + randomBetween(-1, 2)), 2, 14),
    blocks: clampNumber(Math.round(2 + ((teamRatings.teamDefenseRating - 65) / 18) + randomBetween(-1, 2)), 1, 10),
    turnovers: clampNumber(Math.round(9 + ((teamRatings.teamPaceRating - 70) / 10) + randomBetween(-2, 3)), 6, 19),
    fouls: clampNumber(Math.round(15 + randomBetween(-3, 4)), 10, 25),
  };
}

export function generateSimpleGamePlayerBoxScores(input: BoxScoreGenerationInput): PlayerGameStats[] {
  const players = getRotationPlayers(input);
  const opponentRatings = resolveTeamRatings(input.opponent);

  const scoringWeights = players.map((player) => (
    player.minutes
    * (
      player.offenseRating * 0.5
      + player.overallRating * 0.32
      + player.ratings.offensiveIQ * 0.12
      + getPlayerOffensiveSchemeFit(player.player, input.team.offensiveScheme) * 0.2
    )
  ));

  const pointShares = allocateIntegerShares(input.finalScore, scoringWeights);
  const basePlayerStats = players.map((player, index) => buildPlayerStatLine(
    player,
    pointShares[index] || 0,
    input.selectedGamePlan,
    opponentRatings.teamDefenseRating,
  ));

  const totals = buildTeamTotals(input.finalScore, input.team, input.opponent);
  allocateCategory(
    basePlayerStats,
    totals.rebounds,
    players.map((player) => player.minutes * (player.ratings.offensiveRebounding * 0.35 + player.ratings.defensiveRebounding * 0.45 + player.ratings.height * 0.2)),
    'rebounds',
  );
  allocateCategory(
    basePlayerStats,
    totals.assists,
    players.map((player) => player.minutes * (player.ratings.passing * 0.5 + player.ratings.ballHandling * 0.25 + (/PG|SG/.test(player.position) ? 18 : 0))),
    'assists',
  );
  allocateCategory(
    basePlayerStats,
    totals.steals,
    players.map((player) => player.minutes * (player.ratings.stealing * 0.55 + player.ratings.perimeterDefense * 0.25 + player.ratings.athleticism * 0.2)),
    'steals',
  );
  allocateCategory(
    basePlayerStats,
    totals.blocks,
    players.map((player) => player.minutes * (player.ratings.blocking * 0.55 + player.ratings.interiorDefense * 0.25 + (/PF|C/.test(player.position) ? 20 : 0))),
    'blocks',
  );
  allocateCategory(
    basePlayerStats,
    totals.turnovers,
    players.map((player) => player.minutes * (player.offenseRating * 0.45 + player.ratings.ballHandling * 0.1 + player.ratings.passing * 0.15)),
    'turnovers',
  );
  allocateCategory(
    basePlayerStats,
    totals.fouls,
    players.map((player) => player.minutes * (player.ratings.defensiveIQ * 0.2 + player.ratings.perimeterDefense * 0.25 + player.ratings.interiorDefense * 0.25)),
    'fouls',
  );

  return basePlayerStats.sort((left, right) => right.minutes - left.minutes || right.points - left.points);
}
