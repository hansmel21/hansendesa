import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getNextPlayoffGame, getRoundLabel } from '../engine/playoffEngine';
import type { CareerSave } from '../models/CareerSave';
import type { PlayoffSeries } from '../models/Playoff';
import { C, FONT_MONO } from '../theme';

interface Props {
  careerSave: CareerSave;
  seriesId: string | null;
  onSimulateGame: () => void;
  onBack: () => void;
  statusMessage?: string | null;
}

function GameRow({ gameNumber, homeTeamName, awayTeamName, homeScore, awayScore, played }: {
  gameNumber: number;
  homeTeamName: string;
  awayTeamName: string;
  homeScore: number | null;
  awayScore: number | null;
  played: boolean;
}) {
  const isHomeWin = played && homeScore != null && awayScore != null && homeScore > awayScore;
  const isAwayWin = played && !isHomeWin && played;

  return (
    <View style={[styles.gameRow, { opacity: played ? 1 : 0.45 }]}>
      <Text style={styles.gameNum}>P{gameNumber}</Text>
      <Text style={[styles.gameName, isHomeWin && { color: C.accent }]} numberOfLines={1}>{homeTeamName}</Text>
      {played ? (
        <Text style={styles.gameScore}>{homeScore} – {awayScore}</Text>
      ) : (
        <Text style={styles.gameScorePending}>vs</Text>
      )}
      <Text style={[styles.gameName, styles.gameNameRight, isAwayWin && { color: C.accent }]} numberOfLines={1}>
        {awayTeamName}
      </Text>
    </View>
  );
}

