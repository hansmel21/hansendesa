import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { PlayerTrendViewModel } from '../engine/playerTrendEngine';
import RecentFormBadge from './RecentFormBadge';

interface PlayerTrendCardProps {
  trend: PlayerTrendViewModel;
}

function formatPercentage(value: number | null | undefined): string {
  return value == null ? '—' : `${value.toFixed(1)}%`;
}

function formatAverages(label: string, sample: PlayerTrendViewModel['last3']) {
  if (!sample) {
    return `${label}: No sample yet`;
  }
  return `${label}: ${sample.points.toFixed(1)} PPG · ${sample.rebounds.toFixed(1)} RPG · ${sample.assists.toFixed(1)} APG · FG ${formatPercentage(sample.fgPercentage)} · 3PT ${formatPercentage(sample.threePointPercentage)}`;
}

export default function PlayerTrendCard({ trend }: PlayerTrendCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <RecentFormBadge label={trend.formLabel} />
      </View>

      <Text style={styles.summary}>{trend.summary}</Text>
      <Text style={styles.line}>{formatAverages('Last 3', trend.last3)}</Text>
      <Text style={styles.line}>{formatAverages('Last 5', trend.last5)}</Text>
      <Text style={styles.line}>Minutes trend: {trend.minutesTrend}</Text>
      <Text style={styles.line}>Scoring trend: {trend.scoringTrend}</Text>
      <Text style={styles.line}>Efficiency trend: {trend.efficiencyTrend}</Text>
      <Text style={styles.note}>{trend.coachingNote}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#101013',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    padding: 14,
    gap: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  summary: {
    color: '#F5F5F7',
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
  },
  line: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 12,
    lineHeight: 18,
  },
  note: {
    color: '#F5F5F7',
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700',
  },
});
