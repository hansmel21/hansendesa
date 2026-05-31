import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import AppShell from '../components/AppShell';
import { getSelectedTeamGameHistory } from '../engine/gameHistoryEngine';
import { getScheduledGamePreview } from '../engine/scheduleEngine';
import type { CareerSave } from '../models/CareerSave';

const C = { bg0: '#08080A', bg1: '#101013', bg2: '#16161A', bg3: '#1D1D22', line: 'rgba(255,255,255,0.07)', text0: '#F5F5F7', text1: 'rgba(245,245,247,0.66)', text2: 'rgba(245,245,247,0.40)', text3: 'rgba(245,245,247,0.26)', accent: '#E76A33', accentSoft: 'rgba(231,106,51,0.14)', success: '#5BB389', successSoft: 'rgba(91,179,137,0.14)', danger: '#E26060', dangerSoft: 'rgba(226,96,96,0.14)' };
const FONT_MONO = 'monospace';

const bottomNavItems = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'team', label: 'Team' },
  { key: 'week', label: 'Week' },
  { key: 'recruiting', label: 'Scouting' },
  { key: 'league', label: 'League' },
];

interface GameHistoryScreenProps {
  careerSave: CareerSave;
  onBackToDashboard: () => void;
  onOpenDashboard: () => void;
  onOpenTeam: () => void;
  onOpenWeek: () => void;
  onOpenRecruiting: () => void;
  onOpenLeague: () => void;
  onOpenRecap: (gameId: string) => void;
  onOpenLegacyPrototype: () => void;
  statusMessage?: string | null;
}

function BackArrow() {
  return (
    <View
      style={{
        width: 0,
        height: 0,
        borderTopWidth: 5,
        borderBottomWidth: 5,
        borderRightWidth: 8,
        borderTopColor: 'transparent',
        borderBottomColor: 'transparent',
        borderRightColor: C.text0,
      }}
    />
  );
}

function Monogram({ label, muted = false }: { label: string; muted?: boolean }) {
  return (
    <View style={[styles.monogram, muted ? styles.monogramMuted : null]}>
      <Text style={[styles.monogramText, muted ? styles.monogramTextMuted : null]}>{label}</Text>
    </View>
  );
}

