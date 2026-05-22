import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import Card from './Card';
import type { RecruitingOffer } from '../models/Recruiting';

interface RecruitingDecisionTimelineProps {
  offer: RecruitingOffer;
}

export default function RecruitingDecisionTimeline({ offer }: RecruitingDecisionTimelineProps) {
  const history = offer.reviewState?.decisionStageHistory || [];

  return (
    <Card title="Decision Timeline" subtitle="Non-final decision-stage movement only.">
      {history.length ? (
        <View style={styles.list}>
          {history.map((entry) => (
            <View key={entry.id} style={styles.row}>
              <Text style={styles.title}>
                Week {entry.week} · {entry.decisionStage}
              </Text>
              <Text style={styles.meta}>Window: {entry.projectedDecisionWindow}</Text>
              <Text style={styles.meta}>Readiness: {entry.finalDecisionReadinessScore}/100</Text>
              <Text style={styles.note}>{entry.note}</Text>
            </View>
          ))}
        </View>
      ) : (
        <Text style={styles.empty}>No decision-stage history has been recorded for this offer yet.</Text>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 10,
  },
  row: {
    gap: 4,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  meta: {
    color: '#E5E7EB',
    fontSize: 12,
    lineHeight: 18,
  },
  note: {
    color: '#D7E6FF',
    fontSize: 12,
    lineHeight: 18,
  },
  empty: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 13,
    lineHeight: 20,
  },
});
