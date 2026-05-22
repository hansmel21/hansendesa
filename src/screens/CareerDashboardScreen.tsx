import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import ActionGrid from '../components/ActionGrid';
import ActionTile from '../components/ActionTile';
import AppShell from '../components/AppShell';
import PrimaryActionButton from '../components/PrimaryActionButton';
import RecentResultMiniCard from '../components/RecentResultMiniCard';
import ScreenHeader from '../components/ScreenHeader';
import SectionCard from '../components/SectionCard';
import StatusPill from '../components/StatusPill';
import TeamLeaderCard from '../components/TeamLeaderCard';
import WeeklyTimelineCard from '../components/WeeklyTimelineCard';
import { getDashboardSummary } from '../engine/dashboardEngine';
import { getTeamLeaders } from '../engine/teamLeadersEngine';
import { getLatestCompletedRoundupTarget } from '../engine/weeklyRoundupEngine';
import { getCurrentWeekSummary } from '../engine/weeklySimulationEngine';
import type { CareerSave } from '../models/CareerSave';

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
  onOpenPlayerProfile: (playerId: string) => void;
  onOpenLegacyPrototype: () => void;
  onReturnToMenu: () => void;
  statusMessage?: string | null;
}

const bottomNavItems = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'team', label: 'Team' },
  { key: 'week', label: 'Week' },
  { key: 'recruiting', label: 'Recruiting' },
  { key: 'league', label: 'League' },
];

