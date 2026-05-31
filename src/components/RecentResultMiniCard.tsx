import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { SelectedTeamGameHistoryEntry } from '../engine/gameHistoryEngine';

interface RecentResultMiniCardProps {
  latestResult: SelectedTeamGameHistoryEntry | null;
}

export default function RecentResultMiniCard({ latestResult }: RecentResultMiniCardProps) {
  if (!latestResult) {
    return (
      <View style={[styles.card, styles.cardNeutral]}>
        <Text style={styles.label}>Last Result</Text>
        <Text style={styles.emptyText}>No completed result yet.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.card, latestResult.resultLabel === 'Win' ? styles.cardWin : styles.cardLoss]}>
      <Text style={styles.label}>Last Result</Text>
      <Text style={styles.score}>{latestResult.finalScoreLabel}</Text>
      <Text style={[styles.result, latestResult.resultLabel === 'Win' ? styles.resultWin : styles.resultLoss]}>
        {latestResult.resultLabel} {latestResult.isHomeGame ? 'vs' : '@'} {latestResult.opponentName}
      </Text>
      <Text style={styles.summary}>{latestResult.resultSummary}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 6,
  },
  cardWin: {
    backgroundColor: 'rgba(34,197,94,0.10)',
    borderColor: 'rgba(34,197,94,0.20)',
  },
  cardLoss: {
    backgroundColor: 'rgba(248,113,113,0.10)',
    borderColor: 'rgba(248,113,113,0.20)',
  },
  cardNeutral: {
    backgroundColor: '#101013',
    borderColor: 'rgba(255,255,255,0.07)',
  },
  label: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 12,
    fontWeight: '700',
  },
  score: {
    color: '#F5F5F7',
    fontSize: 22,
    fontWeight: '800',
  },
  result: {
    fontSize: 13,
    fontWeight: '800',
  },
  resultWin: {
    color: '#86EFAC',
  },
  resultLoss: {
    color: '#FCA5A5',
  },
  summary: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 12,
    lineHeight: 18,
  },
  emptyText: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 13,
    lineHeight: 18,
  },
});
