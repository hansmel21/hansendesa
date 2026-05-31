import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import AnimatedPressable from '../components/AnimatedPressable';
import AppShell from '../components/AppShell';
import FadeSlideIn from '../components/FadeSlideIn';
import StatusDetailsModal from '../components/StatusDetailsModal';
import StatusPill from '../components/StatusPill';
import { getDashboardSummary } from '../engine/dashboardEngine';
import { getCompletedGameResultForWeek } from '../engine/scheduleEngine';
import { getTeamLeaders } from '../engine/teamLeadersEngine';
import { getCurrentWeekSummary } from '../engine/weeklySimulationEngine';
import type { CareerSave } from '../models/CareerSave';
import { getSelectedTeamFromCareerSave } from '../state/careerStore';

const C = { bg0: '#08080A', bg1: '#101013', bg2: '#16161A', bg3: '#1D1D22', line: 'rgba(255,255,255,0.07)', lineStrong: 'rgba(255,255,255,0.12)', text0: '#F5F5F7', text1: 'rgba(245,245,247,0.66)', text2: 'rgba(245,245,247,0.40)', text3: 'rgba(245,245,247,0.26)', accent: '#E76A33', accentSoft: 'rgba(231,106,51,0.14)', success: '#5BB389', successSoft: 'rgba(91,179,137,0.14)', warn: '#E8B14F', warnSoft: 'rgba(232,177,79,0.14)', danger: '#E26060', dangerSoft: 'rgba(226,96,96,0.14)' };
const FONT_MONO = 'monospace';

interface CareerDashboardScreenProps {
  careerSave: CareerSave;
  onOpenLeagueTable: () => void;
  onOpenWeeklyRoundup: () => void;
  onOpenPostGameRecap: (gameId: string) => void;
  onOpenGameHistory: () => void;
  onOpenTeamRoster: () => void;
  onOpenRotation: () => void;
  onOpenTeamStats: () => void;
  onOpenLineupAnalysis: () => void;
  onOpenDevelopmentPreview: () => void;
  onOpenRecruiting: () => void;
  onOpenRecruitingBoard: () => void;
  onOpenRecruitingPursuit: () => void;
  onOpenOfferQueue: () => void;
  onOpenRecruitingOffers: () => void;
  onOpenWeeklySummary: () => void;
  onOpenScheduledGameDetails: () => void;
  onOpenPlayerProfile: (playerId: string) => void;
  onOpenLegacyPrototype: () => void;
  onReturnToMenu: () => void;
  statusMessage?: string | null;
}

const bottomNavItems = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'team', label: 'Team' },
  { key: 'week', label: 'Week' },
  { key: 'recruiting', label: 'Scouting' },
  { key: 'league', label: 'League' },
];

function monogram(name: string): string {
  return name.slice(0, 3).toUpperCase();
}

