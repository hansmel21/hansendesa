import type { PlayerSeed } from '../data/initialPlayers';
import type { TeamSeed } from '../data/initialTeams';
import type { Player } from '../models/Player';
import type { LeagueLevel, Position } from '../models/Ratings';
import { clampRating } from '../utils/math';
import { hashString, stableInt } from '../utils/random';
import { generatePlayerFromSeed, generateProceduralPlayer } from './playerGenerationEngine';

const PRIMARY_LEAGUE_COUNTRIES = ['Spain', 'Serbia', 'France', 'Argentina', 'Croatia', 'Lithuania', 'USA', 'Brazil'] as const;
const SECONDARY_LEAGUE_COUNTRIES = ['Spain', 'Spain', 'Serbia', 'France', 'Croatia', 'Argentina', 'Brazil'] as const;

const NAME_POOLS: Record<string, { first: string[]; last: string[] }> = {
  Spain: {
    first: ['Carlos', 'Juan', 'Miguel', 'Fernando', 'Diego', 'Alejandro', 'Toni', 'Iker', 'Pau', 'Luis', 'Javier', 'Sergio'],
    last: ['Garcia', 'Rodriguez', 'Lopez', 'Martinez', 'Gonzalez', 'Perez', 'Ruiz', 'Morales', 'Beltran', 'Navarro', 'Blanco', 'Sanchez'],
  },
  Serbia: {
    first: ['Luka', 'Nikola', 'Dusan', 'Stefan', 'Marko', 'Bogdan'],
    last: ['Savic', 'Ilic', 'Jovic', 'Petrovic', 'Markovic', 'Radic'],
  },
  France: {
    first: ['Lucas', 'Hugo', 'Theo', 'Mathis', 'Enzo'],
    last: ['Dubois', 'Moreau', 'Lambert', 'Roux', 'Laurent'],
  },
  Argentina: {
    first: ['Mateo', 'Santiago', 'Franco', 'Tomas', 'Bruno'],
    last: ['Fernandez', 'Alvarez', 'Romero', 'Acosta', 'Molina'],
  },
  Croatia: {
    first: ['Ivan', 'Marin', 'Ante', 'Luka', 'Filip'],
    last: ['Kovacic', 'Peric', 'Babic', 'Simic', 'Bozic'],
  },
  Lithuania: {
    first: ['Mantas', 'Jonas', 'Rokas', 'Domantas', 'Tadas'],
    last: ['Kazlauskas', 'Jankauskas', 'Sabonis', 'Petrauskas', 'Butkus'],
  },
  USA: {
    first: ['Marcus', 'Darius', 'Jalen', 'Malik', 'Tyrese'],
    last: ['Johnson', 'Miller', 'Robinson', 'Davis', 'Harris'],
  },
  Brazil: {
    first: ['Joao', 'Lucas', 'Mateus', 'Caio', 'Bruno'],
    last: ['Silva', 'Souza', 'Oliveira', 'Costa', 'Santos'],
  },
};

const ROLE_OVR_OFFSETS: Record<NonNullable<Player['role']>, number> = {
  starter: 7,
  bench: 0,
  warmer: -6,
};

const LEAGUE_BASE_OVR: Record<LeagueLevel, number> = {
  primary: 67,
  secondary: 61,
};

const POSITION_ORDER: Position[] = ['PG', 'SG', 'SF', 'PF', 'C'];
const ROLE_ORDER: Array<NonNullable<Player['role']>> = ['starter', 'bench', 'warmer'];

export interface RosterSlotTemplate {
  position: Position;
  role: NonNullable<Player['role']>;
  ageMin: number;
  ageMax: number;
  overallVariance: number;
}

export const DEFAULT_FULL_ROSTER_TEMPLATE: RosterSlotTemplate[] = [
  { position: 'PG', role: 'starter', ageMin: 24, ageMax: 31, overallVariance: 4 },
  { position: 'SG', role: 'starter', ageMin: 23, ageMax: 31, overallVariance: 4 },
  { position: 'SF', role: 'starter', ageMin: 24, ageMax: 31, overallVariance: 4 },
  { position: 'PF', role: 'starter', ageMin: 24, ageMax: 32, overallVariance: 4 },
  { position: 'C', role: 'starter', ageMin: 25, ageMax: 32, overallVariance: 4 },
  { position: 'PG', role: 'bench', ageMin: 22, ageMax: 29, overallVariance: 4 },
  { position: 'SG', role: 'bench', ageMin: 22, ageMax: 29, overallVariance: 4 },
  { position: 'SF', role: 'bench', ageMin: 22, ageMax: 30, overallVariance: 4 },
  { position: 'PF', role: 'bench', ageMin: 23, ageMax: 31, overallVariance: 4 },
  { position: 'C', role: 'bench', ageMin: 24, ageMax: 32, overallVariance: 4 },
  { position: 'PG', role: 'warmer', ageMin: 19, ageMax: 24, overallVariance: 3 },
  { position: 'SF', role: 'warmer', ageMin: 20, ageMax: 25, overallVariance: 3 },
  { position: 'C', role: 'warmer', ageMin: 19, ageMax: 24, overallVariance: 3 },
];

