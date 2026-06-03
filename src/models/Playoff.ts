export type PlayoffRound = 'cuartos' | 'semifinal' | 'final';

export interface PlayoffGame {
  gameNumber: number; // 1–5
  homeTeamId: string; // higher seed = home for games 1,2,5
  awayTeamId: string;
  homeScore: number | null;
  awayScore: number | null;
  winnerId: string | null;
  played: boolean;
}

export interface PlayoffSeries {
  id: string;
  round: PlayoffRound;
  position: number; // 0-3 for cuartos, 0-1 for semis, 0 for final
  higherSeedId: string;
  higherSeedName: string;
  higherSeed: number; // seeding rank 1-8
  lowerSeedId: string;
  lowerSeedName: string;
  lowerSeed: number;
  higherSeedWins: number;
  lowerSeedWins: number;
  games: PlayoffGame[];
  winnerId: string | null;
  winnerName: string | null;
  loserName: string | null;
  isUserSeries: boolean;
}

export interface PlayoffBracket {
  season: number;
  generatedAt: string;
  // Fixed ACB bracket: 4 QF series, 2 SF series, 1 Final
  cuartos: [PlayoffSeries, PlayoffSeries, PlayoffSeries, PlayoffSeries];
  semifinal: [PlayoffSeries, PlayoffSeries];
  final: PlayoffSeries;
  champion: { teamId: string; teamName: string } | null;
  currentRound: PlayoffRound | 'complete';
}
