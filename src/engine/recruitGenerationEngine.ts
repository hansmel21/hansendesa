import { POSITION_ARCHETYPE_POOLS } from '../data/archetypes';
import type { CareerSave } from '../models/CareerSave';
import type { RecruitProspect, RecruitingStateSnapshot } from '../models/Recruiting';
import type { Position } from '../models/Ratings';
import { getSelectedTeamFromCareerSave, updateCareerSaveRecruitingState } from '../state/careerStore';
import { clampNumber } from '../utils/math';
import { stableInt, stableUnit } from '../utils/random';
import { buildPlayerProfile } from './ratingsEngine';
import { buildRecruitScoutingSnapshot } from './scoutingEngine';

const FIRST_NAMES = [
  'Pablo', 'Sergio', 'Luka', 'Marco', 'Javier', 'Alex', 'Dario', 'Milan', 'Noah', 'Mateo',
  'Izan', 'Hugo', 'Karim', 'Diego', 'Nico', 'Tomas', 'Leo', 'Adrian', 'Bruno', 'Yann',
  'Andrej', 'Isaac', 'Elias', 'Ruben', 'Joel', 'Victor', 'Marek', 'Enzo', 'Mateusz', 'Rafael',
] as const;

const LAST_NAMES = [
  'Garcia', 'Navarro', 'Santos', 'Vega', 'Ruiz', 'Martinez', 'Lopez', 'Diaz', 'Moreno', 'Gil',
  'Petrovic', 'Markovic', 'Ilic', 'Dubois', 'Moreau', 'Nowak', 'Kowalski', 'Rossi', 'Bianchi', 'Costa',
  'Fernandez', 'Ortega', 'Ribas', 'Alonso', 'Suleiman', 'Khan', 'Popescu', 'Vukovic', 'Torres', 'Benitez',
] as const;

const NATIONALITIES = [
  'Spain', 'France', 'Serbia', 'Croatia', 'Italy', 'Germany', 'Poland', 'Portugal', 'Argentina', 'Lithuania',
  'Turkey', 'Bosnia', 'Slovenia', 'Greece', 'Morocco', 'Senegal',
] as const;

function getRecruitCount(careerSave: CareerSave): number {
  return stableInt(`${careerSave.id}:${careerSave.state.season}:recruitCount`, 36, 48);
}

function getPositionForIndex(seed: string): Position {
  const roll = stableUnit(`${seed}:position`);
  if (roll < 0.2) return 'PG';
  if (roll < 0.42) return 'SG';
  if (roll < 0.64) return 'SF';
  if (roll < 0.83) return 'PF';
  return 'C';
}

function getAge(seed: string): number {
  const roll = stableUnit(`${seed}:age`);
  if (roll < 0.45) return 18;
  if (roll < 0.75) return 19;
  if (roll < 0.92) return 20;
  if (roll < 0.98) return 21;
  return 22;
}

function getHeightCm(position: Position, seed: string): number {
  if (position === 'PG') return stableInt(`${seed}:height`, 181, 193);
  if (position === 'SG') return stableInt(`${seed}:height`, 188, 199);
  if (position === 'SF') return stableInt(`${seed}:height`, 196, 208);
  if (position === 'PF') return stableInt(`${seed}:height`, 201, 214);
  return stableInt(`${seed}:height`, 207, 221);
}

function getOverallSeed(seed: string): number {
  const roll = stableUnit(`${seed}:overallTier`);
  if (roll < 0.18) return stableInt(`${seed}:overall`, 56, 61);
  if (roll < 0.55) return stableInt(`${seed}:overall`, 62, 68);
  if (roll < 0.82) return stableInt(`${seed}:overall`, 69, 74);
  if (roll < 0.95) return stableInt(`${seed}:overall`, 75, 79);
  return stableInt(`${seed}:overall`, 80, 85);
}

function getPotentialSeed(seed: string, overallSeed: number, age: number): number {
  const upside = stableInt(`${seed}:potentialUp`, 8, 22) + Math.max(0, 21 - age);
  return clampNumber(overallSeed + upside, 58, 97);
}

