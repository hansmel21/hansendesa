import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import Card from './Card';
import RecruitingStatusBadge from './RecruitingStatusBadge';
import type { RecruitingBoardUpdate } from '../models/Recruiting';

interface RecruitingBoardUpdateCardProps {
  update: RecruitingBoardUpdate;
}

export default function RecruitingBoardUpdateCard({ update }: RecruitingBoardUpdateCardProps) {
  return (
    <Card title={update.recruitName} subtitle={`Season ${update.season} · Week ${update.week}`}>
      <View style={styles.header}>
        <RecruitingStatusBadge label={update.readinessLabel} />
        <Text style={styles.risk}>Risk: {update.riskLevel}</Text>
      </View>
      <Text style={styles.headline}>{update.headline}</Text>
      <Text style={styles.copy}>{update.summaryText}</Text>
      <Text style={styles.meta}>Suggested Next Action: {update.suggestedAction}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  risk: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 11,
    fontWeight: '700',
  },
  headline: {
    color: '#F5F5F7',
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 19,
  },
  copy: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 13,
    lineHeight: 20,
  },
  meta: {
    color: '#F5F5F7',
    fontSize: 12,
    lineHeight: 18,
  },
});
