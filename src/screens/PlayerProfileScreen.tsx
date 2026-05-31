// D:\endesa\src\screens\PlayerProfileScreen.tsx
import React, { useMemo } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { buildPlayerProfileViewModel } from '../engine/playerProfileEngine';
import type { CareerSave } from '../models/CareerSave';

const C = { bg0: '#08080A', bg1: '#101013', bg2: '#16161A', bg3: '#1D1D22', line: 'rgba(255,255,255,0.07)', lineStrong: 'rgba(255,255,255,0.12)', text0: '#F5F5F7', text1: 'rgba(245,245,247,0.66)', text2: 'rgba(245,245,247,0.40)', text3: 'rgba(245,245,247,0.26)', accent: '#E76A33', accentSoft: 'rgba(231,106,51,0.14)', success: '#5BB389', successSoft: 'rgba(91,179,137,0.14)', warn: '#E8B14F', warnSoft: 'rgba(232,177,79,0.14)', danger: '#E26060', dangerSoft: 'rgba(226,96,96,0.14)' };
const FONT_MONO = 'monospace';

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

function monogram(name: string) {
  return name.slice(0, 3).toUpperCase();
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

function SectionTitle({ label }: { label: string }) {
  return <Text style={styles.sectionTitle}>{label}</Text>;
}

function RatingRow({ label, value }: { label: string; value: number }) {
  const barColor = value >= 78 ? C.accent : value >= 70 ? C.text1 : C.text3;
  return (
    <View style={styles.ratingRow}>
      <Text style={styles.ratingLabel}>{label}</Text>
      <View style={styles.ratingBarTrack}>
        <View style={[styles.ratingBarFill, { width: `${value}%`, backgroundColor: barColor }]} />
      </View>
      <Text style={styles.ratingValue}>{value}</Text>
    </View>
  );
}

function OppMonogram({ name }: { name: string }) {
  return (
    <View style={styles.oppMonogram}>
      <Text style={styles.oppMonogramText}>{monogram(name)}</Text>
    </View>
  );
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

  const player = profile?.player ?? null;

  // Collect up to 8 ratings across offense + defense sections
  const ratingsFlat = useMemo(() => {
    if (!profile) return [];
    const metrics: { label: string; value: number }[] = [];
    for (const section of profile.ratingsBreakdown) {
      if (section.title === 'Offense' || section.title === 'Defense') {
        for (const m of section.metrics) {
          metrics.push(m);
        }
      }
    }
    return metrics.slice(0, 8);
  }, [profile]);

  const sl = profile?.seasonStatLine ?? null;
  const games = sl?.averages != null ? (profile?.seasonStatLine?.gamesPlayed ?? 0) : 0;

  function fmtAvg(val: number | null | undefined) {
    if (val == null) return '—';
    return val.toFixed(1);
  }
  function fmtPct(val: number | null | undefined) {
    if (val == null) return '—';
    return `${val.toFixed(1)}%`;
  }

  const formLabel = profile?.trend?.formLabel ?? 'OK';
  const isHot = formLabel.toLowerCase().includes('hot');
  const isCold = formLabel.toLowerCase().includes('cold');
  const formPillBg = isHot ? C.accentSoft : isCold ? C.dangerSoft : C.bg3;
  const formPillColor = isHot ? C.accent : isCold ? C.danger : C.text2;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* TopBar */}
        <View style={styles.topBar}>
          <Pressable onPress={onBack} style={styles.backBtn} accessibilityRole="button">
            <BackArrow />
          </Pressable>
          <View style={styles.topBarCenter}>
            {player ? (
              <Text style={styles.topBarEyebrow}>
                {player.primaryPosition} · Age {player.age}
              </Text>
            ) : null}
            <Text style={styles.topBarTitle}>{player?.name ?? 'Player'}</Text>
          </View>
        </View>

        {statusMessage ? (
          <View style={styles.statusNotice}>
            <Text style={styles.statusNoticeText}>{statusMessage}</Text>
          </View>
        ) : null}

        {profile && player ? (
          <>
            {/* OVR card */}
            <View style={styles.ovrCard}>
              <View style={styles.ovrGrid}>
                <View style={styles.ovrCell}>
                  <Text style={[styles.ovrBigNum, { color: C.accent }]}>{player.overallRating}</Text>
                  <Text style={styles.ovrCellLabel}>OVR</Text>
                </View>
                <View style={[styles.ovrCell, styles.ovrCellBorder]}>
                  <Text style={styles.ovrBigNum}>{player.potentialRating}</Text>
                  <Text style={styles.ovrCellLabel}>POT</Text>
                </View>
                <View style={[styles.ovrCell, styles.ovrCellBorder]}>
                  <Text style={styles.ovrBigNum}>{profile.trend?.formLabel ?? '—'}</Text>
                  <Text style={styles.ovrCellLabel}>TREND</Text>
                </View>
              </View>
              <View style={styles.pillRow}>
                <View style={styles.rolePill}>
                  <Text style={styles.rolePillText}>{profile.roleLabel}</Text>
                </View>
                <View style={[styles.formPill, { backgroundColor: formPillBg }]}>
                  <Text style={[styles.formPillText, { color: formPillColor }]}>{formLabel}</Text>
                </View>
              </View>
            </View>

            {/* Ratings */}
            {ratingsFlat.length > 0 ? (
              <>
                <SectionTitle label="Ratings" />
                <View style={[styles.card, { padding: 16, gap: 10 }]}>
                  {ratingsFlat.map((m) => (
                    <RatingRow key={m.label} label={m.label} value={m.value} />
                  ))}
                </View>
              </>
            ) : null}

            {/* Season Averages */}
            <SectionTitle label={`Season · ${games} games`} />
            <View style={styles.avgCard}>
              <View style={styles.avgCell}>
                <Text style={styles.avgValue}>{fmtAvg(sl?.averages?.points)}</Text>
                <Text style={styles.avgLabel}>PPG</Text>
              </View>
              <View style={[styles.avgCell, styles.avgCellBorder]}>
                <Text style={styles.avgValue}>{fmtAvg(sl?.averages?.rebounds)}</Text>
                <Text style={styles.avgLabel}>RPG</Text>
              </View>
              <View style={[styles.avgCell, styles.avgCellBorder]}>
                <Text style={styles.avgValue}>{fmtAvg(sl?.averages?.assists)}</Text>
                <Text style={styles.avgLabel}>APG</Text>
              </View>
              <View style={[styles.avgCell, styles.avgCellBorder]}>
                <Text style={styles.avgValue}>{fmtPct(sl?.averages?.fgPercentage)}</Text>
                <Text style={styles.avgLabel}>FG%</Text>
              </View>
            </View>

            {/* Game Log */}
            <SectionTitle label="Game Log" />
            <View style={styles.card}>
              <View style={styles.gameLogHeader}>
                <Text style={[styles.gameLogHeaderCell, { width: 28 }]}>Wk</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.gameLogHeaderCell}>Opp</Text>
                </View>
                <Text style={[styles.gameLogHeaderCell, { width: 32 }]}>RES</Text>
                <Text style={[styles.gameLogHeaderCell, { width: 32 }]}>PTS</Text>
                <Text style={[styles.gameLogHeaderCell, { width: 32 }]}>REB</Text>
                <Text style={[styles.gameLogHeaderCell, { width: 32 }]}>AST</Text>
              </View>
              <View style={styles.gameLogDivider} />
              {profile.gameLog.length > 0 ? (
                profile.gameLog.slice(0, 5).map((entry, idx) => {
                  const isWin = entry.resultLabel === 'W';
                  return (
                    <React.Fragment key={entry.gameId}>
                      <Pressable
                        onPress={() => onOpenPostGameRecap(entry.gameId)}
                        accessibilityRole="button"
                        style={({ pressed }) => [styles.gameLogRow, pressed ? { opacity: 0.72 } : null]}
                      >
                        <Text style={[styles.gameLogCell, { width: 28, color: C.text2 }]}>{entry.week}</Text>
                        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <OppMonogram name={entry.opponentName} />
                          <Text style={[styles.gameLogCell, { flex: 1 }]} numberOfLines={1}>
                            {entry.opponentName}
                          </Text>
                        </View>
                        <Text
                          style={[
                            styles.gameLogCell,
                            { width: 32, color: isWin ? C.success : C.danger, fontWeight: '700' },
                          ]}
                        >
                          {entry.resultLabel}
                        </Text>
                        <Text style={[styles.gameLogCell, { width: 32 }]}>{entry.points}</Text>
                        <Text style={[styles.gameLogCell, { width: 32 }]}>{entry.rebounds}</Text>
                        <Text style={[styles.gameLogCell, { width: 32 }]}>{entry.assists}</Text>
                      </Pressable>
                      {idx < Math.min(profile.gameLog.length, 5) - 1 ? (
                        <View style={styles.gameLogDivider} />
                      ) : null}
                    </React.Fragment>
                  );
                })
              ) : (
                <View style={styles.gameLogEmpty}>
                  <Text style={styles.gameLogEmptyText}>No games played yet</Text>
                </View>
              )}
            </View>

            {/* Development */}
            <SectionTitle label="Development" />
            <View style={[styles.card, { padding: 16 }]}>
              <Text style={styles.developText}>
                {profile.trend?.summary ?? 'Development data will appear after your first game.'}
              </Text>
              <Pressable
                onPress={onOpenDevelopmentPreview}
                accessibilityRole="button"
                style={({ pressed }) => [styles.devBtn, pressed ? { opacity: 0.75 } : null]}
              >
                <Text style={styles.devBtnText}>Development Preview →</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <View style={[styles.card, { padding: 20 }]}>
            <Text style={styles.emptyText}>Player not found on this roster.</Text>
          </View>
        )}

        {/* Bottom actions */}
        <View style={styles.actionsRow}>
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            style={({ pressed }) => [styles.actionBtn, pressed ? { opacity: 0.75 } : null]}
          >
            <Text style={styles.actionBtnText}>{backLabel}</Text>
          </Pressable>
          <Pressable
            onPress={onBackToDashboard}
            accessibilityRole="button"
            style={({ pressed }) => [styles.actionBtnSecondary, pressed ? { opacity: 0.75 } : null]}
          >
            <Text style={styles.actionBtnSecondaryText}>Dashboard</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: C.bg0,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 40,
    gap: 12,
    flexGrow: 1,
  },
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
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  topBarTitle: {
    color: C.text0,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  statusNotice: {
    backgroundColor: C.accentSoft,
    borderWidth: 1,
    borderColor: 'rgba(231,106,51,0.28)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  statusNoticeText: {
    color: C.accent,
    fontSize: 13,
    fontWeight: '600',
    fontFamily: FONT_MONO,
    lineHeight: 18,
  },
  sectionTitle: {
    color: C.text2,
    fontSize: 11,
    fontWeight: '700',
    fontFamily: FONT_MONO,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    paddingHorizontal: 4,
    marginBottom: 10,
    marginTop: 4,
  },
  card: {
    backgroundColor: C.bg1,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.line,
    overflow: 'hidden',
  },
  // OVR card
  ovrCard: {
    backgroundColor: C.bg1,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.line,
    overflow: 'hidden',
  },
  ovrGrid: {
    flexDirection: 'row',
    paddingVertical: 4,
  },
  ovrCell: {
    flex: 1,
    paddingVertical: 18,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 4,
  },
  ovrCellBorder: {
    borderLeftWidth: 1,
    borderLeftColor: C.line,
  },
  ovrBigNum: {
    color: C.text0,
    fontSize: 28,
    fontWeight: '800',
    fontFamily: FONT_MONO,
    letterSpacing: -1,
  },
  ovrCellLabel: {
    color: C.text2,
    fontSize: 9,
    fontFamily: FONT_MONO,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  pillRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingBottom: 14,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: C.line,
    paddingTop: 10,
    flexWrap: 'wrap',
  },
  rolePill: {
    backgroundColor: C.bg3,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  rolePillText: {
    color: C.text1,
    fontSize: 11,
    fontWeight: '600',
    fontFamily: FONT_MONO,
  },
  formPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  formPillText: {
    fontSize: 11,
    fontWeight: '600',
    fontFamily: FONT_MONO,
  },
  // Rating rows
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  ratingLabel: {
    color: C.text1,
    fontSize: 12,
    fontWeight: '400',
    width: 130,
  },
  ratingBarTrack: {
    flex: 1,
    height: 4,
    backgroundColor: C.bg3,
    borderRadius: 2,
    overflow: 'hidden',
  },
  ratingBarFill: {
    height: 4,
    borderRadius: 2,
  },
  ratingValue: {
    color: C.text0,
    fontSize: 12,
    fontWeight: '500',
    fontFamily: FONT_MONO,
    width: 28,
    textAlign: 'right',
  },
  // Season averages
  avgCard: {
    backgroundColor: C.bg1,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.line,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  avgCell: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 4,
  },
  avgCellBorder: {
    borderLeftWidth: 1,
    borderLeftColor: C.line,
  },
  avgValue: {
    color: C.text0,
    fontSize: 26,
    fontWeight: '700',
    fontFamily: FONT_MONO,
    letterSpacing: -0.8,
  },
  avgLabel: {
    color: C.text2,
    fontSize: 9,
    fontFamily: FONT_MONO,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  // Game log
  gameLogHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  gameLogHeaderCell: {
    color: C.text2,
    fontSize: 10,
    fontFamily: FONT_MONO,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  gameLogDivider: {
    height: 1,
    backgroundColor: C.line,
  },
  gameLogRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 2,
  },
  gameLogCell: {
    color: C.text0,
    fontSize: 12,
    fontFamily: FONT_MONO,
    fontWeight: '500',
    textAlign: 'center',
  },
  gameLogEmpty: {
    paddingVertical: 18,
    alignItems: 'center',
  },
  gameLogEmptyText: {
    color: C.text2,
    fontSize: 12,
    fontFamily: FONT_MONO,
  },
  oppMonogram: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: C.bg3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  oppMonogramText: {
    color: C.text2,
    fontSize: 8,
    fontWeight: '700',
    fontFamily: FONT_MONO,
    letterSpacing: 0.3,
  },
  // Development
  developText: {
    color: C.text1,
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 12,
  },
  devBtn: {
    alignSelf: 'flex-start',
  },
  devBtnText: {
    color: C.accent,
    fontSize: 12,
    fontWeight: '600',
    fontFamily: FONT_MONO,
  },
  // Bottom actions
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  actionBtn: {
    flex: 1,
    backgroundColor: C.bg2,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.lineStrong,
  },
  actionBtnText: {
    color: C.text0,
    fontSize: 13,
    fontWeight: '600',
  },
  actionBtnSecondary: {
    flex: 1,
    backgroundColor: 'transparent',
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.line,
  },
  actionBtnSecondaryText: {
    color: C.text1,
    fontSize: 13,
    fontWeight: '500',
  },
  emptyText: {
    color: C.text2,
    fontSize: 13,
    fontFamily: FONT_MONO,
    lineHeight: 20,
  },
});
