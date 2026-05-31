import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { RecruitingDecisionStage } from '../models/Recruiting';

interface RecruitingDecisionStageBadgeProps {
  stage: RecruitingDecisionStage;
}

function getStageColors(stage: RecruitingDecisionStage) {
  if (stage === 'Decision Soon' || stage === 'Seriously Considering' || stage === 'Leaning Positive') {
    return {
      backgroundColor: 'rgba(34,197,94,0.16)',
      borderColor: 'rgba(34,197,94,0.36)',
      color: '#86EFAC',
    };
  }
  if (stage === 'Stalled' || stage === 'Leaning Negative') {
    return {
      backgroundColor: 'rgba(239,68,68,0.16)',
      borderColor: 'rgba(239,68,68,0.3)',
      color: '#FCA5A5',
    };
  }
  if (stage === 'Waiting on Follow-Up') {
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

export default function RecruitingDecisionStageBadge({ stage }: RecruitingDecisionStageBadgeProps) {
  const colors = getStageColors(stage);
  return (
    <View style={[styles.badge, { backgroundColor: colors.backgroundColor, borderColor: colors.borderColor }]}>
      <Text style={[styles.label, { color: colors.color }]}>{stage}</Text>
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
