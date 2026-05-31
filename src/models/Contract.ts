export type ContractOfferStatus = 'pending' | 'accepted' | 'declined' | 'withdrawn' | 'expired';
export type BudgetLevel = 'low' | 'medium' | 'high';
export type JobSecurityLevel = 'fragile' | 'moderate' | 'stable';

export interface ContractValue {
  baseSalary: number;
  bonusValue?: number;
  totalValue: number;
}

export interface ContractOffer {
  id: string;
  playerId: string;
  teamId: string;
  years: number;
  value: ContractValue;
  weekOffered: number;
  expiresWeek?: number;
  status: ContractOfferStatus;
  offeredByAgentId?: string;
  notes?: string;
}

export interface CoachTeamSituation {
  summary: string;
  boardExpectations: string[];
  interestReason: string;
}

export interface CoachContractOffer {
  id: string;
  saveType: 'coachContractOffer';
  version: number;
  status: ContractOfferStatus;
  teamId: string;
  teamName: string;
  leagueLevel: 'primary';
  currentStanding: number;
  teamPrestige: number;
  rosterStrength: number;
  budgetLevel: BudgetLevel;
  boardExpectations: string[];
  contractYears: number;
  contractValue: ContractValue;
  offensiveSchemeFit: number;
  defensiveSchemeFit: number;
  jobSecurity: JobSecurityLevel;
  jobSecurityLabel: string;
  teamSituation: string;
  interestReason: string;
}
