import type { CareerSave } from '../models/CareerSave';
import type { Player } from '../models/Player';
import { getSelectedTeamFromCareerSave } from '../state/careerStore';
import { getPlayerRoleFromRotation } from './playerProfileEngine';
import { getSelectedTeamPlayerSeasonStats } from './playerSeasonStatsEngine';
import { getPlayerFormLabel } from './playerTrendEngine';

export type DevelopmentEnvironmentLabel = 'Weak' | 'Average' | 'Good' | 'Excellent';
export type DevelopmentOutlookLabel =
  | 'High Growth Candidate'
  | 'Steady Growth'
  | 'Role Player Growth'
  | 'Limited Growth'
  | 'Near Peak'
  | 'Declining Soon';

export interface DevelopmentPreviewPlayer {
  playerId: string;
  playerName: string;
  age: number;
  position: Player['primaryPosition'];
  archetype: Player['primaryArchetype'];
  overallRating: number;
  potentialRating: number;
  workEthic: number;
  roleLabel: string;
  minutesPerGame: number;
  developmentScore: number;
  outlookLabel: DevelopmentOutlookLabel;
  note: string;
}

export interface DevelopmentPreviewViewModel {
  teamName: string;
  season: number;
  currentWeek: number;
  developmentEnvironment: DevelopmentEnvironmentLabel;
  overviewNote: string;
  players: DevelopmentPreviewPlayer[];
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function getPlayer(careerSave: CareerSave, playerId: string): Player | null {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  return selectedTeam?.roster.find((player) => player.id === playerId) || null;
}

export function getDevelopmentEnvironmentLabel(careerSave: CareerSave): DevelopmentEnvironmentLabel {
  const rating = careerSave.coach.ratings.development || 60;
  if (rating >= 82) return 'Excellent';
  if (rating >= 72) return 'Good';
  if (rating >= 62) return 'Average';
  return 'Weak';
}

export function calculateDevelopmentScore(careerSave: CareerSave, playerId: string): number {
  const player = getPlayer(careerSave, playerId);
  if (!player) {
    return 0;
  }
  const seasonLine = getSelectedTeamPlayerSeasonStats(careerSave).find((row) => row.playerId === playerId) || null;
  const coachDevelopment = careerSave.coach.ratings.development || 60;
  const ageCap = player.developmentAgeCap || 27;
  const ageRunway = Math.max(0, ageCap - player.age);
  const formLabel = getPlayerFormLabel(careerSave, playerId);
  const roleLabel = getPlayerRoleFromRotation(careerSave, playerId);
  const minutes = seasonLine?.averages.minutes || 0;

  let score = 0;
  score += Math.max(0, (player.potentialRating - player.overallRating) * 1.3);
  score += Math.max(0, ageRunway * 2.2);
  score += Math.max(0, (player.ratings.workEthic - 60) * 0.55);
  score += Math.max(0, (coachDevelopment - 60) * 0.4);
  score += Math.min(12, minutes * 0.35);

  if (formLabel === 'Hot') score += 7;
  if (formLabel === 'Solid') score += 3;
  if (formLabel === 'Cold') score -= 3;
  if (formLabel === 'Inconsistent') score -= 1;

  if (/Star Player|Starter/.test(roleLabel)) score += 4;
  if (/Bench|Sixth Man/.test(roleLabel)) score += 2;
  if (player.age >= ageCap) score -= 18;
  if (player.age >= ageCap + 2) score -= 28;
  if (player.age >= 32) score -= 18;

  return clampScore(score);
}

export function getDevelopmentLabel(score: number, playerContext: { age: number; ageCap: number; overallRating: number }): DevelopmentOutlookLabel {
  if (playerContext.age >= playerContext.ageCap + 2 || playerContext.age >= 33) {
    return 'Declining Soon';
  }
  if (playerContext.age >= playerContext.ageCap || score <= 24) {
    return 'Near Peak';
  }
  if (score >= 72) {
    return 'High Growth Candidate';
  }
  if (score >= 56) {
    return 'Steady Growth';
  }
  if (score >= 42) {
    return 'Role Player Growth';
  }
  return 'Limited Growth';
}

export function buildDevelopmentNotes(careerSave: CareerSave, playerId: string): string {
  const player = getPlayer(careerSave, playerId);
  const seasonLine = getSelectedTeamPlayerSeasonStats(careerSave).find((row) => row.playerId === playerId) || null;
  if (!player) {
    return 'No development note is available.';
  }

  if (player.potentialRating - player.overallRating >= 10 && (seasonLine?.averages.minutes || 0) >= 18) {
    return 'He has strong potential and enough playing time to grow quickly later.';
  }
  if ((seasonLine?.averages.minutes || 0) < 12) {
    return 'He may improve slowly unless he earns a bigger role.';
  }
  if (player.age >= player.developmentAgeCap) {
    return 'He is close to his development cap and may not grow much more.';
  }
  if (player.ratings.workEthic >= 80) {
    return 'His work ethic gives him a better chance to exceed expectations.';
  }
  return 'His current outlook is steady, but larger role changes would shape future growth most.';
}

export function getPlayerDevelopmentOutlook(careerSave: CareerSave, playerId: string): DevelopmentPreviewPlayer | null {
  const player = getPlayer(careerSave, playerId);
  if (!player) {
    return null;
  }
  const seasonLine = getSelectedTeamPlayerSeasonStats(careerSave).find((row) => row.playerId === playerId) || null;
  const score = calculateDevelopmentScore(careerSave, playerId);
  return {
    playerId: player.id,
    playerName: player.name,
    age: player.age,
    position: player.primaryPosition,
    archetype: player.primaryArchetype,
    overallRating: player.overallRating,
    potentialRating: player.potentialRating,
    workEthic: player.ratings.workEthic,
    roleLabel: getPlayerRoleFromRotation(careerSave, playerId),
    minutesPerGame: seasonLine?.averages.minutes || 0,
    developmentScore: score,
    outlookLabel: getDevelopmentLabel(score, {
      age: player.age,
      ageCap: player.developmentAgeCap || 27,
      overallRating: player.overallRating,
    }),
    note: buildDevelopmentNotes(careerSave, playerId),
  };
}

export function buildDevelopmentPreview(careerSave: CareerSave): DevelopmentPreviewViewModel | null {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) {
    return null;
  }
  const players = selectedTeam.roster
    .map((player) => getPlayerDevelopmentOutlook(careerSave, player.id))
    .filter((player): player is DevelopmentPreviewPlayer => Boolean(player))
    .sort((left, right) => right.developmentScore - left.developmentScore || right.potentialRating - left.potentialRating);

  return {
    teamName: selectedTeam.name,
    season: careerSave.state.season,
    currentWeek: careerSave.state.week,
    developmentEnvironment: getDevelopmentEnvironmentLabel(careerSave),
    overviewNote:
      players[0]?.outlookLabel === 'High Growth Candidate'
        ? 'Your roster has at least one strong growth candidate if his role and minutes stay healthy.'
        : 'This preview is descriptive only. No player ratings or progression are being applied yet.',
    players,
  };
}
