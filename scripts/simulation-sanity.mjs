import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, '.tmp', 'sim-sanity-build');
const gameCount = Number.parseInt(process.argv[2] || '100', 10);

function runTsc() {
  if (existsSync(outDir)) {
    rmSync(outDir, { recursive: true, force: true });
  }
  mkdirSync(outDir, { recursive: true });
  const tsconfigPath = path.join(outDir, 'tsconfig.json');
  writeFileSync(tsconfigPath, JSON.stringify({
    compilerOptions: {
      target: 'ES2022',
      module: 'commonjs',
      moduleResolution: 'node',
      rootDir,
      outDir,
      esModuleInterop: true,
      skipLibCheck: true,
      strict: false,
      noEmitOnError: true,
    },
    include: [
      path.join(rootDir, 'src', '**', '*.ts').replaceAll('\\', '/'),
    ],
  }, null, 2));

  execFileSync(process.execPath, [
    path.join(rootDir, 'node_modules', 'typescript', 'bin', 'tsc'),
    '--project',
    tsconfigPath,
  ], {
    cwd: rootDir,
    stdio: 'inherit',
  });
}

function average(values) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

function round(value, digits = 1) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function getTeamStats(result, teamId) {
  const stats = result.teamStats[teamId];
  if (!stats) {
    throw new Error(`Missing team stats for ${teamId}`);
  }
  return stats;
}

function getTopUsageShare(result, teamId) {
  const teamStats = getTeamStats(result, teamId);
  const teamPlayerStats = result.playerStats.filter((player) => player.teamId === teamId);
  const topAttempts = Math.max(...teamPlayerStats.map((player) => player.fga), 0);
  return teamStats.fga ? topAttempts / teamStats.fga : 0;
}

function buildCareerSave(modules) {
  const {
    careerEngine,
    careerStore,
    contractEngine,
  } = modules;

  const coach = careerStore.createCoachFromProfile({
    firstName: 'Sanity',
    lastName: 'Coach',
    age: 38,
    nationality: 'Spain',
  });
  const draft = careerStore.withCoachPreferences(
    careerStore.createCareerDraftFromCoach(coach),
    'balancedOffense',
    'balancedDefense',
  );
  const offer = contractEngine.generateCoachContractOffers(draft)[0];
  if (!offer) {
    throw new Error('Could not generate a coach contract offer for sanity simulation.');
  }
  return careerEngine.createCareerSaveFromAcceptedContract(draft, offer, 'slot_sanity');
}

