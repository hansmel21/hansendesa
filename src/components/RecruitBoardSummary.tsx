import React from 'react';
import { StyleSheet, Text } from 'react-native';

import Card from './Card';
import type { RecruitingBoardSummaryViewModel } from '../engine/recruitingBoardEngine';

interface RecruitBoardSummaryProps {
  summary: RecruitingBoardSummaryViewModel;
}

export default function RecruitBoardSummary({ summary }: RecruitBoardSummaryProps) {
  return (
    <Card title="Board Summary" subtitle="Native summary of your saved recruiting board.">
      <Text style={styles.meta}>Total Watchlisted: {summary.totalWatchlisted}</Text>
      <Text style={styles.meta}>High Priority: {summary.highPriorityCount}</Text>
      <Text style={styles.meta}>Medium Priority: {summary.mediumPriorityCount}</Text>
      <Text style={styles.meta}>Low Priority: {summary.lowPriorityCount}</Text>
      <Text style={styles.meta}>Average Scouting Confidence: {summary.averageScoutingConfidence}%</Text>
      <Text style={styles.meta}>Strongest Need Represented: {summary.strongestTeamNeedRepresented}</Text>
      <Text style={styles.meta}>Top Estimated Prospect: {summary.topEstimatedProspect}</Text>
      <Text style={styles.meta}>Best Team Fit: {summary.bestTeamFit}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  meta: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 13,
    lineHeight: 20,
  },
});
