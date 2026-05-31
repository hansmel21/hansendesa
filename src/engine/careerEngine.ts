import { INITIAL_COACH_SEEDS, DEFAULT_CPU_COACH_TEMPLATE } from '../data/initialCoaches';
import { INITIAL_TEAM_SEEDS, type TeamSeed } from '../data/initialTeams';
import { DEFENSIVE_SCHEME_IDS, OFFENSIVE_SCHEME_IDS } from '../data/schemes';
import { LEAGUE_DEFINITIONS } from '../data/leagueConfig';
import type { CoachContractOffer } from '../models/Contract';
import type { Coach } from '../models/Coach';
import type { CareerDraft, CareerRuntimeState, CareerSave } from '../models/CareerSave';
import type { LeagueSnapshot, LeagueStandingRow } from '../models/League';
import type { DefensiveSchemeId, OffensiveSchemeId } from '../models/Ratings';
import type { Team } from '../models/Team';
import { clampNumber } from '../utils/math';
import { stableInt } from '../utils/random';
import { generateRosterForTeamSeed } from './rosterGenerationEngine';
import { autoSetBestRotation } from './rotationEngine';
import { applyRatingsToTeam } from './teamRatingsEngine';
import { buildWeeklyContextSnapshot } from './weeklySimulationEngine';

function createPlaceholderSeasonStats() {
  return {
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
  };
}

function getTeamSeed(teamId: string): TeamSeed {
  const team = INITIAL_TEAM_SEEDS.find((entry) => entry.id === teamId);
  if (!team) {
    throw new Error(`Team seed not found for ${teamId}`);
  }
  return team;
}

function getCpuCoach(teamSeed: TeamSeed): Coach {
  const existingCoach = INITIAL_COACH_SEEDS.find((coach) => coach.teamId === teamSeed.id);
  if (existingCoach) {
    return existingCoach;
  }
  const baseName = teamSeed.name.split(' ')[0];
  return {
    id: `coach_${teamSeed.id}`,
    name: `${baseName} Staff`,
    firstName: baseName,
    lastName: 'Staff',
    nationality: 'Spain',
    age: DEFAULT_CPU_COACH_TEMPLATE.age,
    years: DEFAULT_CPU_COACH_TEMPLATE.years,
    prestige: DEFAULT_CPU_COACH_TEMPLATE.prestige,
    salary: DEFAULT_CPU_COACH_TEMPLATE.salary,
    ratings: {
      offense: clampNumber(DEFAULT_CPU_COACH_TEMPLATE.ratings.offense + stableInt(`${teamSeed.id}:coach:offense`, -4, 6), 50, 90),
      defense: clampNumber(DEFAULT_CPU_COACH_TEMPLATE.ratings.defense + stableInt(`${teamSeed.id}:coach:defense`, -4, 6), 50, 90),
      development: clampNumber(DEFAULT_CPU_COACH_TEMPLATE.ratings.development + stableInt(`${teamSeed.id}:coach:development`, -4, 6), 50, 90),
      recruiting: clampNumber(DEFAULT_CPU_COACH_TEMPLATE.ratings.recruiting + stableInt(`${teamSeed.id}:coach:recruiting`, -4, 6), 50, 90),
      discipline: clampNumber(DEFAULT_CPU_COACH_TEMPLATE.ratings.discipline + stableInt(`${teamSeed.id}:coach:discipline`, -4, 6), 50, 90),
      rotationManagement: clampNumber(DEFAULT_CPU_COACH_TEMPLATE.ratings.rotationManagement + stableInt(`${teamSeed.id}:coach:rotation`, -4, 6), 50, 90),
      motivation: clampNumber(DEFAULT_CPU_COACH_TEMPLATE.ratings.motivation + stableInt(`${teamSeed.id}:coach:motivation`, -4, 6), 50, 90),
    },
  };
}

function getDefaultOffensiveScheme(teamSeed: TeamSeed): OffensiveSchemeId {
  return OFFENSIVE_SCHEME_IDS[stableInt(`${teamSeed.id}:offensiveScheme`, 0, OFFENSIVE_SCHEME_IDS.length - 1)];
}

function getDefaultDefensiveScheme(teamSeed: TeamSeed): DefensiveSchemeId {
  return DEFENSIVE_SCHEME_IDS[stableInt(`${teamSeed.id}:defensiveScheme`, 0, DEFENSIVE_SCHEME_IDS.length - 1)];
}

function getPlaceholderRecord(teamSeed: TeamSeed): { wins: number; losses: number } {
  const rank = teamSeed.projectedStanding || 9;
  const wins = clampNumber(24 - rank, 7, 22);
  const losses = 34 - wins;
  return { wins, losses };
}

function createStandingRows(teams: TeamSeed[]): LeagueStandingRow[] {
  return [...teams]
    .sort((left, right) => (left.projectedStanding || 99) - (right.projectedStanding || 99))
    .map((teamSeed, index) => {
      const record = getPlaceholderRecord(teamSeed);
      const pointsFor = 2400 - index * 32;
      const pointsAgainst = 2350 - index * 18 + index * 12;
      return {
        teamId: teamSeed.id,
        wins: record.wins,
        losses: record.losses,
        pointsFor,
        pointsAgainst,
        pointDifferential: pointsFor - pointsAgainst,
        rank: index + 1,
      };
    });
}

