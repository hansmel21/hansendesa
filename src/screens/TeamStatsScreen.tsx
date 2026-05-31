import React, { useMemo } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import Button from '../components/Button';
import Card from '../components/Card';
import PlayerSeasonStatRow from '../components/PlayerSeasonStatRow';
import { getSelectedTeamSeasonStatsSummary } from '../engine/playerSeasonStatsEngine';
import { getSelectedTeamRecord } from '../engine/standingsEngine';
import type { CareerSave } from '../models/CareerSave';

interface TeamStatsScreenProps {
  careerSave: CareerSave;
  onBackToDashboard: () => void;
  onBackToRoster: () => void;
  onOpenPlayerProfile: (playerId: string) => void;
  onOpenLegacyPrototype: () => void;
  statusMessage?: string | null;
}

export default function TeamStatsScreen({
  careerSave,
  onBackToDashboard,
  onBackToRoster,
  onOpenPlayerProfile,
  onOpenLegacyPrototype,
  statusMessage,
}: TeamStatsScreenProps) {
  const summary = useMemo(() => getSelectedTeamSeasonStatsSummary(careerSave), [careerSave]);
  const record = useMemo(() => getSelectedTeamRecord(careerSave), [careerSave]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.shell} showsVerticalScrollIndicator={false}>
        <Card
          title="Team Season Stats"
          subtitle={summary ? `${summary.selectedTeamName} · Season ${summary.season}` : 'No selected team is available in this career save.'}
        >
          <Text style={styles.meta}>Selected Team: {summary?.selectedTeamName || 'Unavailable'}</Text>
          <Text style={styles.meta}>Season: {summary?.season || careerSave.state.season}</Text>
          <Text style={styles.meta}>Games With Box Scores: {summary?.gamesWithBoxScores || 0}</Text>
          <Text style={styles.meta}>Record: {record ? `${record.wins}-${record.losses}` : '0-0'}</Text>
          <Text style={styles.meta}>Coverage: Uses every saved box score for this team, including CPU-generated league games when available.</Text>
        </Card>

        <Card title="Team Leaders" subtitle="Simple season averages update automatically from completed saved box scores.">
          <Text style={styles.meta}>
            Leading Scorer: {summary?.scoringLeader ? `${summary.scoringLeader.playerName} · ${summary.scoringLeader.averages.points.toFixed(1)} PPG` : 'No games yet'}
          </Text>
          <Text style={styles.meta}>
            Leading Rebounder: {summary?.reboundLeader ? `${summary.reboundLeader.playerName} · ${summary.reboundLeader.averages.rebounds.toFixed(1)} RPG` : 'No games yet'}
          </Text>
          <Text style={styles.meta}>
            Leading Playmaker: {summary?.assistLeader ? `${summary.assistLeader.playerName} · ${summary.assistLeader.averages.assists.toFixed(1)} APG` : 'No games yet'}
          </Text>
        </Card>

        <Card title="Player Season Stats" subtitle="Sorted by points per game. Players without recorded box scores remain at zero.">
          {!summary?.players.length || !summary.gamesWithBoxScores ? (
            <Text style={styles.empty}>
              No saved box scores yet. Simulate games to start building season averages.
            </Text>
          ) : (
            <View style={styles.list}>
              {summary.players.map((row) => (
                <PlayerSeasonStatRow key={row.playerId} row={row} onPress={() => onOpenPlayerProfile(row.playerId)} />
              ))}
            </View>
          )}
        </Card>

        <Card title="Actions">
          <Button label="Back To Team Roster" onPress={onBackToRoster} />
          <Button label="Back To Dashboard" onPress={onBackToDashboard} variant="secondary" />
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
    backgroundColor: '#08080A',
  },
  shell: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
    flexGrow: 1,
    gap: 18,
  },
  meta: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 13,
    lineHeight: 20,
  },
  list: {
    gap: 12,
  },
  empty: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 13,
    lineHeight: 20,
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
