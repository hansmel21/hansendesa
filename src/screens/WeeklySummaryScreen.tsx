// D:\endesa\src\screens\WeeklySummaryScreen.tsx
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { generateBoardConfidenceReport } from '../engine/boardConfidenceEngine';
import { getCompletedGameResultForWeek, resolveCurrentSelectedTeamGameForWeek } from '../engine/scheduleEngine';
import { getCurrentWeekSummary } from '../engine/weeklySimulationEngine';
import { getSelectedTeamFromCareerSave } from '../state/careerStore';
import type { CareerSave } from '../models/CareerSave';
import AppShell from '../components/AppShell';
import { C, FONT_MONO } from '../theme';


interface WeeklySummaryScreenProps {
  careerSave: CareerSave;
  onBackToDashboard: () => void;
  onOpenGameHistory: () => void;
  onOpenLeagueTable: () => void;
  onOpenWeeklyRoundup: () => void;
  onOpenLatestRecap: () => void;
  onOpenRecruitingBoard: () => void;
  onOpenTeamRoster: () => void;
  onOpenRotation: () => void;
  onOpenScheduledGameDetails: () => void;
  onAdvanceWeek: () => void;
  onOpenLegacyPrototype?: () => void;
  statusMessage?: string | null;
}

const bottomNavItems = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'team', label: 'Team' },
  { key: 'week', label: 'Week' },
  { key: 'recruiting', label: 'Scouting' },
  { key: 'league', label: 'League' },
];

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

function Monogram({ name, color, size = 38 }: { name: string; color: string; size?: number }) {
  return (
    <View style={[styles.monogram, { backgroundColor: color, width: size, height: size, borderRadius: size * 0.28 }]}>
      <Text style={[styles.monogramText, { fontSize: size * 0.34 }]}>{name.slice(0, 3).toUpperCase()}</Text>
    </View>
  );
}

type StepStatus = 'done' | 'current' | 'locked';

function StepRow({
  index,
  label,
  sub,
  status,
  onPress,
}: {
  index: number;
  label: string;
  sub: string;
  status: StepStatus;
  onPress?: () => void;
}) {
  const badgeBg = status === 'done' ? C.success : status === 'current' ? C.accent : C.bg3;
  const badgeText = status === 'done' ? '✓' : String(index);
  const pillLabel = status === 'done' ? 'Done' : status === 'current' ? 'Now' : 'Soon';
  const pillBg = status === 'done' ? C.successSoft : status === 'current' ? C.accentSoft : 'transparent';
  const pillColor = status === 'done' ? C.success : status === 'current' ? C.accent : C.text3;
  const pillBorder = status === 'locked' ? C.text3 : 'transparent';

  return (
    <Pressable
      onPress={status !== 'locked' ? onPress : undefined}
      style={({ pressed }) => [styles.stepRow, pressed && status !== 'locked' ? { opacity: 0.7 } : null]}
      accessibilityRole="button"
    >
      <View style={[styles.stepBadge, { backgroundColor: badgeBg }]}>
        <Text style={styles.stepBadgeText}>{badgeText}</Text>
      </View>
      <View style={styles.stepContent}>
        <Text style={[styles.stepLabel, status === 'locked' ? { color: C.text2 } : null]}>{label}</Text>
        <Text style={styles.stepSub}>{sub}</Text>
      </View>
      <View style={[styles.stepPill, { backgroundColor: pillBg, borderColor: pillBorder, borderWidth: status === 'locked' ? 1 : 0 }]}>
        <Text style={[styles.stepPillText, { color: pillColor }]}>{pillLabel}</Text>
      </View>
      {status !== 'locked' ? (
        <View style={styles.chevronWrap}>
          <View style={styles.chevron} />
        </View>
      ) : null}
    </Pressable>
  );
}

function NavRow({ label, onPress, last = false }: { label: string; onPress: () => void; last?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.navRow, !last ? styles.navRowBorder : null, pressed ? { opacity: 0.7 } : null]}
    >
      <Text style={styles.navRowLabel}>{label}</Text>
      <View style={styles.chevronWrap}>
        <View style={styles.chevron} />
      </View>
    </Pressable>
  );
}

