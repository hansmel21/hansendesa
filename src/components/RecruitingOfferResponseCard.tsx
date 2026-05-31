import React from 'react';
import { StyleSheet, Text } from 'react-native';

import Card from './Card';
import type { OfferFollowUpViewModel } from '../engine/recruitingOfferFollowUpEngine';

interface RecruitingOfferResponseCardProps {
  followUp: OfferFollowUpViewModel;
}

export default function RecruitingOfferResponseCard({ followUp }: RecruitingOfferResponseCardProps) {
  return (
    <Card title="Soft Response" subtitle="This is not a commitment or final decision.">
      <Text style={styles.label}>{followUp.softResponseLabel}</Text>
      <Text style={styles.copy}>{followUp.softResponseReason}</Text>
      <Text style={styles.meta}>Latest Review Note: {followUp.latestReviewNote}</Text>
      <Text style={styles.meta}>Latest Follow-Up Note: {followUp.latestFollowUpNote}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  label: {
    color: '#F5F5F7',
    fontSize: 15,
    fontWeight: '800',
  },
  copy: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 13,
    lineHeight: 20,
  },
  meta: {
    color: '#F5F5F7',
    fontSize: 13,
    lineHeight: 20,
  },
});
