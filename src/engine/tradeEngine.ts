import type { CareerSave } from '../models/CareerSave';
import type { Player } from '../models/Player';
import { TRADE_DEADLINE_WEEK } from '../data/leagueConfig';
import { getSelectedTeamFromCareerSave } from '../state/careerStore';
import { stableInt } from '../utils/random';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface TradeRecord {
  id: string;
  season: number;
  week: number;
  offeredPlayerIds: string[];
  offeredPlayerNames: string[];
  requestedPlayerIds: string[];
  requestedPlayerNames: string[];
  cpuTeamId: string;
  cpuTeamName: string;
  outcome: 'accepted' | 'rejected';
  rejectionReason?: string;
}

export interface TradeEvaluation {
  canPropose: boolean;
  reason?: string;
}

export interface TradeProposalResult {
  ok: boolean;
  outcome: 'accepted' | 'rejected';
  message: string;
  nextCareerSave: CareerSave;
  record: TradeRecord;
}

// ---------------------------------------------------------------------------
// Value
// ---------------------------------------------------------------------------

/**
 * Composite trade value: OVR weighted heavily, younger players worth more.
 * Range roughly 300–1 000.
 */
export function computeTradeValue(player: Player): number {
  const ovr = player.ovr ?? 60;
  const age = player.age ?? 25;
  // Age curve: 20 → +40, 25 → 0, 32 → -35, 36 → -55
  const ageMod = Math.round((27 - age) * 5);
  return Math.max(10, ovr * 10 + ageMod);
}

export function computeGroupValue(players: Player[]): number {
  return players.reduce((sum, p) => sum + computeTradeValue(p), 0);
}

// ---------------------------------------------------------------------------
// Window check
// ---------------------------------------------------------------------------

export function isTradeWindowOpen(careerSave: CareerSave): boolean {
  const { week, seasonPhase } = careerSave.state;
  if (seasonPhase && seasonPhase !== 'regularSeason') return false;
  return week >= 1 && week <= TRADE_DEADLINE_WEEK;
}

export function getTradeWindowStatus(careerSave: CareerSave): string {
  const { week, seasonPhase } = careerSave.state;
  if (seasonPhase && seasonPhase !== 'regularSeason') {
    return 'Trade window is closed — trades are only available during the regular season.';
  }
  if (week > TRADE_DEADLINE_WEEK) {
    return `Trade deadline has passed (Week ${TRADE_DEADLINE_WEEK}). No more trades this season.`;
  }
  return `Trade window open · Deadline: Week ${TRADE_DEADLINE_WEEK} (Week ${week} now)`;
}

// ---------------------------------------------------------------------------
// CPU position need
// ---------------------------------------------------------------------------

function positionNeedScore(team: Player[], position: string): number {
  const atPosition = team.filter(
    (p) => p.primaryPosition === position || p.secondaryPosition === position,
  );
  // Need is higher when fewer players at position
  return Math.max(0, 3 - atPosition.length);
}

function averagePositionNeed(players: Player[], cpuRoster: Player[]): number {
  if (!players.length) return 0;
  return (
    players.reduce((sum, p) => sum + positionNeedScore(cpuRoster, p.primaryPosition), 0) /
    players.length
  );
}

// ---------------------------------------------------------------------------
// CPU acceptance
// ---------------------------------------------------------------------------

const VALUE_THRESHOLD = 1.18; // CPU accepts if returnValue / costValue <= 1.18

export interface CpuTradeDecision {
  accepts: boolean;
  reason: string;
}

export function evaluateCpuTradeAcceptance(
  careerSave: CareerSave,
  offeredPlayers: Player[],   // players user gives to CPU
  requestedPlayers: Player[], // players user wants from CPU
  cpuTeamId: string,
): CpuTradeDecision {
  if (!offeredPlayers.length || !requestedPlayers.length) {
    return { accepts: false, reason: 'Both sides of the trade must include at least one player.' };
  }

  const offeredValue = computeGroupValue(offeredPlayers);
  const requestedValue = computeGroupValue(requestedPlayers);

  // Value check: is what user asks for too expensive?
  const ratio = requestedValue / Math.max(1, offeredValue);
  if (ratio > VALUE_THRESHOLD) {
    return {
      accepts: false,
      reason: `The offer doesn't add up — you're asking for ${Math.round(requestedValue)} in value while offering ${Math.round(offeredValue)}. Sweeten the deal.`,
    };
  }

  // Roster size check for CPU team
  const cpuTeam = careerSave.state.teams.find((t) => t.id === cpuTeamId);
  const cpuRoster = cpuTeam?.roster ?? [];
  const cpuAfterTrade =
    cpuRoster.length - requestedPlayers.length + offeredPlayers.length;

  if (cpuAfterTrade > 15) {
    return {
      accepts: false,
      reason: 'This trade would put their roster over the 15-player limit.',
    };
  }
  if (cpuAfterTrade < 5) {
    return {
      accepts: false,
      reason: "This trade would leave their team short-handed — they won't agree to it.",
    };
  }

  // Stochastic element: even fair trades have a small chance of rejection
  const seed = `${careerSave.id}:${careerSave.state.season}:${careerSave.state.week}:trade:${cpuTeamId}`;
  const roll = stableInt(seed, 0, 99);

  // Need bonus: CPU is more willing if they need your position
  const needBonus = averagePositionNeed(offeredPlayers, cpuRoster) * 5;
  const acceptThreshold = 82 + needBonus; // base 82% accept if value checks pass

  if (roll >= acceptThreshold) {
    return {
      accepts: false,
      reason: "They considered it but decided to hold on to their players for now.",
    };
  }

  return { accepts: true, reason: 'Trade accepted.' };
}

