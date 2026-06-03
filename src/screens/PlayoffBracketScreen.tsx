import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getRoundLabel, getUserActiveSeries } from '../engine/playoffEngine';
import type { CareerSave } from '../models/CareerSave';
import type { PlayoffSeries } from '../models/Playoff';
import { C, FONT_MONO } from '../theme';

interface Props {
  careerSave: CareerSave;
  onOpenSeries: (seriesId: string) => void;
  onBack: () => void;
  statusMessage?: string | null;
}

function SeriesCard({ series, onPress, isActive }: {
  series: PlayoffSeries;
  onPress?: () => void;
  isActive: boolean;
}) {
  const isDone = Boolean(series.winnerId);
  const isPending = !series.higherSeedId;
  const borderColor = isActive ? C.accent : isDone ? C.line : C.line;
  const accentBg = isActive ? C.accentSoft : 'transparent';

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.seriesCard,
        { borderColor, backgroundColor: pressed ? C.bg2 : C.bg1 },
        isActive && { borderColor: C.accent },
      ]}
    >
      {isActive ? (
        <View style={styles.activePill}>
          <Text style={styles.activePillText}>TU SERIE</Text>
        </View>
      ) : null}
      {isPending ? (
        <Text style={styles.pendingText}>Por determinar</Text>
      ) : (
        <>
          <TeamRow
            name={series.higherSeedName}
            seed={series.higherSeed}
            wins={series.higherSeedWins}
            isWinner={series.winnerId === series.higherSeedId}
          />
          <View style={styles.vsDivider} />
          <TeamRow
            name={series.lowerSeedName}
            seed={series.lowerSeed}
            wins={series.lowerSeedWins}
            isWinner={series.winnerId === series.lowerSeedId}
          />
          {isDone ? (
            <Text style={styles.seriesResult}>
              Gana {series.winnerName} ({series.higherSeedWins}-{series.lowerSeedWins})
            </Text>
          ) : series.higherSeedWins > 0 || series.lowerSeedWins > 0 ? (
            <Text style={styles.seriesProgress}>
              Serie {series.higherSeedWins}-{series.lowerSeedWins}
            </Text>
          ) : null}
        </>
      )}
    </Pressable>
  );
}

function TeamRow({ name, seed, wins, isWinner }: {
  name: string; seed: number; wins: number; isWinner: boolean;
}) {
  return (
    <View style={styles.teamRow}>
      <View style={styles.seedBadge}>
        <Text style={styles.seedText}>{seed}</Text>
      </View>
      <Text style={[styles.teamName, isWinner && { color: C.accent, fontWeight: '700' }]} numberOfLines={1}>
        {name}
      </Text>
      <View style={[styles.winsBadge, isWinner && { backgroundColor: C.accent }]}>
        <Text style={[styles.winsText, isWinner && { color: '#000' }]}>{wins}</Text>
      </View>
    </View>
  );
}

function RoundSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.roundSection}>
      <Text style={styles.roundLabel}>{title}</Text>
      {children}
    </View>
  );
}

