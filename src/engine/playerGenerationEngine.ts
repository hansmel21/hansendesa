import type { PlayerSeed } from '../data/initialPlayers';
import type { Player, SeasonPlayerStats } from '../models/Player';
import type { Archetype, LeagueLevel, Position } from '../models/Ratings';
import { clampRating } from '../utils/math';
import { hashString, stableInt } from '../utils/random';
import { buildPlayerProfile, type BuildPlayerProfileInput } from './ratingsEngine';

const AVATAR_BACKGROUNDS = [
  'linear-gradient(135deg,#3B82F6,#1D4ED8)',
  'linear-gradient(135deg,#8B5CF6,#6D28D9)',
  'linear-gradient(135deg,#10B981,#059669)',
  'linear-gradient(135deg,#EF4444,#B91C1C)',
  'linear-gradient(135deg,#F59E0B,#D97706)',
  'linear-gradient(135deg,#0EA5E9,#0369A1)',
  'linear-gradient(135deg,#22C55E,#15803D)',
];

const COUNTRY_ORIGIN_LABELS: Record<string, string[]> = {
  Spain: ['Madrid', 'Barcelona', 'Valencia', 'Malaga', 'Sevilla', 'Bilbao', 'Zaragoza', 'Granada', 'Pamplona'],
  Serbia: ['Belgrade', 'Novi Sad', 'Nis'],
  Montenegro: ['Podgorica', 'Bar'],
  Croatia: ['Zagreb', 'Split'],
  Lithuania: ['Vilnius', 'Kaunas'],
  France: ['Paris', 'Lyon', 'Marseille'],
  Italy: ['Rome', 'Bologna', 'Milan'],
  Germany: ['Berlin', 'Munich', 'Hamburg'],
  Argentina: ['Buenos Aires', 'Cordoba'],
  Brazil: ['Sao Paulo', 'Rio'],
  Turkey: ['Istanbul', 'Ankara'],
  USA: ['Chicago', 'Dallas', 'Atlanta'],
  Lebanon: ['Beirut'],
};

export interface PlayerGenerationContext {
  teamId?: string;
  leagueLevel?: LeagueLevel;
  role?: Player['role'];
  country?: string;
  meta?: string;
  avatar?: string;
  avatarBackground?: string;
}

export interface GeneratePlayerFromSeedOptions extends PlayerGenerationContext {
  profileSeed?: string;
  offenseBoost?: number;
  defenseBoost?: number;
  primaryArchetype?: Archetype | null;
  secondaryPosition?: Position | null;
  secondaryArchetype?: Archetype | null;
  includeSeasonStats?: boolean;
}

export interface ProceduralPlayerInput extends PlayerGenerationContext {
  id: string;
  seed?: string;
  name: string;
  age: number;
  position: Position;
  overallSeed?: number | null;
  potentialSeed?: number | null;
  primaryArchetype?: Archetype | null;
  secondaryPosition?: Position | null;
  secondaryArchetype?: Archetype | null;
  offenseBoost?: number;
  defenseBoost?: number;
  includeSeasonStats?: boolean;
}

export function createEmptySeasonPlayerStats(): SeasonPlayerStats {
  return {
    games: 0,
    minutes: 0,
    points: 0,
    rebounds: 0,
    assists: 0,
    steals: 0,
    blocks: 0,
    turnovers: 0,
    fouls: 0,
    fgm: 0,
    fga: 0,
    tpm: 0,
    tpa: 0,
    ftm: 0,
    fta: 0,
  };
}

export function getPlayerInitials(name: string): string {
  const initials = (name || '??')
    .split(' ')
    .map((part) => part[0] || '')
    .join('')
    .toUpperCase()
    .slice(0, 2);
  return initials || '??';
}

export function getPlayerAvatarBackground(seed: string): string {
  return AVATAR_BACKGROUNDS[hashString(seed) % AVATAR_BACKGROUNDS.length];
}

function pickStableValue<T>(seed: string, items: readonly T[]): T {
  return items[hashString(seed) % items.length];
}

function buildDefaultMeta(seed: string, country: string | undefined, age: number): string {
  const originPool = (country && COUNTRY_ORIGIN_LABELS[country]) || (country ? [country] : ['Europe']);
  const origin = pickStableValue(`${seed}:origin`, originPool);
  const yearsPro = Math.max(0, age - 21);
  if (yearsPro <= 0) {
    return `${origin} · Rookie`;
  }
  return `${origin} · ${yearsPro} yr${yearsPro === 1 ? '' : 's'} pro`;
}

