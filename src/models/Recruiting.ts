import type { Archetype, PlayerRatings, Position } from './Ratings';

export interface RecruitInterestBreakdown {
  playingTime: number;
  prestige: number;
  coach: number;
  winning: number;
  development: number;
  location: number;
  money: number;
  relationship: number;
  teamFit: number;
  proPath: number;
  schemeFit: number;
}

export interface RecruitInterestSnapshot {
  interestScore: number;
  closeChance: number;
  marketValue: number;
  factors: RecruitInterestBreakdown;
}

export interface AgentBadge {
  name: string;
  category: 'recruitment' | 'discovery' | 'efficiency' | 'risk';
}

export interface AgentStats {
  offense: number;
  defense: number;
  efficiency: number;
  potential: number;
  consistency: number;
  influence: number;
}

export interface RecruitingAgent {
  id: string;
  name: string;
  level?: number;
  stats: AgentStats;
  archetype: string;
  badges: AgentBadge[];
  cost: number;
  yearsContract: number;
  hiredSeason?: number;
  regionalKnowledge?: string[];
  discoveryAbility?: number;
}

export interface ScoutingMission {
  assignmentId?: string;
  agentId: string;
  leagueId: string;
  targetType?: string;
  regionLabel?: string;
  weekStarted: number;
  weeksElapsed: number;
  agentEfficiency: number;
  agentInfluence: number;
  visiblePlayerIds: string[];
  allPlayerIds: string[];
  status?: 'active' | 'completed';
  lastProgressWeek?: number | null;
}

export interface RecruitTrueProfile {
  ratings: PlayerRatings;
  overallRating: number;
  offenseRating: number;
  defenseRating: number;
  athleticismRating: number;
  potentialRating: number;
}

export interface RecruitRatingRange {
  min: number;
  max: number;
}

export interface RecruitLetterGrades {
  offense: string;
  defense: string;
  athleticism: string;
  potential: string;
}

export type ScoutingConfidenceLabel = 'Very Low' | 'Low' | 'Medium' | 'High' | 'Very High';
export type RecruitBoardPriority = 'High' | 'Medium' | 'Low';
export type RecruitReadinessLabel =
  | 'Ready to Pursue'
  | 'Scout More First'
  | 'Good Long-Term Target'
  | 'Low Interest Risk'
  | 'Poor Team Fit'
  | 'High Priority Target'
  | 'Development Project'
  | 'Backup Option';
export type RecruitingRiskLevel = 'Low' | 'Medium' | 'High';
export type RecruitingContactStatus =
  | 'Not Contacted'
  | 'Initial Contact'
  | 'Building Relationship'
  | 'Interested'
  | 'Warm Lead'
  | 'Needs Follow Up'
  | 'Stalled'
  | 'Not Ready';
export type RecruitingContactActionType = 'start' | 'contact' | 'followUp' | 'passiveUpdate';
export type RecruitingOfferQueueStatus =
  | 'Monitoring'
  | 'Preparing'
  | 'Almost Ready'
  | 'Ready for Offer'
  | 'High Risk'
  | 'Needs More Work';
export type RecruitingOfferStatus =
  | 'Draft'
  | 'Prepared'
  | 'Sent'
  | 'Under Review'
  | 'Needs Follow Up'
  | 'Withdrawn'
  | 'Rejected'
  | 'Accepted';
export type RecruitingOfferPackageType =
  | 'Balanced Offer'
  | 'Development Focus'
  | 'Playing Time Focus'
  | 'Star Opportunity'
  | 'Long-Term Project'
  | 'Team Need Fit';
export type RecruitingRolePromise =
  | 'No Promise'
  | 'Rotation Opportunity'
  | 'Bench Role'
  | 'Future Starter Path'
  | 'Immediate Contributor';
export type RecruitingDevelopmentPitch =
  | 'Standard Development'
  | 'High Development Focus'
  | 'Long-Term Growth Plan'
  | 'Skill-Specific Development';
export type RecruitingPlayingTimePitch =
  | 'Earned Minutes'
  | 'Compete for Rotation'
  | 'Early Bench Minutes'
  | 'Potential Starter Minutes';
