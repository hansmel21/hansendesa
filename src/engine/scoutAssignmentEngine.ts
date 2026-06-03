import type { CareerSave } from '../models/CareerSave';
import type { ScoutingRegion, ScoutingTargetType } from '../models/ScoutingAssignment';
import { updateCareerSaveScoutingMissions, updateCareerSaveRecruitingAgents } from '../state/careerStore';
import { ensureRecruitingPool } from './recruitGenerationEngine';
import { getAvailableScoutCandidates } from './scoutGenerationEngine';

export const SCOUTING_REGIONS: ScoutingRegion[] = [
  'Spain Primary League',
  'Spain Secondary League',
  'Europe',
  'South America',
  'North America',
  'Africa',
  'Asia',
  'Youth Academies',
  'International Tournaments',
];

export const SCOUTING_TARGET_TYPES: ScoutingTargetType[] = [
  'Youth prospects',
  'Professional players',
  'Specific position',
  'Specific archetype',
  'Hidden gems',
  'High-potential players',
  'Immediate contributors',
];

export const MAX_SCOUTS = 3;

export function hireScout(careerSave: CareerSave, scoutId: string) {
  const currentAgents = careerSave.state.recruitingAgents || [];
  if (currentAgents.length >= MAX_SCOUTS) {
    return {
      ok: false,
      message: `You already have the maximum of ${MAX_SCOUTS} scouts. Release one before hiring another.`,
      nextCareerSave: careerSave,
    };
  }
  const available = getAvailableScoutCandidates(careerSave, 6);
  const scout = available.find((entry: { id: string }) => entry.id === scoutId) || null;
  if (!scout) {
    return { ok: false, message: 'That scout is no longer available.', nextCareerSave: careerSave };
  }
  const nextCareerSave = updateCareerSaveRecruitingAgents(careerSave, [
    ...(careerSave.state.recruitingAgents || []),
    {
      ...scout,
      hiredSeason: careerSave.state.season,
    },
  ]);
  return {
    ok: true,
    message: `${scout.name} joined the scouting staff.`,
    nextCareerSave,
  };
}

export function createScoutingAssignment(
  careerSave: CareerSave,
  scoutId: string,
  region: ScoutingRegion,
  targetType: ScoutingTargetType,
) {
  const scout = (careerSave.state.recruitingAgents || []).find((entry) => entry.id === scoutId) || null;
  if (!scout) {
    return { ok: false, message: 'Hire a scout before creating an assignment.', nextCareerSave: careerSave };
  }
  if ((careerSave.state.scoutingMissions || []).some((mission) => mission.agentId === scoutId && mission.status !== 'completed')) {
    return { ok: false, message: 'That scout already has an active assignment.', nextCareerSave: careerSave };
  }

  const poolResult = ensureRecruitingPool(careerSave);
  const baseCareerSave = poolResult.nextCareerSave;
  const assignmentId = `assignment_${scoutId}_${baseCareerSave.state.week}_${region.replace(/[^a-zA-Z]+/g, '_')}`;
  const nextCareerSave = updateCareerSaveScoutingMissions(baseCareerSave, [
    ...(baseCareerSave.state.scoutingMissions || []),
    {
      assignmentId,
      agentId: scoutId,
      leagueId: region,
      targetType,
      regionLabel: region,
      weekStarted: baseCareerSave.state.week,
      weeksElapsed: 0,
      agentEfficiency: scout.stats.efficiency,
      agentInfluence: scout.stats.influence,
      visiblePlayerIds: [],
      allPlayerIds: [],
      status: 'active',
      lastProgressWeek: null,
    },
  ]);

  return {
    ok: true,
    message: `${scout.name} was assigned to ${region}.`,
    nextCareerSave,
  };
}
