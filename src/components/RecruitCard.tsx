import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { RecruitListItemViewModel } from '../engine/recruitingHubEngine';
import StatusPill from './StatusPill';

interface RecruitCardProps {
  recruit: RecruitListItemViewModel;
  onPress: () => void;
}

export default function RecruitCard({ recruit, onPress }: RecruitCardProps) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.row, pressed ? styles.pressed : null]}>
      <View style={styles.identity}>
        <Text style={styles.pos}>{recruit.positionLabel.split(' / ')[0]}</Text>
        <View style={styles.copy}>
          <Text style={styles.name}>{recruit.name}</Text>
          <Text style={styles.meta}>{recruit.archetypeLabel} · OVR {recruit.estimatedOverallRange} · POT {recruit.estimatedPotentialRange}</Text>
        </View>
      </View>

      <View style={styles.right}>
        <View style={styles.pillWrap}>
          <StatusPill label={recruit.confidenceLabel} tone="muted" />
          <StatusPill label={recruit.fitLabel} tone="success" />
          {recruit.isWatchlisted ? <StatusPill label="Board" tone="warning" /> : null}
        </View>
        <Text style={styles.submeta}>{recruit.interestLabel}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: '#101013',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  pressed: {
    opacity: 0.9,
  },
  identity: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pos: {
    width: 26,
    color: '#E76A33',
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'center',
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  name: {
    color: '#F5F5F7',
    fontSize: 13,
    fontWeight: '800',
  },
  meta: {
    color: 'rgba(255,255,255,0.56)',
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '700',
  },
  right: {
    alignItems: 'flex-end',
    gap: 4,
    maxWidth: 130,
  },
  pillWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 4,
  },
  submeta: {
    color: '#F5F5F7',
    fontSize: 10,
    fontWeight: '700',
  },
});
