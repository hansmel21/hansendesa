import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import ActionGrid from '../components/ActionGrid';
import ActionTile from '../components/ActionTile';
import AppShell from '../components/AppShell';
import PrimaryActionButton from '../components/PrimaryActionButton';
import ScreenHeader from '../components/ScreenHeader';
import SectionCard from '../components/SectionCard';
import StatusPill from '../components/StatusPill';
import { getDecisionResponseSummary } from '../engine/recruitingDecisionResponseEngine';
import { getDecisionStageSummary } from '../engine/recruitingDecisionStageEngine';
import { getLatestSelectedTeamGameHistoryEntry } from '../engine/gameHistoryEngine';
import { getActiveRecruitingSummary } from '../engine/recruitingContactEngine';
import { getOfferReviewSummary } from '../engine/recruitingOfferEngine';
import { buildOfferQueueSummary } from '../engine/recruitingOfferQueueEngine';
import { buildRecruitingPursuitDashboard } from '../engine/recruitingPursuitEngine';
import { getLatestRecruitingBoardUpdates, getRecruitingBoardSummaryCounts } from '../engine/recruitingReadinessEngine';
import { getPreferredWeeklyRoundupTarget } from '../engine/weeklyRoundupEngine';
import { getCurrentWeekSummary } from '../engine/weeklySimulationEngine';
import type { CareerSave } from '../models/CareerSave';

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
  onOpenLegacyPrototype: () => void;
  statusMessage?: string | null;
}

const bottomNavItems = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'team', label: 'Team' },
  { key: 'week', label: 'Week' },
  { key: 'recruiting', label: 'Recruiting' },
  { key: 'league', label: 'League' },
];

