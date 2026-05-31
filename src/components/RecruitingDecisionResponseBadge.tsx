import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { RecruitingDecisionResponse } from '../models/Recruiting';

interface RecruitingDecisionResponseBadgeProps {
  response: RecruitingDecisionResponse;
}

function getResponseColors(response: RecruitingDecisionResponse) {
  if (response === 'Strong Positive Signal' || response === 'Close to Choosing') {
    return {
      backgroundColor: 'rgba(34,197,94,0.16)',
      borderColor: 'rgba(34,197,94,0.34)',
      color: '#86EFAC',
    };
  }
  if (response === 'Losing Momentum') {
    return {
      backgroundColor: 'rgba(239,68,68,0.16)',
      borderColor: 'rgba(239,68,68,0.32)',
      color: '#FCA5A5',
    };
  }
  if (
    response === 'Needs Role Clarity'
    || response === 'Needs Playing Time Clarity'
    || response === 'Needs Development Clarity'
    || response === 'Waiting for Reassurance'
  ) {
    return {
      backgroundColor: 'rgba(245,166,35,0.16)',
      borderColor: 'rgba(245,166,35,0.3)',
      color: '#FCD34D',
    };
  }
  return {
    backgroundColor: 'rgba(96,165,250,0.14)',
    borderColor: 'rgba(96,165,250,0.26)',
    color: '#BFDBFE',
  };
}

export default function RecruitingDecisionResponseBadge({ response }: RecruitingDecisionResponseBadgeProps) {
  const colors = getResponseColors(response);
  return (
    <View style={[styles.badge, { backgroundColor: colors.backgroundColor, borderColor: colors.borderColor }]}>
      <Text style={[styles.label, { color: colors.color }]}>{response}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  label: {
    fontSize: 11,
    fontWeight: '800',
  },
});