function buildPlayerFromProfile(
  input: ProceduralPlayerInput,
  profileInput: BuildPlayerProfileInput,
): Player {
  const profile = buildPlayerProfile(profileInput);
  const summary = profile.summaryRatings;
  return {
    id: input.id,
    name: input.name,
    age: input.age,
    country: input.country,
    developmentAgeCap: profile.developmentAgeCap,
    primaryPosition: profile.primaryPosition,
    secondaryPosition: profile.secondaryPosition || undefined,
    primaryArchetype: profile.primaryArchetype,
    secondaryArchetype: profile.secondaryArchetype || undefined,
    talentTier: profile.talentTier,
    ratings: profile.ratings,
    overallRating: summary.overallRating,
    offenseRating: summary.offenseRating,
    defenseRating: summary.defenseRating,
    athleticismRating: summary.athleticismRating,
    potentialRating: summary.potentialRating,
    teamId: input.teamId,
    leagueLevel: input.leagueLevel,
    role: input.role,
    avatar: input.avatar || getPlayerInitials(input.name),
    avatarBackground: input.avatarBackground || getPlayerAvatarBackground(input.seed || input.id),
    meta: input.meta || buildDefaultMeta(input.seed || input.id, input.country, input.age),
    seasonStats: input.includeSeasonStats === false ? undefined : createEmptySeasonPlayerStats(),
  };
}

export function generatePlayerFromSeed(seedPlayer: PlayerSeed, options: GeneratePlayerFromSeedOptions = {}): Player {
  const seed = options.profileSeed || seedPlayer.id;
  return buildPlayerFromProfile(
    {
      id: seedPlayer.id,
      seed,
      name: seedPlayer.name,
      age: seedPlayer.age,
      position: seedPlayer.position,
      overallSeed: seedPlayer.overallSeed,
      potentialSeed: seedPlayer.potentialSeed ?? null,
      teamId: options.teamId ?? seedPlayer.teamId,
      leagueLevel: options.leagueLevel,
      role: options.role ?? seedPlayer.role,
      country: options.country ?? seedPlayer.country,
      avatar: options.avatar ?? seedPlayer.avatar,
      avatarBackground: options.avatarBackground ?? seedPlayer.avatarBackground,
      meta: options.meta ?? seedPlayer.meta,
      includeSeasonStats: options.includeSeasonStats,
    },
    {
      seed,
      position: seedPlayer.position,
      age: seedPlayer.age,
      overallSeed: seedPlayer.overallSeed,
      potentialSeed: seedPlayer.potentialSeed ?? null,
      offenseBoost: options.offenseBoost || 0,
      defenseBoost: options.defenseBoost || 0,
      primaryArchetype: options.primaryArchetype ?? null,
      secondaryPosition: options.secondaryPosition,
      secondaryArchetype: options.secondaryArchetype,
    },
  );
}

export function estimatePotentialSeed(seed: string, age: number, overallSeed: number): number {
  const ageCurveBoost = age <= 19 ? 11 : age <= 22 ? 7 : age <= 25 ? 3 : age >= 30 ? -4 : 0;
  return clampRating(overallSeed + ageCurveBoost + stableInt(`${seed}:potentialCurve`, 1, 10), 45, 99);
}

export function generateProceduralPlayer(input: ProceduralPlayerInput): Player {
  const seed = input.seed || input.id;
  const overallSeed =
    input.overallSeed ??
    clampRating(68 + stableInt(`${seed}:overall`, -8, 11), 45, 99);
  const potentialSeed = input.potentialSeed ?? estimatePotentialSeed(seed, input.age, overallSeed);
  return buildPlayerFromProfile(
    {
      ...input,
      seed,
      overallSeed,
      potentialSeed,
    },
    {
      seed,
      position: input.position,
      age: input.age,
      overallSeed,
      potentialSeed,
      offenseBoost: input.offenseBoost || 0,
      defenseBoost: input.defenseBoost || 0,
      primaryArchetype: input.primaryArchetype ?? null,
      secondaryPosition: input.secondaryPosition,
      secondaryArchetype: input.secondaryArchetype,
    },
  );
}
