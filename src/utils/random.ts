export function hashString(input: string): number {
  let hash = 0;
  for (let index = 0; index < input.length; index += 1) {
    hash = (hash << 5) - hash + input.charCodeAt(index);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function stableUnit(seed: string): number {
  return (hashString(seed) % 10000) / 9999;
}

export function stableInt(seed: string, min: number, max: number): number {
  return Math.round(min + stableUnit(seed) * (max - min));
}

export interface RandomSource {
  next: () => number;
}

export const defaultRandomSource: RandomSource = {
  next: () => Math.random(),
};

export function createSeededRandom(seed: string): RandomSource {
  let state = hashString(seed) || 1;

  return {
    next: () => {
      state += 0x6d2b79f5;
      let value = state;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    },
  };
}

export function randomBetween(min: number, max: number, rng: RandomSource = defaultRandomSource): number {
  return rng.next() * (max - min) + min;
}

export function pickRandom<T>(items: T[], rng: RandomSource = defaultRandomSource): T | undefined {
  return items.length ? items[Math.floor(rng.next() * items.length)] : undefined;
}

export interface WeightedItem<T> {
  value: T;
  weight: number;
}

export function pickWeighted<T>(items: Array<WeightedItem<T>>, rng: RandomSource = defaultRandomSource): T | undefined {
  const total = items.reduce((sum, item) => sum + Math.max(0, item.weight), 0);
  if (!items.length || total <= 0) {
    return items[items.length - 1]?.value;
  }
  let roll = rng.next() * total;
  for (const item of items) {
    roll -= Math.max(0, item.weight);
    if (roll <= 0) {
      return item.value;
    }
  }
  return items[items.length - 1]?.value;
}

export function pickWeightedStable<T>(seed: string, items: Array<WeightedItem<T>>): T | undefined {
  const total = items.reduce((sum, item) => sum + Math.max(0, item.weight), 0);
  if (!items.length || total <= 0) {
    return items[items.length - 1]?.value;
  }
  let roll = stableUnit(seed) * total;
  for (const item of items) {
    roll -= Math.max(0, item.weight);
    if (roll <= 0) {
      return item.value;
    }
  }
  return items[items.length - 1]?.value;
}
