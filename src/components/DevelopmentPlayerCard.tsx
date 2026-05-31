import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { DevelopmentPreviewPlayer } from '../engine/playerDevelopmentPreviewEngine';
import DevelopmentTierBadge from './DevelopmentTierBadge';

interface DevelopmentPlayerCardProps {
  player: DevelopmentPreviewPlayer;
  onPress?: () => void;
}

export default function DevelopmentPlayerCard({ player, onPress }: DevelopmentPlayerCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && onPress ? styles.pressed : null]}
    >
      <View style={styles.header}>
        <View style={styles.copy}>
          <Text style={styles.name}>{player.playerName}</Text>
          <Text style={styles.meta}>
            {player.position} · {player.archetype} · Age {player.age}
          </Text>
          <Text style={styles.meta}>
            OVR {player.overallRating} · POT {player.potentialRating} · Work Ethic {player.workEthic}
          </Text>
          <Text style={styles.meta}>
            {player.roleLabel} · {player.minutesPerGame.toFixed(1)} MPG
          </Text>
        </View>
      </View>

      <DevelopmentTierBadge label={player.outlookLabel} />
      <Text style={styles.note}>{player.note}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#101013',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    padding: 14,
    gap: 8,
  },
  pressed: {
    transform: [{ scale: 0.99 }],
  },
  header: {
    flexDirection: 'row',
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
  note: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 12,
    lineHeight: 18,
  },
});
