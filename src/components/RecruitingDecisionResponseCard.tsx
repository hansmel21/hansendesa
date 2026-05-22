import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import Card from './Card';
import RecruitingDecisionResponseBadge from './RecruitingDecisionResponseBadge';
import type { RecruitingDecisionResponseViewModel } from '../engine/recruitingDecisionResponseEngine';

interface RecruitingDecisionResponseCardProps {
  response: RecruitingDecisionResponseViewModel;
}

export default function RecruitingDecisionResponseCard({ response }: RecruitingDecisionResponseCardProps) {
  return (
    <Card title="Pre-Commitment Response" subtitle="Signals only. No commitment or roster move can happen yet.">
      <View style={styles.header}>
        <RecruitingDecisionResponseBadge response={response.decisionResponse} />
        <Text style={styles.score}>{response.closeReadinessLabel} · {response.closeReadinessScore}/100</Text>
      </View>
      <Text style={styles.copy}>{response.decisionResponseReason}</Text>
      <Text style={styles.meta}>Recommended Closing Action: {response.recommendedClosingAction}</Text>
      <Text style={styles.note}>{response.latestDecisionResponseNote}</Text>
      {response.updatedWeek != null ? (
        <Text style={styles.meta}>Last Response Update Week: {response.updatedWeek}</Text>
      ) : null}
      {response.isVeryClose ? <Text style={styles.note}>This offer is very close to a future decision window.</Text> : null}
      {response.needsReassurance ? <Text style={styles.warning}>This offer still needs reassurance before it can feel secure.</Text> : null}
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
    color: '#D7E6FF',
    fontSize: 12,
    fontWeight: '800',
  },
  copy: {
    color: '#E5E7EB',
    fontSize: 13,
    lineHeight: 20,
  },
  meta: {
    color: '#E5E7EB',
    fontSize: 13,
    lineHeight: 20,
  },
  note: {
    color: '#D7E6FF',
    fontSize: 13,
    lineHeight: 20,
  },
  warning: {
    color: '#F5A623',
    fontSize: 13,
    lineHeight: 20,
  },
});
