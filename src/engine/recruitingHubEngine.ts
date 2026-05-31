import type { CareerSave } from '../models/CareerSave';
import type { Player } from '../models/Player';
import type { RecruitProspect, ScoutingConfidenceLabel } from '../models/Recruiting';
import type { Position } from '../models/Ratings';
import { getSelectedTeamFromCareerSave } from '../state/careerStore';
import { clampNumber } from '../utils/math';
import { stableInt } from '../utils/random';
import { getPlayerDefensiveSchemeFit, getPlayerOffensiveSchemeFit } from './rotationEngine';
import { getDiscoveredRecruits } from './playerDiscoveryEngine';
import { canScoutRecruitThisWeek, getScoutingProgressLabel } from './scoutingProgressionEngine';

export type RecruitingEnvironmentLabel = 'Weak' | 'Average' | 'Good' | 'Excellent';
export type RecruitingPriority = 'High' | 'Medium' | 'Low';
export type RecruitFilterKey = 'all' | 'guards' | 'wings' | 'bigs' | 'highPotential' | 'goodFit';
export type RecruitSortKey = 'interest' | 'fit' | 'estimatedOverall' | 'estimatedPotential';
export type RecruitPriorityRecommendation = 'High Priority' | 'Worth Tracking' | 'Development Swing' | 'Low Priority';

export interface RecruitingNeed {
  id: string;
  title: string;
  priority: RecruitingPriority;
  reason: string;
  suggestedPlayerType: string;
}

export interface PositionDepthSnapshot {
  PG: number;
  SG: number;
  SF: number;
  PF: number;
  C: number;
}

export interface RecruitListItemViewModel {
  recruitId: string;
  name: string;
  age: number;
  nationality: string;
  positionLabel: string;
  archetypeLabel: string;
  estimatedOverallRange: string;
  estimatedPotentialRange: string;
  confidence: number;
  confidenceLabel: ScoutingConfidenceLabel;
  interestScore: number;
  interestLabel: string;
  fitScore: number;
  fitLabel: string;
  projectedRole: string;
  priorityRecommendation: RecruitPriorityRecommendation;
  teamNeedMatches: string[];
  fitReasons: string[];
  letterGrades: RecruitProspect['scouting']['letterGrades'];
  isWatchlisted: boolean;
  scoutingVisits: number;
  scoutingLevel: number;
  scoutedThisWeek: boolean;
  scoutingProgressLabel: string;
}

export interface RecruitProfileViewModel extends RecruitListItemViewModel {
  recruit: RecruitProspect;
  selectedTeamName: string;
  season: number;
  week: number;
  recruitingEnvironment: RecruitingEnvironmentLabel;
  relatedNeeds: RecruitingNeed[];
  revealedDetails: string[];
  strengths: string[];
  weaknesses: string[];
  scoutingNotes: string[];
  canScoutThisWeek: boolean;
}

export interface RecruitingHubViewModel {
  teamName: string;
  season: number;
  week: number;
  recruitingEnvironment: RecruitingEnvironmentLabel;
  overviewNote: string;
  needs: RecruitingNeed[];
  recruits: RecruitListItemViewModel[];
  placeholderActions: string[];
  watchlistCount: number;
  activeFilter: RecruitFilterKey;
  activeSort: RecruitSortKey;
}

function mapPriority(score: number): RecruitingPriority {
  if (score >= 8) return 'High';
  if (score >= 4) return 'Medium';
  return 'Low';
}

function average(players: Player[], resolver: (player: Player) => number): number {
  if (!players.length) {
    return 0;
  }
  return players.reduce((sum, player) => sum + resolver(player), 0) / players.length;
}

function midpoint(range: { min: number; max: number }): number {
  return (range.min + range.max) / 2;
}

function formatRange(range: { min: number; max: number }): string {
  return `${range.min}-${range.max}`;
}

function formatPositionLabel(recruit: RecruitProspect): string {
  return recruit.secondaryPosition ? `${recruit.primaryPosition} / ${recruit.secondaryPosition}` : recruit.primaryPosition;
}

