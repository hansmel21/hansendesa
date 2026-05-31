import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface RotationInsightCardProps {
  insight: string;
}

export default function RotationInsightCard({ insight }: RotationInsightCardProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.text}>{insight}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#101013',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(245,166,35,0.18)',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  text: {
    color: '#E76A33',
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700',
  },
});
