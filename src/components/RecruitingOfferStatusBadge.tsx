import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { RecruitingOfferStatus } from '../models/Recruiting';

interface RecruitingOfferStatusBadgeProps {
  status: RecruitingOfferStatus;
}

function getTone(status: RecruitingOfferStatus) {
  if (status === 'Prepared') {
    return {
      backgroundColor: 'rgba(34,197,94,0.14)',
      borderColor: 'rgba(34,197,94,0.28)',
      color: '#86EFAC',
    };
  }
  if (status === 'Sent' || status === 'Under Review') {
    return {
      backgroundColor: 'rgba(59,130,246,0.14)',
      borderColor: 'rgba(59,130,246,0.28)',
      color: '#93C5FD',
    };
  }
  if (status === 'Needs Follow Up') {
    return {
      backgroundColor: 'rgba(245,166,35,0.14)',
      borderColor: 'rgba(245,166,35,0.28)',
      color: '#F5A623',
    };
  }
  if (status === 'Withdrawn') {
    return {
      backgroundColor: 'rgba(148,163,184,0.16)',
      borderColor: 'rgba(148,163,184,0.24)',
      color: '#CBD5E1',
    };
  }
  return {
    backgroundColor: 'rgba(168,85,247,0.14)',
    borderColor: 'rgba(168,85,247,0.28)',
    color: '#D8B4FE',
  };
}

export default function RecruitingOfferStatusBadge({ status }: RecruitingOfferStatusBadgeProps) {
  const tone = getTone(status);
  return (
    <View style={[styles.badge, { backgroundColor: tone.backgroundColor, borderColor: tone.borderColor }]}>
      <Text style={[styles.label, { color: tone.color }]}>{status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  label: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});
