import type { ScoutingMission } from './Recruiting';

export type ScoutingRegion =
  | 'Spain Primary League'
  | 'Spain Secondary League'
  | 'Europe'
  | 'South America'
  | 'North America'
  | 'Africa'
  | 'Asia'
  | 'Youth Academies'
  | 'International Tournaments';

export type ScoutingTargetType =
  | 'Youth prospects'
  | 'Professional players'
  | 'Specific position'
  | 'Specific archetype'
  | 'Hidden gems'
  | 'High-potential players'
  | 'Immediate contributors';

export interface ScoutingAssignment extends ScoutingMission {
  assignmentId: string;
  targetType: ScoutingTargetType;
  regionLabel: ScoutingRegion;
  status: 'active' | 'completed';
}