export type RecruitingOfferReviewLabel =
  | 'Just Sent'
  | 'Under Review'
  | 'Positive Reaction'
  | 'Needs Follow Up'
  | 'Cooling Off'
  | 'Not Convinced'
  | 'Very Interested';
export type RecruitingOfferFollowUpType =
  | 'Check In'
  | 'Reinforce Role Promise'
  | 'Emphasize Development Plan'
  | 'Discuss Playing Time'
  | 'Reassure Team Fit'
  | 'Ask for Feedback'
  | 'Cool Down / Give Space';
export type RecruitingOfferSoftResponseLabel =
  | 'No Response Yet'
  | 'Positive Response'
  | 'Wants More Contact'
  | 'Concerned About Role'
  | 'Concerned About Playing Time'
  | 'Likes Development Plan'
  | 'Unsure Fit'
  | 'Cooling Off'
  | 'Very Interested'
  | 'Waiting';
export type RecruitingDecisionStage =
  | 'Not Close Yet'
  | 'Monitoring Offer'
  | 'Waiting on Follow-Up'
  | 'Considering Options'
  | 'Seriously Considering'
  | 'Leaning Positive'
  | 'Leaning Negative'
  | 'Decision Soon'
  | 'Stalled';
export type RecruitingProjectedDecisionWindow =
  | 'Not Soon'
  | 'Several Weeks Away'
  | 'Needs More Contact'
  | 'Could Decide Soon'
  | 'Decision Window Opening';
export type RecruitingDecisionResponse =
  | 'No Clear Response'
  | 'Wants One More Follow-Up'
  | 'Waiting for Reassurance'
  | 'Close to Choosing'
  | 'Needs Role Clarity'
  | 'Needs Playing Time Clarity'
  | 'Needs Development Clarity'
  | 'Still Comparing Options'
  | 'Losing Momentum'
  | 'Strong Positive Signal';
export type RecruitingCloseReadinessLabel =
  | 'Not Close'
  | 'Needs Work'
  | 'Building'
  | 'Close'
  | 'Very Close';
export type RecruitingRecommendedClosingAction =
  | 'Follow Up Again'
  | 'Reassure Role'
  | 'Reassure Playing Time'
  | 'Emphasize Development'
  | 'Maintain Contact'
  | 'Wait One More Week'
  | 'Review Offer Fit'
  | 'Do Not Push Yet';

export interface RecruitScoutingSnapshot {
  scoutingLevel: number;
  scoutingVisits: number;
  lastScoutedWeek: number | null;
  estimatedOverall: RecruitRatingRange;
  estimatedPotential: RecruitRatingRange;
  letterGrades: RecruitLetterGrades;
  confidence: number;
  confidenceLabel: ScoutingConfidenceLabel;
  revealedDetails: string[];
  strengths: string[];
  weaknesses: string[];
  scoutingNotes: string[];
}

export interface RecruitProspect {
  recruitId: string;
  firstName: string;
  lastName: string;
  age: number;
  nationality: string;
  primaryPosition: Position;
  secondaryPosition?: Position | null;
  primaryArchetype: Archetype;
  secondaryArchetype?: Archetype | null;
  height: number;
  trueProfile: RecruitTrueProfile;
  scouting: RecruitScoutingSnapshot;
}

export interface RecruitingBoardUpdate {
  id: string;
  season: number;
  week: number;
  createdAt: string;
  recruitId: string;
  recruitName: string;
  readinessLabel: RecruitReadinessLabel;
  suggestedAction: string;
  riskLevel: RecruitingRiskLevel;
  headline: string;
  summaryText: string;
}

export interface RecruitingContactHistoryEntry {
  id: string;
  season: number;
  week: number;
  createdAt: string;
  actionType: RecruitingContactActionType;
  note: string;
  relationshipDelta: number;
  interestMomentumDelta: number;
}

export interface RecruitingContactState {
  recruitId: string;
  status: RecruitingContactStatus;
  contactLevel: number;
  relationshipScore: number;
  interestMomentum: number;
  lastContactWeek: number | null;
  contactAttempts: number;
  contactHistory: RecruitingContactHistoryEntry[];
  notes: string[];
  createdAt: string;
  updatedAt: string;
}

