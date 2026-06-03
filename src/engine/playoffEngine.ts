import { buildPrimaryLeagueTable } from './standingsEngine';
import { computeRelegationResult } from './relegationEngine';
import type { CareerSave } from '../models/CareerSave';
import type { PlayoffBracket, PlayoffGame, PlayoffRound, PlayoffSeries } from '../models/Playoff';

// ─── Constants ───────────────────────────────────────────────────────────────

const BEST_OF = 5;
const WINS_NEEDED = 3;

// ACB home court pattern for best-of-5: higher seed home on games 1,2,5
// index = gameNumber - 1; true = higher seed is home
const HOME_COURT_PATTERN = [true, true, false, false, true];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function makeSeriesId(round: PlayoffRound, position: number): string {
  return `${round}_${position}`;
}

function buildGame(gameNumber: number, series: Pick<PlayoffSeries, 'higherSeedId' | 'lowerSeedId'>): PlayoffGame {
  const higherIsHome = HOME_COURT_PATTERN[gameNumber - 1];
  return {
    gameNumber,
    homeTeamId: higherIsHome ? series.higherSeedId : series.lowerSeedId,
    awayTeamId: higherIsHome ? series.lowerSeedId : series.higherSeedId,
    homeScore: null,
    awayScore: null,
    winnerId: null,
    played: false,
  };
}

function buildSeries(
  round: PlayoffRound,
  position: number,
  higherSeedId: string,
  higherSeedName: string,
  higherSeed: number,
  lowerSeedId: string,
  lowerSeedName: string,
  lowerSeed: number,
  userTeamId: string,
): PlayoffSeries {
  const partial = { higherSeedId, lowerSeedId };
  return {
    id: makeSeriesId(round, position),
    round,
    position,
    higherSeedId,
    higherSeedName,
    higherSeed,
    lowerSeedId,
    lowerSeedName,
    lowerSeed,
    higherSeedWins: 0,
    lowerSeedWins: 0,
    games: Array.from({ length: BEST_OF }, (_, i) => buildGame(i + 1, partial)),
    winnerId: null,
    winnerName: null,
    loserName: null,
    isUserSeries: userTeamId === higherSeedId || userTeamId === lowerSeedId,
  };
}

// ─── Bracket generation ───────────────────────────────────────────────────────

export function generatePlayoffBracket(careerSave: CareerSave): PlayoffBracket {
  const table = buildPrimaryLeagueTable(careerSave);
  const top8 = table.slice(0, 8);
  const userTeamId = careerSave.state.controlledTeamId ?? careerSave.selectedTeamId;

  // Pad to 8 if fewer teams exist
  while (top8.length < 8) {
    const placeholder = top8[top8.length - 1];
    top8.push({ ...placeholder, rank: top8.length + 1 });
  }

  // ACB matchups: 1v8, 2v7, 3v6, 4v5 (cuartos positions 0-3)
  const matchups = [[0, 7], [1, 6], [2, 5], [3, 4]] as const;

  const cuartos = matchups.map(([hi, lo], pos) => {
    const highTeam = top8[hi];
    const lowTeam = top8[lo];
    return buildSeries(
      'cuartos', pos,
      highTeam.teamId, highTeam.teamName, hi + 1,
      lowTeam.teamId, lowTeam.teamName, lo + 1,
      userTeamId,
    );
  }) as PlayoffBracket['cuartos'];

  // Semis and final are TBD until cuartos finish
  const sfPlaceholder = (pos: number): PlayoffSeries => ({
    id: makeSeriesId('semifinal', pos),
    round: 'semifinal',
    position: pos,
    higherSeedId: '',
    higherSeedName: 'TBD',
    higherSeed: 0,
    lowerSeedId: '',
    lowerSeedName: 'TBD',
    lowerSeed: 0,
    higherSeedWins: 0,
    lowerSeedWins: 0,
    games: [],
    winnerId: null,
    winnerName: null,
    loserName: null,
    isUserSeries: false,
  });

  const finalPlaceholder: PlayoffSeries = {
    ...sfPlaceholder(0),
    id: makeSeriesId('final', 0),
    round: 'final',
  };

  return {
    season: careerSave.state.season,
    generatedAt: new Date().toISOString(),
    cuartos,
    semifinal: [sfPlaceholder(0), sfPlaceholder(1)],
    final: finalPlaceholder,
    champion: null,
    currentRound: 'cuartos',
  };
}

