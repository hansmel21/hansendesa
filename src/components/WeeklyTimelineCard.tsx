import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import Button from './Button';
import type { DashboardTimelineItem } from '../engine/dashboardEngine';

interface WeeklyTimelineCardProps {
  item: DashboardTimelineItem;
  onOpenRecap: (gameId: string) => void;
  onOpenWeeklySummary: () => void;
}

export default function WeeklyTimelineCard({
  item,
  onOpenRecap,
  onOpenWeeklySummary,
}: WeeklyTimelineCardProps) {
  const openItem = () => {
    if (item.hasCompletedGame && item.gameId) {
      onOpenRecap(item.gameId);
      return;
    }
    onOpenWeeklySummary();
  };

  return (
    <Pressable accessibilityRole="button" onPress={openItem} style={({ pressed }) => [styles.card, pressed ? styles.pressed : null]}>
      <View style={styles.headerRow}>
        <View style={styles.headerText}>
          <Text style={styles.weekLabel}>Season {item.season} · Week {item.week}</Text>
          <Text style={styles.headline}>{item.headline}</Text>
        </View>
        {item.resultLabel ? (
          <View style={[styles.resultTag, item.resultLabel === 'Win' ? styles.resultTagWin : styles.resultTagLoss]}>
            <Text style={[styles.resultTagText, item.resultLabel === 'Win' ? styles.resultTextWin : styles.resultTextLoss]}>
              {item.resultLabel}
            </Text>
          </View>
        ) : null}
      </View>

      {item.opponentName ? (
        <Text style={styles.meta}>
          Opponent: {item.opponentName}{item.finalScoreLabel ? ` · ${item.finalScoreLabel}` : ''}
        </Text>
      ) : null}

      <Text style={styles.summary}>{item.summaryText}</Text>

      <Button
        label={item.actionLabel}
        onPress={openItem}
        variant="secondary"
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#101013',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 10,
  },
  pressed: {
    opacity: 0.88,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  headerText: {
    flex: 1,
    gap: 4,
  },
  weekLabel: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 12,
    fontWeight: '700',
  },
  headline: {
    color: '#F5F5F7',
    fontSize: 14,
    fontWeight: '800',
  },
  resultTag: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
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
    fontSize: 11,
    fontWeight: '800',
  },
  resultTextWin: {
    color: '#86EFAC',
  },
  resultTextLoss: {
    color: '#FCA5A5',
  },
  meta: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 12,
    lineHeight: 18,
  },
  summary: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 12,
    lineHeight: 18,
  },
});
