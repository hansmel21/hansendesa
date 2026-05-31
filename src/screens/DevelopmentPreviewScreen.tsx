import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import AppShell from '../components/AppShell';
import { buildDevelopmentPreview } from '../engine/playerDevelopmentPreviewEngine';
import type { CareerSave } from '../models/CareerSave';

const C = { bg0: '#08080A', bg1: '#101013', bg2: '#16161A', bg3: '#1D1D22', line: 'rgba(255,255,255,0.07)', text0: '#F5F5F7', text1: 'rgba(245,245,247,0.66)', text2: 'rgba(245,245,247,0.40)', accent: '#E76A33', success: '#5BB389', warn: '#E8B14F' };
const FONT_MONO = 'monospace';

interface DevelopmentPreviewScreenProps {
  careerSave: CareerSave;
  onBackToDashboard: () => void;
  onBackToRoster: () => void;
  onOpenPlayerProfile: (playerId: string) => void;
  onOpenLegacyPrototype: () => void;
  statusMessage?: string | null;
}

function BackArrow() {
  return (
    <View
      style={{
        width: 0,
        height: 0,
        borderTopWidth: 5,
        borderBottomWidth: 5,
        borderRightWidth: 8,
        borderTopColor: 'transparent',
        borderBottomColor: 'transparent',
        borderRightColor: C.text0,
      }}
    />
  );
}

function sectionForLabel(label: string) {
  if (label === 'High Growth Candidate') return 'Growth Candidates';
  if (label === 'Steady Growth' || label === 'Role Player Growth') return 'Role Players';
  if (label === 'Near Peak' || label === 'Limited Growth') return 'Near Peak';
  return 'Veterans · Risk of Decline';
}

export default function DevelopmentPreviewScreen({
  careerSave,
  onBackToRoster,
  onOpenPlayerProfile,
  statusMessage,
}: DevelopmentPreviewScreenProps) {
  const preview = useMemo(() => buildDevelopmentPreview(careerSave), [careerSave]);
  const groups = useMemo(() => {
    if (!preview) return [];
    const sections = ['Growth Candidates', 'Role Players', 'Near Peak', 'Veterans · Risk of Decline'];
    return sections.map((title) => ({
      title,
      players: preview.players.filter((player) => sectionForLabel(player.outlookLabel) === title),
    })).filter((section) => section.players.length);
  }, [preview]);

  return (
    <AppShell statusMessage={statusMessage}>
      <View style={styles.topBar}>
        <Pressable onPress={onBackToRoster} style={styles.backBtn} accessibilityRole="button">
          <BackArrow />
        </Pressable>
        <View style={styles.topBarCenter}>
          <Text style={styles.topBarEyebrow}>Outlook · Next 12 Weeks</Text>
          <Text style={styles.topBarTitle}>Development</Text>
        </View>
      </View>

      {preview ? (
        <>
          <View style={styles.envCard}>
            <Text style={styles.envLabel}>Environment</Text>
            <View style={styles.envGrid}>
              <View style={styles.envTile}>
                <Text style={styles.envTileLabel}>Coach Effect</Text>
                <Text style={[styles.envTileValue, { color: C.success }]}>{preview.developmentEnvironment}</Text>
              </View>
              <View style={styles.envTile}>
                <Text style={styles.envTileLabel}>Week</Text>
                <Text style={styles.envTileValue}>{preview.currentWeek}</Text>
              </View>
              <View style={styles.envTile}>
                <Text style={styles.envTileLabel}>Roster</Text>
                <Text style={styles.envTileValue}>{preview.players.length} Players</Text>
              </View>
              <View style={styles.envTile}>
                <Text style={styles.envTileLabel}>Read</Text>
                <Text style={[styles.envTileValue, { color: C.accent }]}>Preview Only</Text>
              </View>
            </View>
            <Text style={styles.envNote}>{preview.overviewNote}</Text>
          </View>

          {groups.map((group) => (
            <View key={group.title}>
              <Text style={styles.sectionTitle}>{group.title} · {group.players.length}</Text>
              <View style={styles.listCard}>
                {group.players.map((player, index) => {
                  const isWarn = group.title === 'Veterans · Risk of Decline';
                  const accentColor = isWarn ? C.warn : group.title === 'Growth Candidates' ? C.accent : C.text1;
                  return (
                    <Pressable
                      key={player.playerId}
                      onPress={() => onOpenPlayerProfile(player.playerId)}
                      style={({ pressed }) => [styles.playerRow, index < group.players.length - 1 ? styles.rowBorder : null, pressed ? styles.pressed : null]}
                      accessibilityRole="button"
                    >
                      <Text style={styles.playerPos}>{player.position}</Text>
                      <View style={styles.playerMain}>
                        <Text style={styles.playerName}>{player.playerName}</Text>
                        <Text style={[styles.playerNote, { color: accentColor }]}>{player.note}</Text>
                      </View>
                      <Text style={styles.playerAge}>Age {player.age}</Text>
                      <Text style={styles.playerRange}>
                        {player.overallRating}<Text style={styles.playerRangeMuted}>→{player.potentialRating}</Text>
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}
        </>
      ) : (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>No development preview is available because no selected-team roster was found.</Text>
        </View>
      )}
    </AppShell>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 12,
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.bg2,
    borderRadius: 10,
  },
  topBarCenter: {
    flex: 1,
  },
  topBarEyebrow: {
    color: C.text2,
    fontSize: 10,
    fontWeight: '600',
    fontFamily: FONT_MONO,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  topBarTitle: {
    color: C.text0,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  envCard: {
    backgroundColor: C.bg1,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 18,
    padding: 16,
  },
  envLabel: {
    color: C.text2,
    fontSize: 11,
    fontWeight: '700',
    fontFamily: FONT_MONO,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  envGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  envTile: {
    width: '47%',
    backgroundColor: C.bg2,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 12,
    padding: 12,
  },
  envTileLabel: {
    color: C.text2,
    fontSize: 10,
    fontFamily: FONT_MONO,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  envTileValue: {
    color: C.text0,
    fontSize: 15,
    fontWeight: '600',
    marginTop: 4,
  },
  envNote: {
    color: C.text1,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 14,
  },
  sectionTitle: {
    color: C.text2,
    fontSize: 11,
    fontWeight: '700',
    fontFamily: FONT_MONO,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    paddingHorizontal: 4,
    marginBottom: 10,
    marginTop: 4,
  },
  listCard: {
    backgroundColor: C.bg1,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 18,
    overflow: 'hidden',
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  playerPos: {
    width: 26,
    color: C.text2,
    fontSize: 10,
    fontWeight: '700',
    fontFamily: FONT_MONO,
  },
  playerMain: {
    flex: 1,
  },
  playerName: {
    color: C.text0,
    fontSize: 14,
    fontWeight: '500',
  },
  playerNote: {
    fontSize: 11,
    fontFamily: FONT_MONO,
    marginTop: 2,
  },
  playerAge: {
    color: C.text1,
    fontSize: 12,
    fontFamily: FONT_MONO,
  },
  playerRange: {
    minWidth: 58,
    textAlign: 'right',
    color: C.text0,
    fontSize: 14,
    fontWeight: '500',
    fontFamily: FONT_MONO,
  },
  playerRangeMuted: {
    color: C.text2,
  },
  emptyCard: {
    backgroundColor: C.bg1,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 18,
    padding: 20,
  },
  emptyText: {
    color: C.text2,
    fontSize: 13,
    lineHeight: 19,
  },
  pressed: {
    opacity: 0.78,
  },
});
