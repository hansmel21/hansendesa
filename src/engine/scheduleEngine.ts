import type { CareerSave, UpcomingGameContext } from '../models/CareerSave';
import type { SimpleScheduledGameResult } from '../models/Game';
import type { LeagueStandingRow } from '../models/League';
import type { ScheduledGame, ScheduledGamePreview } from '../models/Schedule';
import type { Team } from '../models/Team';
import { getSelectedTeamFromCareerSave } from '../state/careerStore';
import { stableInt } from '../utils/random';
import { buildPrimaryLeagueTable, buildSecondaryLeagueTable } from './standingsEngine';

export interface SelectedTeamGameResolution {
  ok: boolean;
  season: number;
  week: number;
  selectedTeamId: string | null;
  game: UpcomingGameContext | null;
  completedGame: SimpleScheduledGameResult | null;
  source: 'weeklyContext' | 'derived' | 'completed' | null;
  errorMessage?: string;
}

function isUpcomingGameForSelectedTeam(
  careerSave: CareerSave,
  game: UpcomingGameContext | null | undefined,
  week = careerSave.state.week,
): game is UpcomingGameContext {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam || !game) {
    return false;
  }
  return (
    game.season === careerSave.state.season
    && game.week === week
    && (game.homeTeamId === selectedTeam.id || game.awayTeamId === selectedTeam.id)
    && Boolean(game.opponentTeamId)
    && game.opponentTeamId !== selectedTeam.id
  );
}

function isSameSelectedTeamGame(
  left: UpcomingGameContext | null | undefined,
  right: UpcomingGameContext | null | undefined,
): boolean {
  if (!left || !right) {
    return false;
  }

  return (
    left.season === right.season
    && left.week === right.week
    && left.homeTeamId === right.homeTeamId
    && left.awayTeamId === right.awayTeamId
    && left.opponentTeamId === right.opponentTeamId
    && left.isHomeGame === right.isHomeGame
  );
}

function buildCompletedGameContext(
  careerSave: CareerSave,
  selectedTeam: Team,
  completedGame: SimpleScheduledGameResult,
  fallbackGame?: UpcomingGameContext | null,
): UpcomingGameContext | null {
  const involvesSelectedTeam = completedGame.homeTeamId === selectedTeam.id || completedGame.awayTeamId === selectedTeam.id;
  const opponentTeamId = !involvesSelectedTeam
    ? null
    : completedGame.homeTeamId === selectedTeam.id
      ? completedGame.awayTeamId
      : completedGame.homeTeamId;

  if (!opponentTeamId || opponentTeamId === selectedTeam.id) {
    return null;
  }

  const opponentTeam = careerSave.state.teams.find((team) => team.id === opponentTeamId) || null;
  if (!opponentTeam) {
    return null;
  }

  return {
    gameId: completedGame.gameId,
    season: completedGame.season,
    week: completedGame.week,
    leagueLevel: fallbackGame?.leagueLevel || selectedTeam.leagueLevel,
    homeTeamId: completedGame.homeTeamId,
    awayTeamId: completedGame.awayTeamId,
    status: 'completed',
    played: true,
    homeScore: completedGame.homeScore,
    awayScore: completedGame.awayScore,
    resultSummary: completedGame.summaryText,
    opponentTeamId,
    opponentTeamName: opponentTeam.name,
    isHomeGame: completedGame.homeTeamId === selectedTeam.id,
    opponentLeagueLevel: opponentTeam.leagueLevel,
    opponentProjectedStanding: getStandingForTeam(careerSave, opponentTeam.id)?.rank ?? null,
    opponentRosterStrength: opponentTeam.teamOverallRating ?? null,
    opponentPrestige: opponentTeam.coach.prestige ?? null,
    previewNote: `Week ${completedGame.week}: ${selectedTeam.name} completed its scheduled game against ${opponentTeam.name}.`,
  };
}

function getStandingForTeam(careerSave: CareerSave, teamId: string): LeagueStandingRow | null {
  const team = careerSave.state.teams.find((entry) => entry.id === teamId) || null;
  if (!team) {
    return null;
  }
  const table = team.leagueLevel === 'secondary'
    ? buildSecondaryLeagueTable(careerSave)
    : buildPrimaryLeagueTable(careerSave);
  return table.find((row) => row.teamId === teamId) || null;
}

function getDeterministicLeagueOpponents(careerSave: CareerSave, selectedTeam: Team): Team[] {
  return careerSave.state.teams
    .filter((team) => team.leagueLevel === selectedTeam.leagueLevel && team.id !== selectedTeam.id)
    .sort((left, right) => left.id.localeCompare(right.id));
}