function formatArchetypeLabel(recruit: RecruitProspect): string {
  return recruit.secondaryArchetype ? `${recruit.primaryArchetype} / ${recruit.secondaryArchetype}` : recruit.primaryArchetype;
}

function createPseudoPlayerFromRecruit(recruit: RecruitProspect): Player {
  return {
    id: recruit.recruitId,
    name: `${recruit.firstName} ${recruit.lastName}`,
    age: recruit.age,
    country: recruit.nationality,
    developmentAgeCap: 28,
    primaryPosition: recruit.primaryPosition,
    secondaryPosition: recruit.secondaryPosition || undefined,
    primaryArchetype: recruit.primaryArchetype,
    secondaryArchetype: recruit.secondaryArchetype || undefined,
    ratings: recruit.trueProfile.ratings,
    overallRating: recruit.trueProfile.overallRating,
    offenseRating: recruit.trueProfile.offenseRating,
    defenseRating: recruit.trueProfile.defenseRating,
    athleticismRating: recruit.trueProfile.athleticismRating,
    potentialRating: recruit.trueProfile.potentialRating,
  };
}

export function getRecruitingEnvironmentLabel(careerSave: CareerSave): RecruitingEnvironmentLabel {
  const rating = careerSave.coach.ratings.recruiting || 60;
  if (rating >= 82) return 'Excellent';
  if (rating >= 72) return 'Good';
  if (rating >= 62) return 'Average';
  return 'Weak';
}

export function getPositionDepth(careerSave: CareerSave): PositionDepthSnapshot {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  const empty: PositionDepthSnapshot = { PG: 0, SG: 0, SF: 0, PF: 0, C: 0 };
  if (!selectedTeam) {
    return empty;
  }

  return selectedTeam.roster.reduce((depth, player) => {
    depth[player.primaryPosition] += 1;
    if (player.secondaryPosition) {
      depth[player.secondaryPosition] += 0.5;
    }
    return depth;
  }, { ...empty });
}

export function getShootingNeed(careerSave: CareerSave): RecruitingNeed | null {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) return null;
  const shooting = average(selectedTeam.roster, (player) => player.ratings.threePointShooting);
  if (shooting >= 73) return null;
  return {
    id: 'shooting_need',
    title: 'Need more shooting',
    priority: mapPriority(75 - shooting),
    reason: 'The roster does not have enough consistent three-point gravity on paper.',
    suggestedPlayerType: 'Sharpshooter or stretch wing',
  };
}

export function getDefenseNeed(careerSave: CareerSave): RecruitingNeed | null {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) return null;
  const interior = average(selectedTeam.roster, (player) => player.ratings.interiorDefense);
  const perimeter = average(selectedTeam.roster, (player) => player.ratings.perimeterDefense);
  if (interior <= perimeter - 4) {
    return {
      id: 'interior_defense_need',
      title: 'Need interior defense',
      priority: mapPriority(perimeter - interior),
      reason: 'Frontcourt defensive support is weaker than perimeter coverage.',
      suggestedPlayerType: 'Rim protector or defensive big',
    };
  }
  if (perimeter <= interior - 4) {
    return {
      id: 'perimeter_defense_need',
      title: 'Need perimeter defense',
      priority: mapPriority(interior - perimeter),
      reason: 'Point-of-attack defense is lighter than the frontcourt backbone.',
      suggestedPlayerType: 'Defensive guard or wing stopper',
    };
  }
  return null;
}

export function getReboundingNeed(careerSave: CareerSave): RecruitingNeed | null {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) return null;
  const rebounding = average(selectedTeam.roster, (player) => (player.ratings.offensiveRebounding + player.ratings.defensiveRebounding) / 2);
  if (rebounding >= 72) return null;
  return {
    id: 'rebounding_need',
    title: 'Need rebounding',
    priority: mapPriority(74 - rebounding),
    reason: 'The roster looks light on consistent glass work and second-possession control.',
    suggestedPlayerType: 'Glass cleaner or physical big',
  };
}

