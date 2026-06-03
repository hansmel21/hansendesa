import type { PlayByPlayEvent, ShotZone } from '../models/Game';

export interface PlayEventInput {
  possessionNumber: number;
  quarter: number;
  clock: string;
  teamId: string;
  playerId?: string;
  action: string;
  result: string;
  pointsAdded: number;
  homeScore: number;
  awayScore: number;
  description: string;
  zone?: ShotZone;
  ballCarrierIndex?: number;
  isFastBreak?: boolean;
}

export function formatGameClock(totalSecondsRemaining: number): { quarter: number; clock: string } {
  const quarterLength = 600;
  const safeSeconds = Math.max(0, Math.round(totalSecondsRemaining));
  const elapsed = 2400 - safeSeconds;
  const quarter = Math.min(4, Math.max(1, Math.floor(elapsed / quarterLength) + 1));
  const secondsIntoQuarter = elapsed % quarterLength;
  const quarterSecondsRemaining = Math.max(0, quarterLength - secondsIntoQuarter);
  const minutes = Math.floor(quarterSecondsRemaining / 60);
  const seconds = quarterSecondsRemaining % 60;
  return {
    quarter,
    clock: `${minutes}:${seconds.toString().padStart(2, '0')}`,
  };
}

export function createPlayByPlayEvent(input: PlayEventInput): PlayByPlayEvent {
  return {
    possessionNumber: input.possessionNumber,
    quarter: input.quarter,
    clock: input.clock,
    teamId: input.teamId,
    playerId: input.playerId,
    action: input.action,
    result: input.result,
    pointsAdded: input.pointsAdded,
    homeScore: input.homeScore,
    awayScore: input.awayScore,
    description: input.description,
    zone: input.zone,
    ballCarrierIndex: input.ballCarrierIndex,
    isFastBreak: input.isFastBreak,
  };
}

function getHighlightPriority(event: PlayByPlayEvent): number {
  let priority = event.pointsAdded * 2;
  if (event.action === 'madeThree') priority += 3;
  if (event.action === 'steal' || event.action === 'block') priority += 3;
  if (event.action === 'turnover') priority += 1;
  if (event.clock <= '2:00' && event.quarter === 4) priority += 4;
  return priority;
}

export function getPlayByPlayHighlights(playByPlay: PlayByPlayEvent[], limit = 8): PlayByPlayEvent[] {
  return [...playByPlay]
    .sort((left, right) => getHighlightPriority(right) - getHighlightPriority(left))
    .slice(0, limit)
    .sort((left, right) => left.quarter - right.quarter || right.clock.localeCompare(left.clock));
}
