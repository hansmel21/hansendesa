import type { CareerDraft, CareerRuntimeState, CareerSave, WeeklyContextSnapshot, WeeklySummarySnapshot } from '../models/CareerSave';
import type { SimpleScheduledGameResult } from '../models/Game';
import type { ProjectedGamePlan } from '../models/Schedule';
import type { CoachContractOffer, ContractOffer } from '../models/Contract';
import type { LeagueSnapshot, LeagueStandingRow } from '../models/League';
import type { Coach } from '../models/Coach';
import type { CoachRatings, DefensiveSchemeId, OffensiveSchemeId } from '../models/Ratings';
import type { RecruitingAgent, RecruitingStateSnapshot, ScoutingMission } from '../models/Recruiting';
import type { TeamRotation } from '../models/Rotation';
import type { Team } from '../models/Team';
import { stableInt } from '../utils/random';

export interface CareerStoreState extends CareerRuntimeState {}

export interface CareerSelection {
  controlledCoachId: string | null;
  controlledTeamId: string | null;
}

export interface NewCoachProfileInput {
  firstName: string;
  lastName: string;
  age: number;
  nationality: string;
}

export function createInitialCareerSelection(): CareerSelection {
  return {
    controlledCoachId: null,
    controlledTeamId: null,
  };
}

export function createInitialCareerState(input?: Partial<CareerStoreState>): CareerStoreState {
  return {
    season: input?.season ?? 2024,
    week: input?.week ?? 1,
    controlledCoachId: input?.controlledCoachId ?? null,
    controlledTeamId: input?.controlledTeamId ?? null,
    players: input?.players ?? [],
    teams: input?.teams ?? [],
    coaches: input?.coaches ?? [],
    freeAgents: input?.freeAgents ?? [],
    scoutingMissions: input?.scoutingMissions ?? [],
    recruitingAgents: input?.recruitingAgents ?? [],
    contractOffers: input?.contractOffers ?? [],
    leagueSnapshot: input?.leagueSnapshot,
    weeklySummaries: input?.weeklySummaries ?? [],
    completedGames: input?.completedGames ?? [],
    weeklyContext: input?.weeklyContext ?? null,
    preferredOffensiveScheme: input?.preferredOffensiveScheme ?? null,
    preferredDefensiveScheme: input?.preferredDefensiveScheme ?? null,
    acceptedCoachContract: input?.acceptedCoachContract ?? null,
    recruitingState: input?.recruitingState ?? {
      recruitPool: [],
      discoveredRecruitIds: [],
      watchlistIds: [],
      boardPriorities: {},
      boardUpdates: [],
      activeRecruiting: {},
      offerQueue: {},
      offers: {},
      generatedSeason: null,
      generatedWeek: null,
      notes: 'Recruiting hub will be added next.',
    },
    scoutingState: input?.scoutingState ?? { notes: 'Scouting hub will be added next.' },
    jobState: input?.jobState ?? { boardExpectations: [], jobSecurity: 'Not assigned' },
  };
}

export function withControlledSelection(state: CareerStoreState, selection: CareerSelection): CareerStoreState {
  return {
    ...state,
    controlledCoachId: selection.controlledCoachId,
    controlledTeamId: selection.controlledTeamId,
  };
}

export function withTeams(state: CareerStoreState, teams: Team[]): CareerStoreState {
  return { ...state, teams };
}

export function withCoaches(state: CareerStoreState, coaches: Coach[]): CareerStoreState {
  return { ...state, coaches };
}

export function withLeagueSnapshot(state: CareerStoreState, leagueSnapshot: LeagueSnapshot): CareerStoreState {
  return { ...state, leagueSnapshot };
}

export function withWeeklySummary(state: CareerStoreState, summary: WeeklySummarySnapshot): CareerStoreState {
  return { ...state, weeklySummaries: [...state.weeklySummaries, summary] };
}

export function withScoutingMissions(state: CareerStoreState, scoutingMissions: ScoutingMission[]): CareerStoreState {
  return { ...state, scoutingMissions };
}

export function withRecruitingAgents(state: CareerStoreState, recruitingAgents: RecruitingAgent[]): CareerStoreState {
  return { ...state, recruitingAgents };
}

export function withContractOffers(state: CareerStoreState, contractOffers: ContractOffer[]): CareerStoreState {
  return { ...state, contractOffers };
}

export function getSelectedTeamFromCareerSave(careerSave: CareerSave): Team | null {
  const selectedTeamId = careerSave.selectedTeamId || careerSave.metadata.controlledTeamId || careerSave.state.controlledTeamId;
  if (!selectedTeamId) {
    return null;
  }
  return careerSave.state.teams.find((team) => team.id === selectedTeamId) || null;
}