export function getBenchScoringNeed(careerSave: CareerSave): RecruitingNeed | null {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) return null;
  const benchPlayers = selectedTeam.rotation?.slots
    ?.filter((slot) => !slot.isStarter)
    .map((slot) => selectedTeam.roster.find((player) => player.id === slot.playerId) || null)
    .filter((player): player is Player => Boolean(player)) || [];
  if (!benchPlayers.length) return null;
  const benchOffense = average(benchPlayers, (player) => player.offenseRating);
  if (benchOffense >= 72) return null;
  return {
    id: 'bench_scoring_need',
    title: 'Need bench scoring',
    priority: mapPriority(74 - benchOffense),
    reason: 'The second unit does not project enough shot creation or scoring punch.',
    suggestedPlayerType: 'Scoring guard or instant-offense wing',
  };
}

export function getTeamRosterNeeds(careerSave: CareerSave): RecruitingNeed[] {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) {
    return [];
  }
  const depth = getPositionDepth(careerSave);
  const needs: RecruitingNeed[] = [];

  if (depth.PG < 2) {
    needs.push({
      id: 'backup_pg',
      title: 'Need a backup point guard',
      priority: 'High',
      reason: 'Only one natural point guard is currently supported by the roster depth.',
      suggestedPlayerType: 'Floor General or defensive guard',
    });
  }
  if (depth.SF < 2) {
    needs.push({
      id: 'wing_depth',
      title: 'Need wing depth',
      priority: 'Medium',
      reason: 'The roster could use more natural wings to cover multiple lineup needs.',
      suggestedPlayerType: 'Athletic wing or two-way wing',
    });
  }
  if (depth.PF + depth.C < 4) {
    needs.push({
      id: 'frontcourt_depth',
      title: 'Need frontcourt depth',
      priority: 'Medium',
      reason: 'The frontcourt rotation is thinner than the backcourt and wing groups.',
      suggestedPlayerType: 'Stretch big or physical rebounder',
    });
  }

  const ageAverage = average(selectedTeam.roster, (player) => player.age);
  if (ageAverage >= 28) {
    needs.push({
      id: 'younger_prospects',
      title: 'Need younger prospects',
      priority: 'Low',
      reason: 'The roster profile skews older and could use more long-term upside.',
      suggestedPlayerType: 'High-potential guard or wing prospect',
    });
  }

  return [
    ...needs,
    getShootingNeed(careerSave),
    getDefenseNeed(careerSave),
    getReboundingNeed(careerSave),
    getBenchScoringNeed(careerSave),
  ].filter((entry): entry is RecruitingNeed => Boolean(entry));
}

function getNeedWeightForPosition(needs: RecruitingNeed[], position: Position): number {
  let weight = 0;
  needs.forEach((need) => {
    if (need.id === 'backup_pg' && position === 'PG') weight += 18;
    if (need.id === 'wing_depth' && (position === 'SG' || position === 'SF')) weight += 14;
    if ((need.id === 'frontcourt_depth' || need.id === 'interior_defense_need' || need.id === 'rebounding_need') && (position === 'PF' || position === 'C')) weight += 16;
    if (need.id === 'bench_scoring_need' && (position === 'PG' || position === 'SG' || position === 'SF')) weight += 12;
    if (need.id === 'shooting_need' && (position === 'PG' || position === 'SG' || position === 'SF' || position === 'PF')) weight += 10;
    if (need.id === 'perimeter_defense_need' && (position === 'PG' || position === 'SG' || position === 'SF')) weight += 12;
    if (need.id === 'younger_prospects') weight += 6;
  });
  return weight;
}

function getPlayingTimeOpportunity(depth: PositionDepthSnapshot, recruit: RecruitProspect): number {
  const positionDepth = depth[recruit.primaryPosition];
  const secondaryDepth = recruit.secondaryPosition ? depth[recruit.secondaryPosition] : 0;
  return clampNumber(Math.round(82 - positionDepth * 14 - secondaryDepth * 4), 25, 92);
}

