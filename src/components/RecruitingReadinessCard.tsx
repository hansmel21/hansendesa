import React from 'react';
import { StyleSheet, Text } from 'react-native';

import Card from './Card';
import RecruitingStatusBadge from './RecruitingStatusBadge';
import type { RecruitReadinessViewModel } from '../engine/recruitingReadinessEngine';

interface RecruitingReadinessCardProps {
  readiness: RecruitReadinessViewModel;
}

export default function RecruitingReadinessCard({ readiness }: RecruitingReadinessCardProps) {
  return (
    <Card title="Recruiting Readiness" subtitle="A simple native read on whether this prospect is ready for deeper recruiting later.">
      <RecruitingStatusBadge label={readiness.label} />
      <Text style={styles.copy}>{readiness.reason}</Text>
      <Text style={styles.meta}>Suggested Next Action: {readiness.suggestedAction}</Text>
      <Text style={styles.meta}>Risk Level: {readiness.riskLevel}</Text>
      <Text style={styles.meta}>Fit Summary: {readiness.fitSummary}</Text>
      <Text style={styles.note}>Scouting Recommendation: {readiness.scoutingRecommendation}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  copy: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 13,
    lineHeight: 20,
  },
  meta: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 13,
    lineHeight: 20,
  },
  note: {
    color: '#F5F5F7',
    fontSize: 13,
    lineHeight: 20,
  },
});