export default function WeeklySummaryScreen({
  careerSave,
  onBackToDashboard,
  onOpenGameHistory,
  onOpenLeagueTable,
  onOpenWeeklyRoundup,
  onOpenLatestRecap,
  onOpenRecruitingBoard,
  onOpenTeamRoster,
  onOpenRotation,
  onOpenScheduledGameDetails,
  onAdvanceWeek,
  onOpenLegacyPrototype,
  statusMessage,
}: WeeklySummaryScreenProps) {
  const weeklySummary = useMemo(() => getCurrentWeekSummary(careerSave), [careerSave]);
  const selectedTeam = useMemo(() => getSelectedTeamFromCareerSave(careerSave), [careerSave]);
  const completedGame = useMemo(() => getCompletedGameResultForWeek(careerSave, careerSave.state.week), [careerSave]);
  const gameResolution = useMemo(() => resolveCurrentSelectedTeamGameForWeek(careerSave, careerSave.state.week), [careerSave]);
  const boardReport = useMemo(() => generateBoardConfidenceReport(careerSave), [careerSave]);

  const { weeklyContext, rotationReadiness } = weeklySummary;
  const upcomingGame = gameResolution.game || weeklyContext.upcomingGame;
  const isHome = upcomingGame?.isHomeGame ?? true;
  const season = careerSave.state.season;
  const week = careerSave.state.week;

  const rotationReady = rotationReadiness.status === 'ready';
  const planReady = Boolean(careerSave.state.weeklyContext?.selectedGamePlan);
  const gameCompleted = Boolean(completedGame);

  const stepStatuses: StepStatus[] = useMemo(() => {
    const rotation: StepStatus = rotationReady ? 'done' : 'current';
    const plan: StepStatus = planReady ? 'done' : rotationReady ? 'current' : 'locked';
    const sim: StepStatus = gameCompleted ? 'done' : planReady ? 'current' : 'locked';
    const recap: StepStatus = gameCompleted ? 'current' : 'locked';
    const adv: StepStatus = gameCompleted ? 'current' : 'locked';
    return [rotation, plan, sim, recap, adv];
  }, [rotationReady, planReady, gameCompleted]);

  const oppOVR = upcomingGame?.opponentRosterStrength ?? null;
  const oppFormStr = '—';
  const myMonogramColor = selectedTeam?.primaryColor ?? C.accent;
  const myMonogramName = selectedTeam?.name ?? 'TEM';
  const oppMonogramName = upcomingGame?.opponentTeamName ?? 'OPP';

  return (
    <AppShell
      bottomNavItems={bottomNavItems}
      currentBottomNavKey="week"
      onBottomNavPress={(key) => {
        if (key === 'dashboard') onBackToDashboard();
        if (key === 'team') onOpenTeamRoster();
        if (key === 'recruiting') onOpenRecruitingBoard();
        if (key === 'league') onOpenLeagueTable();
      }}
    >
      {/* TopBar */}
      <View style={styles.topBar}>
        <Pressable onPress={onBackToDashboard} style={styles.backBtn} accessibilityRole="button">
          <BackArrow />
        </Pressable>
        <View style={styles.topBarCenter}>
          <Text style={styles.topBarEyebrow}>Season {season}</Text>
          <Text style={styles.topBarTitle}>Week {week}</Text>
        </View>
        <View style={[styles.homePill, { backgroundColor: isHome ? C.accentSoft : C.bg3 }]}>
          <Text style={[styles.homePillText, { color: isHome ? C.accent : C.text2 }]}>{isHome ? 'Home' : 'Away'}</Text>
        </View>
      </View>

      {statusMessage ? (
        <View style={styles.statusNotice}>
          <Text style={styles.statusNoticeText}>{statusMessage}</Text>
        </View>
      ) : null}

      {/* Matchup Card */}
      {upcomingGame ? (
        <View style={styles.card}>
          <View style={styles.matchupRow}>
            <Monogram name={myMonogramName} color={myMonogramColor} />
            <View style={styles.matchupCenter}>
              <Text style={styles.matchupEyebrow}>This week</Text>
              <Text style={styles.matchupTitle}>
                {selectedTeam?.name ?? 'Us'} {isHome ? 'vs' : '@'} {upcomingGame.opponentTeamName}
              </Text>
            </View>
            <Monogram name={oppMonogramName} color={C.bg3} />
          </View>
          <View style={styles.matchupGrid}>
            <View style={styles.matchupCell}>
              <Text style={styles.matchupCellLabel}>Their OVR</Text>
              <Text style={styles.matchupCellValue}>{oppOVR != null ? String(Math.round(oppOVR)) : '—'}</Text>
            </View>
            <View style={[styles.matchupCell, styles.matchupCellBorder]}>
              <Text style={styles.matchupCellLabel}>Opp Form</Text>
              <Text style={styles.matchupCellValue}>{oppFormStr}</Text>
            </View>
            <View style={[styles.matchupCell, styles.matchupCellBorder]}>
              <Text style={styles.matchupCellLabel}>Week</Text>
              <Text style={styles.matchupCellValue}>{week}</Text>
            </View>
          </View>
          <Pressable
            onPress={onOpenScheduledGameDetails}
            accessibilityRole="button"
            style={({ pressed }) => [styles.matchupTapRow, pressed ? { opacity: 0.7 } : null]}
          >
            <Text style={styles.matchupTapText}>Open Scheduled Game →</Text>
          </Pressable>
        </View>
      ) : null}

      {/* Weekly Tasks */}
      <SectionTitle label="This Week" />
      <View style={styles.card}>
        <StepRow
          index={1}
          label="Set Rotation"
          sub={rotationReady ? 'Rotation is ready' : 'Configure your player minutes'}
          status={stepStatuses[0]}
          onPress={onOpenRotation}
        />
        <View style={styles.stepDivider} />
        <StepRow
          index={2}
          label="Prepare Game"
          sub={planReady ? 'Game Plan saved' : 'Review opponent and set your plan'}
          status={stepStatuses[1]}
          onPress={onOpenScheduledGameDetails}
        />
        <View style={styles.stepDivider} />
        <StepRow
          index={3}
          label="Simulate Game"
          sub={gameCompleted ? 'Game has been played' : 'Run the simulation'}
          status={stepStatuses[2]}
          onPress={onOpenScheduledGameDetails}
        />
        <View style={styles.stepDivider} />
        <StepRow
          index={4}
          label="Review Recap"
          sub={gameCompleted ? 'Check box score and stats' : 'Available after simulation'}
          status={stepStatuses[3]}
          onPress={onOpenLatestRecap}
        />
        <View style={styles.stepDivider} />
        <StepRow
          index={5}
          label="Advance Week"
          sub={gameCompleted ? 'Move to next week' : 'Complete the game first'}
          status={stepStatuses[4]}
          onPress={onAdvanceWeek}
        />
      </View>

      <SectionTitle label="Recent Results" />
      <View style={styles.card}>
        <NavRow
          label={completedGame ? completedGame.summaryText : weeklySummary.placeholders.recentResults[0] || 'No completed result yet.'}
          onPress={completedGame ? onOpenLatestRecap : onOpenGameHistory}
        />
        <NavRow label="Weekly Roundup" onPress={onOpenWeeklyRoundup} last />
      </View>

      <SectionTitle label="Board" />
      <View style={[styles.card, styles.boardCard]}>
        <View style={[styles.boardBadge, { backgroundColor: boardReport.level === 'secure' ? C.successSoft : boardReport.level === 'comfortable' ? C.accentSoft : boardReport.level === 'pressure' ? C.warnSoft : C.dangerSoft }]}>
          <Text style={[styles.boardBadgeText, { color: boardReport.level === 'secure' ? C.success : boardReport.level === 'comfortable' ? C.accent : boardReport.level === 'pressure' ? C.warn : C.danger }]}>{boardReport.label.toUpperCase()}</Text>
        </View>
        {boardReport.messages.map((msg, i) => (
          <Text key={i} style={styles.boardMessage}>{msg}</Text>
        ))}
      </View>

      <SectionTitle label="Upcoming" />
      <View style={styles.card}>
        <NavRow label={upcomingGame ? `${isHome ? 'vs' : '@'} ${upcomingGame.opponentTeamName}` : gameResolution.errorMessage || 'No upcoming game resolved.'} onPress={onOpenScheduledGameDetails} />
        <NavRow label="Scouting updates" onPress={onOpenRecruitingBoard} last />
      </View>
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
  homePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  homePillText: {
    fontSize: 11,
    fontWeight: '600',
    fontFamily: FONT_MONO,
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
  boardCard: {
    padding: 14,
    gap: 6,
  },
  boardBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 4,
  },
  boardBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    fontFamily: FONT_MONO,
    letterSpacing: 1,
  },
  boardMessage: {
    color: C.text1,
    fontSize: 13,
    lineHeight: 19,
  },
  monogram: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  monogramText: {
    color: C.text0,
    fontWeight: '800',
    fontFamily: FONT_MONO,
    letterSpacing: 0.5,
  },
  matchupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  matchupCenter: {
    flex: 1,
  },
  matchupEyebrow: {
    color: C.text2,
    fontSize: 10,
    fontFamily: FONT_MONO,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 3,
  },
  matchupTitle: {
    color: C.text0,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  matchupGrid: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: C.line,
  },
  matchupCell: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  matchupCellBorder: {
    borderLeftWidth: 1,
    borderLeftColor: C.line,
  },
  matchupCellLabel: {
    color: C.text2,
    fontSize: 10,
    fontFamily: FONT_MONO,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  matchupCellValue: {
    color: C.text0,
    fontSize: 16,
    fontWeight: '700',
    fontFamily: FONT_MONO,
  },
  matchupTapRow: {
    borderTopWidth: 1,
    borderTopColor: C.line,
    paddingVertical: 11,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  matchupTapText: {
    color: C.accent,
    fontSize: 12,
    fontWeight: '600',
    fontFamily: FONT_MONO,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 12,
  },
  stepDivider: {
    height: 1,
    backgroundColor: C.line,
    marginLeft: 56,
  },
  stepBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBadgeText: {
    fontSize: 15,
  },
  stepContent: {
    flex: 1,
    gap: 2,
  },
  stepLabel: {
    color: C.text0,
    fontSize: 14,
    fontWeight: '600',
  },
  stepSub: {
    color: C.text2,
    fontSize: 11,
    fontFamily: FONT_MONO,
  },
  stepPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  stepPillText: {
    fontSize: 10,
    fontWeight: '700',
    fontFamily: FONT_MONO,
    letterSpacing: 0.4,
  },
  chevronWrap: {
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevron: {
    width: 7,
    height: 7,
    borderRightWidth: 2,
    borderTopWidth: 2,
    borderColor: C.text2,
    transform: [{ rotate: '45deg' }],
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  navRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  navRowLabel: {
    color: C.text0,
    fontSize: 14,
    fontWeight: '500',
  },
});