function getSchemeFitScore(careerSave: CareerSave, recruit: RecruitProspect): number {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) return 50;
  const pseudoPlayer = createPseudoPlayerFromRecruit(recruit);
  const offenseFit = getPlayerOffensiveSchemeFit(pseudoPlayer, selectedTeam.offensiveScheme);
  const defenseFit = getPlayerDefensiveSchemeFit(pseudoPlayer, selectedTeam.defensiveScheme);
  return clampNumber(Math.round(60 + offenseFit * 0.7 + defenseFit * 0.7), 35, 95);
}

function getInterestScore(careerSave: CareerSave, recruit: RecruitProspect, needs: RecruitingNeed[], depth: PositionDepthSnapshot): number {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) return 0;
  const teamPrestige = (selectedTeam.teamOverallRating || 70) * 0.35 + (careerSave.coach.prestige || 1) * 8;
  const playingTime = getPlayingTimeOpportunity(depth, recruit);
  const needWeight = getNeedWeightForPosition(needs, recruit.primaryPosition);
  const schemeFit = getSchemeFitScore(careerSave, recruit);
  const environment = getRecruitingEnvironmentLabel(careerSave);
  const environmentBonus = environment === 'Excellent' ? 12 : environment === 'Good' ? 8 : environment === 'Average' ? 4 : 0;
  const randomness = stableInt(`${careerSave.id}:${recruit.recruitId}:interest`, -8, 8);
  return clampNumber(Math.round(teamPrestige * 0.42 + playingTime * 0.24 + needWeight * 0.7 + schemeFit * 0.18 + environmentBonus + randomness), 18, 96);
}

function getFitScore(careerSave: CareerSave, recruit: RecruitProspect, needs: RecruitingNeed[], depth: PositionDepthSnapshot): number {
  const playingTime = getPlayingTimeOpportunity(depth, recruit);
  const needWeight = getNeedWeightForPosition(needs, recruit.primaryPosition);
  const schemeFit = getSchemeFitScore(careerSave, recruit);
  const potentialBias = recruit.trueProfile.potentialRating * 0.22;
  return clampNumber(Math.round(playingTime * 0.28 + needWeight * 1.05 + schemeFit * 0.3 + potentialBias), 20, 97);
}

function getInterestLabel(score: number): string {
  if (score >= 78) return 'Strong Interest';
  if (score >= 60) return 'Moderate Interest';
  if (score >= 42) return 'Watchable Interest';
  return 'Low Interest';
}

function getFitLabel(score: number): string {
  if (score >= 80) return 'Excellent Fit';
  if (score >= 68) return 'Good Fit';
  if (score >= 52) return 'Average Fit';
  return 'Poor Fit';
}

function getProjectedRole(careerSave: CareerSave, recruit: RecruitProspect, fitScore: number, depth: PositionDepthSnapshot): string {
  const positionDepth = depth[recruit.primaryPosition];
  if (fitScore >= 78 && positionDepth <= 1.5) {
    return `Immediate ${recruit.primaryPosition} rotation path`;
  }
  if (fitScore >= 70) {
    return 'Future starter upside';
  }
  if (recruit.trueProfile.potentialRating >= 84) {
    return 'Long-term development swing';
  }
  return 'Depth prospect';
}

function getPriorityRecommendation(recruit: RecruitProspect, fitScore: number, interestScore: number): RecruitPriorityRecommendation {
  if (fitScore >= 76 && interestScore >= 62) {
    return 'High Priority';
  }
  if (recruit.trueProfile.potentialRating >= 86 && fitScore >= 58) {
    return 'Development Swing';
  }
  if (fitScore >= 60 || interestScore >= 58) {
    return 'Worth Tracking';
  }
  return 'Low Priority';
}

