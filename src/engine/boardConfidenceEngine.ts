import type { CareerSave } from '../models/CareerSave';
import { getSelectedTeamRecord, getSelectedTeamStanding } from './standingsEngine';

export interface BoardConfidenceReport {
  level: 'secure' | 'comfortable' | 'pressure' | 'hotSeat';
  label: string;
  score: number; // 0–100
  messages: string[];
}

export function generateBoardConfidenceReport(careerSave: CareerSave): BoardConfidenceReport {
  const record = getSelectedTeamRecord(careerSave);
  const standing = getSelectedTeamStanding(careerSave);
  const jobSecurity = careerSave.acceptedContract.jobSecurity;
  const boardExpectations = careerSave.acceptedContract.boardExpectations || [];
  const totalGames = record.wins + record.losses;
  const winPct = totalGames > 0 ? record.wins / totalGames : 0;

  // Recent form — last 5 selected-team games this season
  const recentGames = careerSave.state.completedGames
    .filter((g) =>
      g.season === careerSave.state.season
      && (g.homeTeamId === careerSave.selectedTeamId || g.awayTeamId === careerSave.selectedTeamId),
    )
    .slice(-5);
  const recentWins = recentGames.filter((g) => g.winnerTeamId === careerSave.selectedTeamId).length;
  const recentLosses = recentGames.length - recentWins;

  // Base score from win pct
  let score = 50;
  if (winPct > 0.65) score += 22;
  else if (winPct > 0.55) score += 12;
  else if (winPct > 0.45) score += 4;
  else if (winPct < 0.35) score -= 18;
  else if (winPct < 0.45) score -= 8;

  // Job security baseline
  if (jobSecurity === 'stable') score += 8;
  else if (jobSecurity === 'fragile') score -= 8;

  // Recent form swing
  if (recentGames.length >= 3) {
    if (recentWins >= 4) score += 16;
    else if (recentWins >= 3) score += 8;
    else if (recentLosses >= 4) score -= 20;
    else if (recentLosses >= 3) score -= 12;
  }

  // Standing rank
  if (standing) {
    if (standing.rank <= 2) score += 14;
    else if (standing.rank <= 5) score += 6;
    else if (standing.rank >= 14) score -= 14;
    else if (standing.rank >= 10) score -= 6;
  }

  score = Math.max(0, Math.min(100, score));

  // Bucket into level
  let level: BoardConfidenceReport['level'];
  let label: string;
  if (score >= 73) { level = 'secure'; label = 'Secure'; }
  else if (score >= 52) { level = 'comfortable'; label = 'Comfortable'; }
  else if (score >= 34) { level = 'pressure'; label = 'Under Pressure'; }
  else { level = 'hotSeat'; label = 'Hot Seat'; }

  // Build messages
  const messages: string[] = [];
  const recordLabel = totalGames > 0 ? `${record.wins}-${record.losses}` : 'No games yet';
  messages.push(`Board confidence: ${label}. Season record: ${recordLabel}.`);

  if (standing) {
    messages.push(`League position: #${standing.rank} · ${record.wins}W-${record.losses}L.`);
  }

  if (recentGames.length >= 3) {
    if (recentLosses >= 3) {
      messages.push(`${recentLosses} losses in the last ${recentGames.length} games have raised concerns in the boardroom.`);
    } else if (recentWins >= 3) {
      messages.push(`${recentWins} wins in the last ${recentGames.length} matches. The board is pleased with the recent run.`);
    } else {
      messages.push(`Mixed recent form (${recentWins}W-${recentLosses}L). The board is watching closely.`);
    }
  }

  if (boardExpectations.length) {
    messages.push(`Expectations: ${boardExpectations.slice(0, 2).join(' · ')}.`);
  }

  if (level === 'hotSeat') {
    messages.push('The board is losing patience. Results must improve immediately or your position is at risk.');
  } else if (level === 'pressure') {
    messages.push('A strong run of results would ease the pressure considerably.');
  } else if (level === 'secure') {
    messages.push(`${careerSave.acceptedContract.jobSecurityLabel || 'Secure'} position. The board is backing you fully.`);
  }

  return { level, label, score, messages };
}
