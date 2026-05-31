import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import type { PlayerGameStats } from '../models/Game';
import PlayerStatRow from './PlayerStatRow';

interface BoxScoreTableProps {
  teamName: string;
  playerStats: PlayerGameStats[];
}

function getTotals(playerStats: PlayerGameStats[]) {
  return playerStats.reduce(
    (totals, stat) => ({
      minutes: totals.minutes + stat.minutes,
      points: totals.points + stat.points,
      rebounds: totals.rebounds + stat.rebounds,
      assists: totals.assists + stat.assists,
      steals: totals.steals + stat.steals,
      blocks: totals.blocks + stat.blocks,
      turnovers: totals.turnovers + stat.turnovers,
      fouls: totals.fouls + stat.fouls,
      fgm: totals.fgm + stat.fgm,
      fga: totals.fga + stat.fga,
      threePm: totals.threePm + stat.threePm,
      threePa: totals.threePa + stat.threePa,
      ftm: totals.ftm + stat.ftm,
      fta: totals.fta + stat.fta,
    }),
    {
      minutes: 0,
      points: 0,
      rebounds: 0,
      assists: 0,
      steals: 0,
      blocks: 0,
      turnovers: 0,
      fouls: 0,
      fgm: 0,
      fga: 0,
      threePm: 0,
      threePa: 0,
      ftm: 0,
      fta: 0,
    },
  );
}

export default function BoxScoreTable({ teamName, playerStats }: BoxScoreTableProps) {
  const totals = getTotals(playerStats);

  return (
    <View style={styles.wrapper}>
      <Text style={styles.teamName}>{teamName}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.table}>
          <View style={styles.headerRow}>
            <Text style={styles.headerPlayer}>Player</Text>
            <Text style={styles.headerCell}>MIN</Text>
            <Text style={styles.headerCell}>PTS</Text>
            <Text style={styles.headerCell}>REB</Text>
            <Text style={styles.headerCell}>AST</Text>
            <Text style={styles.headerCell}>STL</Text>
            <Text style={styles.headerCell}>BLK</Text>
            <Text style={styles.headerCell}>TO</Text>
            <Text style={styles.headerCell}>PF</Text>
            <Text style={styles.headerWide}>FG</Text>
            <Text style={styles.headerWide}>3PT</Text>
            <Text style={styles.headerWide}>FT</Text>
          </View>

          {playerStats.map((stat) => (
            <PlayerStatRow key={stat.playerId} stat={stat} />
          ))}

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Totals</Text>
            <Text style={styles.totalCell}>{totals.minutes}</Text>
            <Text style={styles.totalCell}>{totals.points}</Text>
            <Text style={styles.totalCell}>{totals.rebounds}</Text>
            <Text style={styles.totalCell}>{totals.assists}</Text>
            <Text style={styles.totalCell}>{totals.steals}</Text>
            <Text style={styles.totalCell}>{totals.blocks}</Text>
            <Text style={styles.totalCell}>{totals.turnovers}</Text>
            <Text style={styles.totalCell}>{totals.fouls}</Text>
            <Text style={styles.totalWide}>{totals.fgm}/{totals.fga}</Text>
            <Text style={styles.totalWide}>{totals.threePm}/{totals.threePa}</Text>
            <Text style={styles.totalWide}>{totals.ftm}/{totals.fta}</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 10,
  },
  teamName: {
    color: '#F5F5F7',
    fontSize: 14,
    fontWeight: '800',
  },
  table: {
    gap: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.07)',
  },
  headerPlayer: {
    width: 124,
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '800',
  },
  headerCell: {
    width: 32,
    textAlign: 'center',
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '800',
  },
  headerWide: {
    width: 44,
    textAlign: 'center',
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '800',
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 10,
  },
  totalLabel: {
    width: 124,
    color: '#E76A33',
    fontSize: 12,
    fontWeight: '800',
  },
  totalCell: {
    width: 32,
    textAlign: 'center',
    color: '#E76A33',
    fontSize: 12,
    fontWeight: '800',
  },
  totalWide: {
    width: 44,
    textAlign: 'center',
    color: '#E76A33',
    fontSize: 12,
    fontWeight: '800',
  },
});
