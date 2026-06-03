import type { CareerSave } from '../models/CareerSave';
import type { Player, SeasonPlayerStats } from '../models/Player';
import type { RecruitProspect } from '../models/Recruiting';
import { getSelectedTeamFromCareerSave, updateCareerSaveRecruitingState } from '../state/careerStore';
import { summarizeDetailedRatings } from './ratingsEngine';

export const ROSTER_LIMIT = 15;

const BLANK_SEASON_STATS: SeasonPlayerStats = {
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

export function convertRecruitToPlayer(
  recruit: RecruitProspect,
  teamId: string,
  teamName: string,
  season: number,
): Player {
  const ratings = recruit.trueProfile.ratings;
  const summary = summarizeDetailedRatings(ratings, { position: recruit.primaryPosition });

  return {
    id: `signed_${recruit.recruitId}_${season}`,
    name: `${recruit.firstName} ${recruit.lastName}`,
    age: recruit.age,
    country: recruit.nationality,
    primaryPosition: recruit.primaryPosition,
    secondaryPosition: recruit.secondaryPosition ?? undefined,
    primaryArchetype: recruit.primaryArchetype,
    secondaryArchetype: recruit.secondaryArchetype ?? undefined,
    developmentAgeCap: recruit.age <= 22 ? 26 : recruit.age <= 25 ? 28 : 30,
    ratings,
    teamId,
    leagueLevel: 'primary',
    role: 'bench',
    overallRating: summary.overallRating,
    offenseRating: summary.offenseRating,
    defenseRating: summary.defenseRating,
    athleticismRating: summary.athleticismRating,
    potentialRating: summary.potentialRating,
    shootingRating: summary.shootingRating,
    reboundingRating: summary.reboundingRating,
    mentalRating: summary.mentalRating,
    seasonStats: { ...BLANK_SEASON_STATS },
    careerHistory: [],
    recruitingState: {
      discoveredByAgentId: undefined,
      discoveredByAgentName: undefined,
      relationshipScore: 80,
      offerAttempts: 1,
      offerState: 'signed',
    },
  };
}

export interface SignPlayerResult {
  ok: boolean;
  message: string;
  nextCareerSave?: CareerSave;
}

export function signPlayer(careerSave: CareerSave, offerId: string): SignPlayerResult {
  const recruitingState = careerSave.state.recruitingState;
  if (!recruitingState) {
    return { ok: false, message: 'No active recruiting state.' };
  }

  const offer = recruitingState.offers?.[offerId];
  if (!offer) {
    return { ok: false, message: 'Offer not found.' };
  }
  if (offer.status !== 'Accepted') {
    return { ok: false, message: 'This recruit has not committed yet.' };
  }

  const recruit = recruitingState.recruitPool?.find((r) => r.recruitId === offer.recruitId);
  if (!recruit) {
    return { ok: false, message: 'Recruit data not found in pool.' };
  }

  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) {
    return { ok: false, message: 'No selected team found.' };
  }

  const currentRosterSize = selectedTeam.roster?.length ?? 0;
  if (currentRosterSize >= ROSTER_LIMIT) {
    return {
      ok: false,
      message: `Roster is at the ${ROSTER_LIMIT}-player limit. Release a player before signing a new one.`,
    };
  }

  const newPlayer = convertRecruitToPlayer(recruit, selectedTeam.id, selectedTeam.name, careerSave.state.season);

  // Update team roster in all teams list
  const nextTeams = careerSave.state.teams.map((team) => {
    if (team.id !== selectedTeam.id) return team;
    return {
      ...team,
      roster: [...(team.roster || []), newPlayer],
    };
  });

  // Mark offer as signed (use a custom note, keep Accepted status so it stays in history)
  const signedAt = new Date().toISOString();
  const nextOffers = {
    ...recruitingState.offers,
    [offerId]: {
      ...offer,
      status: 'Accepted' as const,
      updatedAt: signedAt,
      notes: [`Signed and added to roster in Week ${careerSave.state.week}.`, ...offer.notes].slice(0, 12),
    },
  };

  // Remove from committedOfferIds so it no longer shows as "pending signing"
  const nextCommittedIds = (recruitingState.committedOfferIds || []).filter((id) => id !== offerId);

  // Track signed player ids separately
  const nextSignedIds = [...(recruitingState.signedPlayerIds || []), newPlayer.id];

  const withRecruitingState = updateCareerSaveRecruitingState(
    { ...careerSave, state: { ...careerSave.state, teams: nextTeams, players: nextTeams.flatMap((t) => t.roster || []) } },
    {
      ...recruitingState,
      offers: nextOffers,
      committedOfferIds: nextCommittedIds,
      signedPlayerIds: nextSignedIds,
    },
  );

  return {
    ok: true,
    message: `${newPlayer.name} has been signed and added to the ${selectedTeam.name} roster.`,
    nextCareerSave: withRecruitingState,
  };
}

export function getRosterCount(careerSave: CareerSave): number {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  return selectedTeam?.roster?.length ?? 0;
}

export function getRosterSpotsRemaining(careerSave: CareerSave): number {
  return Math.max(0, ROSTER_LIMIT - getRosterCount(careerSave));
}