// ---------------------------------------------------------------------------
// Execute trade
// ---------------------------------------------------------------------------

function movePlayers(
  allPlayers: Player[],
  playerIds: string[],
  fromTeamId: string,
  toTeamId: string,
  toTeamName: string,
): Player[] {
  return allPlayers.map((p) => {
    if (playerIds.includes(p.id)) {
      return { ...p, teamId: toTeamId };
    }
    return p;
  });
}

function movePlayersOnRoster(
  teams: CareerSave['state']['teams'],
  playerIds: string[],
  fromTeamId: string,
  toTeamId: string,
): CareerSave['state']['teams'] {
  return teams.map((team) => {
    if (team.id === fromTeamId) {
      return {
        ...team,
        roster: team.roster.filter((p) => !playerIds.includes(p.id)),
      };
    }
    if (team.id === toTeamId) {
      const playersToAdd = teams
        .find((t) => t.id === fromTeamId)
        ?.roster.filter((p) => playerIds.includes(p.id)) ?? [];
      return {
        ...team,
        roster: [
          ...team.roster,
          ...playersToAdd.map((p) => ({ ...p, teamId: toTeamId })),
        ],
      };
    }
    return team;
  });
}

export function executeTrade(
  careerSave: CareerSave,
  offeredPlayerIds: string[],   // user gives these
  requestedPlayerIds: string[], // user gets these
  cpuTeamId: string,
): TradeProposalResult {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) {
    const rec: TradeRecord = {
      id: `trade_${Date.now()}`,
      season: careerSave.state.season,
      week: careerSave.state.week,
      offeredPlayerIds,
      offeredPlayerNames: [],
      requestedPlayerIds,
      requestedPlayerNames: [],
      cpuTeamId,
      cpuTeamName: '',
      outcome: 'rejected',
      rejectionReason: 'No team selected.',
    };
    return { ok: false, outcome: 'rejected', message: 'No team selected.', nextCareerSave: careerSave, record: rec };
  }

  const userTeamId = selectedTeam.id;
  const cpuTeam = careerSave.state.teams.find((t) => t.id === cpuTeamId);

  const offeredPlayers = selectedTeam.roster.filter((p) => offeredPlayerIds.includes(p.id));
  const requestedPlayers = cpuTeam?.roster.filter((p) => requestedPlayerIds.includes(p.id)) ?? [];

  const decision = evaluateCpuTradeAcceptance(careerSave, offeredPlayers, requestedPlayers, cpuTeamId);

  const record: TradeRecord = {
    id: `trade_${careerSave.state.season}_${careerSave.state.week}_${Date.now()}`,
    season: careerSave.state.season,
    week: careerSave.state.week,
    offeredPlayerIds,
    offeredPlayerNames: offeredPlayers.map((p) => p.name),
    requestedPlayerIds,
    requestedPlayerNames: requestedPlayers.map((p) => p.name),
    cpuTeamId,
    cpuTeamName: cpuTeam?.name ?? cpuTeamId,
    outcome: decision.accepts ? 'accepted' : 'rejected',
    rejectionReason: decision.accepts ? undefined : decision.reason,
  };

  if (!decision.accepts) {
    const existing = careerSave.state.tradeHistory ?? [];
    return {
      ok: false,
      outcome: 'rejected',
      message: decision.reason,
      nextCareerSave: {
        ...careerSave,
        state: { ...careerSave.state, tradeHistory: [...existing, record] },
      },
      record,
    };
  }

  // Apply the swap
  let teams = movePlayersOnRoster(careerSave.state.teams, offeredPlayerIds, userTeamId, cpuTeamId);
  teams = movePlayersOnRoster(teams, requestedPlayerIds, cpuTeamId, userTeamId);

  let players = movePlayers(careerSave.state.players, offeredPlayerIds, userTeamId, cpuTeamId, cpuTeam?.name ?? '');
  players = movePlayers(players, requestedPlayerIds, cpuTeamId, userTeamId, selectedTeam.name);

  const existing = careerSave.state.tradeHistory ?? [];
  const nextCareerSave: CareerSave = {
    ...careerSave,
    state: {
      ...careerSave.state,
      teams,
      players,
      tradeHistory: [...existing, record],
    },
  };

  return {
    ok: true,
    outcome: 'accepted',
    message: `Trade accepted! ${requestedPlayers.map((p) => p.name).join(', ')} join your team.`,
    nextCareerSave,
    record,
  };
}
