import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { TeamLeaderEntry } from '../engine/teamLeadersEngine';

interface TeamLeaderCardProps {
  leader: TeamLeaderEntry;
  onPress?: () => void;
}

export default function TeamLeaderCard({ leader, onPress }: TeamLeaderCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.card, pressed && onPress ? styles.pressed : null]}
    >
      <View style={styles.header}>
        <View style={styles.copy}>
          <Text style={styles.label}>{leader.label}</Text>
          <Text style={styles.playerName}>
            {leader.playerName} · {leader.position}
          </Text>
        </View>
        <Text style={styles.value}>{leader.value}</Text>
      </View>
      <Text style={styles.note}>{leader.note}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#0F1622',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 14,
    gap: 8,
  },
  pressed: {
    transform: [{ scale: 0.99 }],
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  copy: {
    flex: 1,
    gap: 3,
  },
  label: {
    color: '#F5A623',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  playerName: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  value: {
    color: '#D7E6FF',
    fontSize: 13,
    fontWeight: '800',
  },
  note: {
    color: '#E5E7EB',
    fontSize: 12,
    lineHeight: 18,
  },
});
