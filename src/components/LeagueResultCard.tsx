import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import Button from './Button';
import Card from './Card';
import type { LeagueResultCardViewModel } from '../engine/weeklyRoundupEngine';

interface LeagueResultCardProps {
  card: LeagueResultCardViewModel;
  onOpenSelectedRecap?: (gameId: string) => void;
}

export default function LeagueResultCard({ card, onOpenSelectedRecap }: LeagueResultCardProps) {
  return (
    <Card
      title={`${card.homeTeamName} ${card.homeScore}-${card.awayScore} ${card.awayTeamName}`}
      subtitle={`${card.winnerTeamName} won · ${card.simulationTypeLabel}`}
    >
      {card.isSelectedTeamGame ? (
        <View style={styles.selectedTag}>
          <Text style={styles.selectedTagText}>Selected Team Result</Text>
        </View>
      ) : null}

      <Text style={styles.summary}>{card.resultSummary}</Text>

      {card.keyFactors.length ? (
        <View style={styles.factorList}>
          {card.keyFactors.slice(0, 3).map((factor) => (
            <Text key={factor} style={styles.factorItem}>
              • {factor}
            </Text>
          ))}
        </View>
      ) : null}

      {card.isSelectedTeamGame && onOpenSelectedRecap ? (
        <Button label="Open Recap" onPress={() => onOpenSelectedRecap(card.gameId)} variant="secondary" />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  selectedTag: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: 'rgba(231,106,51,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(231,106,51,0.28)',
  },
  selectedTagText: {
    color: '#E76A33',
    fontSize: 11,
    fontWeight: '800',
  },
  summary: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 13,
    lineHeight: 20,
  },
  factorList: {
    gap: 6,
  },
  factorItem: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 12,
    lineHeight: 18,
  },
});
