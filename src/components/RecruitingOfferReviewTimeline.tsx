import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import Card from './Card';
import type { RecruitingOffer } from '../models/Recruiting';

interface RecruitingOfferReviewTimelineProps {
  offer: RecruitingOffer;
}

export default function RecruitingOfferReviewTimeline({ offer }: RecruitingOfferReviewTimelineProps) {
  const reviewEntries = offer.reviewState?.reviewHistory || [];
  const followUpEntries = offer.reviewState?.followUpHistory || [];

  return (
    <Card title="Offer Review Timeline" subtitle="Latest review and follow-up history first.">
      {reviewEntries.length || followUpEntries.length ? (
        <View style={styles.list}>
          {reviewEntries.slice(0, 3).map((entry) => (
            <Text key={entry.id} style={styles.item}>
              • Week {entry.week} Review: {entry.reviewLabel} - {entry.note}
            </Text>
          ))}
          {followUpEntries.slice(0, 3).map((entry) => (
            <Text key={entry.id} style={styles.item}>
              • Week {entry.week} Follow-Up ({entry.followUpType}): {entry.note}
            </Text>
          ))}
        </View>
      ) : (
        <Text style={styles.empty}>No review or follow-up timeline is stored for this offer yet.</Text>
      )}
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
  empty: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 13,
    lineHeight: 20,
  },
});
