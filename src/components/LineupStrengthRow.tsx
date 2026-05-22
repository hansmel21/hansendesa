import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface LineupStrengthRowProps {
  label: string;
  value: number | string;
}

export default function LineupStrengthRow({ label, value }: LineupStrengthRowProps) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  label: {
    color: '#E5E7EB',
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  value: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
});