function main() {
  runTsc();

  const require = createRequire(import.meta.url);
  const compiledRoot = path.join(outDir, 'src');
  const modules = {
    careerEngine: require(path.join(compiledRoot, 'engine', 'careerEngine.js')),
    careerStore: require(path.join(compiledRoot, 'state', 'careerStore.js')),
    contractEngine: require(path.join(compiledRoot, 'engine', 'contractEngine.js')),
    cpuWeeklySimulationEngine: require(path.join(compiledRoot, 'engine', 'cpuWeeklySimulationEngine.js')),
    scheduleEngine: require(path.join(compiledRoot, 'engine', 'scheduleEngine.js')),
    playerSeasonStatsEngine: require(path.join(compiledRoot, 'engine', 'playerSeasonStatsEngine.js')),
    possessionSimulationEngine: require(path.join(compiledRoot, 'engine', 'possessionSimulationEngine.js')),
  };

  const careerSave = buildCareerSave(modules);
  const selectedTeam = modules.careerStore.getSelectedTeamFromCareerSave(careerSave);
  const resolution = modules.scheduleEngine.resolveCurrentSelectedTeamGameForWeek(careerSave, careerSave.state.week);
  if (!selectedTeam || !resolution.game) {
    throw new Error('Could not resolve selected team or scheduled game for sanity simulation.');
  }

  const homeTeam = careerSave.state.teams.find((team) => team.id === resolution.game.homeTeamId);
  const awayTeam = careerSave.state.teams.find((team) => team.id === resolution.game.awayTeamId);
  if (!homeTeam || !awayTeam) {
    throw new Error('Could not resolve home or away team for sanity simulation.');
  }

  const baseSeed = `${careerSave.id}:${careerSave.state.season}:${careerSave.state.week}:${resolution.game.gameId}:sanity`;
  const firstA = modules.possessionSimulationEngine.simulatePossessionGame({
    homeTeam,
    awayTeam,
    selectedTeamId: selectedTeam.id,
    seed: `${baseSeed}:determinism`,
  });
  const firstB = modules.possessionSimulationEngine.simulatePossessionGame({
    homeTeam,
    awayTeam,
    selectedTeamId: selectedTeam.id,
    seed: `${baseSeed}:determinism`,
  });
  const deterministic = JSON.stringify(firstA) === JSON.stringify(firstB);

  const samples = Array.from({ length: gameCount }, (_, index) => (
    modules.possessionSimulationEngine.simulatePossessionGame({
      homeTeam,
      awayTeam,
      selectedTeamId: selectedTeam.id,
      seed: `${baseSeed}:${index}`,
    })
  ));

  const teamSamples = samples.flatMap((result) => [
    getTeamStats(result, result.homeTeamId || homeTeam.id),
    getTeamStats(result, result.awayTeamId || awayTeam.id),
  ]);
  const margins = samples.map((result) => Math.abs(result.homeScore - result.awayScore));
  const topUsageShares = samples.flatMap((result) => [
    getTopUsageShare(result, homeTeam.id),
    getTopUsageShare(result, awayTeam.id),
  ]);
  const topScorerPoints = samples.flatMap((result) => [
    Math.max(...result.playerStats.filter((player) => player.teamId === homeTeam.id).map((player) => player.points), 0),
    Math.max(...result.playerStats.filter((player) => player.teamId === awayTeam.id).map((player) => player.points), 0),
  ]);
  const thirtyPointGames = topScorerPoints.filter((points) => points >= 30).length;
  const quietTopScorerGames = topScorerPoints.filter((points) => points <= 14).length;
  const possessions = samples.map((result) => Math.max(...result.playByPlay.map((event) => event.possessionNumber), 0));

  console.log('Simulation sanity report');
  console.log(`Matchup: ${homeTeam.name} vs ${awayTeam.name}`);
  console.log(`Games: ${gameCount}`);
  console.log(`Deterministic same-seed result: ${deterministic ? 'yes' : 'no'}`);
  console.log('');
  console.log(`Avg points/team: ${round(average(teamSamples.map((team) => team.points)))}`);
  console.log(`Avg possessions/game: ${round(average(possessions))}`);
  console.log(`Avg margin: ${round(average(margins))}`);
  console.log(`Avg FGA/team: ${round(average(teamSamples.map((team) => team.fga)))}`);
  console.log(`Avg 3PA/team: ${round(average(teamSamples.map((team) => team.threePa)))}`);
  console.log(`Avg FTA/team: ${round(average(teamSamples.map((team) => team.fta)))}`);
  console.log(`Avg REB/team: ${round(average(teamSamples.map((team) => team.rebounds)))}`);
  console.log(`Avg AST/team: ${round(average(teamSamples.map((team) => team.assists)))}`);
  console.log(`Avg TOV/team: ${round(average(teamSamples.map((team) => team.turnovers)))}`);
  console.log(`Avg FOUL/team: ${round(average(teamSamples.map((team) => team.fouls)))}`);
  console.log(`Avg top-player FGA share: ${round(average(topUsageShares) * 100)}%`);
  console.log(`Avg top-scorer points/team: ${round(average(topScorerPoints))}`);
  console.log(`30+ point top-scorer games: ${thirtyPointGames}/${topScorerPoints.length}`);
  console.log(`Quiet top-scorer games <=14: ${quietTopScorerGames}/${topScorerPoints.length}`);

  const cpuSimulation = modules.cpuWeeklySimulationEngine.simulatePrimaryLeagueCpuGamesForWeek(careerSave, careerSave.state.week);
  const cpuResults = cpuSimulation.cpuResults;
  const cpuOnlyTeamId = cpuResults.find((game) => game.homeTeamId !== selectedTeam.id && game.awayTeamId !== selectedTeam.id)?.homeTeamId || cpuResults[0]?.homeTeamId || null;
  const cpuTeamSummary = cpuOnlyTeamId
    ? modules.playerSeasonStatsEngine.getTeamSeasonStatsSummary(cpuSimulation.nextCareerSave, cpuOnlyTeamId)
    : null;
  const cpuTeamRowsWithStats = cpuTeamSummary?.players.filter((player) => player.gamesPlayed > 0).length || 0;
  const cpuResultsWithPlayerStats = cpuResults.filter((game) => game.playerStats.length > 0).length;
  const cpuStatLinesConsistent = cpuResults.every((game) => (
    Object.values(game.teamStats).every((teamStats) => {
      const players = game.playerStats.filter((player) => player.teamId === teamStats.teamId);
      return (
        players.reduce((sum, player) => sum + player.points, 0) === teamStats.points
        && players.reduce((sum, player) => sum + player.fgm, 0) === teamStats.fgm
        && players.reduce((sum, player) => sum + player.fga, 0) === teamStats.fga
        && players.reduce((sum, player) => sum + player.threePm, 0) === teamStats.threePm
        && players.reduce((sum, player) => sum + player.threePa, 0) === teamStats.threePa
        && players.reduce((sum, player) => sum + player.ftm, 0) === teamStats.ftm
        && players.reduce((sum, player) => sum + player.fta, 0) === teamStats.fta
      );
    })
  ));
  if (cpuResults.length && (!cpuTeamSummary || cpuTeamSummary.gamesWithBoxScores < 1 || cpuTeamRowsWithStats < 1)) {
    throw new Error('CPU team season stats summary did not pick up generated CPU box scores.');
  }

  console.log('');
  console.log(`CPU weekly games simulated: ${cpuResults.length}`);
  console.log(`CPU games with player box scores: ${cpuResultsWithPlayerStats}/${cpuResults.length}`);
  console.log(`CPU stat totals consistent: ${cpuStatLinesConsistent ? 'yes' : 'no'}`);
  console.log(`CPU team stat rows with games: ${cpuTeamRowsWithStats}`);
}

main();