function getPillTone(label: string) {
  if (/ready|stable|warm|good/i.test(label)) return 'success' as const;
  if (/warning|needs|fragile|cold|risk/i.test(label)) return 'warning' as const;
  return 'accent' as const;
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
  onOpenPlayerProfile,
  onOpenLegacyPrototype,
  onReturnToMenu,
  statusMessage,
}: CareerDashboardScreenProps) {
  const dashboardSummary = getDashboardSummary(careerSave);
  const latestRoundupTarget = getLatestCompletedRoundupTarget(careerSave);
  const teamLeaders = getTeamLeaders(careerSave);
  const weeklySummary = getCurrentWeekSummary(careerSave);
  const nextActionSubtitle = weeklySummary.weeklyContext.upcomingGame
    ? `${weeklySummary.weeklyContext.upcomingGame.isHomeGame ? 'vs' : '@'} ${weeklySummary.weeklyContext.upcomingGame.opponentTeamName}`
    : 'No current weekly matchup available';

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
      <ScreenHeader
        eyebrow="Career Hub"
        title={dashboardSummary.selectedTeamName}
        subtitle={`${dashboardSummary.coachName} · Season ${dashboardSummary.currentSeason} · Week ${dashboardSummary.currentWeek}`}
        rightContent={<StatusPill label={dashboardSummary.recordSummary.standingLabel} tone="accent" />}
      />

      <SectionCard title="Header Card" subtitle="Your current club context and season state.">
        <View style={styles.summaryRow}>
          <View style={styles.summaryBlock}>
            <Text style={styles.summaryLabel}>Coach</Text>
            <Text style={styles.summaryValue}>{dashboardSummary.coachName}</Text>
          </View>
          <View style={styles.summaryBlock}>
            <Text style={styles.summaryLabel}>Record</Text>
            <Text style={styles.summaryValue}>
              {dashboardSummary.recordSummary.wins}-{dashboardSummary.recordSummary.losses}
            </Text>
          </View>
        </View>
        <View style={styles.pillRow}>
          <StatusPill label={`Week ${dashboardSummary.currentWeek}`} tone="accent" />
          <StatusPill label={dashboardSummary.jobSecurity} tone={getPillTone(dashboardSummary.jobSecurity)} />
          <StatusPill label={dashboardSummary.leagueLevel} tone="muted" />
        </View>
      </SectionCard>

      <SectionCard title="Next Action" subtitle="The weekly hub is the main game loop entry point.">
        <Text style={styles.primaryLine}>Weekly Hub: {nextActionSubtitle}</Text>
        <Text style={styles.secondaryLine}>Rotation: {weeklySummary.rotationReadiness.message}</Text>
        <PrimaryActionButton
          label="Go To Weekly Hub"
          caption="Set rotation, review the game, save the plan, simulate, recap, and advance."
          onPress={onOpenWeeklySummary}
        />
      </SectionCard>

      <SectionCard title="Team Snapshot" subtitle="Quick selected-team context from saved results and trends.">
        <View style={styles.snapshotGrid}>
          <View style={styles.snapshotItem}>
            <Text style={styles.snapshotLabel}>Last Result</Text>
            <Text style={styles.snapshotValue}>{dashboardSummary.recordSummary.lastResultLabel}</Text>
          </View>
          <View style={styles.snapshotItem}>
            <Text style={styles.snapshotLabel}>Top Scorer</Text>
            <Text style={styles.snapshotValue}>
              {teamLeaders.performanceSnapshot?.topScorer
                ? `${teamLeaders.performanceSnapshot.topScorer.playerName} · ${teamLeaders.performanceSnapshot.topScorer.value}`
                : 'No games yet'}
            </Text>
          </View>
          <View style={styles.snapshotItem}>
            <Text style={styles.snapshotLabel}>Hottest Player</Text>
            <Text style={styles.snapshotValue}>
              {teamLeaders.performanceSnapshot?.hottestPlayer
                ? `${teamLeaders.performanceSnapshot.hottestPlayer.playerName} · ${teamLeaders.performanceSnapshot.hottestPlayer.value}`
                : 'No trend yet'}
            </Text>
          </View>
          <View style={styles.snapshotItem}>
            <Text style={styles.snapshotLabel}>Board</Text>
            <Text style={styles.snapshotValue}>{dashboardSummary.boardExpectations[0] || 'No board target yet'}</Text>
          </View>
        </View>
      </SectionCard>

      <SectionCard title="Main Actions" subtitle="Use these to move through the core career loop.">
        <ActionGrid>
          <ActionTile title="Team Roster" subtitle="Roster and player access." onPress={onOpenTeamRoster} />
          <ActionTile title="Rotation" subtitle="Manage minutes and starters." onPress={onOpenRotation} statusLabel={weeklySummary.rotationReadiness.status} />
          <ActionTile title="Lineup Analysis" subtitle="On-paper unit strength." onPress={onOpenLineupAnalysis} />
          <ActionTile title="Team Stats" subtitle="Season averages and totals." onPress={onOpenTeamStats} />
          <ActionTile title="Weekly Hub" subtitle="Main weekly flow." onPress={onOpenWeeklySummary} statusLabel={`Week ${dashboardSummary.currentWeek}`} />
          <ActionTile title="League Table" subtitle="Current table from completed games." onPress={onOpenLeagueTable} />
          <ActionTile title="Game History" subtitle="Selected-team games only." onPress={onOpenGameHistory} />
          <ActionTile title="Recruiting" subtitle="Recruiting hub and prospect pool." onPress={onOpenRecruiting} />
        </ActionGrid>
      </SectionCard>

      <SectionCard title="Recruiting Actions" subtitle="The recruiting flow stays grouped in one place.">
        <ActionGrid>
          <ActionTile title="Recruiting" subtitle="Pool, filters, and team needs." onPress={onOpenRecruiting} />
          <ActionTile title="Recruiting Board" subtitle="Watchlist and priorities." onPress={onOpenRecruitingBoard} />
          <ActionTile title="Recruiting Pursuit" subtitle="Active target planning." onPress={onOpenRecruitingPursuit} />
          <ActionTile title="Offer Queue" subtitle="Planned offer targets." onPress={onOpenOfferQueue} />
          <ActionTile title="Recruiting Offers" subtitle="Drafts and non-binding offers." onPress={onOpenRecruitingOffers} />
          <ActionTile title="Development Preview" subtitle="Player outlook only." onPress={onOpenDevelopmentPreview} />
        </ActionGrid>
      </SectionCard>

      <SectionCard title="Recent Result" subtitle="Open the latest recap or saved roundup from here.">
        <RecentResultMiniCard latestResult={dashboardSummary.latestResult} />
        {latestRoundupTarget ? (
          <PrimaryActionButton
            label="Latest League Roundup"
            caption={`Open Week ${latestRoundupTarget.week} results across the primary league.`}
            onPress={onOpenWeeklyRoundup}
          />
        ) : null}
      </SectionCard>

      <SectionCard title="Team Leaders" subtitle="Tap a leader to open the native player profile.">
        {teamLeaders.leaders.length ? (
          <View style={styles.stack}>
            {teamLeaders.leaders.map((leader) => (
              <TeamLeaderCard key={leader.key} leader={leader} onPress={() => onOpenPlayerProfile(leader.playerId)} />
            ))}
          </View>
        ) : (
          <Text style={styles.emptyText}>Team leaders will appear after your first simulated game.</Text>
        )}
      </SectionCard>

      <SectionCard title="Recent Weeks" subtitle="Newest first. Open recaps directly from the timeline.">
        {dashboardSummary.recentTimeline.length ? (
          <View style={styles.stack}>
            {dashboardSummary.recentTimeline.map((item) => (
              <WeeklyTimelineCard
                key={item.id}
                item={item}
                onOpenRecap={onOpenPostGameRecap}
                onOpenWeeklySummary={onOpenWeeklySummary}
              />
            ))}
          </View>
        ) : (
          <Text style={styles.emptyText}>No weekly history yet. Simulate your first game to start building your season timeline.</Text>
        )}
        <PrimaryActionButton label="View All Game History" onPress={onOpenGameHistory} />
      </SectionCard>

      <SectionCard title="System" subtitle="Utility and fallback actions.">
        <ActionGrid>
          <ActionTile title="Open Legacy Prototype" subtitle="Fallback playable WebView." onPress={onOpenLegacyPrototype} />
          <ActionTile title="Return To Menu" subtitle="Leave the active native hub." onPress={onReturnToMenu} />
        </ActionGrid>
      </SectionCard>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  summaryRow: {
    flexDirection: 'row',
    gap: 12,
  },
  summaryBlock: {
    flex: 1,
    gap: 4,
  },
  summaryLabel: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  summaryValue: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  primaryLine: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
  },
  secondaryLine: {
    color: '#CBD5E1',
    fontSize: 13,
    lineHeight: 19,
  },
  snapshotGrid: {
    gap: 12,
  },
  snapshotItem: {
    backgroundColor: '#141C2B',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    padding: 14,
    gap: 4,
  },
  snapshotLabel: {
    color: 'rgba(255,255,255,0.52)',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  snapshotValue: {
    color: '#F8FAFC',
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
  },
  stack: {
    gap: 12,
  },
  emptyText: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 13,
    lineHeight: 20,
  },
});
