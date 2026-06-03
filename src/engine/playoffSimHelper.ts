import type { CareerSave } from '../models/CareerSave';

function teamStrength(careerSave: CareerSave, teamId: string): number {
  const players = careerSave.state.players.filter((p) => p.teamId === teamId);
  if (!players.length) return 70;
  return players.reduce((s, p) => s + (p.ratings?.overall ?? 70), 0) / players.length;
}

export function simulateTeamVsTeam(
  careerSave: CareerSave,
  homeTeamId: string,
  awayTeamId: string,
): { homeScore: number; awayScore: number } {
  const homeStr = teamStrength(careerSave, homeTeamId) + 2; // small home boost
  const awayStr = teamStrength(careerSave, awayTeamId);
  const total = homeStr + awayStr;
  const homeWinProb = Math.min(0.78, Math.max(0.28, homeStr / total));
  const homeWins = Math.random() < homeWinProb;
  const winScore = 68 + Math.floor(Math.random() * 28); // 68–95
  const loseScore = Math.max(55, winScore - 2 - Math.floor(Math.random() * 22));
  return {
    homeScore: homeWins ? winScore : loseScore,
    awayScore: homeWins ? loseScore : winScore,
  };
}
