import type { DefensiveSchemeId, OffensiveSchemeId, Position } from './Ratings';

export type RotationRole = 'starPlayer' | 'starter' | 'sixthMan' | 'bench' | 'deepBench' | 'reserve';

export interface RotationSlot {
  playerId: string;
  assignedPosition: Position;
  role: RotationRole;
  minutes: number;
  isStarter: boolean;
  isActive: boolean;
  rotationOrder: number;
}

export interface RotationSchemeFit {
  offensiveScheme: OffensiveSchemeId;
  defensiveScheme: DefensiveSchemeId;
  offenseFit: number;
  defenseFit: number;
}

export interface TeamRotation {
  teamId: string;
  slots: RotationSlot[];
  totalMinutes: number;
  isValid: boolean;
  warnings: string[];
}
