import React, { useMemo } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import GameResultCard from '../components/GameResultCard';
import Button from '../components/Button';
import Card from '../components/Card';
import { getSelectedTeamGameHistory } from '../engine/gameHistoryEngine';
import type { CareerSave } from '../models/CareerSave';

interface GameHistoryScreenProps {
  careerSave: CareerSave;
  onBackToDashboard: () => void;
  onOpenRecap: (gameId: string) => void;
  onOpenLegacyPrototype: () => void;
  statusMessage?: string | null;
}

export default function GameHistoryScreen({
  careerSave,
  onBackToDashboard,
  onOpenRecap,
  onOpenLegacyPrototype,
  statusMessage,
}: GameHistoryScreenProps) {
  const history = useMemo(() => getSelectedTeamGameHistory(careerSave), [careerSave]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.shell} showsVerticalScrollIndicator={false}>
        <Card title="Game History" subtitle="Completed selected-team games from the active native career save.">
          <Text style={styles.meta}>Newest games appear first.</Text>
          <Text style={styles.meta}>Game history shows your team's completed games.</Text>
          <Text style={styles.meta}>Saved results reload through Continue and stay attached to this career.</Text>
        </Card>

        {history.length ? (
          history.map((entry) => (
            <GameResultCard
              key={entry.gameId}
              entry={entry}
              onOpenRecap={() => onOpenRecap(entry.gameId)}
            />
          ))
        ) : (
          <Card title="No Completed Games Yet">
            <Text style={styles.placeholderText}>
              No completed games yet. Simulate your scheduled game to build your history.
            </Text>
          </Card>
        )}

        <Card title="Actions">
          <Button label="Back To Dashboard" onPress={onBackToDashboard} />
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
  meta: {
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
