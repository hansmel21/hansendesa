import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { PlayerGameLogEntry } from '../engine/playerProfileEngine';

interface PlayerGameLogRowProps {
  entry: PlayerGameLogEntry;
  onPress?: () => void;
}

export default function PlayerGameLogRow({ entry, onPress }: PlayerGameLogRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.card, pressed && onPress ? styles.pressed : null]}
    >
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={styles.title}>
            Season {entry.season} · Week {entry.week}
          </Text>
          <Text style={styles.meta}>
            {entry.venueLabel} vs {entry.opponentName} · {entry.resultLabel}
          </Text>
        </View>
        <Text style={styles.points}>{entry.points} PTS</Text>
      </View>

      <Text style={styles.line}>
        MIN {entry.minutes} · REB {entry.rebounds} · AST {entry.assists} · STL {entry.steals} · BLK {entry.blocks} · TO {entry.turnovers}
      </Text>
      <Text style={styles.line}>
        FG {entry.fgm}-{entry.fga} · 3PT {entry.threePm}-{entry.threePa} · FT {entry.ftm}-{entry.fta}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#101013',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    padding: 13,
    gap: 6,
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
  headerCopy: {
    flex: 1,
    gap: 2,
  },
  title: {
    color: '#F5F5F7',
    fontSize: 13,
    fontWeight: '800',
  },
  meta: {
    color: '#94A3B8',
    fontSize: 11,
    lineHeight: 16,
  },
  points: {
    color: '#E76A33',
    fontSize: 13,
    fontWeight: '800',
  },
  line: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 11,
    lineHeight: 16,
  },
});