export interface RecruitingOfferQueueItem {
  recruitId: string;
  queueStatus: RecruitingOfferQueueStatus;
  plannedOfferPriority: RecruitBoardPriority;
  addedWeek: number;
  addedSeason: number;
  notes: string[];
  updatedAt: string;
}

export interface RecruitingOfferImpact {
  relationshipImpact: string;
  interestImpact: string;
  risk: RecruitingRiskLevel;
  fitAlignment: string;
  boardRecommendation: string;
}

export interface RecruitingOfferReviewEntry {
  id: string;
  season: number;
  week: number;
  createdAt: string;
  reviewLabel: RecruitingOfferReviewLabel;
  note: string;
  offerInterestDelta: number;
  decisionMomentumDelta: number;
}

export interface RecruitingOfferFollowUpEntry {
  id: string;
  season: number;
  week: number;
  createdAt: string;
  followUpType: RecruitingOfferFollowUpType;
  note: string;
  offerInterestDelta: number;
  decisionMomentumDelta: number;
  softResponseLabel: RecruitingOfferSoftResponseLabel;
}

export interface RecruitingDecisionStageHistoryEntry {
  id: string;
  season: number;
  week: number;
  createdAt: string;
  decisionStage: RecruitingDecisionStage;
  projectedDecisionWindow: RecruitingProjectedDecisionWindow;
  finalDecisionReadinessScore: number;
  note: string;
}

export interface RecruitingDecisionResponseHistoryEntry {
  id: string;
  season: number;
  week: number;
  createdAt: string;
  decisionResponse: RecruitingDecisionResponse;
  closeReadinessLabel: RecruitingCloseReadinessLabel;
  recommendedClosingAction: RecruitingRecommendedClosingAction;
  note: string;
}

export interface RecruitingOfferReviewState {
  reviewScore: number;
  reviewLabel: RecruitingOfferReviewLabel;
  offerInterest: number;
  decisionMomentum: number;
  lastReviewedWeek: number;
  reviewHistory: RecruitingOfferReviewEntry[];
  latestNote: string;
  lastFollowUpWeek: number | null;
  followUpHistory: RecruitingOfferFollowUpEntry[];
  softResponseLabel: RecruitingOfferSoftResponseLabel;
  softResponseReason: string;
  latestFollowUpNote: string;
  decisionStage: RecruitingDecisionStage;
  decisionStageReason: string;
  decisionStageUpdatedWeek: number | null;
  decisionStageHistory: RecruitingDecisionStageHistoryEntry[];
  projectedDecisionWindow: RecruitingProjectedDecisionWindow;
  finalDecisionReadinessScore: number;
  decisionResponse: RecruitingDecisionResponse;
  decisionResponseReason: string;
  decisionResponseUpdatedWeek: number | null;
  decisionResponseHistory: RecruitingDecisionResponseHistoryEntry[];
  recommendedClosingAction: RecruitingRecommendedClosingAction;
  closeReadinessLabel: RecruitingCloseReadinessLabel;
}

export interface RecruitingOffer {
  offerId: string;
  recruitId: string;
  status: RecruitingOfferStatus;
  packageType: RecruitingOfferPackageType;
  priority: RecruitBoardPriority;
  rolePromise: RecruitingRolePromise;
  developmentPitch: RecruitingDevelopmentPitch;
  playingTimePitch: RecruitingPlayingTimePitch;
  createdSeason: number;
  createdWeek: number;
  sentSeason?: number;
  sentWeek?: number;
  updatedAt: string;
  notes: string[];
  projectedImpact: RecruitingOfferImpact;
  reviewState?: RecruitingOfferReviewState;
}

export interface RecruitingStateSnapshot {
  recruitPool: RecruitProspect[];
  discoveredRecruitIds: string[];
  watchlistIds: string[];
  boardPriorities: Record<string, RecruitBoardPriority>;
  boardUpdates: RecruitingBoardUpdate[];
  activeRecruiting: Record<string, RecruitingContactState>;
  offerQueue: Record<string, RecruitingOfferQueueItem>;
  offers: Record<string, RecruitingOffer>;
  generatedSeason: number | null;
  generatedWeek: number | null;
  generatedAt?: string;
  notes: string;
}
