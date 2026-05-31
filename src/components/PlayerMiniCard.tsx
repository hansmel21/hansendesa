import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Player } from '../models/Player';

interface PlayerMiniCardProps {
  player: Player;
  archetypeLabel?: string;
  isSelected?: boolean;
  onPress?: () => void;
}

export default function PlayerMiniCard({
  player,
  archetypeLabel,
  isSelected = false,
  onPress,
}: PlayerMiniCardProps) {
  const content = (
    <>
      <View style={styles.copy}>
        <Text style={styles.name}>{player.name}</Text>
        <Text style={styles.meta}>
          {player.primaryPosition}
          {player.secondaryPosition ? ` / ${player.secondaryPosition}` : ''}
          {' · '}
          Age {player.age}
        </Text>
        <Text style={styles.meta}>{archetypeLabel || player.primaryArchetype}</Text>
      </View>

      <View style={styles.ratings}>
        <Text style={styles.overall}>{player.overallRating}</Text>
        <Text style={styles.summary}>OFF {player.offenseRating}</Text>
        <Text style={styles.summary}>DEF {player.defenseRating}</Text>
      </View>
    </>
  );

  if (!onPress) {
    return <View style={[styles.card, isSelected && styles.cardSelected]}>{content}</View>;
  }

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        isSelected && styles.cardSelected,
        pressed ? styles.cardPressed : null,
      ]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#111925',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  cardSelected: {
    borderColor: '#E76A33',
    backgroundColor: 'rgba(245,166,35,0.10)',
  },
  cardPressed: {
    opacity: 0.9,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  name: {
    color: '#F5F5F7',
    fontSize: 14,
    fontWeight: '800',
  },
  meta: {
    color: 'rgba(255,255,255,0.58)',
    fontSize: 11,
    lineHeight: 16,
  },
  ratings: {
    alignItems: 'flex-end',
    minWidth: 68,
    gap: 2,
  },
  overall: {
    color: '#E76A33',
    fontSize: 20,
    fontWeight: '900',
    lineHeight: 22,
  },
  summary: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 10,
    fontWeight: '700',
  },
});
