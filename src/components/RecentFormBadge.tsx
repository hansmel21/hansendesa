import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { PlayerFormLabel } from '../engine/playerTrendEngine';

interface RecentFormBadgeProps {
  label: PlayerFormLabel;
}

function getToneStyles(label: PlayerFormLabel) {
  if (label === 'Hot') {
    return { backgroundColor: 'rgba(34,197,94,0.14)', borderColor: 'rgba(34,197,94,0.28)', color: '#86EFAC' };
  }
  if (label === 'Cold') {
    return { backgroundColor: 'rgba(239,68,68,0.14)', borderColor: 'rgba(239,68,68,0.28)', color: '#FCA5A5' };
  }
  if (label === 'Inconsistent') {
    return { backgroundColor: 'rgba(231,106,51,0.14)', borderColor: 'rgba(231,106,51,0.28)', color: '#E76A33' };
  }
  return { backgroundColor: 'rgba(59,130,246,0.14)', borderColor: 'rgba(59,130,246,0.28)', color: '#E76A33' };
}

export default function RecentFormBadge({ label }: RecentFormBadgeProps) {
  const tone = getToneStyles(label);
  return (
    <View style={[styles.badge, { backgroundColor: tone.backgroundColor, borderColor: tone.borderColor }]}>
      <Text style={[styles.label, { color: tone.color }]}>{label}</Text>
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
