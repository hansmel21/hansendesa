// D:\endesa\src\screens\PlayerProfileScreen.tsx
import React, { useMemo } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { buildPlayerProfileViewModel } from '../engine/playerProfileEngine';
import type { CareerSave } from '../models/CareerSave';
import type { SeasonAwardsResult } from '../engine/seasonAwardsEngine';
import type { CareerStatLine } from '../models/Player';
import { C, FONT_MONO } from '../theme';
import { getMonogram } from '../utils/formatters';

function getPlayerAwardBadges(seasonAwards: SeasonAwardsResult | null | undefined, playerId: string): string[] {
  if (!seasonAwards) return [];
  const badges: string[] = [];
  const individualAwardLabels: Record<string, string> = {
    mvp: 'MVP',
    dpoy: 'DPOY',
    roty: 'ROTY',
    sixthMan: '6MOY',
    mostImproved: 'MIP',
  };
  for (const award of seasonAwards.awards) {
    if (award.winner?.playerId === playerId && individualAwardLabels[award.id]) {
      badges.push(individualAwardLabels[award.id]);
    }
  }
  if (seasonAwards.allAcbFirst.players.some((p) => p.playerId === playerId)) badges.push('All-ACB 1st');
  if (seasonAwards.allAcbSecond.players.some((p) => p.playerId === playerId)) badges.push('All-ACB 2nd');
  if (seasonAwards.allRookieTeam.players.some((p) => p.playerId === playerId)) badges.push('All-Rookie');
  return badges;
}


interface PlayerProfileScreenProps {
  careerSave: CareerSave;
  playerId: string | null;
  backLabel: string;
  onBack: () => void;
  onBackToDashboard: () => void;
  onOpenDevelopmentPreview: () => void;
  onOpenPostGameRecap: (gameId: string) => void;
  onOpenLegacyPrototype?: () => void;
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
      <Text style={styles.oppMonogramText}>{getMonogram(name)}</Text>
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
  const awardBadges = playerId ? getPlayerAwardBadges(careerSave.state.seasonAwards, playerId) : [];

  // Career history — sorted newest first
  const careerHistory: CareerStatLine[] = useMemo(() => {
    if (!player) return [];
    return [...(player.careerHistory ?? [])].sort((a, b) => b.season - a.season);
  }, [player]);

  const careerTotals = useMemo(() => {
    if (!careerHistory.length) return null;
    const totals = careerHistory.reduce(
      (acc, line) => ({
        games: acc.games + line.stats.games,
        points: acc.points + line.stats.points,
        rebounds: acc.rebounds + line.stats.rebounds,
        assists: acc.assists + line.stats.assists,
      }),
      { games: 0, points: 0, rebounds: 0, assists: 0 },
    );
    const g = totals.games || 1;
    return {
      games: totals.games,
      ppg: (totals.points / g).toFixed(1),
      rpg: (totals.rebounds / g).toFixed(1),
      apg: (totals.assists / g).toFixed(1),
    };
  }, [careerHistory]);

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

            {/* Season Awards */}
            {awardBadges.length > 0 ? (
              <View style={styles.awardsRow}>
                {awardBadges.map((badge) => (
                  <View key={badge} style={styles.awardBadge}>
                    <Text style={styles.awardBadgeText}>{badge}</Text>
                  </View>
                ))}
              </View>
            ) : null}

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

            {/* Career History */}
            {careerHistory.length > 0 ? (
              <>
                <SectionTitle label="Career" />
                <View style={styles.card}>
                  {/* Header row */}
                  <View style={[styles.gameLogHeader, { paddingHorizontal: 12 }]}>
                    <Text style={[styles.gameLogHeaderCell, { width: 52 }]}>Season</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.gameLogHeaderCell}>Team</Text>
                    </View>
                    <Text style={[styles.gameLogHeaderCell, { width: 36 }]}>GP</Text>
                    <Text style={[styles.gameLogHeaderCell, { width: 40 }]}>PPG</Text>
                    <Text style={[styles.gameLogHeaderCell, { width: 40 }]}>RPG</Text>
                    <Text style={[styles.gameLogHeaderCell, { width: 40 }]}>APG</Text>
                  </View>
                  <View style={styles.gameLogDivider} />
                  {/* Per-season rows */}
                  {careerHistory.map((line, idx) => {
                    const g = line.stats.games || 1;
                    return (
                      <React.Fragment key={`${line.season}-${line.teamId}`}>
                        <View style={[styles.gameLogRow, { paddingHorizontal: 12 }]}>
                          <Text style={[styles.gameLogCell, { width: 52, color: C.text2 }]}>{line.season}</Text>
                          <Text style={[styles.gameLogCell, { flex: 1 }]} numberOfLines={1}>{line.teamName}</Text>
                          <Text style={[styles.gameLogCell, { width: 36 }]}>{line.stats.games}</Text>
                          <Text style={[styles.gameLogCell, { width: 40 }]}>{(line.stats.points / g).toFixed(1)}</Text>
                          <Text style={[styles.gameLogCell, { width: 40 }]}>{(line.stats.rebounds / g).toFixed(1)}</Text>
                          <Text style={[styles.gameLogCell, { width: 40 }]}>{(line.stats.assists / g).toFixed(1)}</Text>
                        </View>
                        {idx < careerHistory.length - 1 ? <View style={styles.gameLogDivider} /> : null}
                      </React.Fragment>
                    );
                  })}
                  {/* Career totals row */}
                  {careerTotals ? (
                    <>
                      <View style={[styles.gameLogDivider, { backgroundColor: C.border2 }]} />
                      <View style={[styles.gameLogRow, { paddingHorizontal: 12 }]}>
                        <Text style={[styles.gameLogCell, { width: 52, color: C.accent, fontWeight: '700' }]}>Career</Text>
                        <Text style={[styles.gameLogCell, { flex: 1, color: C.text2 }]}>{careerTotals.games} GP</Text>
                        <Text style={[styles.gameLogCell, { width: 36 }]} />
                        <Text style={[styles.gameLogCell, { width: 40, color: C.accent, fontWeight: '700' }]}>{careerTotals.ppg}</Text>
                        <Text style={[styles.gameLogCell, { width: 40, color: C.accent, fontWeight: '700' }]}>{careerTotals.rpg}</Text>
                        <Text style={[styles.gameLogCell, { width: 40, color: C.accent, fontWeight: '700' }]}>{careerTotals.apg}</Text>
                      </View>
                    </>
                  ) : null}
                </View>
              </>
            ) : null}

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
  awardsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  awardBadge: {
    backgroundColor: C.accentSoft,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.accent,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  awardBadgeText: {
    color: C.accent,
    fontSize: 10,
    fontFamily: FONT_MONO,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  actionBtn: {
    flex: 1,
    backgroundColor: C.bg1,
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