// ─── CPU series simulation ────────────────────────────────────────────────────

function getTeamStrength(careerSave: CareerSave, teamId: string): number {
  const players = careerSave.state.players.filter((p) => p.teamId === teamId);
  if (!players.length) return 70;
  const avg = players.reduce((s, p) => s + (p.ratings?.overall ?? 70), 0) / players.length;
  // Add win-bonus from standings
  const table = buildPrimaryLeagueTable(careerSave);
  const row = table.find((r) => r.teamId === teamId);
  const winBonus = row ? row.wins * 0.3 : 0;
  return avg + winBonus;
}

export function simulateCpuSeries(series: PlayoffSeries, careerSave: CareerSave): PlayoffSeries {
  if (series.winnerId) return series;
  const highStrength = getTeamStrength(careerSave, series.higherSeedId);
  const lowStrength = getTeamStrength(careerSave, series.lowerSeedId);
  // Probability that higher seed wins each game (+5% home court edge)
  const total = highStrength + lowStrength;
  const highWinProb = Math.min(0.80, Math.max(0.30, highStrength / total + 0.05));

  let highWins = 0;
  let lowWins = 0;
  const games: PlayoffGame[] = [];
  let gameNum = 1;

  while (highWins < WINS_NEEDED && lowWins < WINS_NEEDED && gameNum <= BEST_OF) {
    const higherIsHome = HOME_COURT_PATTERN[gameNum - 1];
    const prob = higherIsHome ? highWinProb + 0.03 : highWinProb - 0.03;
    const higherWins = Math.random() < prob;
    const winnerScore = 75 + Math.floor(Math.random() * 25);
    const loserScore = Math.max(55, winnerScore - 3 - Math.floor(Math.random() * 20));
    const homeScore = higherIsHome
      ? (higherWins ? winnerScore : loserScore)
      : (higherWins ? loserScore : winnerScore);
    const awayScore = higherIsHome
      ? (higherWins ? loserScore : winnerScore)
      : (higherWins ? winnerScore : loserScore);

    if (higherWins) highWins++; else lowWins++;
    games.push({
      gameNumber: gameNum,
      homeTeamId: higherIsHome ? series.higherSeedId : series.lowerSeedId,
      awayTeamId: higherIsHome ? series.lowerSeedId : series.higherSeedId,
      homeScore,
      awayScore,
      winnerId: higherWins ? series.higherSeedId : series.lowerSeedId,
      played: true,
    });
    gameNum++;
  }

  const winnerId = highWins >= WINS_NEEDED ? series.higherSeedId : series.lowerSeedId;
  const winnerName = winnerId === series.higherSeedId ? series.higherSeedName : series.lowerSeedName;
  const loserName = winnerId === series.higherSeedId ? series.lowerSeedName : series.higherSeedName;

  return {
    ...series,
    higherSeedWins: highWins,
    lowerSeedWins: lowWins,
    games,
    winnerId,
    winnerName,
    loserName,
  };
}

// ─── Record a playoff game result (user series) ───────────────────────────────

