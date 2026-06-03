import type { CareerSave } from '../models/CareerSave';
import type { RecruitProspect } from '../models/Recruiting';
import type { ScoutingRegion, ScoutingTargetType } from '../models/ScoutingAssignment';
import { updateCareerSaveRecruitingState, updateCareerSaveScoutingMissions } from '../state/careerStore';
import { stableInt, stableUnit } from '../utils/random';

// ─── Helpers ─────────────────────────────────────────────────────────────────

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

/**
 * Maps a recruit's nationality/age to a primary scouting region.
 */
function getProspectRegion(recruit: RecruitProspect): ScoutingRegion {
  const nationality = recruit.nationality.toLowerCase();
  if (recruit.age <= 19) return 'Youth Academies';
  if (nationality.includes('spain')) return recruit.age >= 21 ? 'Spain Primary League' : 'Spain Secondary League';
  if (['france', 'serbia', 'croatia', 'italy', 'germany', 'poland', 'portugal', 'lithuania', 'greece', 'slovenia', 'bosnia', 'turkey'].some((n) => nationality.includes(n))) return 'Europe';
  if (['argentina', 'brazil', 'uruguay'].some((n) => nationality.includes(n))) return 'South America';
  if (['united states', 'usa', 'canada'].some((n) => nationality.includes(n))) return 'North America';
  if (['senegal', 'morocco', 'nigeria', 'angola'].some((n) => nationality.includes(n))) return 'Africa';
  return 'Asia';
}

/**
 * Returns the probability multiplier [0.15 – 1.0] that a recruit appears
 * under this assignment based on region match.
 * A scout assigned to Spain Primary can still find European players (lower weight)
 * and Youth Academy players (medium weight). Hard excludes only very distant regions.
 */
function getRegionWeight(prospectRegion: ScoutingRegion, assignmentRegion: string): number {
  if (prospectRegion === assignmentRegion) return 1.0;

  const adjacent: Record<string, ScoutingRegion[]> = {
    'Spain Primary League': ['Spain Secondary League', 'Europe', 'Youth Academies'],
    'Spain Secondary League': ['Spain Primary League', 'Europe', 'Youth Academies'],
    'Europe': ['Spain Primary League', 'Spain Secondary League', 'Africa', 'Youth Academies'],
    'Youth Academies': ['Spain Primary League', 'Spain Secondary League', 'Europe'],
    'South America': ['North America'],
    'North America': ['South America'],
    'Africa': ['Europe'],
    'Asia': [],
  };

  const neighbours = adjacent[assignmentRegion] || [];
  if (neighbours.includes(prospectRegion)) return 0.35;
  return 0.10; // Very low but non-zero — scouts can stumble on anyone
}

/**
 * Returns a probability multiplier [0.25 – 1.0] for how well this recruit
 * matches the assignment's target type. Target type is a priority hint,
 * not a hard filter — scouts can discover any player.
 */
function getTargetWeight(recruit: RecruitProspect, targetType: string | undefined): number {
  const type = (targetType || '').toLowerCase();
  if (!type || type === 'professional players') {
    return recruit.age >= 20 ? 1.0 : 0.5;
  }
  if (type === 'youth prospects') {
    return recruit.age <= 21 ? 1.0 : recruit.age <= 24 ? 0.5 : 0.25;
  }
  if (type === 'high-potential players') {
    if (recruit.trueProfile.potentialRating >= 85) return 1.0;
    if (recruit.trueProfile.potentialRating >= 78) return 0.65;
    return 0.30;
  }
  if (type === 'hidden gems') {
    const isGem = recruit.trueProfile.overallRating <= 72 && recruit.trueProfile.potentialRating >= 78;
    return isGem ? 1.0 : 0.30;
  }
  if (type === 'immediate contributors') {
    if (recruit.trueProfile.overallRating >= 74) return 1.0;
    if (recruit.trueProfile.overallRating >= 68) return 0.55;
    return 0.25;
  }
  if (type === 'specific position') {
    return ['PG', 'C'].includes(recruit.primaryPosition) ? 1.0 : 0.35;
  }
  if (type === 'specific archetype') {
    return /Sharpshooter|Floor General|Rim Protector|Stretch/.test(recruit.primaryArchetype) ? 1.0 : 0.35;
  }
  return 0.50;
}

/**
 * Builds an ordered candidate list for an assignment.
 * All recruits in the pool are eligible; region+target weights determine
 * discovery priority, not a hard gate.
 */