export default function GameHistoryScreen({
  careerSave,
  onBackToDashboard,
  onOpenDashboard,
  onOpenTeam,
  onOpenWeek,
  onOpenRecruiting,
  onOpenLeague,
  onOpenRecap,
  statusMessage,
}: GameHistoryScreenProps) {
  const history = useMemo(() => getSelectedTeamGameHistory(careerSave), [careerSave]);
  const preview = useMemo(() => getScheduledGamePreview(careerSave), [careerSave]);
  const wins = history.filter((entry) => entry.resultLabel === 'Win').length;
  const losses = history.filter((entry) => entry.resultLabel === 'Loss').length;

  return (
    <AppShell
      statusMessage={statusMessage}
      bottomNavItems={bottomNavItems}
      currentBottomNavKey="league"
      onBottomNavPress={(key) => {
        if (key === 'dashboard') onOpenDashboard();
        if (key === 'team') onOpenTeam();
        if (key === 'week') onOpenWeek();
        if (key === 'recruiting') onOpenRecruiting();
        if (key === 'league') onOpenLeague();
      }}
    >
      <View style={styles.topBar}>
        <Pressable onPress={onBackToDashboard} style={styles.backBtn} accessibilityRole="button">
          <BackArrow />
        </Pressable>
        <View style={styles.topBarCenter}>
          <Text style={styles.topBarEyebrow}>Season {careerSave.state.season}</Text>
          <Text style={styles.topBarTitle}>Game History</Text>
        </View>
      </View>

      <View style={styles.summaryCard}>
        <View style={styles.summaryCell}>
          <Text style={styles.summaryValue}>{history.length}</Text>
          <Text style={styles.summaryLabel}>Played</Text>
        </View>
        <View style={[styles.summaryCell, styles.summaryDivider]}>
          <Text style={[styles.summaryValue, { color: C.success }]}>{wins}</Text>
          <Text style={styles.summaryLabel}>Wins</Text>
        </View>
        <View style={[styles.summaryCell, styles.summaryDivider]}>
          <Text style={[styles.summaryValue, { color: C.danger }]}>{losses}</Text>
          <Text style={styles.summaryLabel}>Losses</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Completed</Text>
      <View style={styles.listCard}>
        {history.length ? history.map((entry, index) => (
          <Pressable
            key={entry.gameId}
            onPress={() => onOpenRecap(entry.gameId)}
            style={({ pressed }) => [styles.listRow, index < history.length - 1 ? styles.rowBorder : null, pressed ? styles.pressed : null]}
            accessibilityRole="button"
          >
            <Text style={styles.weekLabel}>WK {entry.week}</Text>
            <Monogram label={entry.opponentName.slice(0, 3).toUpperCase()} />
            <View style={styles.rowMain}>
              <Text style={styles.rowTitle} numberOfLines={1}>{entry.isHomeGame ? 'vs' : '@'} {entry.opponentName}</Text>
              <Text style={styles.rowSub}>{entry.resultSummary}</Text>
            </View>
            <View style={[styles.resultBadge, entry.resultLabel === 'Win' ? styles.resultWin : styles.resultLoss]}>
              <Text style={[styles.resultBadgeText, { color: entry.resultLabel === 'Win' ? C.success : C.danger }]}>
                {entry.resultLabel[0]}
              </Text>
            </View>
            <Text style={styles.scoreText}>{entry.finalScoreLabel}</Text>
          </Pressable>
        )) : (
          <Text style={styles.emptyText}>No completed games yet. Simulate your scheduled game to build your history.</Text>
        )}
      </View>

      {preview && preview.status !== 'completed' ? (
        <>
          <Text style={styles.sectionTitle}>Upcoming</Text>
          <View style={styles.listCard}>
            <View style={styles.listRow}>
              <Text style={styles.weekLabel}>WK {preview.week}</Text>
              <Monogram label={preview.opponentTeamName.slice(0, 3).toUpperCase()} muted />
              <View style={styles.rowMain}>
                <Text style={styles.rowTitle}>{preview.isHomeGame ? 'vs' : '@'} {preview.opponentTeamName}</Text>
                <Text style={styles.rowSub}>{preview.isHomeGame ? 'Home' : 'Away'} · OVR {preview.opponentRosterStrength ? Math.round(preview.opponentRosterStrength) : '—'}</Text>
              </View>
              <View style={styles.nextPill}>
                <Text style={styles.nextPillText}>Next</Text>
              </View>
            </View>
          </View>
        </>
      ) : null}
    </AppShell>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 12,
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.bg2,
    borderRadius: 10,
  },
  topBarCenter: {
    flex: 1,
  },
  topBarEyebrow: {
    color: C.text2,
    fontSize: 10,
    fontWeight: '600',
    fontFamily: FONT_MONO,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  topBarTitle: {
    color: C.text0,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  summaryCard: {
    backgroundColor: C.bg1,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 18,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  summaryCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 16,
  },
  summaryDivider: {
    borderLeftWidth: 1,
    borderLeftColor: C.line,
  },
  summaryValue: {
    color: C.text0,
    fontSize: 22,
    fontWeight: '700',
    fontFamily: FONT_MONO,
    letterSpacing: -0.5,
  },
  summaryLabel: {
    color: C.text2,
    fontSize: 10,
    fontFamily: FONT_MONO,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginTop: 4,
  },
  sectionTitle: {
    color: C.text2,
    fontSize: 11,
    fontWeight: '700',
    fontFamily: FONT_MONO,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    paddingHorizontal: 4,
    marginBottom: 10,
    marginTop: 4,
  },
  listCard: {
    backgroundColor: C.bg1,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 18,
    overflow: 'hidden',
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  weekLabel: {
    width: 36,
    color: C.text2,
    fontSize: 11,
    fontFamily: FONT_MONO,
  },
  monogram: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: C.bg3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monogramMuted: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: C.line,
  },
  monogramText: {
    color: C.text2,
    fontSize: 9,
    fontWeight: '700',
    fontFamily: FONT_MONO,
  },
  monogramTextMuted: {
    color: C.text3,
  },
  rowMain: {
    flex: 1,
    minWidth: 0,
  },
  rowTitle: {
    color: C.text0,
    fontSize: 13,
    fontWeight: '500',
  },
  rowSub: {
    color: C.text2,
    fontSize: 10,
    fontFamily: FONT_MONO,
    marginTop: 2,
  },
  resultBadge: {
    width: 22,
    height: 22,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultWin: {
    backgroundColor: C.successSoft,
  },
  resultLoss: {
    backgroundColor: C.dangerSoft,
  },
  resultBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    fontFamily: FONT_MONO,
  },
  scoreText: {
    minWidth: 48,
    textAlign: 'right',
    color: C.text0,
    fontSize: 13,
    fontFamily: FONT_MONO,
  },
  nextPill: {
    backgroundColor: C.accentSoft,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  nextPillText: {
    color: C.accent,
    fontSize: 10,
    fontWeight: '700',
    fontFamily: FONT_MONO,
  },
  emptyText: {
    color: C.text2,
    fontSize: 13,
    lineHeight: 19,
    padding: 18,
  },
  pressed: {
    opacity: 0.78,
  },
});
