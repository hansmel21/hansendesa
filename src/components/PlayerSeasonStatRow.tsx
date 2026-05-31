import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { SelectedTeamPlayerSeasonStatsRow } from '../engine/playerSeasonStatsEngine';

interface PlayerSeasonStatRowProps {
  row: SelectedTeamPlayerSeasonStatsRow;
  onPress?: () => void;
}

function formatPercentage(value: number | null): string {
  return value == null ? '—' : `${value.toFixed(1)}%`;
}

export default function PlayerSeasonStatRow({ row, onPress }: PlayerSeasonStatRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.card, pressed && onPress ? styles.pressed : null]}
    >
      <View style={styles.header}>
        <View style={styles.identity}>
          <Text style={styles.playerName}>{row.playerName}</Text>
          <Text style={styles.playerMeta}>
            {row.position} · Age {row.age || '—'} · OVR {row.overallRating || '—'} · GP {row.gamesPlayed}
          </Text>
        </View>
        <Text style={styles.pointsAverage}>{row.averages.points.toFixed(1)} PPG</Text>
      </View>

      <View style={styles.averageRow}>
        <Text style={styles.averageItem}>MPG {row.averages.minutes.toFixed(1)}</Text>
        <Text style={styles.averageItem}>RPG {row.averages.rebounds.toFixed(1)}</Text>
        <Text style={styles.averageItem}>APG {row.averages.assists.toFixed(1)}</Text>
        <Text style={styles.averageItem}>SPG {row.averages.steals.toFixed(1)}</Text>
        <Text style={styles.averageItem}>BPG {row.averages.blocks.toFixed(1)}</Text>
      </View>

      <Text style={styles.totalLine}>
        Totals: {row.totals.points} PTS · {row.totals.rebounds} REB · {row.totals.assists} AST · {row.totals.steals} STL · {row.totals.blocks} BLK
      </Text>
      <Text style={styles.totalLine}>
        FG {row.totals.fgm}-{row.totals.fga} ({formatPercentage(row.averages.fgPercentage)}) · 3PT {row.totals.tpm}-{row.totals.tpa} ({formatPercentage(row.averages.threePointPercentage)}) · FT {row.totals.ftm}-{row.totals.fta} ({formatPercentage(row.averages.freeThrowPercentage)})
      </Text>
      <Text style={styles.totalLine}>
        TO {row.totals.turnovers} · Fouls {row.totals.fouls} · MIN {row.totals.minutes}
      </Text>
    </Pressable>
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
  pressed: {
    transform: [{ scale: 0.99 }],
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  identity: {
    flex: 1,
    gap: 3,
  },
  playerName: {
    color: '#F5F5F7',
    fontSize: 14,
    fontWeight: '800',
  },
  playerMeta: {
    color: '#94A3B8',
    fontSize: 11,
    lineHeight: 16,
  },
  pointsAverage: {
    color: '#E76A33',
    fontSize: 13,
    fontWeight: '800',
  },
  averageRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  averageItem: {
    color: '#F5F5F7',
    fontSize: 11,
    fontWeight: '700',
  },
  totalLine: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 11,
    lineHeight: 16,
  },
});
