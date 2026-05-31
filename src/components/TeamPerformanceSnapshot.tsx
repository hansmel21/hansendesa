import React from 'react';
import { StyleSheet, Text } from 'react-native';

import Card from './Card';
import type { TeamPerformanceSnapshotViewModel } from '../engine/teamLeadersEngine';

interface TeamPerformanceSnapshotProps {
  snapshot: TeamPerformanceSnapshotViewModel | null;
}

export default function TeamPerformanceSnapshot({ snapshot }: TeamPerformanceSnapshotProps) {
  return (
    <Card title="Team Performance Snapshot" subtitle="Derived from saved team box scores and lineup context.">
      {snapshot ? (
        <>
          <Text style={styles.meta}>Record: {snapshot.recordLabel}</Text>
          <Text style={styles.meta}>Current Week: {snapshot.currentWeek}</Text>
          <Text style={styles.meta}>Last Result: {snapshot.lastResultLabel}</Text>
          <Text style={styles.meta}>Top Scorer: {snapshot.topScorer ? `${snapshot.topScorer.playerName} · ${snapshot.topScorer.value}` : 'No games yet'}</Text>
          <Text style={styles.meta}>
            Top Rebounder: {snapshot.topRebounder ? `${snapshot.topRebounder.playerName} · ${snapshot.topRebounder.value}` : 'No games yet'}
          </Text>
          <Text style={styles.meta}>Top Passer: {snapshot.topPasser ? `${snapshot.topPasser.playerName} · ${snapshot.topPasser.value}` : 'No games yet'}</Text>
          <Text style={styles.meta}>
            Hottest Player: {snapshot.hottestPlayer ? `${snapshot.hottestPlayer.playerName} · ${snapshot.hottestPlayer.value}` : 'No trend yet'}
          </Text>
          <Text style={styles.meta}>Rotation Status: {snapshot.rotationStatus}</Text>
          <Text style={styles.meta}>Lineup Summary: {snapshot.lineupSummary}</Text>
          <Text style={styles.note}>{snapshot.performanceNote}</Text>
        </>
      ) : (
        <Text style={styles.empty}>Team leaders will appear after your first simulated game.</Text>
      )}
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
  empty: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 13,
    lineHeight: 20,
  },
});
