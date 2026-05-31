import React from 'react';
import { StyleSheet, Text } from 'react-native';

import Button from './Button';
import Card from './Card';
import type { OfferReadinessViewModel } from '../engine/recruitingOfferReadinessEngine';

interface RecruitingOfferReadinessCardProps {
  readiness: OfferReadinessViewModel;
  onShowPlaceholder: () => void;
}

export default function RecruitingOfferReadinessCard({
  readiness,
  onShowPlaceholder,
}: RecruitingOfferReadinessCardProps) {
  return (
    <Card title="Offer Readiness" subtitle="Draft offers and non-binding send flow are now available. Commitments are still disabled.">
      <Text style={styles.title}>{readiness.label}</Text>
      <Text style={styles.copy}>{readiness.reason}</Text>
      <Text style={styles.meta}>Risk Note: {readiness.riskNote}</Text>
      <Text style={styles.meta}>Suggested Next Step: {readiness.suggestedNextStep}</Text>
      <Button
        label="Offer Draft Guidance"
        onPress={onShowPlaceholder}
        variant="secondary"
        caption="Use the offer queue and draft screen. Commitments and signings are still not active."
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  title: {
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