export function recordPlayoffGameResult(
  series: PlayoffSeries,
  homeScore: number,
  awayScore: number,
): PlayoffSeries {
  const nextGame = series.games.find((g) => !g.played);
  if (!nextGame) return series;

  const winnerId = homeScore > awayScore ? nextGame.homeTeamId : nextGame.awayTeamId;
  const updatedGame: PlayoffGame = { ...nextGame, homeScore, awayScore, winnerId, played: true };
  const updatedGames = series.games.map((g) => (g.gameNumber === nextGame.gameNumber ? updatedGame : g));

  let highWins = series.higherSeedWins + (winnerId === series.higherSeedId ? 1 : 0);
  let lowWins = series.lowerSeedWins + (winnerId === series.lowerSeedId ? 1 : 0);

  const winnedId = highWins >= WINS_NEEDED ? series.higherSeedId
    : lowWins >= WINS_NEEDED ? series.lowerSeedId
    : null;
  const winnerName = winnedId === series.higherSeedId ? series.higherSeedName
    : winnedId === series.lowerSeedId ? series.lowerSeedName
    : null;
  const loserName = winnedId ? (winnedId === series.higherSeedId ? series.lowerSeedName : series.higherSeedName) : null;

  return {
    ...series,
    higherSeedWins: highWins,
    lowerSeedWins: lowWins,
    games: updatedGames,
    winnerId: winnedId,
    winnerName,
    loserName,
  };
}

// ─── Get next game to play ────────────────────────────────────────────────────

export function getNextPlayoffGame(series: PlayoffSeries): PlayoffGame | null {
  if (series.winnerId) return null;
  return series.games.find((g) => !g.played) ?? null;
}

// ─── Advance bracket after a round completes ─────────────────────────────────

function seedNextRoundSeries(
  series: PlayoffSeries,
  nextRound: PlayoffRound,
  nextPos: number,
  userTeamId: string,
): PlayoffSeries {
  // winners of cuartos[0] and cuartos[1] → semifinal[0]
  // winners of cuartos[2] and cuartos[3] → semifinal[1]
  // etc. The function is called after both feeder series are known.
  const partial = { higherSeedId: series.higherSeedId, lowerSeedId: series.lowerSeedId };
  return {
    ...series,
    id: makeSeriesId(nextRound, nextPos),
    round: nextRound,
    position: nextPos,
    higherSeedWins: 0,
    lowerSeedWins: 0,
    games: Array.from({ length: BEST_OF }, (_, i) => buildGame(i + 1, partial)),
    winnerId: null,
    winnerName: null,
    loserName: null,
    isUserSeries: userTeamId === series.higherSeedId || userTeamId === series.lowerSeedId,
  };
}

function buildNextSeries(
  winner1: PlayoffSeries,
  winner2: PlayoffSeries,
  round: PlayoffRound,
  pos: number,
  userTeamId: string,
): PlayoffSeries {
  const w1Id = winner1.winnerId!;
  const w1Name = winner1.winnerName!;
  const w1Seed = winner1.winnerId === winner1.higherSeedId ? winner1.higherSeed : winner1.lowerSeed;
  const w2Id = winner2.winnerId!;
  const w2Name = winner2.winnerName!;
  const w2Seed = winner2.winnerId === winner2.higherSeedId ? winner2.higherSeed : winner2.lowerSeed;
  // Better original seed gets home court
  const [hiId, hiName, hiSeed, loId, loName, loSeed] = w1Seed <= w2Seed
    ? [w1Id, w1Name, w1Seed, w2Id, w2Name, w2Seed]
    : [w2Id, w2Name, w2Seed, w1Id, w1Name, w1Seed];

  return buildSeries(round, pos, hiId, hiName, hiSeed, loId, loName, loSeed, userTeamId);
}

