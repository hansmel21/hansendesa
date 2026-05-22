import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { NativeLeagueTableRow } from '../models/League';

interface LeagueTableRowProps {
  row: NativeLeagueTableRow;
}

export default function LeagueTableRow({ row }: LeagueTableRowProps) {
  return (
    <View style={[styles.row, row.isSelectedTeam ? styles.rowSelected : null]}>
      <Text style={[styles.cellRank, row.isSelectedTeam ? styles.selectedText : null]}>{row.rank}</Text>
      <View style={styles.teamCell}>
        <Text style={[styles.teamName, row.isSelectedTeam ? styles.selectedText : null]}>{row.teamName}</Text>
        {row.isSelectedTeam ? <Text style={styles.selectedBadge}>Selected Team</Text> : null}
      </View>
      <Text style={[styles.cell, row.isSelectedTeam ? styles.selectedText : null]}>{row.wins}</Text>
      <Text style={[styles.cell, row.isSelectedTeam ? styles.selectedText : null]}>{row.losses}</Text>
      <Text style={[styles.cell, row.isSelectedTeam ? styles.selectedText : null]}>{row.gamesPlayed}</Text>
      <Text style={[styles.cellWide, row.isSelectedTeam ? styles.selectedText : null]}>{row.winPercentage.toFixed(3)}</Text>
      <Text style={[styles.cellWide, row.isSelectedTeam ? styles.selectedText : null]}>
        {row.pointDifferential > 0 ? '+' : ''}{row.pointDifferential}
      </Text>
      <Text style={[styles.cellWide, row.isSelectedTeam ? styles.selectedText : null]}>{row.pointsFor}</Text>
      <Text style={[styles.cellWide, row.isSelectedTeam ? styles.selectedText : null]}>{row.pointsAgainst}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: '#0F1622',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  rowSelected: {
    backgroundColor: 'rgba(245,166,35,0.10)',
    borderColor: 'rgba(245,166,35,0.24)',
  },
  cellRank: {
    width: 20,
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  teamCell: {
    flex: 1,
    gap: 4,
  },
  teamName: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  selectedBadge: {
    color: '#F5A623',
    fontSize: 10,
    fontWeight: '800',
  },
  selectedText: {
    color: '#FCE7B2',
  },
  cell: {
    width: 24,
    textAlign: 'center',
    color: '#E5E7EB',
    fontSize: 12,
    fontWeight: '700',
  },
  cellWide: {
    width: 42,
    textAlign: 'center',
    color: '#E5E7EB',
    fontSize: 12,
    fontWeight: '700',
  },
});