export default function PlayoffBracketScreen({ careerSave, onOpenSeries, onBack, statusMessage }: Props) {
  const insets = useSafeAreaInsets();
  const bracket = careerSave.state.playoffBracket;
  const activeSeries = getUserActiveSeries(careerSave);

  if (!bracket) {
    return (
      <View style={[styles.container, { paddingTop: insets.top + 16 }]}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backText}>← Volver</Text>
        </Pressable>
        <Text style={styles.emptyText}>El cuadro de playoffs no está disponible todavía.</Text>
      </View>
    );
  }

  const roundLabel = getRoundLabel(bracket.currentRound);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backText}>← Volver</Text>
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Playoffs Liga Endesa</Text>
          <Text style={styles.headerSub}>
            {bracket.currentRound === 'complete'
              ? `Campeón: ${bracket.champion?.teamName ?? '—'}`
              : `Fase actual: ${roundLabel}`}
          </Text>
        </View>
      </View>

      {statusMessage ? (
        <View style={styles.statusBar}>
          <Text style={styles.statusText}>{statusMessage}</Text>
        </View>
      ) : null}

      {bracket.champion ? (
        <View style={styles.championBanner}>
          <Text style={styles.championLabel}>🏆 CAMPEÓN</Text>
          <Text style={styles.championName}>{bracket.champion.teamName}</Text>
        </View>
      ) : null}

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <RoundSection title="Cuartos de Final">
          {bracket.cuartos.map((s) => (
            <SeriesCard
              key={s.id}
              series={s}
              isActive={activeSeries?.id === s.id}
              onPress={s.isUserSeries && !s.winnerId ? () => onOpenSeries(s.id) : undefined}
            />
          ))}
        </RoundSection>

        <RoundSection title="Semifinales">
          {bracket.semifinal.map((s) => (
            <SeriesCard
              key={s.id}
              series={s}
              isActive={activeSeries?.id === s.id}
              onPress={s.isUserSeries && !s.winnerId ? () => onOpenSeries(s.id) : undefined}
            />
          ))}
        </RoundSection>

        <RoundSection title="Final">
          <SeriesCard
            series={bracket.final}
            isActive={activeSeries?.id === bracket.final.id}
            onPress={bracket.final.isUserSeries && !bracket.final.winnerId ? () => onOpenSeries(bracket.final.id) : undefined}
          />
        </RoundSection>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg0 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.line },
  headerTitle: { color: C.text0, fontSize: 17, fontWeight: '700' },
  headerSub: { color: C.text2, fontSize: 12, fontFamily: FONT_MONO, marginTop: 2 },
  backBtn: { paddingRight: 8 },
  backText: { color: C.accent, fontSize: 14, fontWeight: '600' },
  statusBar: { backgroundColor: C.accentSoft, paddingHorizontal: 20, paddingVertical: 8 },
  statusText: { color: C.accent, fontSize: 13 },
  scroll: { paddingBottom: 40 },
  championBanner: { backgroundColor: C.accentSoft, borderBottomWidth: 1, borderBottomColor: C.accent, paddingHorizontal: 20, paddingVertical: 14, alignItems: 'center', gap: 4 },
  championLabel: { color: C.accent, fontSize: 11, fontFamily: FONT_MONO, fontWeight: '700', letterSpacing: 1 },
  championName: { color: C.text0, fontSize: 22, fontWeight: '800' },
  roundSection: { paddingHorizontal: 16, paddingTop: 20, gap: 10 },
  roundLabel: { color: C.text2, fontSize: 11, fontFamily: FONT_MONO, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 2 },
  seriesCard: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 2 },
  activePill: { backgroundColor: C.accent, alignSelf: 'flex-start', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, marginBottom: 8 },
  activePillText: { color: '#000', fontSize: 10, fontFamily: FONT_MONO, fontWeight: '800', letterSpacing: 0.5 },
  teamRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  seedBadge: { width: 24, height: 24, borderRadius: 6, backgroundColor: C.bg3, alignItems: 'center', justifyContent: 'center' },
  seedText: { color: C.text2, fontSize: 11, fontFamily: FONT_MONO, fontWeight: '700' },
  teamName: { flex: 1, color: C.text0, fontSize: 14, fontWeight: '500' },
  winsBadge: { width: 28, height: 28, borderRadius: 8, backgroundColor: C.bg3, alignItems: 'center', justifyContent: 'center' },
  winsText: { color: C.text1, fontSize: 14, fontFamily: FONT_MONO, fontWeight: '700' },
  vsDivider: { height: 1, backgroundColor: C.line, marginVertical: 4 },
  seriesResult: { color: C.accent, fontSize: 11, fontFamily: FONT_MONO, marginTop: 6 },
  seriesProgress: { color: C.text2, fontSize: 11, fontFamily: FONT_MONO, marginTop: 6 },
  pendingText: { color: C.text3, fontSize: 13, fontStyle: 'italic', paddingVertical: 8 },
  emptyText: { color: C.text2, fontSize: 14, padding: 20 },
});
