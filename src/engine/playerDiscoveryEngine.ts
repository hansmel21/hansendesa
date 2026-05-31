import type { CareerSave } from '../models/CareerSave';
import type { RecruitProspect } from '../models/Recruiting';
import type { ScoutingRegion, ScoutingTargetType } from '../models/ScoutingAssignment';
import { updateCareerSaveRecruitingState, updateCareerSaveScoutingMissions } from '../state/careerStore';
import { stableInt, stableUnit } from '../utils/random';

function getRecruitingState(careerSave: CareerSave) {
  return careerSave.state.recruitingState || {
    recruitPool: [],
    discoveredRecruitIds: [],
    watchlistIds: [],
    boardPriorities: {},
    boardUpdates: [],
    activeRecruiting: {},
    offerQueue: {},
    offers: {},
    generatedSeason: careerSave.state.season,
    generatedWeek: careerSave.state.week,
    notes: 'Recruiting hub is active.',
  };
}

function getProspectRegion(recruit: RecruitProspect): ScoutingRegion {
  const nationality = recruit.nationality.toLowerCase();
  if (recruit.age <= 18) return 'Youth Academies';
  if (nationality.includes('spain')) return recruit.age >= 21 ? 'Spain Primary League' : 'Spain Secondary League';
  if (['france', 'serbia', 'croatia', 'italy', 'germany', 'poland', 'portugal', 'lithuania', 'greece', 'slovenia', 'bosnia', 'turkey'].includes(nationality)) return 'Europe';
  if (['argentina', 'brazil', 'uruguay'].includes(nationality)) return 'South America';
  if (['united states', 'usa', 'canada'].includes(nationality)) return 'North America';
  if (['senegal', 'morocco', 'nigeria', 'angola'].includes(nationality)) return 'Africa';
  return 'Asia';
}

function matchesTarget(recruit: RecruitProspect, targetType: string | undefined): boolean {
  const type = (targetType || '').toLowerCase();
  if (!type || type === 'professional players') return recruit.age >= 20;
  if (type === 'youth prospects') return recruit.age <= 19;
  if (type === 'high-potential players') return recruit.trueProfile.potentialRating >= 82;
  if (type === 'hidden gems') return recruit.trueProfile.overallRating <= 70 && recruit.trueProfile.potentialRating >= 80;
  if (type === 'immediate contributors') return recruit.trueProfile.overallRating >= 72;
  if (type === 'specific position') return ['PG', 'C'].includes(recruit.primaryPosition);
  if (type === 'specific archetype') return /Sharpshooter|Floor General|Rim Protector|Stretch/.test(recruit.primaryArchetype);
  return true;
}

function buildAssignmentCandidateIds(careerSave: CareerSave, region: string, targetType: string | undefined) {
  const recruitPool = getRecruitingState(careerSave).recruitPool;
  return recruitPool
    .filter((recruit) => getProspectRegion(recruit) === region)
    .filter((recruit) => matchesTarget(recruit, targetType))
    .sort((left, right) => right.trueProfile.potentialRating - left.trueProfile.potentialRating || left.age - right.age)
    .map((recruit) => recruit.recruitId)
    .slice(0, 12);
}

export function getDiscoveredRecruits(careerSave: CareerSave): RecruitProspect[] {
  const recruitingState = getRecruitingState(careerSave);
  const discoveredIds = new Set(recruitingState.discoveredRecruitIds || []);
  return recruitingState.recruitPool.filter((recruit) => discoveredIds.has(recruit.recruitId));
}

export function applyWeeklyPlayerDiscovery(careerSave: CareerSave): { nextCareerSave: CareerSave; discoveryCount: number; notes: string[] } {
  const recruitingState = getRecruitingState(careerSave);
  const missions = careerSave.state.scoutingMissions || [];
  if (!missions.length || !recruitingState.recruitPool.length) {
    return { nextCareerSave: careerSave, discoveryCount: 0, notes: [] };
  }

  const notes: string[] = [];
  const discoveredIds = new Set(recruitingState.discoveredRecruitIds || []);
  const updatedMissions = missions.map((mission) => {
    if (mission.status === 'completed' || mission.lastProgressWeek === careerSave.state.week) {
      return mission;
    }

    const candidateIds = mission.allPlayerIds.length
      ? mission.allPlayerIds
      : buildAssignmentCandidateIds(careerSave, mission.leagueId, mission.targetType);
    const undiscoveredCandidates = candidateIds.filter((id) => !mission.visiblePlayerIds.includes(id));
    const seed = `${careerSave.id}:${mission.agentId}:${careerSave.state.week}:${mission.weeksElapsed}`;
    const baseFinds = mission.weeksElapsed === 0 ? 0 : stableInt(`${seed}:finds`, 0, 2);
    const bonus = stableUnit(`${seed}:bonus`) < (mission.agentEfficiency / 140) ? 1 : 0;
    const revealCount = Math.min(undiscoveredCandidates.length, baseFinds + bonus);
    const nextVisibleIds = [...mission.visiblePlayerIds, ...undiscoveredCandidates.slice(0, revealCount)];

    undiscoveredCandidates.slice(0, revealCount).forEach((recruitId) => discoveredIds.add(recruitId));
    if (revealCount > 0) {
      notes.push(`${mission.regionLabel || mission.leagueId}: ${revealCount} player${revealCount === 1 ? '' : 's'} discovered.`);
    }

    return {
      ...mission,
      weeksElapsed: mission.weeksElapsed + 1,
      allPlayerIds: candidateIds,
      visiblePlayerIds: nextVisibleIds,
      lastProgressWeek: careerSave.state.week,
    };
  });

  const nextRecruitingState = {
    ...recruitingState,
    discoveredRecruitIds: [...discoveredIds],
    generatedWeek: careerSave.state.week,
    notes: discoveredIds.size
      ? `Scouting has surfaced ${discoveredIds.size} discovered players so far.`
      : recruitingState.notes,
  };

  const withAssignments = updateCareerSaveScoutingMissions(careerSave, updatedMissions);
  const nextCareerSave = updateCareerSaveRecruitingState(withAssignments, nextRecruitingState);
  return {
    nextCareerSave,
    discoveryCount: nextRecruitingState.discoveredRecruitIds.length - (recruitingState.discoveredRecruitIds || []).length,
    notes,
  };
}