function getFitReasons(careerSave: CareerSave, recruit: RecruitProspect, needs: RecruitingNeed[], fitScore: number): string[] {
  const reasons: string[] = [];
  if (needs.some((need) => need.id === 'backup_pg') && recruit.primaryPosition === 'PG') {
    reasons.push('Your roster needs more point-guard depth.');
  }
  if (needs.some((need) => need.id === 'wing_depth') && (recruit.primaryPosition === 'SG' || recruit.primaryPosition === 'SF')) {
    reasons.push('Wing depth is still thin on the current roster.');
  }
  if (needs.some((need) => need.id === 'frontcourt_depth') && (recruit.primaryPosition === 'PF' || recruit.primaryPosition === 'C')) {
    reasons.push('Frontcourt depth is a current team need.');
  }
  if (needs.some((need) => need.id === 'shooting_need') && ['Sharpshooter', 'Stretch Forward', 'Stretch Big'].includes(recruit.primaryArchetype)) {
    reasons.push('His archetype would help your spacing and shooting profile.');
  }
  if (fitScore >= 72) {
    reasons.push('The current schemes project clean on-paper usage for this prospect.');
  }
  if (!reasons.length) {
    reasons.push('He is more of a general roster option than a direct current need.');
  }
  return reasons.slice(0, 3);
}

function matchesFilter(recruit: RecruitListItemViewModel, filter: RecruitFilterKey): boolean {
  if (filter === 'all') return true;
  if (filter === 'guards') return /PG|SG/.test(recruit.positionLabel);
  if (filter === 'wings') return /SF|PF/.test(recruit.positionLabel);
  if (filter === 'bigs') return /PF|C/.test(recruit.positionLabel);
  if (filter === 'highPotential') return recruit.estimatedPotentialRange.split('-').map(Number)[1] >= 84;
  if (filter === 'goodFit') return recruit.fitScore >= 68;
  return true;
}

function sortRecruits(recruits: RecruitListItemViewModel[], sort: RecruitSortKey): RecruitListItemViewModel[] {
  return [...recruits].sort((left, right) => {
    if (sort === 'fit') return right.fitScore - left.fitScore || right.interestScore - left.interestScore;
    if (sort === 'estimatedOverall') {
      return midpoint({
        min: Number(right.estimatedOverallRange.split('-')[0]),
        max: Number(right.estimatedOverallRange.split('-')[1]),
      }) - midpoint({
        min: Number(left.estimatedOverallRange.split('-')[0]),
        max: Number(left.estimatedOverallRange.split('-')[1]),
      });
    }
    if (sort === 'estimatedPotential') {
      return midpoint({
        min: Number(right.estimatedPotentialRange.split('-')[0]),
        max: Number(right.estimatedPotentialRange.split('-')[1]),
      }) - midpoint({
        min: Number(left.estimatedPotentialRange.split('-')[0]),
        max: Number(left.estimatedPotentialRange.split('-')[1]),
      });
    }
    return right.interestScore - left.interestScore || right.fitScore - left.fitScore;
  });
}

function buildRecruitViewModel(careerSave: CareerSave, recruit: RecruitProspect, needs: RecruitingNeed[], depth: PositionDepthSnapshot): RecruitListItemViewModel {
  const watchlistIds = careerSave.state.recruitingState?.watchlistIds || [];
  const interestScore = getInterestScore(careerSave, recruit, needs, depth);
  const fitScore = getFitScore(careerSave, recruit, needs, depth);
  const projectedRole = getProjectedRole(careerSave, recruit, fitScore, depth);
  const relatedNeeds = needs.filter((need) => getNeedWeightForPosition([need], recruit.primaryPosition) > 0);
  return {
    recruitId: recruit.recruitId,
    name: `${recruit.firstName} ${recruit.lastName}`,
    age: recruit.age,
    nationality: recruit.nationality,
    positionLabel: formatPositionLabel(recruit),
    archetypeLabel: formatArchetypeLabel(recruit),
    estimatedOverallRange: formatRange(recruit.scouting.estimatedOverall),
    estimatedPotentialRange: formatRange(recruit.scouting.estimatedPotential),
    confidence: recruit.scouting.confidence,
    confidenceLabel: recruit.scouting.confidenceLabel,
    interestScore,
    interestLabel: getInterestLabel(interestScore),
    fitScore,
    fitLabel: getFitLabel(fitScore),
    projectedRole,
    priorityRecommendation: getPriorityRecommendation(recruit, fitScore, interestScore),
    teamNeedMatches: relatedNeeds.map((need) => need.title),
    fitReasons: getFitReasons(careerSave, recruit, needs, fitScore),
    letterGrades: recruit.scouting.letterGrades,
    isWatchlisted: watchlistIds.includes(recruit.recruitId),
    scoutingVisits: recruit.scouting.scoutingVisits,
    scoutingLevel: recruit.scouting.scoutingLevel,
    scoutedThisWeek: recruit.scouting.lastScoutedWeek === careerSave.state.week,
    scoutingProgressLabel: getScoutingProgressLabel(recruit),
  };
}

