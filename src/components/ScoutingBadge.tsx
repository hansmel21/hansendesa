import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface ScoutingBadgeProps {
  label: string;
}

function getTone(label: string) {
  if (/Very High|High/.test(label)) {
    return { backgroundColor: 'rgba(34,197,94,0.14)', borderColor: 'rgba(34,197,94,0.28)', color: '#86EFAC' };
  }
  if (/Medium/.test(label)) {
    return { backgroundColor: 'rgba(59,130,246,0.14)', borderColor: 'rgba(59,130,246,0.28)', color: '#E76A33' };
  }
  return { backgroundColor: 'rgba(231,106,51,0.14)', borderColor: 'rgba(231,106,51,0.28)', color: '#E76A33' };
}

export default function ScoutingBadge({ label }: ScoutingBadgeProps) {
  const tone = getTone(label);
  return (
    <View style={[styles.badge, tone]}>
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
