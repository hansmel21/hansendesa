import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { RecruitingNeed } from '../engine/recruitingHubEngine';

interface RecruitingNeedCardProps {
  need: RecruitingNeed;
}

export default function RecruitingNeedCard({ need }: RecruitingNeedCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>{need.title}</Text>
        <View style={styles.priorityBadge}>
          <Text style={styles.priorityText}>{need.priority}</Text>
        </View>
      </View>
      <Text style={styles.line}>Reason: {need.reason}</Text>
      <Text style={styles.line}>Suggested Type: {need.suggestedPlayerType}</Text>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  title: {
    flex: 1,
    color: '#F5F5F7',
    fontSize: 14,
    fontWeight: '800',
  },
  priorityBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(231,106,51,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(231,106,51,0.28)',
  },
  priorityText: {
    color: '#E76A33',
    fontSize: 11,
    fontWeight: '800',
  },
  line: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 12,
    lineHeight: 18,
  },
});
