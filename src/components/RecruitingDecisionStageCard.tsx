import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import Card from './Card';
import RecruitingDecisionStageBadge from './RecruitingDecisionStageBadge';
import type { RecruitingDecisionStageViewModel } from '../engine/recruitingDecisionStageEngine';

interface RecruitingDecisionStageCardProps {
  decisionStage: RecruitingDecisionStageViewModel;
}

export default function RecruitingDecisionStageCard({ decisionStage }: RecruitingDecisionStageCardProps) {
  return (
    <Card title="Final Decision Staging" subtitle="This is still non-final. Commitments and signings remain disabled.">
      <View style={styles.header}>
        <RecruitingDecisionStageBadge stage={decisionStage.decisionStage} />
        <Text style={styles.score}>Readiness {decisionStage.finalDecisionReadinessScore}/100</Text>
      </View>
      <Text style={styles.meta}>Projected Decision Window: {decisionStage.projectedDecisionWindow}</Text>
      <Text style={styles.copy}>{decisionStage.decisionStageReason}</Text>
      <Text style={styles.note}>{decisionStage.latestDecisionNote}</Text>
      {decisionStage.updatedWeek != null ? (
        <Text style={styles.meta}>Last Decision Update Week: {decisionStage.updatedWeek}</Text>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  score: {
    color: '#F5F5F7',
    fontSize: 12,
    fontWeight: '800',
  },
  meta: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 13,
    lineHeight: 20,
  },
  copy: {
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
