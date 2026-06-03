import type { CareerSave } from '../models/CareerSave';
import type { Player } from '../models/Player';
import { getSelectedTeamFromCareerSave } from '../state/careerStore';
import { stableInt } from '../utils/random';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Soft salary cap in euros. Going over triggers luxury tax but is legal. */
export const SALARY_CAP = 12_000_000;

/** Luxury tax threshold — paying more than this triggers 1.5× tax on the excess. */
export const LUXURY_TAX_THRESHOLD = 14_000_000;

/** Hard floor — teams cannot drop below this payroll (not enforced in MVP). */
export const SALARY_FLOOR = 6_000_000;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface PlayerExtensionOffer {
  id: string;
  playerId: string;
  playerName: string;
  season: number;
  weekOffered: number;
  years: number;
  annualSalary: number;
  status: 'pending' | 'accepted' | 'rejected';
}

export interface CapSummary {
  totalPayroll: number;
  capRoom: number;            // positive = under cap, negative = over cap
  isOverCap: boolean;
  luxuryTaxOwed: number;
  playerCount: number;
  topEarners: { name: string; salary: number; ovr: number }[];
}

// ---------------------------------------------------------------------------
// Salary derivation
// ---------------------------------------------------------------------------

/**
 * Derive a player's implied salary from OVR + age if not explicitly set.
 * Scale: ~200K for a 55 OVR rookie, ~2M for a 90 OVR star.
 * Rounded to nearest 25 000.
 */
export function derivePlayerSalary(player: Player): number {
  if (player.salary && player.salary > 0) return player.salary;
  const ovr = player.ovr ?? 60;
  const age = player.age ?? 25;
  // Base curve
  const base = Math.max(0, ovr - 55) * 60_000 + 180_000;
  // Age modifier: slight discount for very young prospects, premium for veterans
  const ageMod = age < 22 ? 0.85 : age > 30 ? 1.08 : 1.0;
  const raw = base * ageMod;
  // Round to nearest 25K
  return Math.max(100_000, Math.round(raw / 25_000) * 25_000);
}

/**
 * Fair market salary for an extension — what a player *thinks* they're worth.
 * Stars demand a premium; cheaper players are easier to extend.
 */
export function computeFairExtensionSalary(player: Player): number {
  const current = derivePlayerSalary(player);
  const ovrBonus = player.ovr && player.ovr >= 80 ? 1.12 : 1.0;
  return Math.round((current * ovrBonus) / 25_000) * 25_000;
}

// ---------------------------------------------------------------------------
// Cap calculations
// ---------------------------------------------------------------------------

export function getTeamPayroll(roster: Player[]): number {
  return roster.reduce((sum, p) => sum + derivePlayerSalary(p), 0);
}

export function getCapRoom(payroll: number): number {
  return SALARY_CAP - payroll;
}

export function getLuxuryTaxOwed(payroll: number): number {
  if (payroll <= LUXURY_TAX_THRESHOLD) return 0;
  return Math.round((payroll - LUXURY_TAX_THRESHOLD) * 1.5);
}

export function buildCapSummary(roster: Player[]): CapSummary {
  const totalPayroll = getTeamPayroll(roster);
  const capRoom = getCapRoom(totalPayroll);
  const luxuryTaxOwed = getLuxuryTaxOwed(totalPayroll);

  const topEarners = [...roster]
    .sort((a, b) => derivePlayerSalary(b) - derivePlayerSalary(a))
    .slice(0, 8)
    .map((p) => ({ name: p.name, salary: derivePlayerSalary(p), ovr: p.ovr ?? 0 }));

  return {
    totalPayroll,
    capRoom,
    isOverCap: totalPayroll > SALARY_CAP,
    luxuryTaxOwed,
    playerCount: roster.length,
    topEarners,
  };
}

// ---------------------------------------------------------------------------
// Extension offers
// ---------------------------------------------------------------------------

/** Propose a contract extension to a player on your roster. */
export function proposeExtension(
  careerSave: CareerSave,
  playerId: string,
  years: number,
  annualSalary: number,
): { ok: boolean; message: string; nextCareerSave: CareerSave } {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) {
    return { ok: false, message: 'No team selected.', nextCareerSave: careerSave };
  }

  const player = selectedTeam.roster.find((p) => p.id === playerId);
  if (!player) {
    return { ok: false, message: 'Player not on your roster.', nextCareerSave: careerSave };
  }

  // Check for existing pending offer
  const existing = (careerSave.state.extensionOffers ?? []).find(
    (o) => o.playerId === playerId && o.status === 'pending',
  );
  if (existing) {
    return { ok: false, message: `${player.name} already has a pending extension offer.`, nextCareerSave: careerSave };
  }

  const offer: PlayerExtensionOffer = {
    id: `ext_${careerSave.state.season}_${careerSave.state.week}_${playerId}`,
    playerId,
    playerName: player.name,
    season: careerSave.state.season,
    weekOffered: careerSave.state.week,
    years,
    annualSalary,
    status: 'pending',
  };

  const nextOffers = [...(careerSave.state.extensionOffers ?? []), offer];
  const nextCareerSave: CareerSave = {
    ...careerSave,
    state: { ...careerSave.state, extensionOffers: nextOffers },
  };

  return { ok: true, message: `Extension offer sent to ${player.name}.`, nextCareerSave };
}

