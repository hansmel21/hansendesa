import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Player } from '../models/Player';
import StatusPill from './StatusPill';

interface PlayerCardProps {
  player: Player;
  badgeLabel?: string | null;
  onPress?: () => void;
}

function getArchetypeAbbreviation(player: Player): string {
  const source = player.primaryArchetype || '';
  return source
    .split(/\s+/)
    .map((word) => word[0])
    .join('')
    .slice(0, 3)
    .toUpperCase();
}

export default function PlayerCard({ player, badgeLabel, onPress }: PlayerCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.row, pressed && onPress ? styles.pressed : null]}
    >
      <View style={styles.left}>
        <Text style={styles.pos}>{player.primaryPosition}</Text>
        <View style={styles.copy}>
          <Text style={styles.name}>{player.name}</Text>
          <Text style={styles.meta}>AGE {player.age} · {getArchetypeAbbreviation(player)}</Text>
        </View>
      </View>

      <View style={styles.right}>
        {badgeLabel ? <StatusPill label={badgeLabel} tone="accent" /> : null}
        <Text style={styles.ovr}>{player.overallRating}</Text>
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
  left: {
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
    gap: 1,
  },
  name: {
    color: '#F5F5F7',
    fontSize: 13,
    fontWeight: '800',
  },
  meta: {
    color: 'rgba(255,255,255,0.56)',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  right: {
    alignItems: 'flex-end',
    gap: 5,
  },
  ovr: {
    color: '#F5F5F7',
    fontSize: 18,
    fontWeight: '900',
    minWidth: 28,
    textAlign: 'right',
  },
});
