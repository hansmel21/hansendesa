import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { PlayerRatingsBreakdownSection } from '../engine/playerProfileEngine';

interface PlayerRatingGridProps {
  sections: PlayerRatingsBreakdownSection[];
}

export default function PlayerRatingGrid({ sections }: PlayerRatingGridProps) {
  return (
    <View style={styles.wrapper}>
      {sections.map((section) => (
        <View key={section.title} style={styles.section}>
          <Text style={styles.sectionTitle}>{section.title}</Text>
          <View style={styles.metrics}>
            {section.metrics.map((metric) => (
              <View key={`${section.title}:${metric.label}`} style={styles.metricCard}>
                <Text style={styles.metricLabel}>{metric.label}</Text>
                <Text style={styles.metricValue}>{metric.value}</Text>
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 14,
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    color: '#E76A33',
    fontSize: 13,
    fontWeight: '800',
  },
  metrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  metricCard: {
    width: '47%',
    backgroundColor: '#101013',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 4,
  },
  metricLabel: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 11,
    lineHeight: 16,
  },
  metricValue: {
    color: '#F5F5F7',
    fontSize: 16,
    fontWeight: '800',
  },
});
