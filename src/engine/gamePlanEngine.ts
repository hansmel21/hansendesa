import { DEFENSIVE_SCHEMES, OFFENSIVE_SCHEMES } from '../data/schemes';
import type { CareerSave } from '../models/CareerSave';
import type { ProjectedGamePlan } from '../models/Schedule';
import { getMatchupComparison } from './matchupPreviewEngine';
import { getSelectedTeamWeeklyContext, getRotationReadiness } from './weeklySimulationEngine';

function getRecommendedPace(careerSave: CareerSave, paceGap: number, difficulty: string): ProjectedGamePlan['recommendedPace'] {
  const selectedContext = getSelectedTeamWeeklyContext(careerSave);
  const preferredOffense = careerSave.preferredOffensiveScheme
    ? OFFENSIVE_SCHEMES[careerSave.preferredOffensiveScheme]
    : null;

  if ((preferredOffense?.pace || 0) >= 3 || paceGap >= 4) {
    return 'Fast pace';
  }
  if (difficulty === 'Difficult' || difficulty === 'Very Difficult' || paceGap <= -4) {
    return 'Slow half-court pace';
  }
  return selectedContext.preferredOffensiveSchemeLabel === 'Slow Half-Court'
    ? 'Slow half-court pace'
    : 'Balanced pace';
}

function getOffensiveFocus(careerSave: CareerSave, offenseLead: number, schemeFitGap: number): string {
  const schemeId = careerSave.preferredOffensiveScheme;
  if (schemeId === 'insideFocus') return 'Attack the paint';
  if (schemeId === 'threePointHeavy') return 'Prioritize three-point shots';
  if (schemeId === 'pickAndRoll') return 'Run pick and roll';
  if (schemeId === 'starIsolation') return 'Use star isolation carefully';
  if (schemeId === 'motionOffense') return 'Move the ball through motion offense';
  if (schemeId === 'slowHalfCourt') return 'Play through the frontcourt';
  if (schemeId === 'fastPace') return 'Play through guards';
  return schemeFitGap >= 3 || offenseLead >= 3 ? 'Move the ball through motion offense' : 'Play through guards';
}

function getDefensiveFocus(careerSave: CareerSave, defenseGap: number, paceGap: number): string {
  const schemeId = careerSave.preferredDefensiveScheme;
  if (schemeId === 'protectTheRim') return 'Protect the rim';
  if (schemeId === 'perimeterPressure') return 'Pressure the perimeter';
  if (schemeId === 'packThePaint') return 'Pack the paint';
  if (schemeId === 'fullCourtPress') return 'Force turnovers';
  if (schemeId === 'zoneDefense') return 'Run zone coverage';
  if (schemeId === 'switchEverything') return 'Switch all screens';
  if (schemeId === 'manToMan') return 'Avoid foul trouble';
  if (paceGap >= 4) return 'Limit transition';
  return defenseGap < 0 ? 'Protect the rim' : 'Stay balanced';
}

function getRotationEmphasis(rotationStatus: string, benchGap: number, difficulty: string): string {
  if (rotationStatus !== 'ready') return 'Protect weak bench minutes';
  if (benchGap >= 4) return 'Use bench depth';
  if (benchGap <= -4) return 'Lean on starters';
  if (difficulty === 'Very Difficult') return 'Shorten rotation';
  return 'Keep rotation balanced';
}

function getRiskLevel(rotationStatus: string, difficulty: string, benchGap: number): ProjectedGamePlan['riskLevel'] {
  if (rotationStatus !== 'ready' || difficulty === 'Very Difficult' || benchGap <= -6) {
    return 'High';
  }
  if (difficulty === 'Balanced' || difficulty === 'Difficult') {
    return 'Medium';
  }
  return 'Low';
}

function getConfidenceLevel(rotationStatus: string, difficulty: string, schemeFitGap: number): ProjectedGamePlan['confidenceLevel'] {
  if (rotationStatus === 'ready' && (difficulty === 'Very Favorable' || difficulty === 'Favorable') && schemeFitGap >= 0) {
    return 'High confidence';
  }
  if (rotationStatus === 'missing' || difficulty === 'Very Difficult') {
    return 'Low confidence';
  }
  return 'Moderate confidence';
}

export function getProjectedGamePlan(careerSave: CareerSave): ProjectedGamePlan | null {
  const matchup = getMatchupComparison(careerSave);
  if (!matchup) {
    return null;
  }

  const rotationReadiness = getRotationReadiness(careerSave);
  const offenseLead = matchup.selectedTeam.offenseRating - matchup.opponentTeam.defenseRating;
  const defenseGap = matchup.selectedTeam.defenseRating - matchup.opponentTeam.offenseRating;
  const benchGap = (matchup.selectedTeam.benchStrength || 0) - (matchup.opponentTeam.benchStrength || 0);
  const paceGap = matchup.selectedTeam.paceRating - matchup.opponentTeam.paceRating;
  const schemeFitGap = matchup.selectedTeam.schemeFit - matchup.opponentTeam.schemeFit;
  const preferredOffenseLabel = careerSave.preferredOffensiveScheme
    ? OFFENSIVE_SCHEMES[careerSave.preferredOffensiveScheme].label
    : 'Balanced Offense';
  const preferredDefenseLabel = careerSave.preferredDefensiveScheme
    ? DEFENSIVE_SCHEMES[careerSave.preferredDefensiveScheme].label
    : 'Balanced Defense';
  const boardExpectationNote = careerSave.state.jobState?.boardExpectations?.[0]
    ? `Board focus: ${careerSave.state.jobState.boardExpectations[0]}.`
    : 'Board evaluation will matter more once real results are connected.';

  const recommendedPace = getRecommendedPace(careerSave, paceGap, matchup.matchupDifficulty);
  const offensiveFocus = getOffensiveFocus(careerSave, offenseLead, schemeFitGap);
  const defensiveFocus = getDefensiveFocus(careerSave, defenseGap, paceGap);
  const rotationEmphasis = getRotationEmphasis(rotationReadiness.status, benchGap, matchup.matchupDifficulty);
  const riskLevel = getRiskLevel(rotationReadiness.status, matchup.matchupDifficulty, benchGap);
  const confidenceLevel = getConfidenceLevel(rotationReadiness.status, matchup.matchupDifficulty, schemeFitGap);

  return {
    recommendedPace,
    offensiveFocus,
    defensiveFocus,
    rotationEmphasis,
    keyMatchupAdvantage: matchup.keyAdvantage,
    keyMatchupConcern: matchup.keyWeakness,
    suggestedAdjustment:
      matchup.matchupDifficulty === 'Very Difficult' || matchup.matchupDifficulty === 'Difficult'
        ? 'Protect weak stretches, simplify the first-half approach, and avoid chasing tempo too early.'
        : benchGap >= 4
          ? 'Trust the second unit and push the rotation edge when the matchup slows down.'
          : 'Open with the base game plan and adjust tempo only if the matchup flow forces it.',
    riskLevel,
    confidenceLevel,
    coachingNote: `Preferred offense: ${preferredOffenseLabel}. Preferred defense: ${preferredDefenseLabel}. ${boardExpectationNote} ${matchup.tacticalPreview}`,
  };
}

export function getActiveProjectedGamePlan(careerSave: CareerSave): ProjectedGamePlan | null {
  return careerSave.state.weeklyContext?.selectedGamePlan || getProjectedGamePlan(careerSave);
}
