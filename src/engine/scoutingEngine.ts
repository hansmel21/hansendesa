import type { CareerSave } from '../models/CareerSave';
import type { RecruitProspect, RecruitScoutingSnapshot, ScoutingConfidenceLabel } from '../models/Recruiting';
import { clampNumber } from '../utils/math';
import { stableInt } from '../utils/random';

export function mapConfidenceLabel(confidence: number): ScoutingConfidenceLabel {
  if (confidence >= 85) return 'Very High';
  if (confidence >= 65) return 'High';
  if (confidence >= 45) return 'Medium';
  if (confidence >= 25) return 'Low';
  return 'Very Low';
}

function ratingToLetter(value: number): string {
  if (value >= 92) return 'A+';
  if (value >= 88) return 'A';
  if (value >= 84) return 'A-';
  if (value >= 80) return 'B+';
  if (value >= 76) return 'B';
  if (value >= 72) return 'B-';
  if (value >= 68) return 'C+';
  if (value >= 64) return 'C';
  if (value >= 60) return 'C-';
  return 'D';
}

function getEnvironmentScore(careerSave: CareerSave): number {
  const coachRecruiting = careerSave.coach.ratings.recruiting || 60;
  const coachPrestige = (careerSave.coach.prestige || 1) * 4;
  return clampNumber(Math.round((coachRecruiting - 55) * 0.55 + coachPrestige), 0, 25);
}

function buildEstimatedRange(trueValue: number, confidence: number, seed: string): { min: number; max: number } {
  const maxDrift = confidence >= 70 ? 2 : confidence >= 58 ? 3 : confidence >= 44 ? 5 : confidence >= 30 ? 7 : 9;
  const centerShift = stableInt(`${seed}:centerShift`, -maxDrift, maxDrift);
  const width = confidence >= 70 ? 2 : confidence >= 58 ? 3 : confidence >= 44 ? 4 : confidence >= 30 ? 5 : 7;
  const center = clampNumber(Math.round(trueValue + centerShift), 40, 99);
  return {
    min: clampNumber(center - width, 40, 99),
    max: clampNumber(center + width, 40, 99),
  };
}

function buildLetterGrade(trueValue: number, confidence: number, seed: string): string {
  const maxDrift = confidence >= 70 ? 3 : confidence >= 58 ? 4 : confidence >= 44 ? 6 : confidence >= 30 ? 8 : 10;
  const seenValue = clampNumber(trueValue + stableInt(`${seed}:gradeShift`, -maxDrift, maxDrift), 40, 99);
  return ratingToLetter(seenValue);
}

export function createScoutingEstimateFromConfidence(
  recruit: RecruitProspect,
  confidence: number,
  seedPrefix: string,
): Pick<RecruitScoutingSnapshot, 'estimatedOverall' | 'estimatedPotential' | 'letterGrades'> {
  return {
    estimatedOverall: buildEstimatedRange(recruit.trueProfile.overallRating, confidence, `${seedPrefix}:overall`),
    estimatedPotential: buildEstimatedRange(recruit.trueProfile.potentialRating, confidence, `${seedPrefix}:potential`),
    letterGrades: {
      offense: buildLetterGrade(recruit.trueProfile.offenseRating, confidence, `${seedPrefix}:offense`),
      defense: buildLetterGrade(recruit.trueProfile.defenseRating, confidence, `${seedPrefix}:defense`),
      athleticism: buildLetterGrade(recruit.trueProfile.athleticismRating, confidence, `${seedPrefix}:athleticism`),
      potential: buildLetterGrade(recruit.trueProfile.potentialRating, confidence, `${seedPrefix}:potentialGrade`),
    },
  };
}

export function calculateRecruitScoutingConfidence(careerSave: CareerSave, recruit: RecruitProspect): number {
  const coachRecruiting = careerSave.coach.ratings.recruiting || 60;
  const environment = getEnvironmentScore(careerSave);
  const ageBonus = (recruit.age - 18) * 3;
  const competitionPenalty = Math.max(0, recruit.trueProfile.overallRating - 74) * 0.35;
  const potentialPenalty = Math.max(0, recruit.trueProfile.potentialRating - 82) * 0.15;
  const randomVariance = stableInt(`${careerSave.id}:${recruit.recruitId}:confidence`, -5, 5);
  return clampNumber(Math.round(24 + (coachRecruiting - 50) * 0.36 + environment + ageBonus - competitionPenalty - potentialPenalty + randomVariance), 18, 62);
}

export function buildRecruitScoutingSnapshot(careerSave: CareerSave, recruit: RecruitProspect): RecruitScoutingSnapshot {
  const confidence = calculateRecruitScoutingConfidence(careerSave, recruit);
  const seed = `${careerSave.id}:${recruit.recruitId}:scouting`;
  const estimate = createScoutingEstimateFromConfidence(recruit, confidence, seed);
  return {
    scoutingLevel: 1,
    scoutingVisits: 0,
    lastScoutedWeek: null,
    estimatedOverall: estimate.estimatedOverall,
    estimatedPotential: estimate.estimatedPotential,
    letterGrades: estimate.letterGrades,
    confidence,
    confidenceLabel: mapConfidenceLabel(confidence),
    revealedDetails: [],
    strengths: [],
    weaknesses: [],
    scoutingNotes: ['Initial report filed. Ranges are still broad and confidence is limited.'],
  };
}
