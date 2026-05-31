import React from 'react';
import { StyleSheet, Text } from 'react-native';

import SectionCard from './SectionCard';

interface EmptyStateCardProps {
  title: string;
  message: string;
  subtitle?: string;
}

export default function EmptyStateCard({ title, message, subtitle }: EmptyStateCardProps) {
  return (
    <SectionCard title={title} subtitle={subtitle}>
      <Text style={styles.message}>{message}</Text>
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  message: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 13,
    lineHeight: 20,
  },
});
