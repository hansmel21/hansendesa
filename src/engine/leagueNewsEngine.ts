import type { CareerSave } from '../models/CareerSave';
import type { SimpleScheduledGameResult } from '../models/Game';
import { getCpuResultsForWeek } from './cpuWeeklySimulationEngine';
import { buildPrimaryLeagueTable } from './standingsEngine';

function teamName(careerSave: CareerSave, teamId: string): string {
  return careerSave.state.teams.find((t) => t.id === teamId)?.name ?? 'Unknown';
}

function resultHeadline(careerSave: CareerSave, game: SimpleScheduledGameResult): string {
  const winnerName = teamName(careerSave, game.winnerTeamId);
  const loserName = teamName(careerSave, game.loserTeamId);
  const high = Math.max(game.homeScore, game.awayScore);
  const low = Math.min(game.homeScore, game.awayScore);
  const margin = high - low;

  if (margin >= 22) {
    return `${winnerName} crushed ${loserName} ${high}-${low} in a dominant display.`;
  }
  if (margin <= 3) {
    return `Thriller in Week ${game.week}: ${winnerName} edged ${loserName} ${high}-${low} at the buzzer.`;
  }
  return `${winnerName} beat ${loserName} ${high}-${low}.`;
}

function teamStreak(careerSave: CareerSave, teamId: string): number {
  // Returns current win streak (positive) or losing streak (negative)
  const games = careerSave.state.completedGames
    .filter((g) => g.season === careerSave.state.season && (g.homeTeamId === teamId || g.awayTeamId === teamId))
    .slice(-6);
  if (!games.length) return 0;
  const won = (g: SimpleScheduledGameResult) => g.winnerTeamId === teamId;
  let streak = 0;
  const isWin = won(games[games.length - 1]);
  for (let i = games.length - 1; i >= 0; i -= 1) {
    if (won(games[i]) === isWin) streak += 1;
    else break;
  }
  return isWin ? streak : -streak;
}

export function generateLeagueNews(careerSave: CareerSave): string[] {
  const week = careerSave.state.week;
  const news: string[] = [];

  // Results from the week that just completed (current week - 1, or current if we have them)
  const resultsWeek = week > 1 ? week - 1 : week;
  const cpuResults = getCpuResultsForWeek(careerSave, resultsWeek).filter(
    (g) => g.homeTeamId !== careerSave.selectedTeamId && g.awayTeamId !== careerSave.selectedTeamId,
  );

  // Notable results: biggest margin and closest game
  if (cpuResults.length) {
    const sorted = [...cpuResults].sort(
      (a, b) => Math.abs(b.homeScore - b.awayScore) - Math.abs(a.homeScore - a.awayScore),
    );
    news.push(resultHeadline(careerSave, sorted[0])); // biggest blowout
    if (sorted.length > 1) {
      const closest = sorted[sorted.length - 1];
      if (Math.abs(closest.homeScore - closest.awayScore) <= 5) {
        news.push(resultHeadline(careerSave, closest)); // closest game
      }
    }
  }

  // Standings — top 3 table snapshot
  const table = buildPrimaryLeagueTable(careerSave);
  if (table.length >= 3) {
    const top3 = table.slice(0, 3)
      .map((r, i) => `${i + 1}. ${r.teamName} (${r.wins}-${r.losses})`)
      .join(' · ');
    news.push(`Standings: ${top3}.`);
  }

  // Hot team — longest current win streak outside the selected team
  const otherTeams = careerSave.state.teams.filter(
    (t) => t.id !== careerSave.selectedTeamId && t.leagueLevel === 'primary',
  );
  let hotTeam: { name: string; streak: number } | null = null;
  otherTeams.forEach((t) => {
    const s = teamStreak(careerSave, t.id);
    if (s >= 3 && (!hotTeam || s > hotTeam.streak)) {
      hotTeam = { name: t.name, streak: s };
    }
  });
  if (hotTeam) {
    news.push(`${(hotTeam as { name: string; streak: number }).name} are on a ${(hotTeam as { name: string; streak: number }).streak}-game winning streak.`);
  }

  // Fallback if no news could be generated
  if (!news.length) {
    news.push('No league results available for the most recent week yet.');
  }

  return news.slice(0, 4);
}
