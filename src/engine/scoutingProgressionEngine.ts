import type { CareerSave } from '../models/CareerSave';
import type { RecruitProspect, RecruitRatingRange } from '../models/Recruiting';
import { updateCareerSaveRecruitingState } from '../state/careerStore';
import { clampNumber } from '../utils/math';
import { stableInt } from '../utils/random';
import { createScoutingEstimateFromConfidence, mapConfidenceLabel } from './scoutingEngine';

function getRecruitById(careerSave: CareerSave, recruitId: string): RecruitProspect | null {
  return careerSave.state.recruitingState?.recruitPool?.find((recruit) => recruit.recruitId === recruitId) || null;
}

function deriveScoutingLevel(confidence: number): number {
  if (confidence >= 85) return 5;
  if (confidence >= 65) return 4;
  if (confidence >= 45) return 3;
  if (confidence >= 25) return 2;
  return 1;
}

function getStrengthLabels(recruit: RecruitProspect): string[] {
  const ratings = recruit.trueProfile.ratings;
  const categories = [
    { key: 'Shooting', value: Math.max(ratings.threePointShooting, ratings.midRangeShooting) },
    { key: 'Playmaking', value: (ratings.passing + ratings.ballHandling) / 2 },
    { key: 'Inside Scoring', value: ratings.insideScoring },
    { key: 'Perimeter Defense', value: ratings.perimeterDefense },
    { key: 'Interior Defense', value: ratings.interiorDefense },
    { key: 'Rebounding', value: (ratings.offensiveRebounding + ratings.defensiveRebounding) / 2 },
    { key: 'Athleticism', value: ratings.athleticism },
  ];
  return [...categories]
    .sort((left, right) => right.value - left.value)
    .slice(0, 2)
    .map((entry) => entry.key);
}

function getWeaknessLabels(recruit: RecruitProspect): string[] {
  const ratings = recruit.trueProfile.ratings;
  const categories = [
    { key: 'Shooting consistency', value: Math.max(ratings.threePointShooting, ratings.midRangeShooting) },
    { key: 'Playmaking polish', value: (ratings.passing + ratings.ballHandling) / 2 },
    { key: 'Finishing strength', value: ratings.insideScoring },
    { key: 'Perimeter containment', value: ratings.perimeterDefense },
    { key: 'Interior discipline', value: ratings.interiorDefense },
    { key: 'Rebounding motor', value: (ratings.offensiveRebounding + ratings.defensiveRebounding) / 2 },
    { key: 'Physical readiness', value: ratings.athleticism },
  ];
  return [...categories]
    .sort((left, right) => left.value - right.value)
    .slice(0, 2)
    .map((entry) => entry.key);
}

function getBroadWorkEthicLabel(recruit: RecruitProspect): string {
  const workEthic = recruit.trueProfile.ratings.workEthic;
  if (workEthic >= 84) return 'Strong worker';
  if (workEthic >= 72) return 'Solid worker';
  if (workEthic >= 60) return 'Mixed motor';
  return 'Raw habits';
}

function getRiskLabel(recruit: RecruitProspect): string {
  const gap = recruit.trueProfile.potentialRating - recruit.trueProfile.overallRating;
  if (gap >= 16) return 'High-upside, longer timeline';
  if (gap >= 10) return 'Development upside with some projection risk';
  if (recruit.age >= 21) return 'Safer older prospect';
  return 'Moderate upside profile';
}

function getComparisonLabel(recruit: RecruitProspect): string {
  if (recruit.primaryPosition === 'PG' || recruit.primaryPosition === 'SG') {
    return recruit.trueProfile.potentialRating >= 84 ? 'High-upside guard' : 'Safe rotation guard';
  }
  if (recruit.primaryPosition === 'SF') {
    return recruit.trueProfile.potentialRating >= 84 ? 'Two-way wing upside' : 'Rotation wing prospect';
  }
  return recruit.trueProfile.potentialRating >= 84 ? 'High-upside frontcourt prospect' : 'Safe rotation big';
}

export function canScoutRecruitThisWeek(careerSave: CareerSave, recruitId: string): boolean {
  const recruit = getRecruitById(careerSave, recruitId);
  if (!recruit) {
    return false;
  }
  return recruit.scouting.lastScoutedWeek !== careerSave.state.week;
}