export default function PlayoffSeriesScreen({ careerSave, seriesId, onSimulateGame, onBack, statusMessage }: Props) {
  const insets = useSafeAreaInsets();
  const bracket = careerSave.state.playoffBracket;

  const series: PlayoffSeries | null = bracket
    ? ([...bracket.cuartos, ...bracket.semifinal, bracket.final].find((s) => s.id === seriesId) ?? null)
    : null;

  if (!series) {
    return (
      <View style={[styles.container, { paddingTop: insets.top + 16 }]}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backText}>← Cuadro</Text>
        </Pressable>
        <Text style={styles.emptyText}>Serie no encontrada.</Text>
      </View>
    );
  }

  const nextGame = getNextPlayoffGame(series);
  const userTeamId = careerSave.state.controlledTeamId ?? careerSave.selectedTeamId;
  const isComplete = Boolean(series.winnerId);
  const userWon = isComplete && series.winnerId === userTeamId;
  const userLost = isComplete && series.winnerId !== userTeamId;
  const roundLabel = getRoundLabel(series.round);

  const getTeamName = (teamId: string) =>
    careerSave.state.teams.find((t) => t.id === teamId)?.name
    ?? (teamId === series.higherSeedId ? series.higherSeedName : series.lowerSeedName);

  const playedGames = series.games.filter((g) => g.played);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backText}>← Cuadro</Text>
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.roundLabel}>{roundLabel}</Text>
          <Text style={styles.headerTitle}>{series.higherSeedName} vs {series.lowerSeedName}</Text>
        </View>
      </View>

      {statusMessage ? (
        <View style={styles.statusBar}>
          <Text style={styles.statusText}>{statusMessage}</Text>
        </View>
      ) : null}

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Series scoreboard */}
        <View style={styles.scoreCard}>
          <View style={styles.scoreTeam}>
            <View style={[styles.seedPin, { backgroundColor: C.accent }]}>
              <Text style={styles.seedPinText}>{series.higherSeed}</Text>
            </View>
            <Text style={styles.scoreTeamName} numberOfLines={1}>{series.higherSeedName}</Text>
            <Text style={[styles.scoreNum, series.winnerId === series.higherSeedId && { color: C.accent }]}>
              {series.higherSeedWins}
            </Text>
          </View>
          <Text style={styles.scoreDash}>–</Text>
          <View style={[styles.scoreTeam, { flexDirection: 'row-reverse' }]}>
            <View style={styles.seedPin}>
              <Text style={styles.seedPinText}>{series.lowerSeed}</Text>
            </View>
            <Text style={styles.scoreTeamName} numberOfLines={1}>{series.lowerSeedName}</Text>
            <Text style={[styles.scoreNum, series.winnerId === series.lowerSeedId && { color: C.accent }]}>
              {series.lowerSeedWins}
            </Text>
          </View>
        </View>

        <Text style={styles.bestOfLabel}>Al mejor de 5 · Gana 3 partidos</Text>

        {/* Outcome */}
        {isComplete ? (
          <View style={[styles.outcomeCard, { borderColor: userWon ? C.accent : C.danger }]}>
            <Text style={[styles.outcomeText, { color: userWon ? C.accent : C.danger }]}>
              {userWon
                ? `¡${series.winnerName} avanza a la siguiente ronda!`
                : `${series.winnerName} gana la serie. El equipo queda eliminado.`}
            </Text>
          </View>
        ) : nextGame ? (
          <Pressable onPress={onSimulateGame} style={({ pressed }) => [styles.simBtn, pressed && { opacity: 0.8 }]}>
            <View style={{ gap: 3 }}>
              <Text style={styles.simBtnTitle}>Jugar Partido {nextGame.gameNumber}</Text>
              <Text style={styles.simBtnSub}>
                {getTeamName(nextGame.homeTeamId)} (Local) vs {getTeamName(nextGame.awayTeamId)} (Visitante)
              </Text>
            </View>
            <View style={styles.arrow} />
          </Pressable>
        ) : null}

        {/* Game log */}
        {playedGames.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Partidos Jugados</Text>
            <View style={styles.card}>
              {playedGames.map((g, i) => (
                <View key={g.gameNumber} style={[i < playedGames.length - 1 && styles.rowBorder]}>
                  <GameRow
                    gameNumber={g.gameNumber}
                    homeTeamName={getTeamName(g.homeTeamId)}
                    awayTeamName={getTeamName(g.awayTeamId)}
                    homeScore={g.homeScore}
                    awayScore={g.awayScore}
                    played={g.played}
                  />
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {/* Upcoming games */}
        {!isComplete ? (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Programa</Text>
            <View style={styles.card}>
              {series.games.filter((g) => !g.played).map((g, i, arr) => (
                <View key={g.gameNumber} style={[i < arr.length - 1 && styles.rowBorder]}>
                  <GameRow
                    gameNumber={g.gameNumber}
                    homeTeamName={getTeamName(g.homeTeamId)}
                    awayTeamName={getTeamName(g.awayTeamId)}
                    homeScore={null}
                    awayScore={null}
                    played={false}
                  />
                </View>
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg0 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.line },
  roundLabel: { color: C.accent, fontSize: 10, fontFamily: FONT_MONO, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  headerTitle: { color: C.text0, fontSize: 15, fontWeight: '700', marginTop: 2 },
  backBtn: { paddingRight: 8 },
  backText: { color: C.accent, fontSize: 14, fontWeight: '600' },
  statusBar: { backgroundColor: C.accentSoft, paddingHorizontal: 20, paddingVertical: 8 },
  statusText: { color: C.accent, fontSize: 13 },
  scroll: { paddingBottom: 40, gap: 0 },
  scoreCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 20, gap: 8 },
  scoreTeam: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  seedPin: { width: 26, height: 26, borderRadius: 8, backgroundColor: C.bg3, alignItems: 'center', justifyContent: 'center' },
  seedPinText: { color: C.text2, fontSize: 11, fontFamily: FONT_MONO, fontWeight: '700' },
  scoreTeamName: { flex: 1, color: C.text0, fontSize: 13, fontWeight: '500' },
  scoreNum: { color: C.text0, fontSize: 36, fontFamily: FONT_MONO, fontWeight: '800' },
  scoreDash: { color: C.text3, fontSize: 24, fontFamily: FONT_MONO, fontWeight: '300' },
  bestOfLabel: { color: C.text3, fontSize: 11, fontFamily: FONT_MONO, textAlign: 'center', marginBottom: 16 },
  simBtn: { marginHorizontal: 16, backgroundColor: C.accent, borderRadius: 14, padding: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  simBtnTitle: { color: '#000', fontSize: 16, fontWeight: '800' },
  simBtnSub: { color: 'rgba(0,0,0,0.6)', fontSize: 11, fontFamily: FONT_MONO, marginTop: 2 },
  arrow: { width: 0, height: 0, borderTopWidth: 6, borderBottomWidth: 6, borderLeftWidth: 10, borderTopColor: 'transparent', borderBottomColor: 'transparent', borderLeftColor: '#000' },
  outcomeCard: { marginHorizontal: 16, borderRadius: 12, borderWidth: 1.5, padding: 16, marginBottom: 8 },
  outcomeText: { fontSize: 14, fontWeight: '600', textAlign: 'center' },
  section: { paddingHorizontal: 16, paddingTop: 20, gap: 8 },
  sectionLabel: { color: C.text2, fontSize: 11, fontFamily: FONT_MONO, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase' },
  card: { backgroundColor: C.bg1, borderRadius: 14, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: C.line },
  gameRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, gap: 8 },
  gameNum: { color: C.text3, fontSize: 10, fontFamily: FONT_MONO, width: 20 },
  gameName: { flex: 1, color: C.text0, fontSize: 13, fontWeight: '500' },
  gameNameRight: { textAlign: 'right' },
  gameScore: { color: C.text0, fontSize: 13, fontFamily: FONT_MONO, fontWeight: '700', width: 60, textAlign: 'center' },
  gameScorePending: { color: C.text3, fontSize: 13, fontFamily: FONT_MONO, width: 60, textAlign: 'center' },
  emptyText: { color: C.text2, fontSize: 14, padding: 20 },
});
