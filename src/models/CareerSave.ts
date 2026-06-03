import type { CoachContractOffer, ContractOffer } from './Contract';
import type { Coach } from './Coach';
import type { SimpleScheduledGameResult } from './Game';
import type { LeagueSnapshot } from './League';
import type { Player } from './Player';
import type { RecruitingAgent, RecruitingStateSnapshot, ScoutingMission } from './Recruiting';
import type { DefensiveSchemeId, LeagueLevel, OffensiveSchemeId } from './Ratings';
import type { ProjectedGamePlan, ScheduledGame } from './Schedule';
import type { Team } from './Team';
import type { SeasonAwardsResult } from '../engine/seasonAwardsEngine';
import type { SeasonPhase } from '../engine/seasonEngine';
import type { RelegationResult } from '../engine/relegationEngine';
import type { TradeRecord } from '../engine/tradeEngine';
import type { PlayerExtensionOffer } from '../engine/financesEngine';
import type { PlayoffBracket } from './Playoff';

export type WeeklySummaryRotationStatus = 'missing' | 'warning' | 'ready';

export interface UpcomingGameContext extends ScheduledGame {
  opponentTeamId: string;
  opponentTeamName: string;
  isHomeGame: boolean;
  opponentLeagueLevel: LeagueLevel;
  opponentProjectedStanding?: number | null;
  opponentRosterStrength?: number | null;
  opponentPrestige?: number | null;
  previewNote: string;
}

export interface WeeklyContextSnapshot {
  currentWeek: number;
  generatedAt: string;
  upcomingGame: UpcomingGameContext | null;
  previewNotes: string[];
  rotationReadiness: WeeklySummaryRotationStatus;
  boardConfidencePlaceholder: string;
  selectedGamePlan?: ProjectedGamePlan | null;
}

export interface WeeklySummarySnapshot {
  id: string;
  season: number;
  week: number;
  createdAt: string;
  selectedTeamId: string;
  selectedTeamName: string;
  headline: string;
  summaryText: string;
  rotationStatus: WeeklySummaryRotationStatus;
  events: string[];
  notes: string[];
}

export interface CareerRuntimeState {
  season: number;
  week: number;
  controlledCoachId: string | null;
  controlledTeamId: string | null;
  players: Player[];
  teams: Team[];
  coaches: Coach[];
  freeAgents?: Player[];
  scoutingMissions: ScoutingMission[];
  recruitingAgents: RecruitingAgent[];
  contractOffers: ContractOffer[];
  leagueSnapshot?: LeagueSnapshot;
  weeklySummaries: WeeklySummarySnapshot[];
  completedGames: SimpleScheduledGameResult[];
  weeklyContext?: WeeklyContextSnapshot | null;
  preferredOffensiveScheme?: OffensiveSchemeId | null;
  preferredDefensiveScheme?: DefensiveSchemeId | null;
  acceptedCoachContract?: CoachContractOffer | null;
  recruitingState?: RecruitingStateSnapshot;
  scoutingState?: {
    notes: string;
  };
  jobState?: {
    boardExpectations: string[];
    jobSecurity: string;
  };
  seasonPhase?: SeasonPhase;
  seasonAwards?: SeasonAwardsResult | null;
  playoffBracket?: PlayoffBracket | null;
  relegationResult?: RelegationResult | null;
  tradeHistory?: TradeRecord[];
  extensionOffers?: PlayerExtensionOffer[];
}

export interface CareerSaveMetadata {
  slotId: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  currentSeason: number;
  currentWeek: number;
  controlledCoachId: string | null;
  controlledTeamId: string | null;
}

export interface CareerSave {
  id: string;
  saveType: 'career';
  version: number;
  createdAt: string;
  updatedAt: string;
  coach: Coach;
  selectedTeamId: string;
  acceptedContract: CoachContractOffer;
  preferredOffensiveScheme: OffensiveSchemeId | null;
  preferredDefensiveScheme: DefensiveSchemeId | null;
  metadata: CareerSaveMetadata;
  state: CareerRuntimeState;
}

export interface CareerDraftSave {
  id: string;
  saveType: 'careerDraft';
  version: number;
  createdAt: string;
  updatedAt: string;
  coach: Coach;
  preferredOffensiveScheme: OffensiveSchemeId | null;
  preferredDefensiveScheme: DefensiveSchemeId | null;
  contractOffers?: CoachContractOffer[];
  acceptedContractOfferId?: string | null;
}

export type CareerDraft = CareerDraftSave;