export default function CareerDashboardScreen({
  careerSave,
  onOpenLeagueTable,
  onOpenWeeklyRoundup,
  onOpenPostGameRecap,
  onOpenGameHistory,
  onOpenTeamRoster,
  onOpenRotation,
  onOpenTeamStats,
  onOpenLineupAnalysis,
  onOpenDevelopmentPreview,
  onOpenRecruiting,
  onOpenRecruitingBoard,
  onOpenRecruitingPursuit,
  onOpenOfferQueue,
  onOpenRecruitingOffers,
  onOpenWeeklySummary,
  onOpenScheduledGameDetails,
  onOpenPlayerProfile,
  onOpenLegacyPrototype,
  onReturnToMenu,
  statusMessage,
}: CareerDashboardScreenProps) {
  const dashboardSummary = getDashboardSummary(careerSave);
  const teamLeaders = getTeamLeaders(careerSave);
  const weeklySummary = getCurrentWeekSummary(careerSave);
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  const completedGame = getCompletedGameResultForWeek(careerSave, careerSave.state.week);

  const upcomingGame = weeklySummary.weeklyContext.upcomingGame;
  const rotationReady = weeklySummary.rotationReadiness.status === 'ready';
  const planReady = Boolean(weeklySummary.weeklyContext.selectedGamePlan);
  const [activeStatusDetail, setActiveStatusDetail] = useState<'rotation' | 'gamePlan' | null>(null);
  const gameCompleted = Boolean(completedGame || upcomingGame?.played || upcomingGame?.status === 'completed');
  const myCode = monogram(dashboardSummary.selectedTeamName);
  const myColor = selectedTeam?.primaryColor || C.bg3;
  const record = dashboardSummary.recordSummary;
  const standingText = record.standingLabel.includes(' · ')
    ? record.standingLabel.split(' · ')[0]
    : '—';
  const boardGoal = dashboardSummary.boardExpectations[0] || null;
  const coachLastName = dashboardSummary.coachName.split(' ').slice(-1)[0];
  const isHomeGame = upcomingGame?.isHomeGame ?? true;
  const primaryAction = !gameCompleted
    ? { label: 'Prepare Game', sub: rotationReady ? 'Projected plan and matchup read' : 'Rotation missing, but prep flow is ready', onPress: onOpenScheduledGameDetails }
    : completedGame
      ? { label: 'View Recap', sub: 'Final score, box score, key factors', onPress: () => onOpenPostGameRecap(completedGame.gameId) }
      : { label: 'Advance Week', sub: 'The scheduled game is complete', onPress: onOpenWeeklySummary };
  const prepareOrRecapAction = completedGame
    ? { label: 'Game Recap', onPress: () => onOpenPostGameRecap(completedGame.gameId) }
    : { label: 'Prepare Game', onPress: onOpenScheduledGameDetails };
  const lastResult = dashboardSummary.latestResult;

  return (
    <AppShell
      statusMessage={statusMessage}
      bottomNavItems={bottomNavItems}
      currentBottomNavKey="dashboard"
      onBottomNavPress={(key) => {
        if (key === 'team') onOpenTeamRoster();
        if (key === 'week') onOpenWeeklySummary();
        if (key === 'recruiting') onOpenRecruiting();
        if (key === 'league') onOpenLeagueTable();
      }}
    >
      {/* Header */}
      <FadeSlideIn delay={0}>
        <View style={styles.header}>
          <View style={[styles.headerMonogram, { backgroundColor: myColor }]}>
            <Text style={styles.headerMonogramText}>{myCode}</Text>
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.headerTeamName} numberOfLines={1}>{dashboardSummary.selectedTeamName}</Text>
            <Text style={styles.headerMeta}>
              Coach {coachLastName} · S{dashboardSummary.currentSeason} · Wk {dashboardSummary.currentWeek}
            </Text>
          </View>
          <Pressable onPress={onReturnToMenu} style={styles.menuBtn}>
            <View style={[styles.menuDot, { marginBottom: 2.5 }]} />
            <View style={styles.menuDot} />
            <View style={[styles.menuDot, { marginTop: 2.5 }]} />
          </Pressable>
        </View>

        {/* Context strip */}
        <View style={styles.contextStrip}>
          <View style={styles.contextStat}>
            <Text style={styles.contextLabel}>Record</Text>
            <Text style={styles.contextValue}>{record.wins}–{record.losses}</Text>
          </View>
          <View style={styles.contextStat}>
            <Text style={styles.contextLabel}>Standing</Text>
            <Text style={styles.contextValue}>{standingText}</Text>
          </View>
        </View>
      </FadeSlideIn>

      {/* Next Game hero */}
      <FadeSlideIn delay={80}>
        <View style={styles.section}>
          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionTitle}>Next Game · Week {dashboardSummary.currentWeek}</Text>
            <Pressable onPress={onOpenWeeklySummary}>
              <Text style={styles.sectionAction}>Weekly Hub →</Text>
            </Pressable>
          </View>
          <View style={styles.heroCard}>
            {upcomingGame ? (
              <>
                <View style={styles.scoreboard}>
                  <View style={styles.scoreTeam}>
                    <View style={[styles.scoreMonogram, { backgroundColor: myColor }]}>
                      <Text style={styles.scoreMonogramText}>{myCode}</Text>
                    </View>
                    <Text style={styles.scoreTeamName} numberOfLines={1}>{dashboardSummary.selectedTeamName}</Text>
                    <Text style={styles.scoreTeamLabel}>{isHomeGame ? 'Home' : 'Away'}</Text>
                  </View>
                  <Text style={styles.vsLabel}>vs</Text>
                  <View style={[styles.scoreTeam, styles.scoreTeamRight]}>
                    <View style={[styles.scoreMonogram, { backgroundColor: C.bg3 }]}>
                      <Text style={styles.scoreMonogramText}>{monogram(upcomingGame.opponentTeamName)}</Text>
                    </View>
                    <Text style={[styles.scoreTeamName, { textAlign: 'right' }]} numberOfLines={1}>{upcomingGame.opponentTeamName}</Text>
                    <Text style={styles.scoreTeamLabel}>{isHomeGame ? `OVR ${Math.round(upcomingGame.opponentRosterStrength || 0) || '—'}` : `OVR ${Math.round(upcomingGame.opponentRosterStrength || 0) || '—'}`}</Text>
                  </View>
                </View>

                <View style={styles.statusPillRow}>
                  <StatusPill
                    label={rotationReady ? 'Rotation Ready' : 'Rotation Needed'}
                    tone={rotationReady ? 'success' : 'warning'}
                    onPress={() => setActiveStatusDetail('rotation')}
                  />
                  <StatusPill
                    label={planReady ? 'Game Plan Saved' : 'Game Plan Needed'}
                    tone={planReady ? 'success' : 'warning'}
                    onPress={() => setActiveStatusDetail('gamePlan')}
                  />
                  <StatusPill label={upcomingGame.isHomeGame ? 'Home Game' : 'Road Game'} tone="muted" />
                </View>

                <AnimatedPressable onPress={primaryAction.onPress} style={styles.heroCta}>
                  <View style={{ gap: 2 }}>
                    <Text style={styles.heroCtaText}>{primaryAction.label}</Text>
                    <Text style={styles.heroCtaSub}>{primaryAction.sub}</Text>
                  </View>
                  <View style={{ width: 0, height: 0, borderTopWidth: 5, borderBottomWidth: 5, borderLeftWidth: 8, borderTopColor: 'transparent', borderBottomColor: 'transparent', borderLeftColor: C.bg0 }} />
                </AnimatedPressable>
              </>
            ) : (
              <Text style={styles.emptyText}>No game scheduled this week.</Text>
            )}
          </View>
        </View>
      </FadeSlideIn>

      <StatusDetailsModal
        visible={activeStatusDetail === 'rotation'}
        title={rotationReady ? 'Rotation Ready' : 'Rotation Needed'}
        statusLabel={rotationReady ? 'Rotation Ready' : 'Rotation Needed'}
        tone={rotationReady ? 'success' : 'warning'}
        summary={rotationReady
          ? 'Your saved rotation is available for the next game simulation.'
          : 'The next game can be reviewed, but simulation needs a saved rotation first.'}
        items={rotationReady
          ? ['A saved rotation exists for the selected team.', 'Minutes and lineup data can be used by the simulation.', 'Open Rotation if you want to adjust player roles before the game.']
          : ['Open Team > Rotation.', 'Set starters and bench minutes.', 'Save the rotation before simulating the game.']}
        actionLabel="Open Rotation"
        onActionPress={onOpenRotation}
        onClose={() => setActiveStatusDetail(null)}
      />

      <StatusDetailsModal
        visible={activeStatusDetail === 'gamePlan'}
        title={planReady ? 'Game Plan Saved' : 'Game Plan Needed'}
        statusLabel={planReady ? 'Game Plan Saved' : 'Game Plan Needed'}
        tone={planReady ? 'success' : 'warning'}
        summary={planReady
          ? 'The saved weekly game plan will be attached to the next simulation and used by the possession engine.'
          : 'Prepare Game lets you choose offense, defense, pace, and weekly focus before simulating.'}
        items={planReady
          ? ['The selected plan is stored in the weekly context.', 'Simulation reads the plan for shot profile, tempo, defensive style, and focus effects.', 'You can still reopen Prepare Game to change it before simulating.']
          : ['Open Prepare Game.', 'Choose your offensive style, defensive style, pace, and focus.', 'Use Game Plan to save it and continue to simulation.']}
        actionLabel="Prepare Game"
        onActionPress={onOpenScheduledGameDetails}
        onClose={() => setActiveStatusDetail(null)}
      />

      {lastResult ? (
        <FadeSlideIn delay={160}>
          <View style={styles.sectionFlat}>
            <View style={styles.boardCard}>
              <Text style={styles.boardLabel}>Last Result</Text>
              <Text style={styles.boardGoal}>{lastResult.resultLabel} vs {lastResult.opponentName} · {lastResult.finalScoreLabel}</Text>
            </View>
          </View>
        </FadeSlideIn>
      ) : null}

      {/* Top Performers */}
      {teamLeaders.leaders.length > 0 ? (
        <FadeSlideIn delay={160}>
          <View style={styles.section}>
            <View style={styles.sectionTitleRow}>
              <Text style={styles.sectionTitle}>Top Performers</Text>
              <Pressable onPress={onOpenTeamRoster}>
                <Text style={styles.sectionAction}>Squad →</Text>
              </Pressable>
            </View>
            <View style={styles.listCard}>
              {teamLeaders.leaders.slice(0, 3).map((leader, i) => (
                <Pressable
                  key={leader.key}
                  onPress={() => onOpenPlayerProfile(leader.playerId)}
                  style={[styles.performerRow, i < Math.min(teamLeaders.leaders.length, 3) - 1 && styles.rowBorder]}
                >
                  <View style={styles.posBadge}>
                    <Text style={styles.posBadgeText}>{leader.position}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.performerName}>{leader.playerName}</Text>
                    <Text style={styles.performerStat}>{leader.label}: {leader.value}</Text>
                  </View>
                  <View style={{ width: 0, height: 0, borderTopWidth: 4, borderBottomWidth: 4, borderLeftWidth: 6, borderTopColor: 'transparent', borderBottomColor: 'transparent', borderLeftColor: C.text3 }} />
                </Pressable>
              ))}
            </View>
          </View>
        </FadeSlideIn>
      ) : null}

      {/* Recent Weeks */}
      {dashboardSummary.recentTimeline.length > 0 ? (
        <FadeSlideIn delay={240}>
          <View style={styles.section}>
            <View style={styles.sectionTitleRow}>
              <Text style={styles.sectionTitle}>Recent Weeks</Text>
              <Pressable onPress={onOpenGameHistory}>
                <Text style={styles.sectionAction}>History →</Text>
              </Pressable>
            </View>
            <View style={styles.listCard}>
              {dashboardSummary.recentTimeline.map((item, i) => (
                <Pressable
                  key={item.id}
                  onPress={() => item.hasCompletedGame && item.gameId ? onOpenPostGameRecap(item.gameId) : onOpenWeeklySummary()}
                  style={[styles.weekRow, i < dashboardSummary.recentTimeline.length - 1 && styles.rowBorder]}
                >
                  <View style={[
                    styles.resultBadge,
                    { backgroundColor: item.resultLabel === 'Win' ? C.successSoft : item.resultLabel === 'Loss' ? C.dangerSoft : C.bg3 },
                  ]}>
                    <Text style={[
                      styles.resultBadgeText,
                      { color: item.resultLabel === 'Win' ? C.success : item.resultLabel === 'Loss' ? C.danger : C.text2 },
                    ]}>
                      {item.resultLabel ? item.resultLabel[0] : 'Wk'}
                    </Text>
                  </View>
                  {item.opponentName ? (
                    <View style={styles.weekMonogram}>
                      <Text style={styles.weekMonogramText}>{monogram(item.opponentName)}</Text>
                    </View>
                  ) : null}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.weekRowTitle}>
                      {item.opponentName ? `vs ${item.opponentName}` : item.headline}
                    </Text>
                    <Text style={styles.weekRowSub}>Week {item.week}</Text>
                  </View>
                  {item.finalScoreLabel ? (
                    <Text style={styles.weekScore}>{item.finalScoreLabel}</Text>
                  ) : null}
                </Pressable>
              ))}
            </View>
          </View>
        </FadeSlideIn>
      ) : null}

      {/* Board Goal */}
      {boardGoal ? (
        <View style={styles.sectionFlat}>
          <View style={styles.boardCard}>
            <Text style={styles.boardLabel}>League Position</Text>
            <Text style={styles.boardGoal}>{record.standingLabel}</Text>
          </View>
        </View>
      ) : null}

      <FadeSlideIn delay={240}>
        <View style={styles.sectionFlat}>
          <View style={styles.quickActionsCard}>
            <Text style={styles.boardLabel}>Quick Actions</Text>
            <View style={styles.quickActionsRow}>
              <Pressable onPress={onOpenRotation} style={({ pressed }) => [styles.quickActionTile, pressed ? styles.heroCtaPressed : null]}>
                <Text style={styles.quickActionTitle}>Rotation</Text>
              </Pressable>
              <Pressable onPress={prepareOrRecapAction.onPress} style={({ pressed }) => [styles.quickActionTile, pressed ? styles.heroCtaPressed : null]}>
                <Text style={styles.quickActionTitle}>{prepareOrRecapAction.label}</Text>
              </Pressable>
              <Pressable onPress={onOpenRecruiting} style={({ pressed }) => [styles.quickActionTile, pressed ? styles.heroCtaPressed : null]}>
                <Text style={styles.quickActionTitle}>Scouting</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </FadeSlideIn>

      {boardGoal ? (
        <View style={styles.sectionFlat}>
          <View style={styles.boardCard}>
            <Text style={styles.boardLabel}>Board Target</Text>
            <Text style={styles.boardGoal}>{boardGoal}</Text>
          </View>
        </View>
      ) : null}
    </AppShell>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 54, paddingBottom: 4 },
  headerMonogram: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  headerMonogramText: { color: '#fff', fontSize: 13, fontWeight: '700', fontFamily: FONT_MONO, letterSpacing: 0.5 },
  headerTeamName: { color: C.text0, fontSize: 18, fontWeight: '600', letterSpacing: 0 },
  headerMeta: { color: C.text2, fontSize: 11, fontFamily: FONT_MONO, letterSpacing: 0.4, textTransform: 'uppercase', marginTop: 2 },
  menuBtn: { width: 36, height: 36, borderRadius: 10, borderWidth: 1, borderColor: C.line, backgroundColor: C.bg1, alignItems: 'center', justifyContent: 'center' },
  menuDot: { width: 3.5, height: 3.5, borderRadius: 999, backgroundColor: C.text1 },
  contextStrip: { flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingTop: 14 },
  contextStat: { flex: 1, backgroundColor: C.bg1, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12 },
  contextLabel: { color: C.text2, fontSize: 10, fontFamily: FONT_MONO, letterSpacing: 0.6, textTransform: 'uppercase', fontWeight: '700', marginBottom: 5 },
  contextValue: { color: C.text0, fontFamily: FONT_MONO, fontSize: 18, fontWeight: '800', letterSpacing: 0 },
  section: { paddingHorizontal: 20, paddingTop: 20 },
  sectionFlat: { paddingHorizontal: 20, paddingTop: 16 },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 10 },
  sectionTitle: { color: C.text2, fontSize: 11, fontFamily: FONT_MONO, fontWeight: '500', letterSpacing: 0.8, textTransform: 'uppercase' },
  sectionAction: { color: C.text2, fontSize: 11, fontFamily: FONT_MONO },
  heroCard: { backgroundColor: C.bg1, borderRadius: 18, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  scoreboard: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 24, paddingBottom: 20, gap: 12 },
  scoreTeam: { flex: 1, alignItems: 'flex-start' },
  scoreTeamRight: { alignItems: 'flex-end' },
  scoreMonogram: { width: 54, height: 54, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  scoreMonogramText: { color: '#fff', fontSize: 14, fontWeight: '700', fontFamily: FONT_MONO, letterSpacing: 0.5 },
  scoreTeamName: { color: C.text0, fontSize: 17, fontWeight: '600', letterSpacing: 0, maxWidth: 126 },
  scoreTeamLabel: { color: C.text2, fontSize: 10, fontFamily: FONT_MONO, letterSpacing: 0.4, textTransform: 'uppercase', marginTop: 2 },
  vsLabel: { color: C.text2, fontSize: 11, fontFamily: FONT_MONO, letterSpacing: 1.4, textTransform: 'uppercase', fontWeight: '500' },
  statusPillRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: C.line },
  heroCta: { margin: 16, backgroundColor: C.accent, borderRadius: 12, height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18 },
  heroCtaPressed: { opacity: 0.88 },
  heroCtaText: { color: C.bg0, fontSize: 15, fontWeight: '700' },
  heroCtaSub: { color: C.bg0, fontSize: 10, fontFamily: FONT_MONO, textTransform: 'uppercase', opacity: 0.76 },
  listCard: { backgroundColor: C.bg1, borderRadius: 18, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: C.line },
  performerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  posBadge: { width: 32, height: 24, borderRadius: 6, backgroundColor: C.bg3, alignItems: 'center', justifyContent: 'center' },
  posBadgeText: { color: C.text1, fontFamily: FONT_MONO, fontSize: 10, fontWeight: '600' },
  performerName: { color: C.text0, fontSize: 14, fontWeight: '500' },
  performerStat: { color: C.text2, fontSize: 11, fontFamily: FONT_MONO, letterSpacing: 0.3, marginTop: 1 },
  weekRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  resultBadge: { width: 32, height: 26, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  resultBadgeText: { fontFamily: FONT_MONO, fontWeight: '600', fontSize: 12 },
  weekMonogram: { width: 26, height: 26, borderRadius: 7, backgroundColor: C.bg3, alignItems: 'center', justifyContent: 'center' },
  weekMonogramText: { color: C.text2, fontSize: 9, fontWeight: '700', fontFamily: FONT_MONO },
  weekRowTitle: { color: C.text0, fontSize: 13, fontWeight: '500' },
  weekRowSub: { color: C.text2, fontSize: 11, marginTop: 1 },
  weekScore: { color: C.text1, fontFamily: FONT_MONO, fontSize: 13 },
  boardCard: { backgroundColor: C.bg1, borderRadius: 14, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, paddingVertical: 12, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  boardLabel: { color: C.text2, fontSize: 11, fontFamily: FONT_MONO, letterSpacing: 0.6, textTransform: 'uppercase' },
  boardGoal: { color: C.text0, fontSize: 13, fontWeight: '500' },
  quickActionsCard: { backgroundColor: C.bg1, borderRadius: 14, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, paddingVertical: 12, gap: 10 },
  quickActionsRow: { flexDirection: 'row', gap: 8 },
  quickActionTile: { flex: 1, backgroundColor: C.bg2, borderRadius: 12, borderWidth: 1, borderColor: C.line, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
  quickActionTitle: { color: C.text0, fontSize: 12, fontWeight: '600' },
  emptyText: { color: C.text1, fontSize: 13, lineHeight: 20, padding: 16 },
});
