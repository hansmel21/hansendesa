import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { PlayerGameStats } from '../models/Game';

interface PlayerStatRowProps {
  stat: PlayerGameStats;
}

export default function PlayerStatRow({ stat }: PlayerStatRowProps) {
  return (
    <View style={styles.row}>
      <View style={styles.playerCell}>
        <Text style={styles.playerName}>{stat.playerName}</Text>
        <Text style={styles.playerMeta}>{stat.position}</Text>
      </View>
      <Text style={styles.cell}>{stat.minutes}</Text>
      <Text style={styles.cell}>{stat.points}</Text>
      <Text style={styles.cell}>{stat.rebounds}</Text>
      <Text style={styles.cell}>{stat.assists}</Text>
      <Text style={styles.cell}>{stat.steals}</Text>
      <Text style={styles.cell}>{stat.blocks}</Text>
      <Text style={styles.cell}>{stat.turnovers}</Text>
      <Text style={styles.cellWide}>{stat.fgm}-{stat.fga}</Text>
      <Text style={styles.cellWide}>{stat.threePm}-{stat.threePa}</Text>
      <Text style={styles.cellWide}>{stat.ftm}-{stat.fta}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  playerCell: {
    width: 120,
    gap: 2,
  },
  playerName: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  playerMeta: {
    color: '#94A3B8',
    fontSize: 10,
    fontWeight: '700',
  },
  cell: {
    width: 34,
    textAlign: 'center',
    color: '#E5E7EB',
    fontSize: 12,
    fontWeight: '700',
  },
  cellWide: {
    width: 48,
    textAlign: 'center',
    color: '#E5E7EB',
    fontSize: 12,
    fontWeight: '700',
  },
});
