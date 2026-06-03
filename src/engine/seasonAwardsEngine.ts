import type { CareerSave } from '../models/CareerSave';
import type { Player } from '../models/Player';
import { getTeamPlayerSeasonStats, type TeamPlayerSeasonStatsRow } from './playerSeasonStatsEngine';
import { getTeamRecordFromCompletedGames, sortLeagueTableRows, buildPrimaryLeagueTable } from './standingsEngine';

// ─── Award types ─────────────────────────────────────────────────────────────

export type AwardId =
  | 'mvp'
  | 'dpoy'
  | 'roty'
  | 'sixthMan'
  | 'mostImproved'
  | 'allAcbFirst'
  | 'allAcbSecond'
  | 'allRookie';

export interface AwardWinner {
  playerId: string;
  playerName: string;
  teamId: string;
  teamName: string;
  position: string;
  age: number;
  overallRating: number;
  statLine: string; // e.g. "18.4 pts / 7.2 reb / 4.1 ast"
  blurb: string;   // flavour reason text
}

export interface SeasonAward {
  id: AwardId;
  label: string;
  winner: AwardWinner | null;
  runnerUp?: AwardWinner | null;
}

export interface AllLeagueTeam {
  label: string;
  players: AwardWinner[];
}

export interface SeasonAwardsResult {
  season: number;
  awards: SeasonAward[];
  allAcbFirst: AllLeagueTeam;
  allAcbSecond: AllLeagueTeam;
  allRookieTeam: AllLeagueTeam;
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

interface CandidateRow extends TeamPlayerSeasonStatsRow {
  teamId: string;
  teamName: string;
}

const MIN_GAMES = 10; // minimum games to qualify for individual awards

function statLine(row: TeamPlayerSeasonStatsRow): string {
  const avg = row.averages;
  const pts = avg.points.toFixed(1);
  const reb = avg.rebounds.toFixed(1);
  const ast = avg.assists.toFixed(1);
  return `${pts} pts / ${reb} reb / ${ast} ast`;
}

function toWinner(c: CandidateRow, blurb: string): AwardWinner {
  return {
    playerId: c.playerId,
    playerName: c.playerName,
    teamId: c.teamId,
    teamName: c.teamName,
    position: c.position,
    age: c.age,
    overallRating: c.overallRating,
    statLine: statLine(c),
    blurb,
  };
}

/** Composite offensive score for MVP-style rankings */
function offensiveScore(r: TeamPlayerSeasonStatsRow): number {
  const avg = r.averages;
  return avg.points * 1.0 + avg.rebounds * 0.6 + avg.assists * 0.8 + avg.steals * 1.2 + avg.blocks * 0.8 - avg.turnovers * 0.5;
}

/** Composite defensive score for DPOY */
function defensiveScore(r: TeamPlayerSeasonStatsRow): number {
  return r.averages.steals * 3.5 + r.averages.blocks * 3.0 + r.averages.rebounds * 0.8;
}

// ─── Main engine ─────────────────────────────────────────────────────────────

export function computeSeasonAwards(careerSave: CareerSave): SeasonAwardsResult {
  const teams = careerSave.state.teams.filter((t) => t.leagueLevel === 'primary');

  // Build candidate pool: all players across all primary-league teams with enough games
  const allCandidates: CandidateRow[] = [];
  for (const team of teams) {
    const rows = getTeamPlayerSeasonStats(careerSave, team.id);
    for (const row of rows) {
      if (row.gamesPlayed >= MIN_GAMES) {
        allCandidates.push({ ...row, teamId: team.id, teamName: team.name });
      }
    }
  }

  // Team win totals for MVP team-record bonus
  const teamWins: Record<string, number> = {};
  for (const team of teams) {
    teamWins[team.id] = getTeamRecordFromCompletedGames(careerSave, team.id).wins;
  }

  // ── MVP ──────────────────────────────────────────────────────────────────
  const mvpSorted = [...allCandidates].sort((a, b) => {
    const scoreA = offensiveScore(a) + (teamWins[a.teamId] ?? 0) * 0.12;
    const scoreB = offensiveScore(b) + (teamWins[b.teamId] ?? 0) * 0.12;
    return scoreB - scoreA;
  });
  const mvpWinner = mvpSorted[0] ?? null;
  const mvpRunnerUp = mvpSorted[1] ?? null;

  // ── DPOY ─────────────────────────────────────────────────────────────────
  const dpoySorted = [...allCandidates].sort((a, b) => defensiveScore(b) - defensiveScore(a));
  const dpoyWinner = dpoySorted[0] ?? null;

  // ── ROTY — players aged <= 22 (first/early ACB seasons) ──────────────────
  const rookieCandidates = allCandidates.filter((c) => c.age <= 22);
  const rotySorted = [...rookieCandidates].sort((a, b) => offensiveScore(b) - offensiveScore(a));
  const rotyWinner = rotySorted[0] ?? null;

  // ── Sixth Man — non-starters (role === bench) with the best stats ─────────
  const benchCandidates = allCandidates.filter((c) => {
    const player = careerSave.state.players.find((p) => p.id === c.playerId)
      ?? teams.flatMap((t) => t.roster).find((p) => p.id === c.playerId);
    return player?.role === 'bench';
  });
  const sixthSorted = [...benchCandidates].sort((a, b) => offensiveScore(b) - offensiveScore(a));
  const sixthWinner = sixthSorted[0] ?? null;

  // ── Most Improved — biggest overallRating jump (approximated by age 20-26 + high pts avg) ──
  // Without prior-season snapshot we score young players with high production + low age
  const mipSorted = [...allCandidates]
    .filter((c) => c.age >= 19 && c.age <= 27)
    .sort((a, b) => {
      const scoreA = offensiveScore(a) * (1 + Math.max(0, 26 - a.age) * 0.04);
      const scoreB = offensiveScore(b) * (1 + Math.max(0, 26 - b.age) * 0.04);
      return scoreB - scoreA;
    });
  // Exclude mvp winner from MIP to avoid overlap
  const mipFiltered = mipSorted.filter((c) => c.playerId !== mvpWinner?.playerId);
  const mipWinner = mipFiltered[0] ?? null;

  // ── All-ACB teams — top 10 players by offensive score, split 5+5 ─────────
  const allAcbPool = [...allCandidates]
    .sort((a, b) => offensiveScore(b) - offensiveScore(a))
    .slice(0, 10);
  const allAcbFirst: AwardWinner[] = allAcbPool.slice(0, 5).map((c) => toWinner(c, ''));
  const allAcbSecond: AwardWinner[] = allAcbPool.slice(5, 10).map((c) => toWinner(c, ''));

  // ── All-Rookie team — top 5 among rookieCandidates ───────────────────────
  const allRookiePool = rotySorted.slice(0, 5).map((c) => toWinner(c, ''));

  // ── Build blurbs ─────────────────────────────────────────────────────────
  function mvpBlurb(c: CandidateRow): string {
    const wins = teamWins[c.teamId] ?? 0;
    return `Led ${c.teamName} to ${wins} wins with ${c.averages.points.toFixed(1)} points per game and elite all-around production.`;
  }
  function dpoyBlurb(c: CandidateRow): string {
    return `Anchored ${c.teamName}'s defence with ${c.averages.blocks.toFixed(1)} blocks and ${c.averages.steals.toFixed(1)} steals per game.`;
  }
  function rotyBlurb(c: CandidateRow): string {
    return `The ${c.age}-year-old made an immediate impact for ${c.teamName}, averaging ${c.averages.points.toFixed(1)} pts and ${c.averages.rebounds.toFixed(1)} reb.`;
  }
  function sixthBlurb(c: CandidateRow): string {
    return `The spark plug off the bench for ${c.teamName} — ${c.averages.points.toFixed(1)} points and ${c.averages.assists.toFixed(1)} assists per game.`;
  }
  function mipBlurb(c: CandidateRow): string {
    return `The ${c.age}-year-old broke out for ${c.teamName} in what was his most productive ACB season to date.`;
  }

  const awards: SeasonAward[] = [
    {
      id: 'mvp',
      label: 'Most Valuable Player',
      winner: mvpWinner ? toWinner(mvpWinner, mvpBlurb(mvpWinner)) : null,
      runnerUp: mvpRunnerUp ? toWinner(mvpRunnerUp, mvpBlurb(mvpRunnerUp)) : null,
    },
    {
      id: 'dpoy',
      label: 'Defensive Player of the Year',
      winner: dpoyWinner ? toWinner(dpoyWinner, dpoyBlurb(dpoyWinner)) : null,
    },
    {
      id: 'roty',
      label: 'Rookie of the Year',
      winner: rotyWinner ? toWinner(rotyWinner, rotyBlurb(rotyWinner)) : null,
    },
    {
      id: 'sixthMan',
      label: 'Sixth Man of the Year',
      winner: sixthWinner ? toWinner(sixthWinner, sixthBlurb(sixthWinner)) : null,
    },
    {
      id: 'mostImproved',
      label: 'Most Improved Player',
      winner: mipWinner ? toWinner(mipWinner, mipBlurb(mipWinner)) : null,
    },
  ];

  return {
    season: careerSave.state.season,
    awards,
    allAcbFirst: { label: 'All-ACB First Team', players: allAcbFirst },
    allAcbSecond: { label: 'All-ACB Second Team', players: allAcbSecond },
    allRookieTeam: { label: 'All-Rookie Team', players: allRookiePool },
  };
}
