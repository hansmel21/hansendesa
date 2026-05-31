import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { LineupUnitAnalysis } from '../engine/lineupAnalysisEngine';
import LineupStrengthRow from './LineupStrengthRow';

interface LineupUnitCardProps {
  unit: LineupUnitAnalysis;
}

export default function LineupUnitCard({ unit }: LineupUnitCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.copy}>
          <Text style={styles.title}>{unit.unitName}</Text>
          <Text style={styles.meta}>{unit.playerNames.length ? unit.playerNames.join(' · ') : 'No players assigned'}</Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeValue}>{unit.overallStrength}</Text>
          <Text style={styles.badgeLabel}>UNIT</Text>
        </View>
      </View>

      <View style={styles.rows}>
        <LineupStrengthRow label="Offense" value={unit.offenseRating} />
        <LineupStrengthRow label="Defense" value={unit.defenseRating} />
        <LineupStrengthRow label="Shooting" value={unit.shootingRating} />
        <LineupStrengthRow label="Playmaking" value={unit.playmakingRating} />
        <LineupStrengthRow label="Rebounding" value={unit.reboundingRating} />
        <LineupStrengthRow label="Athleticism / Pace" value={unit.athleticismRating} />
        <LineupStrengthRow label="Best player" value={unit.bestPlayerName} />
        <LineupStrengthRow label="Biggest weakness" value={unit.biggestWeakness} />
      </View>

      <Text style={styles.note}>{unit.coachingNote}</Text>
      <Text style={styles.formNote}>{unit.recentFormNote}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#101013',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    padding: 16,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  copy: {
    flex: 1,
    gap: 4,
  },
  title: {
    color: '#F5F5F7',
    fontSize: 15,
    fontWeight: '800',
  },
  meta: {
    color: '#94A3B8',
    fontSize: 11,
    lineHeight: 16,
  },
  badge: {
    minWidth: 62,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: 'rgba(231,106,51,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(231,106,51,0.28)',
  },
  badgeValue: {
    color: '#E76A33',
    fontSize: 20,
    fontWeight: '900',
  },
  badgeLabel: {
    color: '#E76A33',
    fontSize: 10,
    fontWeight: '800',
  },
  rows: {
    gap: 8,
  },
  note: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700',
  },
  formNote: {
    color: '#F5F5F7',
    fontSize: 12,
    lineHeight: 18,
  },
});
