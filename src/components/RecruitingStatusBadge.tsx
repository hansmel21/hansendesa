import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { RecruitReadinessLabel } from '../models/Recruiting';

interface RecruitingStatusBadgeProps {
  label: RecruitReadinessLabel;
}

function getPalette(label: RecruitReadinessLabel) {
  if (label === 'Ready to Pursue') {
    return {
      backgroundColor: 'rgba(34,197,94,0.14)',
      borderColor: 'rgba(34,197,94,0.28)',
      color: '#86EFAC',
    };
  }
  if (label === 'High Priority Target') {
    return {
      backgroundColor: 'rgba(231,106,51,0.14)',
      borderColor: 'rgba(231,106,51,0.28)',
      color: '#E76A33',
    };
  }
  if (label === 'Low Interest Risk' || label === 'Poor Team Fit') {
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

export default function RecruitingStatusBadge({ label }: RecruitingStatusBadgeProps) {
  const palette = getPalette(label);

  return (
    <View style={[styles.badge, { backgroundColor: palette.backgroundColor, borderColor: palette.borderColor }]}>
      <Text style={[styles.label, { color: palette.color }]}>{label}</Text>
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
