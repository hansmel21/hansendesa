import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface RecruitRatingRangeProps {
  label: string;
  range: string;
}

export default function RecruitRatingRange({ label, range }: RecruitRatingRangeProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{range}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 110,
    backgroundColor: '#16161A',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 10,
    gap: 4,
  },
  label: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  value: {
    color: '#F5F5F7',
    fontSize: 16,
    fontWeight: '800',
  },
});
