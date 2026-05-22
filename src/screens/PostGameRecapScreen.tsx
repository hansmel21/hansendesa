import React, { useMemo } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import BoxScoreTable from '../components/BoxScoreTable';
import Button from '../components/Button';
import Card from '../components/Card';
import RecapStatCard from '../components/RecapStatCard';
import { getPostGameRecap } from '../engine/postGameRecapEngine';
import type { CareerSave } from '../models/CareerSave';

interface PostGameRecapScreenProps {
  careerSave: CareerSave;
  gameId: string | null;
  onBackToHistory: () => void;
  onBackToWeeklySummary: () => void;
  onOpenTeamStats: () => void;
  onOpenLegacyPrototype: () => void;
  statusMessage?: string | null;
}

export default function PostGameRecapScreen({
  careerSave,
  gameId,
  onBackToHistory,
  onBackToWeeklySummary,
  onOpenTeamStats,
  onOpenLegacyPrototype,
  statusMessage,
}: PostGameRecapScreenProps) {
  const recap = useMemo(() => getPostGameRecap(careerSave, gameId), [careerSave, gameId]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.shell} showsVerticalScrollIndicator={false}>
        {recap ? (
          <>
            <Card title={recap.headline} subtitle={recap.subheadline}>
              <Text style={styles.score}>{recap.finalScoreLabel}</Text>
              <Text style={styles.meta}>
                Season {recap.season} · Week {recap.week} · {recap.venueLabel}
              </Text>
              <Text style={[styles.result, recap.resultLabel === 'Win' ? styles.resultWin : styles.resultLoss]}>
                {recap.resultLabel}
              </Text>
              <Text style={styles.summary}>{recap.summaryText}</Text>
            </Card>

            <Card title="Recap Snapshot" subtitle="Quick native post-game view built from the saved result only.">
              <View style={styles.statGrid}>
                {recap.statCards.map((stat) => (
                  <RecapStatCard key={stat.label} stat={stat} />
                ))}
              </View>
            </Card>

            <Card title="Key Factors">
              {recap.keyFactors.map((factor) => (
                <Text key={factor} style={styles.listItem}>
                  • {factor}
                </Text>
              ))}
            </Card>

            <Card title="Game Plan Review">
              <Text style={styles.summary}>{recap.gamePlanSummary}</Text>
              <Text style={styles.summary}>{recap.coachingReview}</Text>
            </Card>

            <Card title="Box Score" subtitle="Basic player stats saved when the selected-team game was simulated.">
              {recap.selectedTeamBoxScore.length ? (
                <BoxScoreTable teamName={recap.selectedTeamName} playerStats={recap.selectedTeamBoxScore} />
              ) : (
                <Text style={styles.placeholderText}>No selected-team box score is available for this game.</Text>
              )}

              {recap.opponentBoxScore.length ? (
                <BoxScoreTable teamName={recap.opponentName} playerStats={recap.opponentBoxScore} />
              ) : (
                <Text style={styles.placeholderText}>No opponent box score is available for this game.</Text>
              )}
            </Card>

            <Card title="Next-Step Notes">
              {recap.nextStepNotes.map((note) => (
                <Text key={note} style={styles.listItem}>
                  • {note}
                </Text>
              ))}
            </Card>
          </>
        ) : (
          <Card title="Post-Game Recap">
            <Text style={styles.placeholderText}>The selected completed game could not be found in this career save.</Text>
          </Card>
        )}

        <Card title="Actions">
          <Button label="Back To Game History" onPress={onBackToHistory} />
          <Button label="Team Season Stats" onPress={onOpenTeamStats} variant="secondary" />
          <Button label="Back To Weekly Summary" onPress={onBackToWeeklySummary} variant="secondary" />
          <Button label="Open Legacy Prototype" onPress={onOpenLegacyPrototype} variant="secondary" />
        </Card>

        {statusMessage ? (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>{statusMessage}</Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#07090F',
  },
  shell: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
    flexGrow: 1,
    gap: 18,
  },
  score: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
  },
  meta: {
    color: '#E5E7EB',
    fontSize: 13,
    lineHeight: 20,
  },
  result: {
    fontSize: 13,
    fontWeight: '800',
  },
  resultWin: {
    color: '#86EFAC',
  },
  resultLoss: {
    color: '#FCA5A5',
  },
  summary: {
    color: '#E5E7EB',
    fontSize: 13,
    lineHeight: 20,
  },
  statGrid: {
    gap: 12,
  },
  listItem: {
    color: '#E5E7EB',
    fontSize: 13,
    lineHeight: 20,
  },
  placeholderText: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 13,
    lineHeight: 20,
  },
  notice: {
    backgroundColor: 'rgba(245,166,35,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(245,166,35,0.24)',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  noticeText: {
    color: '#F5A623',
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
});