export function getPrimaryLeagueTeams(careerSave: CareerSave): Team[] {
  return careerSave.state.teams
    .filter((team) => team.leagueLevel === 'primary')
    .sort((left, right) => left.id.localeCompare(right.id));
}

export function getSecondaryLeagueTeams(careerSave: CareerSave): Team[] {
  return careerSave.state.teams
    .filter((team) => team.leagueLevel === 'secondary')
    .sort((left, right) => left.id.localeCompare(right.id));
}

function rotateTeams(teams: Team[], offset: number): Team[] {
  if (!teams.length) {
    return [];
  }
  const normalizedOffset = ((offset % teams.length) + teams.length) % teams.length;
  return [...teams.slice(normalizedOffset), ...teams.slice(0, normalizedOffset)];
}

function buildScheduledGameForPair(
  careerSave: CareerSave,
  week: number,
  leftTeam: Team,
  rightTeam: Team,
  explicitGame?: UpcomingGameContext | null,
  leagueLevel: 'primary' | 'secondary' = 'primary',
): ScheduledGame {
  if (explicitGame) {
    return {
      gameId: explicitGame.gameId,
      season: explicitGame.season,
      week: explicitGame.week,
      leagueLevel: explicitGame.leagueLevel,
      homeTeamId: explicitGame.homeTeamId,
      awayTeamId: explicitGame.awayTeamId,
      status: explicitGame.status === 'completed' ? 'completed' : 'scheduled',
      played: explicitGame.played,
      homeScore: explicitGame.homeScore ?? null,
      awayScore: explicitGame.awayScore ?? null,
      resultSummary: explicitGame.resultSummary ?? null,
    };
  }

  const isLeftHome = stableInt(`${careerSave.id}:${careerSave.state.season}:week:${week}:${leftTeam.id}:${rightTeam.id}:venue`, 0, 1) === 0;
  const homeTeamId = isLeftHome ? leftTeam.id : rightTeam.id;
  const awayTeamId = isLeftHome ? rightTeam.id : leftTeam.id;

  return {
    gameId: `cpu_${careerSave.id}_${careerSave.state.season}_${week}_${homeTeamId}_${awayTeamId}`,
    season: careerSave.state.season,
    week,
    leagueLevel,
    homeTeamId,
    awayTeamId,
    status: 'scheduled',
    played: false,
    homeScore: null,
    awayScore: null,
    resultSummary: null,
  };
}

export function getPrimaryLeagueScheduleForWeek(
  careerSave: CareerSave,
  week = careerSave.state.week,
): ScheduledGame[] {
  const primaryTeams = getPrimaryLeagueTeams(careerSave);
  if (primaryTeams.length < 2) {
    return [];
  }

  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  const selectedGameResolution = resolveCurrentSelectedTeamGameForWeek(careerSave, week);
  const selectedUpcomingGame = selectedGameResolution.ok ? selectedGameResolution.game : null;
  const games: ScheduledGame[] = [];
  const usedTeamIds = new Set<string>();

  if (
    selectedTeam
    && selectedTeam.leagueLevel === 'primary'
    && selectedUpcomingGame
    && selectedUpcomingGame.week === week
    && selectedUpcomingGame.opponentLeagueLevel === 'primary'
  ) {
    const opponentTeam = primaryTeams.find((team) => team.id === selectedUpcomingGame.opponentTeamId) || null;
    if (opponentTeam) {
      games.push(buildScheduledGameForPair(careerSave, week, selectedTeam, opponentTeam, selectedUpcomingGame));
      usedTeamIds.add(selectedTeam.id);
      usedTeamIds.add(opponentTeam.id);
    }
  }

  const remainingTeams = primaryTeams.filter((team) => !usedTeamIds.has(team.id));
  const rotatedTeams = rotateTeams(
    remainingTeams,
    stableInt(`${careerSave.id}:${careerSave.state.season}:week:${week}:primaryPairOffset`, 0, Math.max(0, remainingTeams.length - 1)),
  );

  for (let index = 0; index + 1 < rotatedTeams.length; index += 2) {
    games.push(buildScheduledGameForPair(careerSave, week, rotatedTeams[index], rotatedTeams[index + 1]));
  }

  return games;
}

