import { INITIAL_TEAM_SEEDS, type TeamSeed } from '../data/initialTeams';
import type { CoachContractOffer, ContractValue, JobSecurityLevel } from '../models/Contract';
import type { CareerDraft } from '../models/CareerSave';
import type { DefensiveSchemeId, OffensiveSchemeId } from '../models/Ratings';
import { clampNumber } from '../utils/math';
import { stableInt } from '../utils/random';

const OFFENSE_STYLE_FITS: Partial<Record<OffensiveSchemeId, string[]>> = {
  balancedOffense: ['low', 'medium', 'high'],
  threePointHeavy: ['high', 'medium'],
  insideFocus: ['low', 'medium'],
  pickAndRoll: ['medium', 'high'],
  fastPace: ['low', 'medium'],
  slowHalfCourt: ['medium', 'high'],
  starIsolation: ['high'],
  motionOffense: ['medium', 'high'],
};

const DEFENSE_STYLE_FITS: Partial<Record<DefensiveSchemeId, string[]>> = {
  balancedDefense: ['low', 'medium', 'high'],
  manToMan: ['medium', 'high'],
  zoneDefense: ['low', 'medium'],
  fullCourtPress: ['low', 'medium'],
  packThePaint: ['low', 'medium'],
  perimeterPressure: ['medium'],
  switchEverything: ['high'],
  protectTheRim: ['low', 'medium'],
};

function getBeginnerEligibilityScore(team: TeamSeed): number {
  const standing = team.projectedStanding || 12;
  const rosterStrength = team.rosterStrength || 68;
  const prestige = team.prestige || 60;
  const budgetPenalty = team.budgetLevel === 'high' ? 10 : team.budgetLevel === 'medium' ? 4 : 0;
  const tierPenalty = getTeamTier(team) === 'strong' ? 10 : getTeamTier(team) === 'mid' ? 2 : 0;
  return (standing * 2.25) + Math.max(0, 80 - rosterStrength) + Math.max(0, 78 - prestige) - budgetPenalty - tierPenalty;
}

function getPrimaryOfferPool(): TeamSeed[] {
  const primaryTeams = INITIAL_TEAM_SEEDS.filter((team) => team.leagueLevel === 'primary');
  const beginnerEligibleTeams = primaryTeams.filter((team) => getBeginnerEligibilityScore(team) >= 14);
  return beginnerEligibleTeams.length >= 6 ? beginnerEligibleTeams : primaryTeams;
}

function getTeamTier(team: TeamSeed): 'weak' | 'mid' | 'strong' {
  const standing = team.projectedStanding || 12;
  const rosterStrength = team.rosterStrength || 68;
  if (standing >= 14 || rosterStrength <= 66) return 'weak';
  if (standing >= 7 || rosterStrength <= 78) return 'mid';
  return 'strong';
}

function getTeamStyleBand(team: TeamSeed): 'low' | 'medium' | 'high' {
  const strength = team.rosterStrength || 68;
  if (strength <= 65) return 'low';
  if (strength <= 79) return 'medium';
  return 'high';
}

function getSchemeFitScore(team: TeamSeed, offensiveScheme: OffensiveSchemeId | null, defensiveScheme: DefensiveSchemeId | null): { offensive: number; defensive: number } {
  const styleBand = getTeamStyleBand(team);
  const offensiveBase = offensiveScheme && OFFENSE_STYLE_FITS[offensiveScheme]?.includes(styleBand) ? 76 : 58;
  const defensiveBase = defensiveScheme && DEFENSE_STYLE_FITS[defensiveScheme]?.includes(styleBand) ? 76 : 58;
  return {
    offensive: clampNumber(offensiveBase + stableInt(`${team.id}:off-fit`, -8, 8), 40, 95),
    defensive: clampNumber(defensiveBase + stableInt(`${team.id}:def-fit`, -8, 8), 40, 95),
  };
}

function getBoardExpectations(team: TeamSeed): string[] {
  const tier = getTeamTier(team);
  if (tier === 'weak') {
    return [
      'Avoid relegation',
      'Finish above the bottom 2',
      'Develop young players',
      'Improve team culture',
    ];
  }
  if (tier === 'mid') {
    return [
      'Finish mid-table',
      'Fight for playoffs',
      'Improve the record',
      'Develop the young core',
    ];
  }
  return [
    'Reach playoffs',
    'Compete near the top',
    'Win important games',
  ];
}

function getJobSecurity(team: TeamSeed): { level: JobSecurityLevel; label: string } {
  const tier = getTeamTier(team);
  if (tier === 'weak') {
    return { level: 'stable', label: 'Stable runway to rebuild' };
  }
  if (tier === 'mid') {
    return { level: 'moderate', label: 'Results matter, but patience exists' };
  }
  return { level: 'fragile', label: 'High pressure from day one' };
}

