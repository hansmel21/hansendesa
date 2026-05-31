import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import Card from './Card';
import type { RecruitingDecisionResponseViewModel } from '../engine/recruitingDecisionResponseEngine';

interface RecruitingDecisionResponseActionCardProps {
  response: RecruitingDecisionResponseViewModel;
  history: Array<{
    id: string;
    week: number;
    decisionResponse: string;
    closeReadinessLabel: string;
    recommendedClosingAction: string;
    note: string;
  }>;
}

export default function RecruitingDecisionResponseActionCard({
  response,
  history,
}: RecruitingDecisionResponseActionCardProps) {
  return (
    <Card title="Closing Guidance" subtitle="Coaching guidance only. Commitments are still not implemented.">
      <Text style={styles.meta}>Recommended Action: {response.recommendedClosingAction}</Text>
      <Text style={styles.meta}>Close Readiness: {response.closeReadinessLabel}</Text>
      <Text style={styles.note}>Latest Response Note: {response.latestDecisionResponseNote}</Text>
      <View style={styles.history}>
        {history.length ? (
          history.map((entry) => (
            <View key={entry.id} style={styles.row}>
              <Text style={styles.title}>Week {entry.week} · {entry.decisionResponse}</Text>
              <Text style={styles.meta}>{entry.closeReadinessLabel} · {entry.recommendedClosingAction}</Text>
              <Text style={styles.note}>{entry.note}</Text>
            </View>
          ))
        ) : (
          <Text style={styles.empty}>No decision-response history has been recorded for this offer yet.</Text>
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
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
  history: {
    gap: 10,
  },
  row: {
    gap: 4,
  },
  title: {
    color: '#F5F5F7',
    fontSize: 13,
    fontWeight: '800',
  },
  empty: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 13,
    lineHeight: 20,
  },
});
