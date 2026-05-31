import React from 'react';
import { StyleSheet, Text } from 'react-native';

import Card from './Card';
import type { RecruitingOfferQueueSummaryViewModel } from '../engine/recruitingOfferQueueEngine';

interface RecruitingOfferQueueSummaryProps {
  summary: RecruitingOfferQueueSummaryViewModel;
}

export default function RecruitingOfferQueueSummary({ summary }: RecruitingOfferQueueSummaryProps) {
  return (
    <Card title="Offer Queue Summary" subtitle="Planned near-term offer targets only.">
      <Text style={styles.meta}>Queued Recruits: {summary.totalQueued}</Text>
      <Text style={styles.meta}>Ready For Offer: {summary.readyForOfferCount}</Text>
      <Text style={styles.meta}>Almost Ready: {summary.almostReadyCount}</Text>
      <Text style={styles.meta}>High Risk: {summary.highRiskCount}</Text>
      <Text style={styles.meta}>Needs More Work: {summary.needsMoreWorkCount}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  meta: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 13,
    lineHeight: 20,
  },
});