export function getSelectedTeamStandingFromCareerSave(careerSave: CareerSave): LeagueStandingRow | null {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam || !careerSave.state.leagueSnapshot) {
    return null;
  }
  return Object.values(careerSave.state.leagueSnapshot.standings)
    .flat()
    .find((row) => row.teamId === selectedTeam.id) || null;
}

export function updateCareerSaveTeam(careerSave: CareerSave, nextTeam: Team): CareerSave {
  const timestamp = new Date().toISOString();
  const teams = careerSave.state.teams.map((team) => (team.id === nextTeam.id ? nextTeam : team));
  return {
    ...careerSave,
    updatedAt: timestamp,
    metadata: {
      ...careerSave.metadata,
      updatedAt: timestamp,
      currentSeason: careerSave.state.season,
      currentWeek: careerSave.state.week,
      controlledTeamId: nextTeam.id,
    },
    state: {
      ...careerSave.state,
      controlledTeamId: nextTeam.id,
      teams,
      players: teams.flatMap((team) => team.roster),
    },
  };
}

export function updateSelectedTeamRotation(careerSave: CareerSave, rotation: TeamRotation): CareerSave {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam || selectedTeam.id !== rotation.teamId) {
    return careerSave;
  }
  return updateCareerSaveTeam(careerSave, {
    ...selectedTeam,
    rotation,
  });
}

export function advanceCareerSaveWeek(
  careerSave: CareerSave,
  nextWeek: number,
  weeklySummary: WeeklySummarySnapshot,
): CareerSave {
  const timestamp = new Date().toISOString();
  return {
    ...careerSave,
    updatedAt: timestamp,
    metadata: {
      ...careerSave.metadata,
      updatedAt: timestamp,
      currentSeason: careerSave.state.season,
      currentWeek: nextWeek,
      controlledTeamId: careerSave.selectedTeamId || careerSave.metadata.controlledTeamId,
    },
    state: {
      ...careerSave.state,
      week: nextWeek,
      weeklySummaries: [...careerSave.state.weeklySummaries, weeklySummary],
    },
  };
}

export function updateCareerSaveWeeklyContext(
  careerSave: CareerSave,
  weeklyContext: WeeklyContextSnapshot | null,
): CareerSave {
  const timestamp = new Date().toISOString();
  return {
    ...careerSave,
    updatedAt: timestamp,
    metadata: {
      ...careerSave.metadata,
      updatedAt: timestamp,
      currentSeason: careerSave.state.season,
      currentWeek: careerSave.state.week,
    },
    state: {
      ...careerSave.state,
      weeklyContext,
    },
  };
}

export function updateCareerSaveSelectedGamePlan(
  careerSave: CareerSave,
  selectedGamePlan: ProjectedGamePlan,
): CareerSave {
  const currentWeeklyContext = careerSave.state.weeklyContext;
  if (!currentWeeklyContext) {
    return careerSave;
  }
  return updateCareerSaveWeeklyContext(careerSave, {
    ...currentWeeklyContext,
    selectedGamePlan,
    generatedAt: new Date().toISOString(),
  });
}

export function updateCareerSaveRecruitingState(
  careerSave: CareerSave,
  recruitingState: RecruitingStateSnapshot,
): CareerSave {
  const timestamp = new Date().toISOString();
  return {
    ...careerSave,
    updatedAt: timestamp,
    metadata: {
      ...careerSave.metadata,
      updatedAt: timestamp,
      currentSeason: careerSave.state.season,
      currentWeek: careerSave.state.week,
    },
    state: {
      ...careerSave.state,
      recruitingState,
    },
  };
}

export function updateCareerSaveRecruitingAgents(
  careerSave: CareerSave,
  recruitingAgents: RecruitingAgent[],
): CareerSave {
  const timestamp = new Date().toISOString();
  return {
    ...careerSave,
    updatedAt: timestamp,
    metadata: {
      ...careerSave.metadata,
      updatedAt: timestamp,
      currentSeason: careerSave.state.season,
      currentWeek: careerSave.state.week,
    },
    state: {
      ...careerSave.state,
      recruitingAgents,
    },
  };
}

export function updateCareerSaveScoutingMissions(
  careerSave: CareerSave,
  scoutingMissions: ScoutingMission[],
): CareerSave {
  const timestamp = new Date().toISOString();
  return {
    ...careerSave,
    updatedAt: timestamp,
    metadata: {
      ...careerSave.metadata,
      updatedAt: timestamp,
      currentSeason: careerSave.state.season,
      currentWeek: careerSave.state.week,
    },
    state: {
      ...careerSave.state,
      scoutingMissions,
    },
  };
}

