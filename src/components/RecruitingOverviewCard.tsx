import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import Card from './Card';

interface RecruitingOverviewCardProps {
  teamName: string;
  currentSeason: number;
  currentWeek: number;
  recruitingEnvironment: string;
  teamNeedsCount: number;
  note: string;
}

export default function RecruitingOverviewCard({
  teamName,
  currentSeason,
  currentWeek,
  recruitingEnvironment,
  teamNeedsCount,
  note,
}: RecruitingOverviewCardProps) {
  return (
    <Card title="Recruiting Overview" subtitle="Native recruiting hub foundation only.">
      <Text style={styles.meta}>Selected Team: {teamName}</Text>
      <Text style={styles.meta}>Season: {currentSeason}</Text>
      <Text style={styles.meta}>Week: {currentWeek}</Text>
      <Text style={styles.meta}>Recruiting Environment: {recruitingEnvironment}</Text>
      <Text style={styles.meta}>Team Needs Count: {teamNeedsCount}</Text>
      <Text style={styles.meta}>Available Scouting Slots: Placeholder</Text>
      <Text style={styles.note}>{note}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  meta: {
    color: '#E5E7EB',
    fontSize: 13,
    lineHeight: 20,
  },
  note: {
    color: '#D7E6FF',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 4,
  },
});