/** Resolve a pending extension offer — CPU player accepts/rejects based on value vs fair market. */
export function resolveExtensionOffer(
  careerSave: CareerSave,
  offerId: string,
): { ok: boolean; accepted: boolean; message: string; nextCareerSave: CareerSave } {
  const offer = (careerSave.state.extensionOffers ?? []).find((o) => o.id === offerId);
  if (!offer || offer.status !== 'pending') {
    return { ok: false, accepted: false, message: 'Offer not found.', nextCareerSave: careerSave };
  }

  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  const player = selectedTeam?.roster.find((p) => p.id === offer.playerId);
  if (!player) {
    return { ok: false, accepted: false, message: 'Player no longer on roster.', nextCareerSave: careerSave };
  }

  const fairSalary = computeFairExtensionSalary(player);
  const ratio = offer.annualSalary / fairSalary;

  // Accept threshold: player accepts if offered >= 90% of fair market
  // Stochastic: below 90% they might still accept with some probability
  const seed = `${careerSave.id}:${careerSave.state.season}:ext:${offerId}`;
  const roll = stableInt(seed, 0, 99);

  let accepted: boolean;
  let reason: string;

  if (ratio >= 0.9) {
    // Fair offer — accept unless very rare holdout (5%)
    accepted = roll < 95;
    reason = accepted
      ? `${player.name} accepts the ${offer.years}-year extension.`
      : `${player.name} turned down the offer — they want to test free agency.`;
  } else if (ratio >= 0.75) {
    // Below market — 40% accept
    accepted = roll < 40;
    reason = accepted
      ? `${player.name} accepts, though the offer was below their market value.`
      : `${player.name} rejected the extension — the offer (€${(offer.annualSalary / 1e6).toFixed(1)}M) is below their fair value of €${(fairSalary / 1e6).toFixed(1)}M.`;
  } else {
    // Insult offer — almost always reject
    accepted = roll < 10;
    reason = accepted
      ? `${player.name} surprisingly accepted despite the below-market offer.`
      : `${player.name} firmly rejected the extension — the offer is far below their market rate of €${(fairSalary / 1e6).toFixed(1)}M.`;
  }

  // Update the offer record
  const nextOffers = (careerSave.state.extensionOffers ?? []).map((o) =>
    o.id === offerId ? { ...o, status: accepted ? 'accepted' : 'rejected' } as PlayerExtensionOffer : o,
  );

  // If accepted, update player's salary and contract years
  let nextPlayers = careerSave.state.players;
  let nextTeams = careerSave.state.teams;

  if (accepted) {
    nextPlayers = careerSave.state.players.map((p) =>
      p.id === offer.playerId
        ? { ...p, salary: offer.annualSalary, contractYearsRemaining: offer.years }
        : p,
    );
    nextTeams = careerSave.state.teams.map((team) => ({
      ...team,
      roster: team.roster.map((p) =>
        p.id === offer.playerId
          ? { ...p, salary: offer.annualSalary, contractYearsRemaining: offer.years }
          : p,
      ),
    }));
  }

  const nextCareerSave: CareerSave = {
    ...careerSave,
    state: {
      ...careerSave.state,
      extensionOffers: nextOffers,
      players: nextPlayers,
      teams: nextTeams,
    },
  };

  return { ok: true, accepted, message: reason, nextCareerSave };
}

// ---------------------------------------------------------------------------
// Weekly sponsor income (bonus event)
// ---------------------------------------------------------------------------

/** Called weekly — returns a small sponsor bonus when team wins. */
export function getWeeklySponsorIncome(careerSave: CareerSave): number {
  const completedThisSeason = careerSave.state.completedGames.filter(
    (g) => g.season === careerSave.state.season,
  );
  const userTeamId = careerSave.selectedTeamId;
  const wins = completedThisSeason.filter(
    (g) => g.winnerTeamId === userTeamId,
  ).length;

  // Base: 50K/win — rough attendance / sponsorship proxy
  return wins * 50_000;
}

// ---------------------------------------------------------------------------
// Formatting helpers
// ---------------------------------------------------------------------------

export function formatSalary(amount: number): string {
  if (amount >= 1_000_000) {
    return `€${(amount / 1_000_000).toFixed(2)}M`;
  }
  return `€${(amount / 1_000).toFixed(0)}K`;
}