export function toggleRecruitWatchlist(careerSave: CareerSave, recruitId: string): CareerSave {
  const currentState = careerSave.state.recruitingState ?? {
    recruitPool: [],
    discoveredRecruitIds: [],
    watchlistIds: [],
    boardPriorities: {},
    boardUpdates: [],
    activeRecruiting: {},
    offerQueue: {},
    offers: {},
    generatedSeason: null,
    generatedWeek: null,
    notes: 'Recruiting hub will be added next.',
  };
  const isWatchlisted = currentState.watchlistIds.includes(recruitId);
  const watchlistIds = isWatchlisted
    ? currentState.watchlistIds.filter((id) => id !== recruitId)
    : [...currentState.watchlistIds, recruitId];
  return updateCareerSaveRecruitingState(careerSave, {
    ...currentState,
    watchlistIds,
  });
}

function upsertCompletedGame(
  completedGames: SimpleScheduledGameResult[],
  completedGame: SimpleScheduledGameResult,
): SimpleScheduledGameResult[] {
  const remainingGames = completedGames.filter((game) => game.gameId !== completedGame.gameId);
  return [...remainingGames, completedGame];
}

export function updateCareerSaveCompletedGames(
  careerSave: CareerSave,
  completedGames: SimpleScheduledGameResult[],
): CareerSave {
  const timestamp = new Date().toISOString();
  const nextCompletedGames = completedGames.reduce(
    (games, completedGame) => upsertCompletedGame(games, completedGame),
    careerSave.state.completedGames || [],
  );

  return {
    ...careerSave,
    updatedAt: timestamp,
    metadata: {
      ...careerSave.metadata,
      updatedAt: timestamp,
      currentSeason: careerSave.state.season,
      currentWeek: careerSave.state.week,
    },
    state: {
      ...careerSave.state,
      completedGames: nextCompletedGames,
    },
  };
}

export function updateCareerSaveAfterGameSimulation(
  careerSave: CareerSave,
  completedGame: SimpleScheduledGameResult,
  weeklyContext: WeeklyContextSnapshot | null,
): CareerSave {
  const timestamp = new Date().toISOString();
  return {
    ...careerSave,
    updatedAt: timestamp,
    metadata: {
      ...careerSave.metadata,
      updatedAt: timestamp,
      currentSeason: careerSave.state.season,
      currentWeek: careerSave.state.week,
    },
    state: {
      ...careerSave.state,
      completedGames: upsertCompletedGame(careerSave.state.completedGames || [], completedGame),
      weeklyContext,
    },
  };
}

function createBeginnerCoachRatings(seed: string): CoachRatings {
  return {
    offense: stableInt(`${seed}:offense`, 58, 68),
    defense: stableInt(`${seed}:defense`, 58, 68),
    development: stableInt(`${seed}:development`, 60, 70),
    recruiting: stableInt(`${seed}:recruiting`, 56, 66),
    discipline: stableInt(`${seed}:discipline`, 58, 68),
    rotationManagement: stableInt(`${seed}:rotation`, 58, 68),
    motivation: stableInt(`${seed}:motivation`, 60, 70),
  };
}

export function createCoachFromProfile(input: NewCoachProfileInput): Coach {
  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();
  const nationality = input.nationality.trim();
  const seed = `${firstName}:${lastName}:${input.age}:${nationality}`.toLowerCase();
  return {
    id: `coach_user_${seed.replace(/[^a-z0-9]+/g, '_')}`,
    name: `${firstName} ${lastName}`,
    firstName,
    lastName,
    nationality,
    age: input.age,
    years: 0,
    prestige: 1,
    salary: 0,
    isUserCreated: true,
    ratings: createBeginnerCoachRatings(seed),
  };
}

export function createCareerDraftFromCoach(coach: Coach): CareerDraft {
  const timestamp = new Date().toISOString();
  return {
    id: `draft_${coach.id}`,
    saveType: 'careerDraft',
    version: 1,
    createdAt: timestamp,
    updatedAt: timestamp,
    coach,
    preferredOffensiveScheme: null,
    preferredDefensiveScheme: null,
  };
}

export function withCoachPreferences(
  draft: CareerDraft,
  preferredOffensiveScheme: OffensiveSchemeId,
  preferredDefensiveScheme: DefensiveSchemeId,
): CareerDraft {
  return {
    ...draft,
    preferredOffensiveScheme,
    preferredDefensiveScheme,
    version: draft.version || 1,
    updatedAt: new Date().toISOString(),
  };
}

export function withCoachContractOffers(
  draft: CareerDraft,
  contractOffers: CoachContractOffer[],
): CareerDraft {
  return {
    ...draft,
    contractOffers,
    acceptedContractOfferId: null,
    updatedAt: new Date().toISOString(),
  };
}

export function acceptCoachContractOffer(
  draft: CareerDraft,
  offerId: string,
): CareerDraft {
  return {
    ...draft,
    acceptedContractOfferId: offerId,
    contractOffers: (draft.contractOffers || []).map((offer) => ({
      ...offer,
      status: offer.id === offerId ? 'accepted' : offer.status === 'pending' ? 'declined' : offer.status,
    })),
    updatedAt: new Date().toISOString(),
  };
}
