import React, { useMemo } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import Button from '../components/Button';
import Card from '../components/Card';
import DevelopmentPlayerCard from '../components/DevelopmentPlayerCard';
import { buildDevelopmentPreview } from '../engine/playerDevelopmentPreviewEngine';
import type { CareerSave } from '../models/CareerSave';

interface DevelopmentPreviewScreenProps {
  careerSave: CareerSave;
  onBackToDashboard: () => void;
  onBackToRoster: () => void;
  onOpenPlayerProfile: (playerId: string) => void;
  onOpenLegacyPrototype: () => void;
  statusMessage?: string | null;
}

export default function DevelopmentPreviewScreen({
  careerSave,
  onBackToDashboard,
  onBackToRoster,
  onOpenPlayerProfile,
  onOpenLegacyPrototype,
  statusMessage,
}: DevelopmentPreviewScreenProps) {
  const preview = useMemo(() => buildDevelopmentPreview(careerSave), [careerSave]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.shell} showsVerticalScrollIndicator={false}>
        <Card
          title="Development Preview"
          subtitle={preview ? `${preview.teamName} · Season ${preview.season} · Week ${preview.currentWeek}` : 'No selected team is available.'}
        >
          <Text style={styles.meta}>Selected Team: {preview?.teamName || 'Unavailable'}</Text>
          <Text style={styles.meta}>Development Environment: {preview?.developmentEnvironment || 'Average'}</Text>
          <Text style={styles.note}>{preview?.overviewNote || 'This screen previews growth outlook only. No ratings are being changed.'}</Text>
        </Card>

        <Card title="Player Development Outlook" subtitle="This is a preview only. No development or regression is being applied in this pass.">
          {preview?.players.length ? (
            <View style={styles.list}>
              {preview.players.map((player) => (
                <DevelopmentPlayerCard key={player.playerId} player={player} onPress={() => onOpenPlayerProfile(player.playerId)} />
              ))}
            </View>
          ) : (
            <Text style={styles.empty}>No development preview is available because no selected-team roster was found.</Text>
          )}
        </Card>

        <Card title="Actions">
          <Button label="Back To Dashboard" onPress={onBackToDashboard} />
          <Button label="Team Roster" onPress={onBackToRoster} variant="secondary" />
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
  list: {
    gap: 12,
  },
  meta: {
    color: '#E5E7EB',
    fontSize: 13,
    lineHeight: 20,
  },
  note: {
    color: '#D7E6FF',
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700',
  },
  empty: {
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