function createLeagueSnapshot(season: number): LeagueSnapshot {
  const primaryTeams = INITIAL_TEAM_SEEDS.filter((team) => team.leagueLevel === 'primary');
  const secondaryTeams = INITIAL_TEAM_SEEDS.filter((team) => team.leagueLevel === 'secondary');
  return {
    season,
    leagues: LEAGUE_DEFINITIONS,
    standings: {
      'liga-endesa-primary': createStandingRows(primaryTeams),
      'liga-endesa-secondary': createStandingRows(secondaryTeams),
    },
  };
}

function buildLeagueTeams(
  draft: CareerDraft,
  selectedOffer: CoachContractOffer,
): { teams: Team[]; coaches: Coach[] } {
  const teams = INITIAL_TEAM_SEEDS.map((teamSeed) => {
    const isSelectedTeam = teamSeed.id === selectedOffer.teamId;
    const coach = isSelectedTeam
      ? {
          ...draft.coach,
          salary: selectedOffer.contractValue.baseSalary,
          years: 0,
        }
      : getCpuCoach(teamSeed);
    const offensiveScheme = isSelectedTeam
      ? (draft.preferredOffensiveScheme || getDefaultOffensiveScheme(teamSeed))
      : getDefaultOffensiveScheme(teamSeed);
    const defensiveScheme = isSelectedTeam
      ? (draft.preferredDefensiveScheme || getDefaultDefensiveScheme(teamSeed))
      : getDefaultDefensiveScheme(teamSeed);
    const roster = generateRosterForTeamSeed(teamSeed);
    const rotation = autoSetBestRotation(teamSeed.id, roster, {
      offensiveScheme,
      defensiveScheme,
    });
    const record = getPlaceholderRecord(teamSeed);
    return applyRatingsToTeam({
      id: teamSeed.id,
      name: teamSeed.name,
      leagueLevel: teamSeed.leagueLevel,
      primaryColor: teamSeed.primaryColor,
      secondaryColor: teamSeed.secondaryColor,
      roster,
      coach,
      offensiveScheme,
      defensiveScheme,
      rotation,
      wins: record.wins,
      losses: record.losses,
      pointsFor: 0,
      pointsAgainst: 0,
      seasonStats: createPlaceholderSeasonStats(),
    });
  });

  const coaches = teams.map((team) => team.coach);
  return { teams, coaches };
}

export function createCareerSaveFromAcceptedContract(
  draft: CareerDraft,
  acceptedOffer: CoachContractOffer,
  slotId: string,
): CareerSave {
  const selectedTeamSeed = getTeamSeed(acceptedOffer.teamId);
  const season = 2024;
  const week = 1;
  const leagueSnapshot = createLeagueSnapshot(season);
  const { teams, coaches } = buildLeagueTeams(draft, acceptedOffer);
  const players = teams.flatMap((team) => team.roster);
  const timestamp = new Date().toISOString();

  const runtimeState: CareerRuntimeState = {
    season,
    week,
    controlledCoachId: draft.coach.id,
    controlledTeamId: acceptedOffer.teamId,
    players,
    teams,
    coaches,
    freeAgents: [],
    scoutingMissions: [],
    recruitingAgents: [],
    contractOffers: [],
    leagueSnapshot,
    weeklySummaries: [],
    completedGames: [],
    preferredOffensiveScheme: draft.preferredOffensiveScheme,
    preferredDefensiveScheme: draft.preferredDefensiveScheme,
    acceptedCoachContract: acceptedOffer,
    recruitingState: {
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
      notes: 'Recruiting dashboard will be added next.',
    },
    scoutingState: { notes: 'Scouting dashboard will be added next.' },
    jobState: {
      boardExpectations: acceptedOffer.boardExpectations,
      jobSecurity: acceptedOffer.jobSecurityLabel,
    },
  };

  const careerSave: CareerSave = {
    id: `career_${slotId}_${acceptedOffer.teamId}`,
    saveType: 'career',
    version: 1,
    createdAt: timestamp,
    updatedAt: timestamp,
    coach: {
      ...draft.coach,
      salary: acceptedOffer.contractValue.baseSalary,
    },
    selectedTeamId: acceptedOffer.teamId,
    acceptedContract: acceptedOffer,
    preferredOffensiveScheme: draft.preferredOffensiveScheme,
    preferredDefensiveScheme: draft.preferredDefensiveScheme,
    metadata: {
      slotId,
      name: `${draft.coach.name} - ${selectedTeamSeed.name}`,
      createdAt: timestamp,
      updatedAt: timestamp,
      currentSeason: season,
      currentWeek: week,
      controlledCoachId: draft.coach.id,
      controlledTeamId: acceptedOffer.teamId,
    },
    state: runtimeState,
  };

  return {
    ...careerSave,
    state: {
      ...careerSave.state,
      weeklyContext: buildWeeklyContextSnapshot(careerSave, week),
    },
  };
}
