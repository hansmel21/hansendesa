import React, { useMemo } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import Button from '../components/Button';
import Card from '../components/Card';
import LeagueTableRow from '../components/LeagueTableRow';
import { buildPrimaryLeagueTable } from '../engine/standingsEngine';
import { getLatestCompletedRoundupTarget } from '../engine/weeklyRoundupEngine';
import type { CareerSave } from '../models/CareerSave';

interface LeagueTableScreenProps {
  careerSave: CareerSave;
  onBackToDashboard: () => void;
  onOpenLatestRoundup: () => void;
  onOpenLegacyPrototype: () => void;
  statusMessage?: string | null;
}

export default function LeagueTableScreen({
  careerSave,
  onBackToDashboard,
  onOpenLatestRoundup,
  onOpenLegacyPrototype,
  statusMessage,
}: LeagueTableScreenProps) {
  const primaryTable = useMemo(() => buildPrimaryLeagueTable(careerSave), [careerSave]);
  const latestRoundupTarget = useMemo(() => getLatestCompletedRoundupTarget(careerSave), [careerSave]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.shell} showsVerticalScrollIndicator={false}>
        <Card title="League Table" subtitle="Standings are based on simulated completed games.">
          <Text style={styles.meta}>League: Liga Endesa</Text>
          <Text style={styles.meta}>Season: {careerSave.state.season}</Text>
          <Text style={styles.meta}>Week: {careerSave.state.week}</Text>
        </Card>

        <Card title="Primary League Table" subtitle="Selected team is highlighted.">
          <View style={styles.headerRow}>
            <Text style={styles.headerRank}>#</Text>
            <Text style={styles.headerTeam}>Team</Text>
            <Text style={styles.headerCell}>W</Text>
            <Text style={styles.headerCell}>L</Text>
            <Text style={styles.headerCell}>GP</Text>
            <Text style={styles.headerWide}>PCT</Text>
            <Text style={styles.headerWide}>DIFF</Text>
            <Text style={styles.headerWide}>PF</Text>
            <Text style={styles.headerWide}>PA</Text>
          </View>

          <View style={styles.tableList}>
            {primaryTable.map((row) => (
              <LeagueTableRow key={row.teamId} row={row} />
            ))}
          </View>
        </Card>

        <Card title="Actions">
          {latestRoundupTarget ? (
            <Button label="Latest Roundup" onPress={onOpenLatestRoundup} variant="secondary" />
          ) : null}
          <Button label="Back To Dashboard" onPress={onBackToDashboard} />
          <Button label="Open Legacy Prototype" onPress={onOpenLegacyPrototype} variant="secondary" />
        </Card>

        {statusMessage ? (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>{statusMessage}</Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#07090F',
  },
  shell: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
    flexGrow: 1,
    gap: 18,
  },
  meta: {
    color: '#E5E7EB',
    fontSize: 13,
    lineHeight: 20,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
  },
  headerRank: {
    width: 20,
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '800',
  },
  headerTeam: {
    flex: 1,
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '800',
  },
  headerCell: {
    width: 24,
    textAlign: 'center',
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '800',
  },
  headerWide: {
    width: 42,
    textAlign: 'center',
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '800',
  },
  tableList: {
    gap: 8,
  },
  notice: {
    backgroundColor: 'rgba(245,166,35,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(245,166,35,0.24)',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  noticeText: {
    color: '#F5A623',
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
});
