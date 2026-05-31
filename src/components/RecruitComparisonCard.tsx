import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import Card from './Card';
import type { RecruitComparisonViewModel } from '../engine/recruitingBoardEngine';
import RecruitPriorityBadge from './RecruitPriorityBadge';
import ScoutingBadge from './ScoutingBadge';

interface RecruitComparisonCardProps {
  comparison: RecruitComparisonViewModel;
}

export default function RecruitComparisonCard({ comparison }: RecruitComparisonCardProps) {
  return (
    <Card title="Recruit Comparison" subtitle={comparison.comparisonNote}>
      {comparison.recruits.length ? (
        <View style={styles.list}>
          {comparison.recruits.map((recruit) => (
            <View key={recruit.recruitId} style={styles.compareCard}>
              <View style={styles.header}>
                <View style={styles.copy}>
                  <Text style={styles.name}>{recruit.name}</Text>
                  <Text style={styles.meta}>{recruit.positionLabel} · {recruit.archetypeLabel}</Text>
                </View>
                <RecruitPriorityBadge priority={recruit.boardPriority} />
              </View>
              <ScoutingBadge label={`${recruit.confidenceLabel} · ${recruit.confidence}%`} />
              <Text style={styles.line}>Est. OVR: {recruit.estimatedOverallRange}</Text>
              <Text style={styles.line}>Est. POT: {recruit.estimatedPotentialRange}</Text>
              <Text style={styles.line}>Offense: {recruit.letterGrades.offense}</Text>
              <Text style={styles.line}>Defense: {recruit.letterGrades.defense}</Text>
              <Text style={styles.line}>Athleticism: {recruit.letterGrades.athleticism}</Text>
              <Text style={styles.line}>Potential: {recruit.letterGrades.potential}</Text>
              <Text style={styles.line}>Interest: {recruit.interestLabel}</Text>
              <Text style={styles.line}>Fit: {recruit.fitLabel}</Text>
              {recruit.strengths.length ? <Text style={styles.line}>Strengths: {recruit.strengths.join(' · ')}</Text> : null}
              {recruit.weaknesses.length ? <Text style={styles.line}>Weaknesses: {recruit.weaknesses.join(' · ')}</Text> : null}
            </View>
          ))}
        </View>
      ) : (
        <Text style={styles.empty}>Select up to 2 recruits from your board to compare them here.</Text>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 12,
  },
  compareCard: {
    backgroundColor: '#16161A',
    borderRadius: 16,
    padding: 12,
    gap: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  copy: {
    flex: 1,
    gap: 3,
  },
  name: {
    color: '#F5F5F7',
    fontSize: 14,
    fontWeight: '800',
  },
  meta: {
    color: '#94A3B8',
    fontSize: 11,
    lineHeight: 16,
  },
  line: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 12,
    lineHeight: 18,
  },
  empty: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 13,
    lineHeight: 20,
  },
});
