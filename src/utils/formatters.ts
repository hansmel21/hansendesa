export function ratingToLetter(value: number): string {
  if (value >= 97) return 'A+';
  if (value >= 93) return 'A';
  if (value >= 90) return 'A-';
  if (value >= 87) return 'B+';
  if (value >= 83) return 'B';
  if (value >= 80) return 'B-';
  if (value >= 77) return 'C+';
  if (value >= 73) return 'C';
  if (value >= 70) return 'C-';
  if (value >= 67) return 'D+';
  if (value >= 63) return 'D';
  return 'D-';
}

export function formatSeasonLabel(season: number): string {
  return `${season}-${String(season + 1).slice(-2)}`;
}

export function formatCurrencyMillions(value: number): string {
  return `€${(value / 1_000_000).toFixed(1)}M`;
}

export function getInitials(name: string): string {
  return (name || '??')
    .split(' ')
    .filter(Boolean)
    .map((segment) => segment[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

/** Returns a 2-3 character monogram from a team or player name (first 3 chars of first word). */
export function getMonogram(name: string): string {
  return (name || '??').trim().slice(0, 3).toUpperCase();
}