export function advanceBracket(bracket: PlayoffBracket, careerSave: CareerSave): PlayoffBracket {
  const userTeamId = careerSave.state.controlledTeamId ?? careerSave.selectedTeamId;
  let updated = { ...bracket };

  if (bracket.currentRound === 'cuartos') {
    // Simulate any finished-but-cpu QF series that aren't done yet
    const cuartos = bracket.cuartos.map((s) =>
      !s.isUserSeries && !s.winnerId ? simulateCpuSeries(s, careerSave) : s,
    ) as PlayoffBracket['cuartos'];

    const allDone = cuartos.every((s) => s.winnerId);
    if (!allDone) return { ...updated, cuartos };

    // Build semifinal matchups: QF[0] winner vs QF[1] winner, QF[2] vs QF[3]
    const sf0 = buildNextSeries(cuartos[0], cuartos[1], 'semifinal', 0, userTeamId);
    const sf1 = buildNextSeries(cuartos[2], cuartos[3], 'semifinal', 1, userTeamId);
    // Simulate CPU semis immediately
    const sf0r = !sf0.isUserSeries ? simulateCpuSeries(sf0, careerSave) : sf0;
    const sf1r = !sf1.isUserSeries ? simulateCpuSeries(sf1, careerSave) : sf1;
    return { ...updated, cuartos, semifinal: [sf0r, sf1r], currentRound: 'semifinal' };
  }

  if (bracket.currentRound === 'semifinal') {
    const semifinal = bracket.semifinal.map((s) =>
      !s.isUserSeries && !s.winnerId ? simulateCpuSeries(s, careerSave) : s,
    ) as PlayoffBracket['semifinal'];

    const allDone = semifinal.every((s) => s.winnerId);
    if (!allDone) return { ...updated, semifinal };

    const fin = buildNextSeries(semifinal[0], semifinal[1], 'final', 0, userTeamId);
    const finr = !fin.isUserSeries ? simulateCpuSeries(fin, careerSave) : fin;
    return { ...updated, semifinal, final: finr, currentRound: 'final' };
  }

  if (bracket.currentRound === 'final') {
    const final = !bracket.final.isUserSeries && !bracket.final.winnerId
      ? simulateCpuSeries(bracket.final, careerSave)
      : bracket.final;

    if (!final.winnerId) return { ...updated, final };

    return {
      ...updated,
      final,
      champion: { teamId: final.winnerId!, teamName: final.winnerName! },
      currentRound: 'complete',
    };
  }

  return updated;
}

// ─── Apply game result + advance bracket in one step ─────────────────────────

export function applyPlayoffGameResult(
  careerSave: CareerSave,
  seriesId: string,
  homeScore: number,
  awayScore: number,
): CareerSave {
  if (!careerSave.state.playoffBracket) return careerSave;
  const bracket = careerSave.state.playoffBracket;

  // Find and update the series
  let updatedBracket = { ...bracket };
  const updateSeries = (s: PlayoffSeries) =>
    s.id === seriesId ? recordPlayoffGameResult(s, homeScore, awayScore) : s;

  if (bracket.currentRound === 'cuartos') {
    updatedBracket = { ...updatedBracket, cuartos: bracket.cuartos.map(updateSeries) as PlayoffBracket['cuartos'] };
  } else if (bracket.currentRound === 'semifinal') {
    updatedBracket = { ...updatedBracket, semifinal: bracket.semifinal.map(updateSeries) as PlayoffBracket['semifinal'] };
  } else if (bracket.currentRound === 'final') {
    updatedBracket = { ...updatedBracket, final: updateSeries(bracket.final) };
  }

  // Advance bracket (simulates CPU series for this round, promotes winners)
  const advanced = advanceBracket(updatedBracket, careerSave);
  const seasonPhase = advanced.currentRound === 'complete' ? 'offSeason' : 'playoffs';

  // Compute relegation/promotion when champion is crowned
  const stateWithBracket = {
    ...careerSave,
    state: {
      ...careerSave.state,
      playoffBracket: advanced,
      seasonPhase,
    },
  };
  if (seasonPhase === 'offSeason' && !stateWithBracket.state.relegationResult) {
    const relegationResult = computeRelegationResult(stateWithBracket);
    return { ...stateWithBracket, state: { ...stateWithBracket.state, relegationResult } };
  }
  return stateWithBracket;
}

// ─── Helpers for UI ───────────────────────────────────────────────────────────

export function getUserActiveSeries(careerSave: CareerSave): PlayoffSeries | null {
  const b = careerSave.state.playoffBracket;
  if (!b) return null;
  const allSeries: PlayoffSeries[] = [...b.cuartos, ...b.semifinal, b.final];
  return allSeries.find((s) => s.isUserSeries && !s.winnerId) ?? null;
}

export function getRoundLabel(round: PlayoffRound | 'complete'): string {
  if (round === 'cuartos') return 'Cuartos de Final';
  if (round === 'semifinal') return 'Semifinales';
  if (round === 'final') return 'Final';
  return 'Campeón';
}
