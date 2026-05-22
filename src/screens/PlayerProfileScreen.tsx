import React, { useMemo } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import Button from '../components/Button';
import Card from '../components/Card';
import PlayerGameLogRow from '../components/PlayerGameLogRow';
import PlayerProfileHeader from '../components/PlayerProfileHeader';
import PlayerRatingGrid from '../components/PlayerRatingGrid';
import PlayerTrendCard from '../components/PlayerTrendCard';
import { buildPlayerProfileViewModel } from '../engine/playerProfileEngine';
import type { CareerSave } from '../models/CareerSave';

interface PlayerProfileScreenProps {
  careerSave: CareerSave;
  playerId: string | null;
  backLabel: string;
  onBack: () => void;
  onBackToDashboard: () => void;
  onOpenDevelopmentPreview: () => void;
  onOpenPostGameRecap: (gameId: string) => void;
  onOpenLegacyPrototype: () => void;
  statusMessage?: string | null;
}

function formatPercentage(value: number | null | undefined): string {
  return value == null ? '—' : `${value.toFixed(1)}%`;
}

export default function PlayerProfileScreen({
  careerSave,
  playerId,
  backLabel,
  onBack,
  onBackToDashboard,
  onOpenDevelopmentPreview,
  onOpenPostGameRecap,
  onOpenLegacyPrototype,
  statusMessage,
}: PlayerProfileScreenProps) {
  const profile = useMemo(
    () => (playerId ? buildPlayerProfileViewModel(careerSave, playerId) : null),
    [careerSave, playerId],
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.shell} showsVerticalScrollIndicator={false}>
        {profile ? (
          <>
            <PlayerProfileHeader profile={profile} />

            <Card title="Season Stats" subtitle="Selected-team totals and simple averages built from saved box scores.">
              <Text style={styles.meta}>Games Played: {profile.seasonStatLine?.gamesPlayed || 0}</Text>
              <Text style={styles.meta}>Totals: {profile.seasonStatLine ? `${profile.seasonStatLine.totals.points} PTS · ${profile.seasonStatLine.totals.rebounds} REB · ${profile.seasonStatLine.totals.assists} AST · ${profile.seasonStatLine.totals.minutes} MIN` : 'No recorded totals yet'}</Text>
              <Text style={styles.meta}>Averages: {profile.seasonStatLine ? `${profile.seasonStatLine.averages.points.toFixed(1)} PPG · ${profile.seasonStatLine.averages.rebounds.toFixed(1)} RPG · ${profile.seasonStatLine.averages.assists.toFixed(1)} APG · ${profile.seasonStatLine.averages.minutes.toFixed(1)} MPG` : 'No recorded averages yet'}</Text>
              <Text style={styles.meta}>
                Shooting: FG {formatPercentage(profile.seasonStatLine?.averages.fgPercentage)} · 3PT {formatPercentage(profile.seasonStatLine?.averages.threePointPercentage)} · FT {formatPercentage(profile.seasonStatLine?.averages.freeThrowPercentage)}
              </Text>
            </Card>

            <Card title="Recent Form" subtitle="Derived from saved selected-team completed games only.">
              <PlayerTrendCard trend={profile.trend} />
            </Card>

            <Card title="Ratings Breakdown" subtitle="Full native player ratings from the active career save.">
              <PlayerRatingGrid sections={profile.ratingsBreakdown} />
            </Card>

            <Card title="Game Log" subtitle="Newest selected-team completed games first. Tap a row to open the saved recap.">
              {profile.gameLog.length ? (
                <View style={styles.list}>
                  {profile.gameLog.map((entry) => (
                    <PlayerGameLogRow key={entry.gameId} entry={entry} onPress={() => onOpenPostGameRecap(entry.gameId)} />
                  ))}
                </View>
              ) : (
                <Text style={styles.empty}>No game log yet. Simulate games to start tracking this player.</Text>
              )}
            </Card>
          </>
        ) : (
          <Card title="Player Profile">
            <Text style={styles.empty}>The selected player could not be found on the active selected-team roster.</Text>
          </Card>
        )}

        <Card title="Actions">
          <Button label={backLabel} onPress={onBack} />
          <Button label="Development Preview" onPress={onOpenDevelopmentPreview} variant="secondary" />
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
  list: {
    gap: 12,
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