function buildWeightedCandidates(
  careerSave: CareerSave,
  region: string,
  targetType: string | undefined,
): Array<{ recruitId: string; weight: number }> {
  const recruitPool = getRecruitingState(careerSave).recruitPool;
  return recruitPool
    .map((recruit) => {
      const prospectRegion = getProspectRegion(recruit);
      const rw = getRegionWeight(prospectRegion, region as ScoutingRegion);
      const tw = getTargetWeight(recruit, targetType);
      return { recruitId: recruit.recruitId, weight: rw * tw };
    })
    .filter((entry) => entry.weight > 0)
    .sort((a, b) => b.weight - a.weight);
}

// ─── Public API ───────────────────────────────────────────────────────────────

export function getDiscoveredRecruits(careerSave: CareerSave): RecruitProspect[] {
  const recruitingState = getRecruitingState(careerSave);
  const discoveredIds = new Set(recruitingState.discoveredRecruitIds || []);
  return recruitingState.recruitPool.filter((recruit) => discoveredIds.has(recruit.recruitId));
}

export function applyWeeklyPlayerDiscovery(careerSave: CareerSave): {
  nextCareerSave: CareerSave;
  discoveryCount: number;
  notes: string[];
} {
  const recruitingState = getRecruitingState(careerSave);
  const missions = careerSave.state.scoutingMissions || [];

  if (!missions.length || !recruitingState.recruitPool.length) {
    return { nextCareerSave: careerSave, discoveryCount: 0, notes: [] };
  }

  const notes: string[] = [];
  const discoveredIds = new Set(recruitingState.discoveredRecruitIds || []);
  const prevDiscoveredCount = discoveredIds.size;

  const updatedMissions = missions.map((mission) => {
    if (mission.status === 'completed' || mission.lastProgressWeek === careerSave.state.week) {
      return mission;
    }

    // Build weighted candidate list (all recruits, ordered by region+target fit)
    const weightedCandidates = mission.allPlayerIds.length
      ? mission.allPlayerIds.map((id) => ({ recruitId: id, weight: 1 }))
      : buildWeightedCandidates(careerSave, mission.leagueId, mission.targetType);

    const undiscovered = weightedCandidates.filter(({ recruitId }) => !mission.visiblePlayerIds.includes(recruitId));
    if (!undiscovered.length) {
      return { ...mission, weeksElapsed: mission.weeksElapsed + 1, lastProgressWeek: careerSave.state.week };
    }

    // Determine how many players found this week
    // Efficiency drives base find rate; week 0 gets 1 guaranteed to feel immediate
    const seed = `${careerSave.id}:${mission.agentId}:week${careerSave.state.week}`;
    const isFirstWeek = mission.weeksElapsed === 0;
    const baseFinds = isFirstWeek ? 1 : stableInt(`${seed}:finds`, 0, 2);
    const efficiencyBonus = stableUnit(`${seed}:eff`) < (mission.agentEfficiency / 100) ? 1 : 0;
    const revealCount = Math.min(undiscovered.length, baseFinds + efficiencyBonus);

    // Discover top-weighted recruits first
    const newlyFound = undiscovered.slice(0, revealCount);
    const nextVisibleIds = [...mission.visiblePlayerIds, ...newlyFound.map((e) => e.recruitId)];

    newlyFound.forEach(({ recruitId }) => discoveredIds.add(recruitId));
    if (revealCount > 0) {
      notes.push(`${mission.regionLabel || mission.leagueId}: ${revealCount} player${revealCount === 1 ? '' : 's'} discovered.`);
    }

    const allCandidateIds = mission.allPlayerIds.length
      ? mission.allPlayerIds
      : weightedCandidates.map((e) => e.recruitId);

    return {
      ...mission,
      weeksElapsed: mission.weeksElapsed + 1,
      allPlayerIds: allCandidateIds,
      visiblePlayerIds: nextVisibleIds,
      lastProgressWeek: careerSave.state.week,
    };
  });

  const nextRecruitingState = {
    ...recruitingState,
    discoveredRecruitIds: [...discoveredIds],
    generatedWeek: careerSave.state.week,
    notes: discoveredIds.size
      ? `Scouting has surfaced ${discoveredIds.size} player${discoveredIds.size === 1 ? '' : 's'} so far.`
      : recruitingState.notes,
  };

  const withAssignments = updateCareerSaveScoutingMissions(careerSave, updatedMissions);
  const nextCareerSave = updateCareerSaveRecruitingState(withAssignments, nextRecruitingState);
  return {
    nextCareerSave,
    discoveryCount: discoveredIds.size - prevDiscoveredCount,
    notes,
  };
}