export function getSecondaryLeagueScheduleForWeek(
  careerSave: CareerSave,
  week = careerSave.state.week,
): ScheduledGame[] {
  const secondaryTeams = getSecondaryLeagueTeams(careerSave);
  if (secondaryTeams.length < 2) {
    return [];
  }

  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  const selectedGameResolution = resolveCurrentSelectedTeamGameForWeek(careerSave, week);
  const selectedUpcomingGame = selectedGameResolution.ok ? selectedGameResolution.game : null;
  const games: ScheduledGame[] = [];
  const usedTeamIds = new Set<string>();

  if (
    selectedTeam
    && selectedTeam.leagueLevel === 'secondary'
    && selectedUpcomingGame
    && selectedUpcomingGame.week === week
    && selectedUpcomingGame.opponentLeagueLevel === 'secondary'
  ) {
    const opponentTeam = secondaryTeams.find((team) => team.id === selectedUpcomingGame.opponentTeamId) || null;
    if (opponentTeam) {
      games.push(buildScheduledGameForPair(careerSave, week, selectedTeam, opponentTeam, selectedUpcomingGame, 'secondary'));
      usedTeamIds.add(selectedTeam.id);
      usedTeamIds.add(opponentTeam.id);
    }
  }

  const remainingTeams = secondaryTeams.filter((team) => !usedTeamIds.has(team.id));
  const rotatedTeams = rotateTeams(
    remainingTeams,
    stableInt(`${careerSave.id}:${careerSave.state.season}:week:${week}:secondaryPairOffset`, 0, Math.max(0, remainingTeams.length - 1)),
  );

  for (let index = 0; index + 1 < rotatedTeams.length; index += 2) {
    games.push(buildScheduledGameForPair(careerSave, week, rotatedTeams[index], rotatedTeams[index + 1], null, 'secondary'));
  }

  return games;
}

export function getUpcomingOpponentForWeek(careerSave: CareerSave, week = careerSave.state.week): UpcomingGameContext | null {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) {
    return null;
  }

  const opponents = getDeterministicLeagueOpponents(careerSave, selectedTeam);
  if (!opponents.length) {
    return null;
  }

  const opponentIndex = stableInt(
    `${careerSave.id}:${selectedTeam.id}:week:${week}:opponent`,
    0,
    Math.max(0, opponents.length - 1),
  );
  const opponent = opponents[opponentIndex];
  const isHomeGame = stableInt(`${careerSave.id}:${selectedTeam.id}:week:${week}:venue`, 0, 1) === 0;
  const standing = getStandingForTeam(careerSave, opponent.id);

  return {
    gameId: `placeholder_${careerSave.id}_${careerSave.state.season}_${week}_${selectedTeam.id}_${opponent.id}`,
    season: careerSave.state.season,
    week,
    leagueLevel: selectedTeam.leagueLevel,
    homeTeamId: isHomeGame ? selectedTeam.id : opponent.id,
    awayTeamId: isHomeGame ? opponent.id : selectedTeam.id,
    status: 'placeholder',
    played: false,
    homeScore: null,
    awayScore: null,
    resultSummary: null,
    opponentTeamId: opponent.id,
    opponentTeamName: opponent.name,
    isHomeGame,
    opponentLeagueLevel: opponent.leagueLevel,
    opponentProjectedStanding: standing?.rank ?? null,
    opponentRosterStrength: opponent.teamOverallRating ?? null,
    opponentPrestige: opponent.coach.prestige ?? null,
    previewNote: `Week ${week}: Your team is scheduled to face ${opponent.name}.`,
  };
}

export function getCurrentSelectedTeamGameForWeek(
  careerSave: CareerSave,
  week = careerSave.state.week,
): UpcomingGameContext | null {
  return resolveCurrentSelectedTeamGameForWeek(careerSave, week).game;
}

export function resolveCurrentSelectedTeamGameForWeek(
  careerSave: CareerSave,
  week = careerSave.state.week,
): SelectedTeamGameResolution {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) {
    return {
      ok: false,
      season: careerSave.state.season,
      week,
      selectedTeamId: null,
      game: null,
      completedGame: null,
      source: null,
      errorMessage: 'The selected team could not be found in this career save.',
    };
  }

  const persistedUpcomingGame = careerSave.state.weeklyContext?.upcomingGame;
  const derivedUpcomingGame = getUpcomingOpponentForWeek(careerSave, week);
  const validPersistedUpcomingGame = isUpcomingGameForSelectedTeam(careerSave, persistedUpcomingGame, week)
    ? persistedUpcomingGame
    : null;
  const completedResult = getCompletedGameResultForWeek(careerSave, week);

  let resolvedUpcomingGame = validPersistedUpcomingGame;
  let source: SelectedTeamGameResolution['source'] = validPersistedUpcomingGame ? 'weeklyContext' : null;

  if (
    derivedUpcomingGame
    && (
      !resolvedUpcomingGame
      || !isSameSelectedTeamGame(resolvedUpcomingGame, derivedUpcomingGame)
    )
  ) {
    resolvedUpcomingGame = derivedUpcomingGame;
    source = 'derived';
  }

  if (completedResult) {
    const completedGameContext = buildCompletedGameContext(careerSave, selectedTeam, completedResult, resolvedUpcomingGame);
    if (!completedGameContext) {
      return {
        ok: false,
        season: careerSave.state.season,
        week,
        selectedTeamId: selectedTeam.id,
        game: null,
        completedGame: completedResult,
        source: null,
        errorMessage: 'A completed selected-team game exists, but its opponent could not be resolved.',
      };
    }

    return {
      ok: true,
      season: careerSave.state.season,
      week,
      selectedTeamId: selectedTeam.id,
      game: completedGameContext,
      completedGame: completedResult,
      source: 'completed',
    };
  }

  if (resolvedUpcomingGame) {
    return {
      ok: true,
      season: careerSave.state.season,
      week,
      selectedTeamId: selectedTeam.id,
      game: resolvedUpcomingGame,
      completedGame: null,
      source,
    };
  }

  return {
    ok: false,
    season: careerSave.state.season,
    week,
    selectedTeamId: selectedTeam.id,
    game: null,
    completedGame: null,
    source: null,
    errorMessage: `No selected-team game could be resolved for Season ${careerSave.state.season}, Week ${week}, Team ${selectedTeam.id}.`,
  };
}