export function calculateScoutingConfidenceGain(careerSave: CareerSave, recruit: RecruitProspect): number {
  const environment = getRecruitingEnvironmentLabel(careerSave);
  const environmentBonus = environment === 'Excellent' ? 8 : environment === 'Good' ? 6 : environment === 'Average' ? 4 : 2;
  const ageBonus = recruit.age >= 21 ? 3 : recruit.age === 20 ? 2 : recruit.age === 19 ? 1 : 0;
  const watchlistBonus = (careerSave.state.recruitingState?.watchlistIds || []).includes(recruit.recruitId) ? 2 : 0;
  const diminishing = Math.max(1, Math.round((100 - recruit.scouting.confidence) / 18));
  const variance = stableInt(`${careerSave.id}:${recruit.recruitId}:visit:${recruit.scouting.scoutingVisits + 1}`, 0, 3);
  return clampNumber(environmentBonus + ageBonus + watchlistBonus + diminishing + variance, 3, 14);
}

export function tightenRatingRange(existingRange: RecruitRatingRange, trueValue: number, confidence: number): RecruitRatingRange {
  const currentWidth = Math.max(1, Math.round((existingRange.max - existingRange.min) / 2));
  const targetHalfWidth = confidence >= 85 ? 1 : confidence >= 65 ? 2 : confidence >= 45 ? 3 : confidence >= 25 ? 4 : 6;
  const nextHalfWidth = Math.max(targetHalfWidth, currentWidth - 1);
  const min = clampNumber(Math.min(existingRange.min, trueValue) + Math.max(0, Math.round((trueValue - existingRange.min) * 0.35)), 40, 99);
  const max = clampNumber(Math.max(existingRange.max, trueValue) - Math.max(0, Math.round((existingRange.max - trueValue) * 0.35)), 40, 99);
  const center = clampNumber(Math.round((min + max + trueValue) / 3), 40, 99);
  return {
    min: clampNumber(Math.min(center - nextHalfWidth, trueValue), 40, 99),
    max: clampNumber(Math.max(center + nextHalfWidth, trueValue), 40, 99),
  };
}

export function buildRevealedDetails(careerSave: CareerSave, recruit: RecruitProspect): string[] {
  const details: string[] = [];
  const level = recruit.scouting.scoutingLevel;
  if (level >= 2) {
    details.push(`Role projection: ${recruit.trueProfile.potentialRating >= 84 ? 'starter upside' : 'rotation depth'}.`);
  }
  if (level >= 3) {
    details.push(`Scheme fit note: ${recruit.primaryArchetype} traits project better in your current system than the first report suggested.`);
    details.push(`Development outlook: ${getRiskLabel(recruit)}.`);
  }
  if (level >= 4) {
    details.push(`Strengths: ${getStrengthLabels(recruit).join(' and ')}.`);
    details.push(`Weaknesses: ${getWeaknessLabels(recruit).join(' and ')}.`);
    details.push(`Comparison: ${getComparisonLabel(recruit)}.`);
  }
  if (level >= 5) {
    details.push(`Personality read: ${getBroadWorkEthicLabel(recruit)}.`);
    details.push('The current range is very tight, but exact hidden ratings are still not fully exposed.');
  }
  return details;
}

export function buildScoutingNotes(careerSave: CareerSave, recruit: RecruitProspect, previousRecruit: RecruitProspect): string[] {
  const notes = [...previousRecruit.scouting.scoutingNotes];
  if (recruit.scouting.confidence > previousRecruit.scouting.confidence) {
    notes.unshift('Additional scouting narrowed his projected overall and potential ranges.');
  }
  if (recruit.scouting.scoutingLevel >= 3 && previousRecruit.scouting.scoutingLevel < 3) {
    notes.unshift('Coaches now have a better read on how his role and scheme fit may translate.');
  }
  if (recruit.scouting.scoutingLevel >= 4 && previousRecruit.scouting.scoutingLevel < 4) {
    notes.unshift('The staff now has clearer strengths and weaknesses on file.');
  }
  if (recruit.scouting.confidence < 65) {
    notes.unshift('His potential range is still not fully settled.');
  }
  return notes.slice(0, 5);
}

