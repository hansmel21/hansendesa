import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import AppShell from '../components/AppShell';
import { buildPrimaryLeagueTable, buildSecondaryLeagueTable } from '../engine/standingsEngine';
import { getSelectedTeamFromCareerSave } from '../state/careerStore';
import type { CareerSave } from '../models/CareerSave';
import { C, FONT_MONO } from '../theme';


const bottomNavItems = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'team', label: 'Team' },
  { key: 'week', label: 'Week' },
  { key: 'recruiting', label: 'Scouting' },
  { key: 'league', label: 'League' },
];

interface LeagueTableScreenProps {
  careerSave: CareerSave;
  onBackToDashboard: () => void;
  onOpenDashboard: () => void;
  onOpenTeam: () => void;
  onOpenWeek: () => void;
  onOpenRecruiting: () => void;
  onOpenLatestRoundup: () => void;
  onOpenGameHistory: () => void;
  onOpenLegacyPrototype?: () => void;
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

function Monogram({ label, color }: { label: string; color: string }) {
  return (
    <View style={[styles.monogram, { backgroundColor: color }]}>
      <Text style={styles.monogramText}>{label}</Text>
    </View>
  );
}

export default function LeagueTableScreen({
  careerSave,
  onBackToDashboard,
  onOpenDashboard,
  onOpenTeam,
  onOpenWeek,
  onOpenRecruiting,
  onOpenLatestRoundup,
  onOpenGameHistory,
  statusMessage,
}: LeagueTableScreenProps) {
  const selectedTeam = useMemo(() => getSelectedTeamFromCareerSave(careerSave), [careerSave]);
  const primaryTable = useMemo(() => buildPrimaryLeagueTable(careerSave), [careerSave]);
  const secondaryTable = useMemo(() => buildSecondaryLeagueTable(careerSave), [careerSave]);

  const defaultTab = selectedTeam?.leagueLevel === 'secondary' ? 'secondary' : 'primary';
  const [activeTab, setActiveTab] = useState<'primary' | 'secondary'>(defaultTab);

  const hasSecondary = secondaryTable.length > 0;
  const table = activeTab === 'secondary' ? secondaryTable : primaryTable;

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
      }}
    >
      <View style={styles.topBar}>
        <Pressable onPress={onBackToDashboard} style={styles.backBtn} accessibilityRole="button">
          <BackArrow />
        </Pressable>
        <View style={styles.topBarCenter}>
          <Text style={styles.topBarEyebrow}>Spanish Pro · Standings</Text>
          <Text style={styles.topBarTitle}>League</Text>
        </View>
      </View>

      {hasSecondary ? (
        <View style={styles.segmentedRow}>
          <Pressable
            onPress={() => setActiveTab('primary')}
            style={[styles.segmentBtn, activeTab === 'primary' ? styles.segmentBtnActive : null]}
            accessibilityRole="button"
          >
            <Text style={[styles.segmentLabel, activeTab === 'primary' ? styles.segmentLabelActive : null]}>
              Liga Endesa (ACB)
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setActiveTab('secondary')}
            style={[styles.segmentBtn, activeTab === 'secondary' ? styles.segmentBtnActive : null]}
            accessibilityRole="button"
          >
            <Text style={[styles.segmentLabel, activeTab === 'secondary' ? styles.segmentLabelActive : null]}>
              LEB Oro
            </Text>
          </Pressable>
        </View>
      ) : null}

      <View style={styles.actionRow}>
        <Pressable onPress={onOpenLatestRoundup} style={({ pressed }) => [styles.actionTile, pressed ? styles.pressed : null]} accessibilityRole="button">
          <Text style={styles.actionLabel}>Last Week</Text>
          <Text style={styles.actionValue}>Roundup →</Text>
        </Pressable>
        <Pressable onPress={onOpenGameHistory} style={({ pressed }) => [styles.actionTile, pressed ? styles.pressed : null]} accessibilityRole="button">
          <Text style={styles.actionLabel}>History</Text>
          <Text style={styles.actionValue}>Game History →</Text>
        </Pressable>
      </View>

      <View style={styles.tableCard}>
        <View style={styles.headerRow}>
          <Text style={[styles.headerText, { width: 24 }]}>#</Text>
          <Text style={[styles.headerText, { flex: 1 }]}>Team</Text>
          <Text style={[styles.headerText, styles.statCell]}>W</Text>
          <Text style={[styles.headerText, styles.statCell]}>L</Text>
          <Text style={[styles.headerText, styles.wideCell]}>PD</Text>
        </View>

        {table.map((row, index) => {
          const isMe = row.teamId === selectedTeam?.id;
          const teamCode = row.teamName.slice(0, 3).toUpperCase();
          const pd = row.pointDifferential;
          return (
            <View key={row.teamId} style={[styles.tableRow, isMe ? styles.tableRowActive : null, index < table.length - 1 ? styles.rowBorder : null]}>
              <Text style={[styles.rankText, isMe ? styles.rankTextActive : null]}>{row.rank}</Text>
              <View style={styles.teamWrap}>
                <Monogram label={teamCode} color={isMe ? C.accent : C.bg3} />
                <Text style={[styles.teamName, isMe ? styles.teamNameActive : null]} numberOfLines={1}>
                  {row.teamName}
                </Text>
              </View>
              <Text style={styles.statValue}>{row.wins}</Text>
              <Text style={styles.statValue}>{row.losses}</Text>
              <Text style={[styles.pdValue, { color: pd >= 0 ? C.success : C.danger }]}>
                {pd > 0 ? `+${pd}` : pd}
              </Text>
            </View>
          );
        })}
      </View>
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
  segmentedRow: {
    flexDirection: 'row',
    backgroundColor: C.bg1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.line,
    padding: 3,
    marginBottom: 10,
    gap: 3,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 9,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: C.accent,
  },
  segmentLabel: {
    color: C.text2,
    fontSize: 12,
    fontWeight: '600',
    fontFamily: FONT_MONO,
  },
  segmentLabelActive: {
    color: C.text0,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionTile: {
    flex: 1,
    backgroundColor: C.bg1,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  actionLabel: {
    color: C.text2,
    fontSize: 10,
    fontFamily: FONT_MONO,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  actionValue: {
    color: C.text0,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
  },
  tableCard: {
    backgroundColor: C.bg1,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 18,
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  headerText: {
    color: C.text2,
    fontSize: 10,
    fontFamily: FONT_MONO,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  statCell: {
    width: 28,
    textAlign: 'right',
  },
  wideCell: {
    width: 46,
    textAlign: 'right',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  tableRowActive: {
    backgroundColor: C.accentSoft,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  rankText: {
    width: 24,
    color: C.text2,
    fontSize: 11,
    fontFamily: FONT_MONO,
  },
  rankTextActive: {
    color: C.accent,
  },
  teamWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
  },
  monogram: {
    width: 22,
    height: 22,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monogramText: {
    color: C.text0,
    fontSize: 9,
    fontWeight: '700',
    fontFamily: FONT_MONO,
  },
  teamName: {
    color: C.text0,
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
  },
  teamNameActive: {
    color: C.accent,
    fontWeight: '700',
  },
  statValue: {
    width: 28,
    textAlign: 'right',
    color: C.text0,
    fontSize: 13,
    fontFamily: FONT_MONO,
  },
  pdValue: {
    width: 46,
    textAlign: 'right',
    fontSize: 12,
    fontFamily: FONT_MONO,
  },
  pressed: {
    opacity: 0.78,
  },
});
