import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import Card from './Card';

interface ScoutingProgressCardProps {
  confidence: number;
  confidenceLabel: string;
  scoutingLevel: number;
  scoutingVisits: number;
  lastScoutedWeek: number | null;
  progressLabel: string;
  scoutedThisWeek: boolean;
}

export default function ScoutingProgressCard({
  confidence,
  confidenceLabel,
  scoutingLevel,
  scoutingVisits,
  lastScoutedWeek,
  progressLabel,
  scoutedThisWeek,
}: ScoutingProgressCardProps) {
  return (
    <Card title="Scouting Progress" subtitle="Weekly scouting progression is persisted with this recruit.">
      <Text style={styles.meta}>Confidence: {confidenceLabel} · {confidence}%</Text>
      <Text style={styles.meta}>Scouting Level: {scoutingLevel}</Text>
      <Text style={styles.meta}>Progress: {progressLabel}</Text>
      <Text style={styles.meta}>Scouting Visits: {scoutingVisits}</Text>
      <Text style={styles.meta}>Last Scouted Week: {lastScoutedWeek ?? 'Not yet scouted'}</Text>
      <Text style={styles.note}>
        {scoutedThisWeek
          ? 'This recruit has already been scouted this week.'
          : 'This recruit can be scouted again this week.'}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  meta: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 13,
    lineHeight: 20,
  },
  note: {
    color: '#F5F5F7',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 4,
  },
});
