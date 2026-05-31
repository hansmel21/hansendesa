import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import Button from './Button';
import Card from './Card';
import type { SelectedTeamGameHistoryEntry } from '../engine/gameHistoryEngine';

interface GameResultCardProps {
  entry: SelectedTeamGameHistoryEntry;
  onOpenRecap: () => void;
}

export default function GameResultCard({ entry, onOpenRecap }: GameResultCardProps) {
  return (
    <Card
      title={`Week ${entry.week} · ${entry.resultLabel}`}
      subtitle={`Season ${entry.season} · ${entry.venueLabel} · ${entry.isHomeGame ? 'vs' : '@'} ${entry.opponentName}`}
    >
      <Pressable accessibilityRole="button" onPress={onOpenRecap} style={({ pressed }) => [styles.body, pressed ? styles.pressed : null]}>
        <View style={styles.headerRow}>
          <Text style={styles.score}>{entry.finalScoreLabel}</Text>
          <View style={[styles.resultTag, entry.resultLabel === 'Win' ? styles.resultTagWin : styles.resultTagLoss]}>
            <Text style={[styles.resultTagText, entry.resultLabel === 'Win' ? styles.resultTagTextWin : styles.resultTagTextLoss]}>
              {entry.resultLabel}
            </Text>
          </View>
        </View>

        <Text style={styles.summary}>{entry.resultSummary}</Text>

        {entry.keyFactors.length ? (
          <View style={styles.factorList}>
            {entry.keyFactors.slice(0, 3).map((factor) => (
              <Text key={factor} style={styles.factorItem}>
                • {factor}
              </Text>
            ))}
          </View>
        ) : null}
      </Pressable>

      <Button label="Open Recap" onPress={onOpenRecap} variant="secondary" />
    </Card>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: 10,
  },
  pressed: {
    opacity: 0.88,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  score: {
    color: '#F5F5F7',
    fontSize: 22,
    fontWeight: '800',
  },
  resultTag: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
  },
  resultTagWin: {
    backgroundColor: 'rgba(34,197,94,0.12)',
    borderColor: 'rgba(34,197,94,0.24)',
  },
  resultTagLoss: {
    backgroundColor: 'rgba(248,113,113,0.12)',
    borderColor: 'rgba(248,113,113,0.24)',
  },
  resultTagText: {
    fontSize: 12,
    fontWeight: '800',
  },
  resultTagTextWin: {
    color: '#86EFAC',
  },
  resultTagTextLoss: {
    color: '#FCA5A5',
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
