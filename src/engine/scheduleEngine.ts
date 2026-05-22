import type { CareerSave, UpcomingGameContext } from '../models/CareerSave';
import type { SimpleScheduledGameResult } from '../models/Game';
import type { LeagueStandingRow } from '../models/League';
import type { ScheduledGame, ScheduledGamePreview } from '../models/Schedule';
import type { Team } from '../models/Team';
import { getSelectedTeamFromCareerSave } from '../state/careerStore';
import { stableInt } from '../utils/random';
import { buildPrimaryLeagueTable, buildSecondaryLeagueTable } from './standingsEngine';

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
    leagueLevel: 'primary',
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
  const selectedUpcomingGame = careerSave.state.weeklyContext?.upcomingGame;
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
    previewNote: `Week ${week}: Your team is scheduled to face ${opponent.name}. Full match simulation will be connected later.`,
  };
}

export function getCurrentSelectedTeamGameForWeek(
  careerSave: CareerSave,
  week = careerSave.state.week,
): UpcomingGameContext | null {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) {
    return null;
  }

  const persistedUpcomingGame = careerSave.state.weeklyContext?.upcomingGame;
  const derivedUpcomingGame = getUpcomingOpponentForWeek(careerSave, week);
  const resolvedUpcomingGame = isUpcomingGameForSelectedTeam(careerSave, persistedUpcomingGame, week)
    && (!derivedUpcomingGame
      || (
        persistedUpcomingGame.opponentTeamId === derivedUpcomingGame.opponentTeamId
        && persistedUpcomingGame.isHomeGame === derivedUpcomingGame.isHomeGame
      ))
    ? persistedUpcomingGame
    : derivedUpcomingGame;
  const completedResult = getCompletedGameResultForWeek(careerSave, week);

  if (!resolvedUpcomingGame && !completedResult) {
    return null;
  }

  if (!resolvedUpcomingGame && completedResult) {
    const opponentTeamId = completedResult.homeTeamId === selectedTeam.id ? completedResult.awayTeamId : completedResult.homeTeamId;
    const opponentTeam = careerSave.state.teams.find((team) => team.id === opponentTeamId) || null;
    return {
      gameId: completedResult.gameId,
      season: completedResult.season,
      week: completedResult.week,
      leagueLevel: selectedTeam.leagueLevel,
      homeTeamId: completedResult.homeTeamId,
      awayTeamId: completedResult.awayTeamId,
      status: 'completed',
      played: true,
      homeScore: completedResult.homeScore,
      awayScore: completedResult.awayScore,
      resultSummary: completedResult.summaryText,
      opponentTeamId,
      opponentTeamName: opponentTeam?.name || 'Unknown Opponent',
      isHomeGame: completedResult.homeTeamId === selectedTeam.id,
      opponentLeagueLevel: opponentTeam?.leagueLevel || selectedTeam.leagueLevel,
      opponentProjectedStanding: getStandingForTeam(careerSave, opponentTeamId)?.rank ?? null,
      opponentRosterStrength: opponentTeam?.teamOverallRating ?? null,
      opponentPrestige: opponentTeam?.coach.prestige ?? null,
      previewNote: `Week ${week}: ${selectedTeam.name} completed its scheduled game.`,
    };
  }

  if (!completedResult) {
    return resolvedUpcomingGame;
  }

  const involvesSelectedTeam = completedResult.homeTeamId === selectedTeam.id || completedResult.awayTeamId === selectedTeam.id;
  if (!involvesSelectedTeam) {
    return resolvedUpcomingGame;
  }

  const completedOpponentTeamId = completedResult.homeTeamId === selectedTeam.id ? completedResult.awayTeamId : completedResult.homeTeamId;
  if (resolvedUpcomingGame.opponentTeamId !== completedOpponentTeamId) {
    const opponentTeam = careerSave.state.teams.find((team) => team.id === completedOpponentTeamId) || null;
    return {
      gameId: completedResult.gameId,
      season: completedResult.season,
      week: completedResult.week,
      leagueLevel: selectedTeam.leagueLevel,
      homeTeamId: completedResult.homeTeamId,
      awayTeamId: completedResult.awayTeamId,
      status: 'completed',
      played: true,
      homeScore: completedResult.homeScore,
      awayScore: completedResult.awayScore,
      resultSummary: completedResult.summaryText,
      opponentTeamId: completedOpponentTeamId,
      opponentTeamName: opponentTeam?.name || 'Unknown Opponent',
      isHomeGame: completedResult.homeTeamId === selectedTeam.id,
      opponentLeagueLevel: opponentTeam?.leagueLevel || selectedTeam.leagueLevel,
      opponentProjectedStanding: getStandingForTeam(careerSave, completedOpponentTeamId)?.rank ?? null,
      opponentRosterStrength: opponentTeam?.teamOverallRating ?? null,
      opponentPrestige: opponentTeam?.coach.prestige ?? null,
      previewNote: `Week ${week}: ${selectedTeam.name} completed its scheduled game.`,
    };
  }

  return {
    ...resolvedUpcomingGame,
    gameId: completedResult.gameId,
    status: 'completed',
    played: true,
    homeScore: completedResult.homeScore,
    awayScore: completedResult.awayScore,
    resultSummary: completedResult.summaryText,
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
  upcomingGame = careerSave.state.weeklyContext?.upcomingGame || getUpcomingOpponentForWeek(careerSave, careerSave.state.week),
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
        : 'Full matchup simulation details will be added later. Current preview is based on saved roster and weekly context only.',
    ],
    keyPlayerSpotlight: spotlightPlayer
      ? [
        `${spotlightPlayer.name} leads the placeholder opponent spotlight at ${spotlightPlayer.overallRating} OVR.`,
        `Detailed scouting and player-specific simulation context will be added later.`,
      ]
      : ['Opponent player spotlight will become available once deeper scouting and simulation data are connected later.'],
    tacticalNotes: [
      `Opponent team strength is currently estimated at ${upcomingGame.opponentRosterStrength ?? 'an unavailable'} overall level.`,
      `Tactical simulation notes will be expanded later. For now, this shell confirms the scheduled opponent and saved rotation context.`,
    ],
    stakes: [
      `This game is part of Week ${upcomingGame.week} in the ${upcomingGame.leagueLevel} league flow.`,
      completedResult
        ? 'The current week game result is saved, but standings updates remain disconnected in this pass.'
        : 'Standings impact and performance stakes will activate after real game results are connected later.',
    ],
    history: [
      `Previous meeting and rivalry history are not connected yet for ${selectedTeam.name} and ${upcomingGame.opponentTeamName}.`,
      'Historical matchup details will be added later.',
    ],
  };
}
