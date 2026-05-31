import React from 'react';
import { StyleSheet, Text } from 'react-native';

import Card from './Card';

interface RecruitingPipelineSummaryProps {
  activeRecruitCount: number;
  warmLeadsCount: number;
  needsFollowUpCount: number;
  stalledCount: number;
  offerReadyCount: number;
  suggestedFocusCount: number;
}

export default function RecruitingPipelineSummary({
  activeRecruitCount,
  warmLeadsCount,
  needsFollowUpCount,
  stalledCount,
  offerReadyCount,
  suggestedFocusCount,
}: RecruitingPipelineSummaryProps) {
  return (
    <Card title="Recruiting Pipeline Summary" subtitle="Native pursuit planning built from saved scouting and contact state.">
      <Text style={styles.meta}>Active Targets: {activeRecruitCount}</Text>
      <Text style={styles.meta}>Warm Leads: {warmLeadsCount}</Text>
      <Text style={styles.meta}>Need Follow-Up: {needsFollowUpCount}</Text>
      <Text style={styles.meta}>Stalled Targets: {stalledCount}</Text>
      <Text style={styles.meta}>Offer-Ready or Almost Ready: {offerReadyCount}</Text>
      <Text style={styles.meta}>Suggested Focus Targets: {suggestedFocusCount}</Text>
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
