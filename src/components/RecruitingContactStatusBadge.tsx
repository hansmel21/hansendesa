import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { RecruitingContactStatus } from '../models/Recruiting';

interface RecruitingContactStatusBadgeProps {
  status: RecruitingContactStatus;
}

function getPalette(status: RecruitingContactStatus) {
  if (status === 'Warm Lead' || status === 'Interested') {
    return {
      backgroundColor: 'rgba(34,197,94,0.14)',
      borderColor: 'rgba(34,197,94,0.28)',
      color: '#86EFAC',
    };
  }
  if (status === 'Needs Follow Up' || status === 'Not Ready') {
    return {
      backgroundColor: 'rgba(231,106,51,0.14)',
      borderColor: 'rgba(231,106,51,0.28)',
      color: '#E76A33',
    };
  }
  if (status === 'Stalled') {
    return {
      backgroundColor: 'rgba(239,68,68,0.14)',
      borderColor: 'rgba(239,68,68,0.28)',
      color: '#FCA5A5',
    };
  }
  return {
    backgroundColor: 'rgba(59,130,246,0.14)',
    borderColor: 'rgba(59,130,246,0.28)',
    color: '#E76A33',
  };
}

export default function RecruitingContactStatusBadge({ status }: RecruitingContactStatusBadgeProps) {
  const palette = getPalette(status);
  return (
    <View style={[styles.badge, { backgroundColor: palette.backgroundColor, borderColor: palette.borderColor }]}>
      <Text style={[styles.label, { color: palette.color }]}>{status}</Text>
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
  },
});
