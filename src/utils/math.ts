export function clampNumber(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function clampRating(value: number, min = 40, max = 99): number {
  return clampNumber(Math.round(value), min, max);
}

export function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

export function average(values: number[]): number {
  return values.length ? sum(values) / values.length : 0;
}

export function weightedAverage(entries: Array<{ value: number; weight: number }>, knownTotalWeight?: number): number {
  const totalWeight = knownTotalWeight ?? entries.reduce((sumWeight, entry) => sumWeight + entry.weight, 0);
  if (!totalWeight) {
    return 0;
  }
  return entries.reduce((sumValue, entry) => sumValue + entry.value * entry.weight, 0) / totalWeight;
}

export function allocateIntegerShares(total: number, weights: number[]): number[] {
  if (!weights.length) {
    return [];
  }
  const safeWeights = weights.map((weight) => Math.max(0, weight));
  const weightTotal = sum(safeWeights);
  if (!weightTotal) {
    const evenBase = Math.floor(total / weights.length);
    const remainder = total - evenBase * weights.length;
    return weights.map((_, index) => evenBase + (index < remainder ? 1 : 0));
  }
  const rawShares = safeWeights.map((weight) => (weight / weightTotal) * total);
  const ints = rawShares.map((value) => Math.floor(value));
  let remaining = total - sum(ints);
  rawShares
    .map((value, index) => ({ index, fraction: value - ints[index] }))
    .sort((left, right) => right.fraction - left.fraction)
    .forEach(({ index }) => {
      if (remaining > 0) {
        ints[index] += 1;
        remaining -= 1;
      }
    });
  return ints;
}