export function getCompletedGameResultForWeek(
  careerSave: CareerSave,
  week = careerSave.state.week,
): SimpleScheduledGameResult | null {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) {
    return null;
  }

  return careerSave.state.completedGames.find((game) => (
    game.season === careerSave.state.season
    && game.week === week
    && (game.homeTeamId === selectedTeam.id || game.awayTeamId === selectedTeam.id)
  )) || null;
}

export function getScheduledGamePreview(
  careerSave: CareerSave,
  upcomingGame = getCurrentSelectedTeamGameForWeek(careerSave, careerSave.state.week),
): ScheduledGamePreview | null {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam || !upcomingGame) {
    return null;
  }

  const opponent = careerSave.state.teams.find((team) => team.id === upcomingGame.opponentTeamId) || null;
  const completedResult = getCompletedGameResultForWeek(careerSave, upcomingGame.week);
  const spotlightPlayer = opponent?.roster
    ? [...opponent.roster].sort((left, right) => right.overallRating - left.overallRating)[0] || null
    : null;

  return {
    gameId: upcomingGame.gameId,
    week: upcomingGame.week,
    selectedTeamName: selectedTeam.name,
    opponentTeamName: upcomingGame.opponentTeamName,
    isHomeGame: upcomingGame.isHomeGame,
    leagueLevel: upcomingGame.leagueLevel,
    opponentLeagueLevel: upcomingGame.opponentLeagueLevel,
    opponentProjectedStanding: upcomingGame.opponentProjectedStanding ?? null,
    opponentRosterStrength: upcomingGame.opponentRosterStrength ?? null,
    opponentPrestige: upcomingGame.opponentPrestige ?? null,
    previewNote: upcomingGame.previewNote,
    status: upcomingGame.status,
    homeScore: completedResult?.homeScore ?? upcomingGame.homeScore ?? null,
    awayScore: completedResult?.awayScore ?? upcomingGame.awayScore ?? null,
    resultSummary: completedResult?.summaryText ?? upcomingGame.resultSummary ?? null,
    matchupOverview: [
      completedResult
        ? `${selectedTeam.name} completed a ${upcomingGame.isHomeGame ? 'home' : 'road'} game against ${upcomingGame.opponentTeamName}.`
        : `${selectedTeam.name} is preparing for a ${upcomingGame.isHomeGame ? 'home' : 'road'} game against ${upcomingGame.opponentTeamName}.`,
      completedResult
        ? 'This preview now reflects the saved native quick-simulation result for the current week.'
        : 'Current preview is based on the resolved selected-team game, saved roster, and live weekly state.',
    ],
    keyPlayerSpotlight: spotlightPlayer
      ? [
        `${spotlightPlayer.name} leads the opponent spotlight at ${spotlightPlayer.overallRating} OVR.`,
        `Detailed scouting detail will expand as discovery and assignment systems mature.`,
      ]
      : ['Opponent player spotlight is not available for this matchup yet.'],
    tacticalNotes: [
      `Opponent team strength is currently estimated at ${upcomingGame.opponentRosterStrength ?? 'an unavailable'} overall level.`,
      `Tactical notes are built from the resolved scheduled game, saved roster context, and current weekly state.`,
    ],
    stakes: [
      `This game is part of Week ${upcomingGame.week} in the ${upcomingGame.leagueLevel} league flow.`,
      completedResult
        ? 'The current week result is saved and available for recap, standings, and weekly advancement.'
        : 'Complete the scheduled game to unlock recap, league results, and week advancement.',
    ],
    history: [
      `Previous meeting and rivalry history are not tracked yet for ${selectedTeam.name} and ${upcomingGame.opponentTeamName}.`,
      'Historical matchup detail is still an alpha placeholder.',
    ],
  };
}
