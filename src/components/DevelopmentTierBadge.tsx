import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { DevelopmentOutlookLabel } from '../engine/playerDevelopmentPreviewEngine';

interface DevelopmentTierBadgeProps {
  label: DevelopmentOutlookLabel;
}

function getTone(label: DevelopmentOutlookLabel) {
  if (label === 'High Growth Candidate') return { bg: 'rgba(34,197,94,0.14)', border: 'rgba(34,197,94,0.28)', color: '#86EFAC' };
  if (label === 'Steady Growth' || label === 'Role Player Growth') return { bg: 'rgba(59,130,246,0.14)', border: 'rgba(59,130,246,0.28)', color: '#E76A33' };
  if (label === 'Limited Growth' || label === 'Near Peak') return { bg: 'rgba(231,106,51,0.14)', border: 'rgba(231,106,51,0.28)', color: '#E76A33' };
  return { bg: 'rgba(239,68,68,0.14)', border: 'rgba(239,68,68,0.28)', color: '#FCA5A5' };
}

export default function DevelopmentTierBadge({ label }: DevelopmentTierBadgeProps) {
  const tone = getTone(label);
  return (
    <View style={[styles.badge, { backgroundColor: tone.bg, borderColor: tone.border }]}>
      <Text style={[styles.text, { color: tone.color }]}>{label}</Text>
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
  text: {
    fontSize: 11,
    fontWeight: '800',
  },
});
