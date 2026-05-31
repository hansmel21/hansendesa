import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import Card from './Card';
import type { RecruitingOfferImpact } from '../models/Recruiting';

interface RecruitingOfferImpactCardProps {
  impact: RecruitingOfferImpact;
}

export default function RecruitingOfferImpactCard({ impact }: RecruitingOfferImpactCardProps) {
  return (
    <Card title="Projected Offer Impact" subtitle="This is a planning read only. It does not send an offer.">
      <View style={styles.list}>
        <Text style={styles.item}>Relationship Impact: {impact.relationshipImpact}</Text>
        <Text style={styles.item}>Interest Impact: {impact.interestImpact}</Text>
        <Text style={styles.item}>Risk: {impact.risk}</Text>
        <Text style={styles.item}>Fit Alignment: {impact.fitAlignment}</Text>
        <Text style={styles.item}>Board Recommendation: {impact.boardRecommendation}</Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 8,
  },
  item: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 13,
    lineHeight: 19,
  },
});