export function getScoutingProgressLabel(recruit: RecruitProspect): string {
  if (recruit.scouting.scoutingLevel >= 5) return 'Very detailed report';
  if (recruit.scouting.scoutingLevel >= 4) return 'Deep scouting read';
  if (recruit.scouting.scoutingLevel >= 3) return 'Solid scouting picture';
  if (recruit.scouting.scoutingLevel >= 2) return 'Developing read';
  return 'Early look';
}

export function updateRecruitScoutingView(careerSave: CareerSave, recruit: RecruitProspect): RecruitProspect {
  const nextConfidence = clampNumber(recruit.scouting.confidence, 0, 100);
  const nextLevel = deriveScoutingLevel(nextConfidence);
  const estimate = createScoutingEstimateFromConfidence(
    recruit,
    nextConfidence,
    `${careerSave.id}:${recruit.recruitId}:visit:${recruit.scouting.scoutingVisits}:view`,
  );
  const nextRecruit: RecruitProspect = {
    ...recruit,
    scouting: {
      ...recruit.scouting,
      confidence: nextConfidence,
      confidenceLabel: mapConfidenceLabel(nextConfidence),
      scoutingLevel: nextLevel,
      estimatedOverall: tightenRatingRange(estimate.estimatedOverall, recruit.trueProfile.overallRating, nextConfidence),
      estimatedPotential: tightenRatingRange(estimate.estimatedPotential, recruit.trueProfile.potentialRating, nextConfidence),
      letterGrades: estimate.letterGrades,
    },
  };
  nextRecruit.scouting.revealedDetails = buildRevealedDetails(careerSave, nextRecruit);
  nextRecruit.scouting.strengths = nextLevel >= 4 ? getStrengthLabels(nextRecruit) : [];
  nextRecruit.scouting.weaknesses = nextLevel >= 4 ? getWeaknessLabels(nextRecruit) : [];
  return nextRecruit;
}

export function updateRecruitInPool(careerSave: CareerSave, updatedRecruit: RecruitProspect): CareerSave {
  const currentState = careerSave.state.recruitingState;
  if (!currentState) {
    return careerSave;
  }
  return updateCareerSaveRecruitingState(careerSave, {
    ...currentState,
    recruitPool: currentState.recruitPool.map((recruit) => (recruit.recruitId === updatedRecruit.recruitId ? updatedRecruit : recruit)),
  });
}

export function scoutRecruit(careerSave: CareerSave, recruitId: string): { ok: boolean; message: string; nextCareerSave?: CareerSave } {
  const recruit = getRecruitById(careerSave, recruitId);
  if (!recruit) {
    return { ok: false, message: 'That recruit could not be found in the active recruiting pool.' };
  }
  if (!canScoutRecruitThisWeek(careerSave, recruitId)) {
    return { ok: false, message: 'This recruit has already been scouted this week. Advance the week to scout him again.' };
  }

  const confidenceGain = calculateScoutingConfidenceGain(careerSave, recruit);
  const progressedRecruit = updateRecruitScoutingView(careerSave, {
    ...recruit,
    scouting: {
      ...recruit.scouting,
      scoutingVisits: recruit.scouting.scoutingVisits + 1,
      lastScoutedWeek: careerSave.state.week,
      confidence: clampNumber(recruit.scouting.confidence + confidenceGain, 0, 100),
    },
  });
  progressedRecruit.scouting.scoutingNotes = buildScoutingNotes(careerSave, progressedRecruit, recruit);

  return {
    ok: true,
    message: `Scouting updated. ${progressedRecruit.firstName} ${progressedRecruit.lastName} is now ${progressedRecruit.scouting.confidenceLabel.toLowerCase()} confidence.`,
    nextCareerSave: updateRecruitInPool(careerSave, progressedRecruit),
  };
}
function getRecruitingEnvironmentLabel(careerSave: CareerSave): 'Weak' | 'Average' | 'Good' | 'Excellent' {
  const rating = careerSave.coach.ratings.recruiting || 60;
  if (rating >= 82) return 'Excellent';
  if (rating >= 72) return 'Good';
  if (rating >= 62) return 'Average';
  return 'Weak';
}
