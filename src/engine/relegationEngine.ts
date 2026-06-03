import type { CareerSave } from '../models/CareerSave';
import type { NativeLeagueTableRow } from '../models/League';
import { stableInt } from '../utils/random';
import { buildPrimaryLeagueTable } from './standingsEngine';

export interface LebOroStandingRow {
  teamId: string;
  teamName: string;
  wins: number;
  losses: number;
  winPercentage: number;
  rank: number;
}

export interface RelegationResult {
  season: number;
  acbFinalTable: NativeLeagueTableRow[];
  lebOroFinalTable: LebOroStandingRow[];
  relegatedTeamIds: string[];
  promotedTeamIds: string[];
  relegatedTeamNames: string[];
  promotedTeamNames: string[];
  computedAt: string;
}

const GAMES_PER_SEASON = 34; // LEB Oro regular season length

/**
 * Generates deterministic LEB Oro final standings for the season.
 * Uses team overall rating + seeded noise. No week-by-week simulation.
 */
export function generateLebOroFinalStandings(careerSave: CareerSave): LebOroStandingRow[] {
  const secondaryTeams = careerSave.state.teams.filter((t) => t.leagueLevel === 'secondary');
  if (!secondaryTeams.length) return [];

  const season = careerSave.state.season;

  const rowsWithWins = secondaryTeams.map((team) => {
    // Base win rate driven by team overall rating (50–85 → 0.25–0.75 win%)
    const baseWinRate = 0.25 + ((team.teamOverallRating - 50) / 35) * 0.50;
    // Seeded noise ±0.15
    const noise = (stableInt(`${team.id}:lebOro:${season}`, -15, 15)) / 100;
    const winRate = Math.max(0.05, Math.min(0.95, baseWinRate + noise));
    const wins = Math.round(winRate * GAMES_PER_SEASON);
    const losses = GAMES_PER_SEASON - wins;
    return {
      teamId: team.id,
      teamName: team.name,
      wins,
      losses,
      winPercentage: winRate,
      rank: 0,
    };
  });

  return [...rowsWithWins]
    .sort((a, b) => b.wins !== a.wins ? b.wins - a.wins : b.winPercentage - a.winPercentage)
    .map((row, i) => ({ ...row, rank: i + 1 }));
}

/**
 * Computes relegation/promotion from final ACB and LEB Oro standings.
 * Bottom N ACB teams relegated; top N LEB Oro teams promoted.
 * N = 2 by default (from LEAGUE_RULES).
 */
export function computeRelegationResult(careerSave: CareerSave, count = 2): RelegationResult {
  const acbFinalTable = buildPrimaryLeagueTable(careerSave);
  const lebOroFinalTable = generateLebOroFinalStandings(careerSave);

  // Bottom N of ACB are relegated (highest rank numbers = worst records)
  const relegated = acbFinalTable
    .slice()
    .sort((a, b) => b.rank - a.rank)
    .slice(0, count);

  // Top N of LEB Oro are promoted
  const promoted = lebOroFinalTable
    .slice()
    .sort((a, b) => a.rank - b.rank)
    .slice(0, count);

  return {
    season: careerSave.state.season,
    acbFinalTable,
    lebOroFinalTable,
    relegatedTeamIds: relegated.map((t) => t.teamId),
    promotedTeamIds: promoted.map((t) => t.teamId),
    relegatedTeamNames: relegated.map((t) => t.teamName),
    promotedTeamNames: promoted.map((t) => t.teamName),
    computedAt: new Date().toISOString(),
  };
}

/**
 * Applies leagueLevel changes to teams based on a relegation result.
 * Relegated teams → 'secondary', promoted teams → 'primary'.
 * Also updates the leagueSnapshot league definitions to reflect new membership.
 */
export function applyRelegationToCareerSave(careerSave: CareerSave, result: RelegationResult): CareerSave {
  const relegatedSet = new Set(result.relegatedTeamIds);
  const promotedSet = new Set(result.promotedTeamIds);

  const nextTeams = careerSave.state.teams.map((team) => {
    if (relegatedSet.has(team.id)) {
      return { ...team, leagueLevel: 'secondary' as const };
    }
    if (promotedSet.has(team.id)) {
      return { ...team, leagueLevel: 'primary' as const };
    }
    return team;
  });

  const nextPlayers = nextTeams.flatMap((t) => t.roster || []).map((p) => {
    const team = nextTeams.find((t) => t.id === p.teamId);
    if (!team) return p;
    return { ...p, leagueLevel: team.leagueLevel };
  });

  // Update leagueSnapshot league definitions
  const prevSnapshot = careerSave.state.leagueSnapshot;
  const nextLeagueSnapshot = prevSnapshot
    ? {
        ...prevSnapshot,
        leagues: prevSnapshot.leagues.map((league) => {
          if (league.leagueLevel === 'primary') {
            const teamIds = nextTeams
              .filter((t) => t.leagueLevel === 'primary')
              .map((t) => t.id);
            return { ...league, teamIds };
          }
          if (league.leagueLevel === 'secondary') {
            const teamIds = nextTeams
              .filter((t) => t.leagueLevel === 'secondary')
              .map((t) => t.id);
            return { ...league, teamIds };
          }
          return league;
        }),
      }
    : prevSnapshot;

  return {
    ...careerSave,
    state: {
      ...careerSave.state,
      teams: nextTeams,
      players: nextPlayers,
      leagueSnapshot: nextLeagueSnapshot,
    },
  };
}

export function isUserTeamRelegated(careerSave: CareerSave, result: RelegationResult): boolean {
  return result.relegatedTeamIds.includes(careerSave.selectedTeamId);
}

export function isUserTeamPromoted(careerSave: CareerSave, result: RelegationResult): boolean {
  return result.promotedTeamIds.includes(careerSave.selectedTeamId);
}