export interface CreateRosterFromSeedsOptions {
  teamId?: string;
  leagueLevel?: LeagueLevel;
  includeSeasonStats?: boolean;
}

export interface GenerateTeamRosterInput extends CreateRosterFromSeedsOptions {
  teamId: string;
  teamName: string;
  leagueLevel: LeagueLevel;
  rosterTemplate?: RosterSlotTemplate[];
  seededPlayers?: PlayerSeed[];
}

function pickStableValue<T>(seed: string, items: readonly T[]): T {
  return items[hashString(seed) % items.length];
}

function getCountryPool(leagueLevel: LeagueLevel): readonly string[] {
  return leagueLevel === 'secondary' ? SECONDARY_LEAGUE_COUNTRIES : PRIMARY_LEAGUE_COUNTRIES;
}

function generateProceduralName(seed: string, country: string): string {
  const pool = NAME_POOLS[country] || NAME_POOLS.Spain;
  const first = pickStableValue(`${seed}:first`, pool.first);
  const last = pickStableValue(`${seed}:last`, pool.last);
  return `${first} ${last}`;
}

function generatePlayerId(teamId: string, position: Position, index: number): string {
  return `gen_${teamId}_${position.toLowerCase()}_${index + 1}`;
}

function sortRoster(players: Player[]): Player[] {
  return [...players].sort((left, right) => {
    const roleDiff = ROLE_ORDER.indexOf(left.role || 'bench') - ROLE_ORDER.indexOf(right.role || 'bench');
    if (roleDiff !== 0) {
      return roleDiff;
    }
    const positionDiff = POSITION_ORDER.indexOf(left.primaryPosition) - POSITION_ORDER.indexOf(right.primaryPosition);
    if (positionDiff !== 0) {
      return positionDiff;
    }
    return right.overallRating - left.overallRating;
  });
}

function getSlotOverallSeed(
  teamId: string,
  leagueLevel: LeagueLevel,
  slot: RosterSlotTemplate,
  index: number,
): number {
  const teamStrengthOffset = stableInt(`${teamId}:strength`, -2, 5);
  const slotBase = LEAGUE_BASE_OVR[leagueLevel] + ROLE_OVR_OFFSETS[slot.role] + teamStrengthOffset;
  return clampRating(slotBase + stableInt(`${teamId}:${slot.position}:${index}:ovr`, -slot.overallVariance, slot.overallVariance + 6), 52, 92);
}

export function createRosterFromSeeds(playerSeeds: PlayerSeed[], options: CreateRosterFromSeedsOptions = {}): Player[] {
  return sortRoster(
    playerSeeds.map((seedPlayer) =>
      generatePlayerFromSeed(seedPlayer, {
        teamId: options.teamId ?? seedPlayer.teamId,
        leagueLevel: options.leagueLevel,
        includeSeasonStats: options.includeSeasonStats,
      }),
    ),
  );
}

export function generateTeamRoster(input: GenerateTeamRosterInput): Player[] {
  const rosterTemplate = input.rosterTemplate || DEFAULT_FULL_ROSTER_TEMPLATE;
  const seededPlayers = input.seededPlayers || [];
  const seededRoster = createRosterFromSeeds(seededPlayers, {
    teamId: input.teamId,
    leagueLevel: input.leagueLevel,
    includeSeasonStats: input.includeSeasonStats,
  });
  const generatedPlayers = rosterTemplate.slice(seededRoster.length).map((slot, index) => {
    const slotSeed = `${input.teamId}:${slot.position}:${seededRoster.length + index}`;
    const age = stableInt(`${slotSeed}:age`, slot.ageMin, slot.ageMax);
    const overallSeed = getSlotOverallSeed(input.teamId, input.leagueLevel, slot, seededRoster.length + index);
    const country = pickStableValue(`${slotSeed}:country`, getCountryPool(input.leagueLevel));
    const name = generateProceduralName(slotSeed, country);
    const yearsPro = Math.max(0, age - 21);
    const meta = `${input.teamName} · ${yearsPro <= 0 ? 'Rookie' : `${yearsPro} yr${yearsPro === 1 ? '' : 's'} pro`}`;
    return generateProceduralPlayer({
      id: generatePlayerId(input.teamId, slot.position, seededRoster.length + index),
      seed: slotSeed,
      name,
      age,
      position: slot.position,
      overallSeed,
      country,
      teamId: input.teamId,
      leagueLevel: input.leagueLevel,
      role: slot.role,
      meta,
      includeSeasonStats: input.includeSeasonStats,
    });
  });
  return sortRoster([...seededRoster, ...generatedPlayers]);
}

export function generateRosterForTeamSeed(teamSeed: TeamSeed, seededPlayers: PlayerSeed[] = []): Player[] {
  return generateTeamRoster({
    teamId: teamSeed.id,
    teamName: teamSeed.name,
    leagueLevel: teamSeed.leagueLevel,
    seededPlayers,
  });
}