function createBaseProspect(careerSave: CareerSave, index: number): RecruitProspect {
  const season = careerSave.state.season;
  const seed = `${careerSave.id}:${season}:recruit:${index}`;
  const position = getPositionForIndex(seed);
  const age = getAge(seed);
  const firstName = FIRST_NAMES[stableInt(`${seed}:firstName`, 0, FIRST_NAMES.length - 1)];
  const lastName = LAST_NAMES[stableInt(`${seed}:lastName`, 0, LAST_NAMES.length - 1)];
  const nationality = NATIONALITIES[stableInt(`${seed}:nationality`, 0, NATIONALITIES.length - 1)];
  const overallSeed = getOverallSeed(seed);
  const potentialSeed = getPotentialSeed(seed, overallSeed, age);
  const profile = buildPlayerProfile({
    seed,
    position,
    age,
    overallSeed,
    potentialSeed,
    isYouth: true,
  });

  const recruit: RecruitProspect = {
    recruitId: `recruit_${season}_${index}_${firstName.toLowerCase()}_${lastName.toLowerCase()}`,
    firstName,
    lastName,
    age,
    nationality,
    primaryPosition: profile.primaryPosition,
    secondaryPosition: profile.secondaryPosition,
    primaryArchetype: profile.primaryArchetype,
    secondaryArchetype: profile.secondaryArchetype,
    height: getHeightCm(position, seed),
    trueProfile: {
      ratings: profile.ratings,
      overallRating: profile.summaryRatings.overallRating,
      offenseRating: profile.summaryRatings.offenseRating,
      defenseRating: profile.summaryRatings.defenseRating,
      athleticismRating: profile.summaryRatings.athleticismRating,
      potentialRating: profile.summaryRatings.potentialRating,
    },
    scouting: {
      scoutingLevel: 1,
      scoutingVisits: 0,
      lastScoutedWeek: null,
      estimatedOverall: { min: 40, max: 55 },
      estimatedPotential: { min: 50, max: 68 },
      letterGrades: { offense: 'D', defense: 'D', athleticism: 'D', potential: 'D' },
      confidence: 20,
      confidenceLabel: 'Very Low',
      revealedDetails: [],
      strengths: [],
      weaknesses: [],
      scoutingNotes: [],
    },
  };

  return {
    ...recruit,
    scouting: buildRecruitScoutingSnapshot(careerSave, recruit),
  };
}

export function generateRecruitPool(careerSave: CareerSave): RecruitProspect[] {
  const count = getRecruitCount(careerSave);
  return Array.from({ length: count }, (_, index) => createBaseProspect(careerSave, index));
}

function createNextRecruitingState(careerSave: CareerSave): RecruitingStateSnapshot {
  const previous = careerSave.state.recruitingState;
  return {
    recruitPool: generateRecruitPool(careerSave),
    discoveredRecruitIds: previous?.discoveredRecruitIds || [],
    watchlistIds: previous?.watchlistIds || [],
    boardPriorities: previous?.boardPriorities || {},
    boardUpdates: previous?.boardUpdates || [],
    activeRecruiting: previous?.activeRecruiting || {},
    offerQueue: previous?.offerQueue || {},
    offers: previous?.offers || {},
    generatedSeason: careerSave.state.season,
    generatedWeek: careerSave.state.week,
    generatedAt: new Date().toISOString(),
    notes: previous?.notes || 'Native recruit pool generated for the active save.',
  };
}

export function needsRecruitPoolGeneration(careerSave: CareerSave): boolean {
  const recruitingState = careerSave.state.recruitingState;
  return !recruitingState?.recruitPool?.length || recruitingState.generatedSeason !== careerSave.state.season;
}

export function ensureRecruitingPool(careerSave: CareerSave): { nextCareerSave: CareerSave; didGenerate: boolean; message: string } {
  if (!getSelectedTeamFromCareerSave(careerSave)) {
    return {
      nextCareerSave: careerSave,
      didGenerate: false,
      message: 'No selected team is available for recruiting.',
    };
  }
  if (!needsRecruitPoolGeneration(careerSave)) {
    return {
      nextCareerSave: careerSave,
      didGenerate: false,
      message: 'Recruit pool loaded from the active career save.',
    };
  }
  const nextCareerSave = updateCareerSaveRecruitingState(careerSave, createNextRecruitingState(careerSave));
  return {
    nextCareerSave,
    didGenerate: true,
    message: 'Recruit pool generated for the current season.',
  };
}