export function getRecruitById(careerSave: CareerSave, recruitId: string): RecruitProspect | null {
  return careerSave.state.recruitingState?.recruitPool?.find((recruit) => recruit.recruitId === recruitId) || null;
}

export function buildRecruitProfileViewModel(careerSave: CareerSave, recruitId: string): RecruitProfileViewModel | null {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  const recruit = getRecruitById(careerSave, recruitId);
  if (!selectedTeam || !recruit) {
    return null;
  }
  const needs = getTeamRosterNeeds(careerSave);
  const depth = getPositionDepth(careerSave);
  const recruitView = buildRecruitViewModel(careerSave, recruit, needs, depth);
  return {
    ...recruitView,
    recruit,
    selectedTeamName: selectedTeam.name,
    season: careerSave.state.season,
    week: careerSave.state.week,
    recruitingEnvironment: getRecruitingEnvironmentLabel(careerSave),
    relatedNeeds: needs.filter((need) => recruitView.teamNeedMatches.includes(need.title)),
    revealedDetails: recruit.scouting.revealedDetails,
    strengths: recruit.scouting.strengths,
    weaknesses: recruit.scouting.weaknesses,
    scoutingNotes: recruit.scouting.scoutingNotes,
    canScoutThisWeek: canScoutRecruitThisWeek(careerSave, recruitId),
  };
}

export function buildRecruitingPlaceholderActions(careerSave: CareerSave): string[] {
  const environment = getRecruitingEnvironmentLabel(careerSave);
  return [
    'Signing, commitments, and recruiting battles will be connected in a later pass.',
    'Scout More now improves ranges and revealed details, but signing is still disabled.',
    `Current recruiting environment projects as ${environment.toLowerCase()} for the selected coach.`,
  ];
}

export function buildRecruitingHub(
  careerSave: CareerSave,
  options: { filter?: RecruitFilterKey; sort?: RecruitSortKey } = {},
): RecruitingHubViewModel | null {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) {
    return null;
  }
  const filter = options.filter || 'all';
  const sort = options.sort || 'interest';
  const needs = getTeamRosterNeeds(careerSave);
  const depth = getPositionDepth(careerSave);
  const recruitPool = getDiscoveredRecruits(careerSave);
  const recruitViews = recruitPool.map((recruit) => buildRecruitViewModel(careerSave, recruit, needs, depth));
  const filtered = sortRecruits(recruitViews.filter((recruit) => matchesFilter(recruit, filter)), sort);

  return {
    teamName: selectedTeam.name,
    season: careerSave.state.season,
    week: careerSave.state.week,
    recruitingEnvironment: getRecruitingEnvironmentLabel(careerSave),
    overviewNote: recruitPool.length
      ? 'Discovered players are persisted with the active career and feed the board, pursuit, and offer flow.'
      : 'No discovered players are available yet. Hire a scout and run an assignment for a few weeks.',
    needs,
    recruits: filtered,
    placeholderActions: buildRecruitingPlaceholderActions(careerSave),
    watchlistCount: careerSave.state.recruitingState?.watchlistIds?.length || 0,
    activeFilter: filter,
    activeSort: sort,
  };
}
