import React from 'react';
import { StyleSheet, Text } from 'react-native';

import Card from './Card';
import RecruitingContactStatusBadge from './RecruitingContactStatusBadge';
import type { RecruitingContactViewModel } from '../engine/recruitingContactEngine';

interface RecruitingContactCardProps {
  contact: RecruitingContactViewModel;
}

export default function RecruitingContactCard({ contact }: RecruitingContactCardProps) {
  return (
    <Card title="Recruiting Contact" subtitle="Early relationship building is active. Signing is still disabled.">
      <RecruitingContactStatusBadge status={contact.status} />
      <Text style={styles.meta}>Relationship Score: {contact.relationshipScore}</Text>
      <Text style={styles.meta}>Interest Momentum: {contact.interestMomentum}</Text>
      <Text style={styles.meta}>Contact Level: {contact.contactLevel}</Text>
      <Text style={styles.meta}>Last Contact Week: {contact.lastContactWeek ?? 'Not contacted yet'}</Text>
      <Text style={styles.meta}>Contact Attempts: {contact.contactAttempts}</Text>
      <Text style={styles.note}>Latest Note: {contact.latestContactNote}</Text>
      <Text style={styles.note}>{contact.reminder}</Text>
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
});
