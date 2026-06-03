import React, { useMemo, useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import AnimatedSegmentedTabs from '../components/AnimatedSegmentedTabs';
import BoxScoreTable from '../components/BoxScoreTable';
import Button from '../components/Button';
import Card from '../components/Card';
import RecapStatCard from '../components/RecapStatCard';
import { getPostGameRecap } from '../engine/postGameRecapEngine';
import type { CareerSave } from '../models/CareerSave';
import { getMonogram } from '../utils/formatters';

type RecapTab = 'box' | 'team' | 'notes' | 'plays';

interface PostGameRecapScreenProps {
  careerSave: CareerSave;
  gameId: string | null;
  onContinue: () => void;
  statusMessage?: string | null;
}

export default function PostGameRecapScreen({
  careerSave,
  gameId,
  onContinue,
  statusMessage,
}: PostGameRecapScreenProps) {
  const recap = useMemo(() => getPostGameRecap(careerSave, gameId), [careerSave, gameId]);
  const [activeTab, setActiveTab] = useState<RecapTab>('box');

  const tabs = useMemo(() => [
    { key: 'box' as const, label: 'Box Score' },
    { key: 'team' as const, label: 'Team Stats' },
    { key: 'notes' as const, label: 'Notes' },
    { key: 'plays' as const, label: 'Highlights' },
  ], []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.shell} showsVerticalScrollIndicator={false}>
        {recap ? (
          <>
            <View style={styles.scoreboardHero}>
              <View style={styles.scoreHeader}>
                <Text style={styles.weekLabel}>Season {recap.season} · Week {recap.week} · {recap.venueLabel}</Text>
                <Text style={[styles.result, recap.resultLabel === 'Win' ? styles.resultWin : styles.resultLoss]}>
                  {recap.resultLabel}
                </Text>
              </View>

              <View style={styles.scoreboardRow}>
                <View style={styles.scoreTeam}>
                  <View style={[styles.logoMark, { backgroundColor: recap.selectedTeamColor }]}>
                    <Text style={styles.logoText}>{getMonogram(recap.selectedTeamName)}</Text>
                  </View>
                  <Text style={styles.teamName} numberOfLines={1}>{recap.selectedTeamName}</Text>
                  <Text style={styles.points}>{recap.selectedTeamScore}</Text>
                </View>

                <Text style={styles.scoreDivider}>-</Text>

                <View style={[styles.scoreTeam, styles.scoreTeamRight]}>
                  <View style={[styles.logoMark, { backgroundColor: recap.opponentTeamColor }]}>
                    <Text style={styles.logoText}>{getMonogram(recap.opponentName)}</Text>
                  </View>
                  <Text style={[styles.teamName, styles.teamNameRight]} numberOfLines={1}>{recap.opponentName}</Text>
                  <Text style={styles.points}>{recap.opponentScore}</Text>
                </View>
              </View>
            </View>

            <AnimatedSegmentedTabs<RecapTab> tabs={tabs} activeKey={activeTab} onChange={setActiveTab} />

            {activeTab === 'box' ? (
              <Card title="Box Score">
                {recap.selectedTeamBoxScore.length ? (
                  <BoxScoreTable teamName={recap.selectedTeamName} playerStats={recap.selectedTeamBoxScore} />
                ) : (
                  <Text style={styles.placeholderText}>No selected-team box score is available for this game.</Text>
                )}
                <View style={styles.boxScoreDivider} />
                {recap.opponentBoxScore.length ? (
                  <BoxScoreTable teamName={recap.opponentName} playerStats={recap.opponentBoxScore} />
                ) : (
                  <Text style={styles.placeholderText}>No opponent box score is available for this game.</Text>
                )}
              </Card>
            ) : null}

            {activeTab === 'team' ? (
              <Card title="Team Stats">
                <View style={styles.statGrid}>
                  {recap.statCards.map((stat, i) => (
                    <View key={stat.label} style={styles.statGridItem}>
                      <RecapStatCard stat={stat} />
                    </View>
                  ))}
                </View>
              </Card>
            ) : null}

            {activeTab === 'notes' ? (
              <Card title="Game Notes">
                <Text style={styles.summary}>{recap.summaryText}</Text>
                <Text style={styles.noteTitle}>Key Factors</Text>
                <View style={styles.factorList}>
                  {recap.keyFactors.map((factor) => (
                    <Text key={factor} style={styles.factorItem}>
                      - {factor}
                    </Text>
                  ))}
                </View>
              </Card>
            ) : null}

            {activeTab === 'plays' ? (
              <Card title="Play by Play">
                {recap.playByPlayHighlights.length ? (() => {
                  const byQuarter: Record<number, typeof recap.playByPlayHighlights> = {};
                  recap.playByPlayHighlights.forEach((e) => {
                    if (!byQuarter[e.quarter]) byQuarter[e.quarter] = [];
                    byQuarter[e.quarter].push(e);
                  });
                  const quarters = Object.keys(byQuarter).map(Number).sort((a, b) => a - b);
                  return (
                    <ScrollView style={styles.playsBox} nestedScrollEnabled showsVerticalScrollIndicator>
                      {quarters.map((q) => (
                        <View key={q}>
                          <View style={styles.quarterHeader}>
                            <Text style={styles.quarterLabel}>Q{q}</Text>
                          </View>
                          {byQuarter[q].map((event) => (
                            <View key={`${event.quarter}_${event.clock}_${event.description}`} style={styles.highlightRow}>
                              <Text style={styles.highlightClock}>{event.clock}</Text>
                              <Text style={styles.highlightText}>{event.description.replace(/^Q\d\s\d{1,2}:\d{2}\s-\s/, '')}</Text>
                            </View>
                          ))}
                        </View>
                      ))}
                    </ScrollView>
                  );
                })() : (
                  <Text style={styles.placeholderText}>No play-by-play highlights were saved for this game.</Text>
                )}
              </Card>
            ) : null}
          </>
        ) : (
          <Card title="Game Recap">
            <Text style={styles.placeholderText}>The selected completed game could not be found in this career save.</Text>
          </Card>
        )}

        <View style={styles.continueWrap}>
          <Button label="Continue" onPress={onContinue} />
        </View>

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
    backgroundColor: '#08080A',
  },
  shell: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 24,
    flexGrow: 1,
    gap: 14,
  },
  scoreboardHero: {
    backgroundColor: '#101013',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 14,
  },
  scoreHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  weekLabel: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  result: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  resultWin: {
    color: '#86EFAC',
  },
  resultLoss: {
    color: '#FCA5A5',
  },
  scoreboardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  scoreTeam: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  scoreTeamRight: {
    alignItems: 'flex-end',
  },
  logoMark: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    fontFamily: 'monospace',
  },
  teamName: {
    color: '#F5F5F7',
    fontSize: 14,
    fontWeight: '700',
    maxWidth: 132,
  },
  teamNameRight: {
    textAlign: 'right',
  },
  points: {
    color: '#F5F5F7',
    fontSize: 34,
    fontWeight: '900',
    lineHeight: 38,
  },
  scoreDivider: {
    color: 'rgba(245,245,247,0.40)',
    fontSize: 26,
    fontWeight: '800',
    paddingTop: 42,
  },
  summary: {
    color: 'rgba(245,245,247,0.72)',
    fontSize: 13,
    lineHeight: 19,
  },
  noteTitle: {
    color: '#F5F5F7',
    fontSize: 13,
    fontWeight: '800',
    marginTop: 12,
  },
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statGridItem: {
    width: '47%',
    flexGrow: 1,
  },
  boxScoreDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.07)',
    marginVertical: 16,
  },
  playsBox: {
    maxHeight: 380,
  },
  quarterHeader: {
    paddingVertical: 6,
    paddingHorizontal: 2,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.07)',
    marginBottom: 6,
    marginTop: 10,
  },
  quarterLabel: {
    color: '#E76A33',
    fontSize: 11,
    fontWeight: '800',
    fontFamily: 'monospace',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  factorList: {
    marginTop: 12,
    gap: 6,
  },
  factorItem: {
    color: 'rgba(245,245,247,0.72)',
    fontSize: 12,
    lineHeight: 18,
  },
  highlightList: {
    gap: 8,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  highlightClock: {
    width: 60,
    color: '#E76A33',
    fontSize: 11,
    fontWeight: '700',
    fontFamily: 'monospace',
  },
  highlightText: {
    flex: 1,
    color: 'rgba(245,245,247,0.72)',
    fontSize: 12,
    lineHeight: 18,
  },
  placeholderText: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 13,
    lineHeight: 20,
  },
  continueWrap: {
    paddingHorizontal: 4,
  },
  notice: {
    backgroundColor: 'rgba(231,106,51,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(231,106,51,0.28)',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  noticeText: {
    color: '#E76A33',
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
});
