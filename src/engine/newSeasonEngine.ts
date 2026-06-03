import type { CareerSave } from '../models/CareerSave';
import type { CareerStatLine, SeasonPlayerStats } from '../models/Player';
import { commitPlayerDevelopment } from './playerDevelopmentEngine';
import { applyRelegationToCareerSave } from './relegationEngine';

const BLANK_PLAYER_STATS: SeasonPlayerStats = {
  games: 0,
  minutes: 0,
  points: 0,
  rebounds: 0,
  assists: 0,
  steals: 0,
  blocks: 0,
  turnovers: 0,
  fouls: 0,
  fgm: 0,
  fga: 0,
  tpm: 0,
  tpa: 0,
  ftm: 0,
  fta: 0,
};

/**
 * Generates the next season from an offSeason CareerSave:
 *
 * 1. Commits player development (age +1, rating changes)
 * 2. Archives each player's seasonStats to careerHistory
 * 3. Resets player seasonStats to zero
 * 4. Resets team wins/losses/stats
 * 5. Resets leagueSnapshot standings to zero
 * 6. Clears completedGames, weeklySummaries, playoffBracket, seasonAwards
 * 7. Increments season counter, resets week to 1
 * 8. Sets seasonPhase back to 'regularSeason'
 *
 * Returns a new CareerSave — does not mutate in place.
 * Safe to call multiple times (idempotent on the same input).
 */
export function startNewSeason(careerSave: CareerSave): CareerSave {
  const currentSeason = careerSave.state.season;
  const nextSeason = currentSeason + 1;

  // --- Step 1: Commit player development (ages everyone +1, applies rating changes) ---
  const withDevelopment = commitPlayerDevelopment(careerSave);

  // --- Step 1b: Apply relegation/promotion from stored result ---
  const withRelegation = withDevelopment.state.relegationResult
    ? applyRelegationToCareerSave(withDevelopment, withDevelopment.state.relegationResult)
    : withDevelopment;

  // --- Step 2 & 3: Archive season stats → careerHistory, then zero out ---
  const nextTeams = withRelegation.state.teams.map((team) => {
    const roster = team.roster.map((player) => {
      const hadStats = player.seasonStats && player.seasonStats.games > 0;
      const statLine: CareerStatLine | null = hadStats
        ? {
            season: currentSeason,
            teamId: team.id,
            teamName: team.name,
            stats: { ...player.seasonStats! },
          }
        : null;

      const nextYears = typeof player.contractYearsRemaining === 'number' && player.contractYearsRemaining > 0
        ? player.contractYearsRemaining - 1
        : player.contractYearsRemaining;

      return {
        ...player,
        seasonStats: { ...BLANK_PLAYER_STATS },
        careerHistory: statLine
          ? [...(player.careerHistory ?? []), statLine]
          : (player.careerHistory ?? []),
        contractYearsRemaining: nextYears,
      };
    });

    // --- Step 4: Reset team record and stats ---
    return {
      ...team,
      roster,
      wins: 0,
      losses: 0,
      pointsFor: 0,
      pointsAgainst: 0,
      seasonStats: {
        games: 0,
        points: 0,
        rebounds: 0,
        assists: 0,
        steals: 0,
        blocks: 0,
        turnovers: 0,
        fouls: 0,
        fgm: 0,
        fga: 0,
        tpm: 0,
        tpa: 0,
        ftm: 0,
        fta: 0,
        pointsAgainst: 0,
      },
    };
  });

  const nextPlayers = nextTeams.flatMap((team) => team.roster);

  // --- Step 5: Reset leagueSnapshot standings ---
  const prevSnapshot = withRelegation.state.leagueSnapshot;
  const nextLeagueSnapshot = prevSnapshot
    ? {
        ...prevSnapshot,
        season: nextSeason,
        standings: Object.fromEntries(
          Object.entries(prevSnapshot.standings).map(([leagueId, rows]) => [
            leagueId,
            rows.map((row) => ({
              ...row,
              wins: 0,
              losses: 0,
              pointsFor: 0,
              pointsAgainst: 0,
              pointDifferential: 0,
            })),
          ]),
        ),
      }
    : prevSnapshot;

  // --- Steps 6, 7, 8: Clear transient state, advance season, reset week ---
  return {
    ...withRelegation,
    state: {
      ...withRelegation.state,
      season: nextSeason,
      week: 1,
      teams: nextTeams,
      players: nextPlayers,
      leagueSnapshot: nextLeagueSnapshot,
      completedGames: [],
      weeklySummaries: [],
      playoffBracket: null,
      seasonAwards: null,
      seasonPhase: 'regularSeason',
      weeklyContext: null,
      relegationResult: null,
    },
  };
}
