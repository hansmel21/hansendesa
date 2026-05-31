import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { RecapStatSnapshot } from '../engine/postGameRecapEngine';

interface RecapStatCardProps {
  stat: RecapStatSnapshot;
}

export default function RecapStatCard({ stat }: RecapStatCardProps) {
  return (
    <View
      style={[
        styles.card,
        stat.tone === 'positive' ? styles.cardPositive : stat.tone === 'warning' ? styles.cardWarning : styles.cardNeutral,
      ]}
    >
      <Text style={styles.label}>{stat.label}</Text>
      <Text
        style={[
          styles.value,
          stat.tone === 'positive' ? styles.valuePositive : stat.tone === 'warning' ? styles.valueWarning : styles.valueNeutral,
        ]}
      >
        {stat.value}
      </Text>
      <Text style={styles.caption}>{stat.caption}</Text>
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
  cardPositive: {
    backgroundColor: 'rgba(34,197,94,0.10)',
    borderColor: 'rgba(34,197,94,0.20)',
  },
  cardWarning: {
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
  value: {
    fontSize: 22,
    fontWeight: '800',
  },
  valuePositive: {
    color: '#86EFAC',
  },
  valueWarning: {
    color: '#FCA5A5',
  },
  valueNeutral: {
    color: '#F5F5F7',
  },
  caption: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 12,
    lineHeight: 18,
  },
});