function getInterestReason(team: TeamSeed, offensiveFit: number, defensiveFit: number): string {
  const tier = getTeamTier(team);
  if (offensiveFit >= defensiveFit + 6) {
    return 'They believe your offensive identity can unlock the current roster.';
  }
  if (defensiveFit >= offensiveFit + 6) {
    return 'They want a coach who can stabilize their defensive floor quickly.';
  }
  if (tier === 'weak') {
    return 'They are prioritizing a fresh voice who can reset the culture and steady results.';
  }
  if (tier === 'mid') {
    return 'They see you as a measured step forward without forcing a full rebuild.';
  }
  return 'They value your profile, but expect immediate traction in a high-pressure role.';
}

function getTeamSituation(team: TeamSeed): string {
  const tier = getTeamTier(team);
  if (tier === 'weak') {
    return 'The roster needs stability, smarter rotation decisions, and enough improvement to stay clear of the bottom.';
  }
  if (tier === 'mid') {
    return 'The club is pushing for a cleaner identity and expects progress without a full teardown.';
  }
  return 'The club has talent, money, and scrutiny. Anything short of meaningful wins will be questioned.';
}

function getContractYears(team: TeamSeed): number {
  const tier = getTeamTier(team);
  if (tier === 'weak') return stableInt(`${team.id}:years`, 2, 4);
  if (tier === 'mid') return stableInt(`${team.id}:years`, 2, 3);
  return stableInt(`${team.id}:years`, 1, 3);
}

function getSalaryValue(team: TeamSeed): ContractValue {
  const budgetMultiplier = team.budgetLevel === 'high' ? 1.45 : team.budgetLevel === 'medium' ? 1 : 0.72;
  const baseSalary = Math.round((420000 + (team.prestige || 60) * 8500 + (team.rosterStrength || 68) * 5000) * budgetMultiplier);
  const bonusValue = Math.round(baseSalary * 0.12);
  return {
    baseSalary,
    bonusValue,
    totalValue: baseSalary + bonusValue,
  };
}

function getOfferScore(team: TeamSeed, draft: CareerDraft): number {
  const standingPenalty = (team.projectedStanding || 12) * 1.25;
  const strengthPenalty = (team.rosterStrength || 68) * 0.65;
  const prestigePenalty = (team.prestige || 60) * 0.6;
  const schemeFit = getSchemeFitScore(team, draft.preferredOffensiveScheme, draft.preferredDefensiveScheme);
  const weakBias = getTeamTier(team) === 'weak' ? 28 : getTeamTier(team) === 'mid' ? 12 : -22;
  const elitePenalty = (team.prestige || 60) >= 84 ? 20 : 0;
  const randomness = stableInt(`${draft.id}:${team.id}:interest`, -12, 14);
  return 150 - standingPenalty - strengthPenalty - prestigePenalty + weakBias - elitePenalty + schemeFit.offensive * 0.22 + schemeFit.defensive * 0.22 + randomness;
}

function buildOffer(team: TeamSeed, draft: CareerDraft): CoachContractOffer {
  const schemeFit = getSchemeFitScore(team, draft.preferredOffensiveScheme, draft.preferredDefensiveScheme);
  const jobSecurity = getJobSecurity(team);
  return {
    id: `coach_offer_${draft.id}_${team.id}`,
    saveType: 'coachContractOffer',
    version: 1,
    status: 'pending',
    teamId: team.id,
    teamName: team.name,
    leagueLevel: 'primary',
    currentStanding: team.projectedStanding || 12,
    teamPrestige: team.prestige || 60,
    rosterStrength: team.rosterStrength || 68,
    budgetLevel: team.budgetLevel || 'medium',
    boardExpectations: getBoardExpectations(team),
    contractYears: getContractYears(team),
    contractValue: getSalaryValue(team),
    offensiveSchemeFit: schemeFit.offensive,
    defensiveSchemeFit: schemeFit.defensive,
    jobSecurity: jobSecurity.level,
    jobSecurityLabel: jobSecurity.label,
    teamSituation: getTeamSituation(team),
    interestReason: getInterestReason(team, schemeFit.offensive, schemeFit.defensive),
  };
}

export function generateCoachContractOffers(draft: CareerDraft): CoachContractOffer[] {
  const pool = getPrimaryOfferPool();
  const targetCount = stableInt(`${draft.id}:offer-count`, 3, 6);
  const sorted = [...pool]
    .map((team) => ({ team, score: getOfferScore(team, draft) }))
    .sort((left, right) => right.score - left.score)
    .slice(0, targetCount)
    .map((entry) => buildOffer(entry.team, draft))
    .sort((left, right) => left.currentStanding - right.currentStanding);
  return sorted;
}
