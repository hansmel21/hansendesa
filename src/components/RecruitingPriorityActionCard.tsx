import React from 'react';
import { StyleSheet, Text } from 'react-native';

import Card from './Card';

interface RecruitingPriorityActionCardProps {
  title: string;
  subtitle: string;
  items: string[];
}

export default function RecruitingPriorityActionCard({
  title,
  subtitle,
  items,
}: RecruitingPriorityActionCardProps) {
  return (
    <Card title={title} subtitle={subtitle}>
      {items.length ? (
        items.map((item) => (
          <Text key={item} style={styles.item}>
            • {item}
          </Text>
        ))
      ) : (
        <Text style={styles.empty}>No priority actions are available yet.</Text>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  item: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 13,
    lineHeight: 20,
  },
  empty: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 13,
    lineHeight: 20,
  },
});
