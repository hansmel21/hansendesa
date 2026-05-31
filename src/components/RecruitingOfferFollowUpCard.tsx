import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import Card from './Card';
import RecruitingOfferFollowUpButton from './RecruitingOfferFollowUpButton';
import type { OfferFollowUpViewModel } from '../engine/recruitingOfferFollowUpEngine';
import type { RecruitingOfferFollowUpType } from '../models/Recruiting';

interface RecruitingOfferFollowUpCardProps {
  followUp: OfferFollowUpViewModel;
  onFollowUp: (type: RecruitingOfferFollowUpType) => void;
}

export default function RecruitingOfferFollowUpCard({
  followUp,
  onFollowUp,
}: RecruitingOfferFollowUpCardProps) {
  return (
    <Card title="Offer Follow-Up" subtitle="One follow-up action per week for sent or under-review offers.">
      <Text style={styles.meta}>Follow-Up Available: {followUp.canFollowUpThisWeek ? 'Yes' : 'No'}</Text>
      <Text style={styles.meta}>Last Follow-Up Week: {followUp.lastFollowUpWeek ?? '—'}</Text>
      {followUp.suggestedFollowUpAction ? (
        <Text style={styles.meta}>Suggested Action: {followUp.suggestedFollowUpAction}</Text>
      ) : null}
      {followUp.followUpWarning ? <Text style={styles.warning}>• {followUp.followUpWarning}</Text> : null}
      <View style={styles.actions}>
        {followUp.options.map((option) => (
          <RecruitingOfferFollowUpButton
            key={option.type}
            option={option}
            onPress={() => onFollowUp(option.type)}
          />
        ))}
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
  warning: {
    color: '#E76A33',
    fontSize: 13,
    lineHeight: 20,
  },
  actions: {
    gap: 10,
  },
});