function renderBulletList(lines: string[]) {
  return lines.map((line) => (
    <Text key={line} style={styles.bullet}>
      • {line}
    </Text>
  ));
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
  const latestCompletedGame = useMemo(() => getLatestSelectedTeamGameHistoryEntry(careerSave), [careerSave]);
  const recruitingCounts = useMemo(() => getRecruitingBoardSummaryCounts(careerSave), [careerSave]);
  const activeRecruitingSummary = useMemo(() => getActiveRecruitingSummary(careerSave), [careerSave]);
  const offerQueueSummary = useMemo(() => buildOfferQueueSummary(careerSave), [careerSave]);
  const offerSummary = useMemo(() => getOfferReviewSummary(careerSave), [careerSave]);
  const decisionStageSummary = useMemo(() => getDecisionStageSummary(careerSave), [careerSave]);
  const decisionResponseSummary = useMemo(() => getDecisionResponseSummary(careerSave), [careerSave]);
  const pursuitDashboard = useMemo(() => buildRecruitingPursuitDashboard(careerSave), [careerSave]);
  const latestBoardUpdates = useMemo(() => getLatestRecruitingBoardUpdates(careerSave, 3), [careerSave]);
  const roundupTarget = useMemo(() => getPreferredWeeklyRoundupTarget(careerSave), [careerSave]);
  const { context, weeklyContext, rotationReadiness, placeholders } = weeklySummary;
  const upcomingGame = weeklyContext.upcomingGame;
  const currentWeekGameCompleted = Boolean(upcomingGame?.played || upcomingGame?.status === 'completed');
  const canAdvance = currentWeekGameCompleted;

  return (
    <AppShell
      statusMessage={statusMessage}
      bottomNavItems={bottomNavItems}
      currentBottomNavKey="week"
      onBottomNavPress={(key) => {
        if (key === 'dashboard') onBackToDashboard();
        if (key === 'team') onOpenTeamRoster();
        if (key === 'recruiting') onOpenRecruitingBoard();
        if (key === 'league') onOpenLeagueTable();
      }}
    >
      <ScreenHeader
        eyebrow="Weekly Hub"
        title={`${context.selectedTeamName} · Week ${context.currentWeek}`}
        subtitle={`${context.currentSeasonLabel} · ${context.currentStandingLabel}`}
        rightContent={<StatusPill label={rotationReadiness.status} tone={rotationReadiness.status === 'ready' ? 'success' : 'warning'} />}
      />

      <SectionCard title="Week Header" subtitle="This is the main weekly flow for the current career week.">
        <View style={styles.pillRow}>
          <StatusPill label={context.jobSecurity} tone="accent" />
          <StatusPill label={`Next Week ${context.nextWeek}`} tone="muted" />
        </View>
        <Text style={styles.helperText}>{'Flow: Set Rotation -> Review Game -> Save Game Plan -> Simulate -> Recap -> Advance Week'}</Text>
      </SectionCard>

      <SectionCard title="Upcoming Game" subtitle="Review the matchup before simulating the selected-team game.">
        {upcomingGame ? (
          <Pressable
            accessibilityRole="button"
            onPress={onOpenScheduledGameDetails}
            style={({ pressed }) => [styles.infoCard, pressed ? styles.pressedCard : null]}
          >
            <Text style={styles.infoTitle}>
              {upcomingGame.isHomeGame ? 'vs' : '@'} {upcomingGame.opponentTeamName}
            </Text>
            <Text style={styles.infoBody}>Status: {currentWeekGameCompleted ? 'Completed' : 'Scheduled'}</Text>
            <Text style={styles.infoBody}>
              Projected Standing: {upcomingGame.opponentProjectedStanding ? `#${upcomingGame.opponentProjectedStanding}` : 'Not available yet'}
            </Text>
            <Text style={styles.infoBody}>{upcomingGame.previewNote}</Text>
            {upcomingGame.resultSummary ? <Text style={styles.infoBody}>{upcomingGame.resultSummary}</Text> : null}
          </Pressable>
        ) : (
          <Text style={styles.emptyText}>No upcoming game context is available for this week yet.</Text>
        )}
      </SectionCard>

      <SectionCard title="Rotation Readiness" subtitle="The current saved rotation drives simulation safety.">
        <View style={styles.pillRow}>
          <StatusPill label={rotationReadiness.message} tone={rotationReadiness.status === 'ready' ? 'success' : 'warning'} />
        </View>
        <Text style={styles.infoBody}>Starters: {rotationReadiness.starterCount} / 5</Text>
        <Text style={styles.infoBody}>Total Minutes: {rotationReadiness.totalMinutes ?? '—'} / 200</Text>
        {rotationReadiness.warnings.length ? renderBulletList(rotationReadiness.warnings) : null}
      </SectionCard>

      {latestCompletedGame ? (
        <SectionCard title="Latest Result" subtitle="Open the recap after simulating the week’s selected-team game.">
          <Text style={styles.infoTitle}>{latestCompletedGame.resultSummary}</Text>
          <Text style={styles.infoBody}>{latestCompletedGame.finalScoreLabel}</Text>
          <PrimaryActionButton label="Open Latest Recap" onPress={onOpenLatestRecap} />
        </SectionCard>
      ) : null}

      <SectionCard title="Primary Actions" subtitle="This section should drive the weekly testing loop.">
        <PrimaryActionButton
          label="View Scheduled Game"
          caption="Open matchup context, projected plan, and the simulate action."
          onPress={onOpenScheduledGameDetails}
        />
        <ActionGrid>
          <ActionTile title="Manage Rotation" subtitle="Fix warnings or rebalance minutes." onPress={onOpenRotation} statusLabel={rotationReadiness.status} />
          <ActionTile title="Team Roster" subtitle="Quick roster access." onPress={onOpenTeamRoster} />
          <ActionTile
            title="Advance Week"
            subtitle={canAdvance ? 'Selected-team game is resolved.' : 'Simulate the scheduled game first.'}
            onPress={onAdvanceWeek}
            disabled={!canAdvance}
            statusLabel={canAdvance ? 'Ready' : 'Blocked'}
          />
          <ActionTile title="Game History" subtitle="Selected-team recaps and results." onPress={onOpenGameHistory} />
        </ActionGrid>
      </SectionCard>

      <SectionCard title="League Results" subtitle="Saved results and roundup access for the current weekly context.">
        {renderBulletList(placeholders.otherResults)}
        <ActionGrid>
          <ActionTile title="League Table" subtitle="Primary league standings." onPress={onOpenLeagueTable} />
          <ActionTile
            title="Weekly Roundup"
            subtitle={roundupTarget ? `Open Week ${roundupTarget.week} roundup.` : 'No saved roundup yet.'}
            onPress={roundupTarget ? onOpenWeeklyRoundup : undefined}
            disabled={!roundupTarget}
          />
        </ActionGrid>
      </SectionCard>

      <SectionCard title="Recruiting Updates" subtitle="Keep board, pursuit, offers, and decision layers visible during the weekly loop.">
        <View style={styles.summaryGrid}>
          <View style={styles.summaryBox}>
            <Text style={styles.summaryLabel}>Board</Text>
            <Text style={styles.summaryValue}>{recruitingCounts.watchlistedCount} watchlisted</Text>
          </View>
          <View style={styles.summaryBox}>
            <Text style={styles.summaryLabel}>Pursuit</Text>
            <Text style={styles.summaryValue}>{activeRecruitingSummary.activeRecruitCount} active</Text>
          </View>
          <View style={styles.summaryBox}>
            <Text style={styles.summaryLabel}>Offer Queue</Text>
            <Text style={styles.summaryValue}>{offerQueueSummary.totalQueued} queued</Text>
          </View>
          <View style={styles.summaryBox}>
            <Text style={styles.summaryLabel}>Decision</Text>
            <Text style={styles.summaryValue}>{decisionStageSummary.offersNearDecisionCount} near decision</Text>
          </View>
        </View>
        {renderBulletList([
          `Warm leads: ${activeRecruitingSummary.warmLeadsCount}`,
          `Need follow-up: ${activeRecruitingSummary.needsFollowUpCount}`,
          `Stalled targets: ${activeRecruitingSummary.stalledCount}`,
          `Prepared offers: ${offerSummary.preparedCount}`,
          `Sent/under review: ${offerSummary.sentCount + offerSummary.underReviewCount}`,
          `Very-close offers: ${decisionResponseSummary.veryCloseOffersCount}`,
          `Offers needing reassurance: ${decisionResponseSummary.offersNeedingReassuranceCount}`,
          `Suggested focus count: ${pursuitDashboard?.suggestedNextWeekFocus.length || 0}`,
        ])}
        {latestBoardUpdates.length ? renderBulletList(latestBoardUpdates.map((update) => `${update.recruitName}: ${update.headline}`)) : null}
        <PrimaryActionButton label="Recruiting Board" onPress={onOpenRecruitingBoard} />
      </SectionCard>

      <SectionCard title="System Actions" subtitle="Fallback and navigation.">
        <ActionGrid>
          <ActionTile title="Back To Dashboard" subtitle="Return to the main career hub." onPress={onBackToDashboard} />
          <ActionTile title="Open Legacy Prototype" subtitle="Use the WebView fallback." onPress={onOpenLegacyPrototype} />
        </ActionGrid>
      </SectionCard>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  helperText: {
    color: '#CBD5E1',
    fontSize: 13,
    lineHeight: 19,
  },
  infoCard: {
    backgroundColor: '#141C2B',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    padding: 14,
    gap: 6,
  },
  pressedCard: {
    opacity: 0.88,
  },
  infoTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  infoBody: {
    color: '#E5E7EB',
    fontSize: 13,
    lineHeight: 19,
  },
  bullet: {
    color: '#E5E7EB',
    fontSize: 13,
    lineHeight: 20,
  },
  emptyText: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 13,
    lineHeight: 20,
  },
  summaryGrid: {
    gap: 10,
  },
  summaryBox: {
    backgroundColor: '#141C2B',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    gap: 3,
  },
  summaryLabel: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  summaryValue: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '700',
  },
});
