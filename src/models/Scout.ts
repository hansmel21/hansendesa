import type { AgentBadge, RecruitingAgent } from './Recruiting';

export interface ScoutBadge extends AgentBadge {}

export interface Scout extends RecruitingAgent {
  level: number;
  regionalKnowledge: string[];
  discoveryAbility: number;
  badges: ScoutBadge[];
}
