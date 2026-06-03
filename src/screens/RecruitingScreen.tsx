import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import AnimatedSegmentedTabs from '../components/AnimatedSegmentedTabs';
import AppShell from '../components/AppShell';
import {
  C,
  ChoiceChips,
  GhostButton,
  MetricTile,
  MicroLabel,
  NavRow,
  Pill,
  PrimaryButton,
  ReferenceCard,
  ReferenceTopBar,
  SectionTitle,
} from '../components/RecruitingReference';
import { getActiveRecruitingSummary } from '../engine/recruitingContactEngine';
import { getDecisionStageSummary } from '../engine/recruitingDecisionStageEngine';
import { buildOfferQueueSummary } from '../engine/recruitingOfferQueueEngine';
import {
  buildRecruitingHub,
  type RecruitFilterKey,
  type RecruitSortKey,
} from '../engine/recruitingHubEngine';
import { getLatestRecruitingBoardUpdates, getRecruitingBoardSummaryCounts } from '../engine/recruitingReadinessEngine';
import { getCommittedOffers } from '../engine/commitmentEngine';
import type { CareerSave } from '../models/CareerSave';

interface RecruitingScreenProps {
  careerSave: CareerSave;
  onBackToDashboard: () => void;
  onOpenDashboard: () => void;
  onOpenTeam: () => void;
  onOpenWeek: () => void;
  onOpenLeague: () => void;
  onOpenScouts: () => void;
  onOpenAssignments: () => void;
  onOpenDiscoveredPlayers: () => void;
  onOpenRecruitProfile: (recruitId: string) => void;
  onOpenRecruitingBoard: () => void;
  onOpenRecruitingPursuit: () => void;
  onOpenOfferQueue: () => void;
  onOpenRecruitingOffers: () => void;
  onOpenSignings: () => void;
  onOpenLegacyPrototype?: () => void;
  statusMessage?: string | null;
}

const FILTER_OPTIONS: Array<{ key: RecruitFilterKey; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'guards', label: 'Guards' },
  { key: 'wings', label: 'Wings' },
  { key: 'bigs', label: 'Bigs' },
  { key: 'highPotential', label: 'High POT' },
  { key: 'goodFit', label: 'High Fit' },
];

const SORT_OPTIONS: Array<{ key: RecruitSortKey; label: string }> = [
  { key: 'interest', label: 'Interest' },
  { key: 'fit', label: 'Fit' },
  { key: 'estimatedOverall', label: 'OVR' },
  { key: 'estimatedPotential', label: 'POT' },
];

const bottomNavItems = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'team', label: 'Team' },
  { key: 'week', label: 'Week' },
  { key: 'recruiting', label: 'Scouting' },
  { key: 'league', label: 'League' },
];

const PANEL_TABS = [
  { key: 'hub' as const, label: 'Hub' },
  { key: 'discovered' as const, label: 'Discovered' },
];

function getUpdateTone(count: number) {
  if (count >= 4) return 'accent' as const;
  if (count >= 2) return 'warn' as const;
  return 'muted' as const;
}

function getReadinessTone(label: string) {
  if (label.includes('Ready') || label.includes('Priority')) return 'accent' as const;
  if (label.includes('Risk') || label.includes('Poor')) return 'danger' as const;
  if (label.includes('Long-Term') || label.includes('Backup')) return 'muted' as const;
  return 'warn' as const;
}

function getFitAccent(label: string) {
  return label.toLowerCase().includes('high') || label.toLowerCase().includes('strong');
}

export default function RecruitingScreen({
  careerSave,
  onBackToDashboard,
  onOpenDashboard,
  onOpenTeam,
  onOpenWeek,
  onOpenLeague,
  onOpenScouts,
  onOpenAssignments,
  onOpenDiscoveredPlayers,
  onOpenRecruitProfile,
  onOpenRecruitingBoard,
  onOpenRecruitingPursuit,
  onOpenOfferQueue,
  onOpenRecruitingOffers,
  onOpenSignings,
  onOpenLegacyPrototype,
  statusMessage,
}: RecruitingScreenProps) {
  const [panel, setPanel] = useState<'hub' | 'discovered'>('hub');
  const [filter, setFilter] = useState<RecruitFilterKey>('all');
  const [sort, setSort] = useState<RecruitSortKey>('interest');

  const recruitingHub = useMemo(() => buildRecruitingHub(careerSave, { filter, sort }), [careerSave, filter, sort]);
  const readinessCounts = useMemo(() => getRecruitingBoardSummaryCounts(careerSave), [careerSave]);
  const activeRecruitingSummary = useMemo(() => getActiveRecruitingSummary(careerSave), [careerSave]);
  const offerQueueSummary = useMemo(() => buildOfferQueueSummary(careerSave), [careerSave]);
  const decisionStageSummary = useMemo(() => getDecisionStageSummary(careerSave), [careerSave]);
  const latestBoardUpdates = useMemo(() => getLatestRecruitingBoardUpdates(careerSave, 3), [careerSave]);
  const committedOffers = useMemo(() => getCommittedOffers(careerSave), [careerSave]);

  if (!recruitingHub) {
    return (
      <AppShell statusMessage={statusMessage}>
        <ReferenceTopBar title="Scouting" eyebrow="Hub" />
        <ReferenceCard>
          <Text style={styles.emptyText}>No selected team is available for the recruiting hub.</Text>
        </ReferenceCard>
      </AppShell>
    );
  }

  const topRecruit = recruitingHub.recruits[0] || null;
  const newDiscoveries = latestBoardUpdates.length;
  const activeOffers = decisionStageSummary.offersNearDecisionCount + offerQueueSummary.totalQueued;

  return (
    <AppShell
      statusMessage={statusMessage}
      bottomNavItems={bottomNavItems}
      currentBottomNavKey="recruiting"
      onBottomNavPress={(key) => {
        if (key === 'dashboard') onOpenDashboard();
        if (key === 'team') onOpenTeam();
        if (key === 'week') onOpenWeek();
        if (key === 'recruiting') onBackToDashboard();
        if (key === 'league') onOpenLeague();
      }}
    >
      <ReferenceTopBar
        title="Scouting"
        eyebrow={`${recruitingHub.teamName} · Season ${recruitingHub.season} · Week ${recruitingHub.week}`}
      />

      <AnimatedSegmentedTabs<'hub' | 'discovered'> tabs={PANEL_TABS} activeKey={panel} onChange={setPanel} style={styles.panelTabs} />

      {panel === 'hub' ? (
        <>
          <View style={styles.metricRow}>
            <MetricTile value={recruitingHub.watchlistCount} label="Watchlist" />
            <MetricTile value={activeRecruitingSummary.activeRecruitCount} label="Active" />
            <MetricTile value={newDiscoveries} label="New This Wk" accent />
          </View>

          <SectionTitle>Manage</SectionTitle>
          <ReferenceCard padded={false}>
            <NavRow
              title="Scouts"
              sub={`${careerSave.state.recruitingAgents.length} hired · alpha scouting staff`}
              status={careerSave.state.recruitingAgents.length ? 'Live' : 'Alpha'}
              statusTone={careerSave.state.recruitingAgents.length ? 'success' : 'muted'}
              onPress={onOpenScouts}
            />
            <NavRow
              title="Assignments"
              sub={`${careerSave.state.scoutingMissions.length} active · future discovery path`}
              status={careerSave.state.scoutingMissions.length ? 'Active' : 'Open'}
              statusTone={careerSave.state.scoutingMissions.length ? 'accent' : 'muted'}
              onPress={onOpenAssignments}
            />
            <NavRow
              title="Recruiting Board"
              sub={`${readinessCounts.watchlistedCount} watched · ${readinessCounts.highPriorityTargetCount} priority`}
              status={readinessCounts.highPriorityTargetCount ? `${readinessCounts.highPriorityTargetCount}` : '0'}
              statusTone="warn"
              onPress={onOpenRecruitingBoard}
            />
            <NavRow
              title="Pursuit"
              sub={`${activeRecruitingSummary.activeRecruitCount} live targets · ${activeRecruitingSummary.warmLeadsCount} warm`}
              status={activeRecruitingSummary.warmLeadsCount ? 'Warm' : 'Idle'}
              statusTone={activeRecruitingSummary.warmLeadsCount ? 'accent' : 'muted'}
              onPress={onOpenRecruitingPursuit}
              last
            />
          </ReferenceCard>

          <SectionTitle>Pipeline</SectionTitle>
          <ReferenceCard padded={false}>
            <NavRow
              title="Discovered Players"
              sub={`${recruitingHub.recruits.length} prospects · ${newDiscoveries} fresh reports`}
              status={newDiscoveries ? 'New' : 'Stable'}
              statusTone={getUpdateTone(newDiscoveries)}
              onPress={onOpenDiscoveredPlayers}
            />
            <NavRow
              title="Offer Queue"
              sub={`${offerQueueSummary.totalQueued} queued · ${offerQueueSummary.readyForOfferCount} ready`}
              status={offerQueueSummary.readyForOfferCount ? 'Ready' : 'Prep'}
              statusTone={offerQueueSummary.readyForOfferCount ? 'accent' : 'muted'}
              onPress={onOpenOfferQueue}
            />
            <NavRow
              title="Offers"
              sub={`${activeOffers} active paths · ${decisionStageSummary.offersNearDecisionCount} close`}
              status={decisionStageSummary.offersNearDecisionCount ? 'Close' : 'Track'}
              statusTone={decisionStageSummary.offersNearDecisionCount ? 'warn' : 'muted'}
              onPress={onOpenRecruitingOffers}
            />
            <NavRow
              title="Signings"
              sub={committedOffers.length ? `${committedOffers.length} committed · ready to sign` : 'No pending commitments'}
              status={committedOffers.length ? `${committedOffers.length}` : '0'}
              statusTone={committedOffers.length ? 'success' : 'muted'}
              onPress={onOpenSignings}
              last
            />
          </ReferenceCard>

          <SectionTitle>Latest Report</SectionTitle>
          <ReferenceCard onPress={topRecruit ? () => onOpenRecruitProfile(topRecruit.recruitId) : undefined}>
            {topRecruit ? (
              <>
                <View style={styles.reportHeader}>
                  <View style={styles.countryBadge}>
                    <Text style={styles.countryBadgeText}>{topRecruit.nationality.slice(0, 3).toUpperCase()}</Text>
                  </View>
                  <View style={styles.reportCopy}>
                    <Text style={styles.reportName}>{topRecruit.name}</Text>
                    <Text style={styles.reportSub}>
                      {topRecruit.positionLabel} · Age {topRecruit.age} · {topRecruit.archetypeLabel}
                    </Text>
                  </View>
                  <Pill label={topRecruit.fitLabel} tone={getFitAccent(topRecruit.fitLabel) ? 'accent' : 'muted'} />
                </View>
                <Text style={styles.reportBody}>
                  {latestBoardUpdates[0]?.summaryText || topRecruit.fitReasons[0] || 'Initial report filed. Continue scouting to tighten the range and validate fit.'}
                </Text>
              </>
            ) : (
              <Text style={styles.emptyText}>No scouting report is available yet.</Text>
            )}
          </ReferenceCard>

          <SectionTitle>Roster Need Read</SectionTitle>
          <ReferenceCard>
            {recruitingHub.needs.length ? (
              recruitingHub.needs.slice(0, 3).map((need) => (
                <View key={need.id} style={styles.needRow}>
                  <View style={styles.needCopy}>
                    <Text style={styles.needTitle}>{need.title}</Text>
                    <Text style={styles.needReason}>{need.reason}</Text>
                  </View>
                  <Pill label={need.priority} tone={need.priority === 'High' ? 'warn' : need.priority === 'Medium' ? 'accent' : 'muted'} />
                </View>
              ))
            ) : (
              <Text style={styles.emptyText}>No major roster pressure points stand out right now.</Text>
            )}
          </ReferenceCard>

          <View style={styles.actionStack}>
            <PrimaryButton label="Review Recruiting Board" sub="Priority, readiness, and comparison" onPress={onOpenRecruitingBoard} />
            {__DEV__ && <GhostButton label="Open Legacy Prototype" onPress={onOpenLegacyPrototype} />}
          </View>
        </>
      ) : (
        <>
          <SectionTitle>Filter</SectionTitle>
          <ChoiceChips
            options={FILTER_OPTIONS.map((entry) => entry.label)}
            value={FILTER_OPTIONS.find((entry) => entry.key === filter)?.label || 'All'}
            onChange={(label) => {
              const next = FILTER_OPTIONS.find((entry) => entry.label === label);
              if (next) setFilter(next.key);
            }}
          />

          <SectionTitle>Sort</SectionTitle>
          <ChoiceChips
            options={SORT_OPTIONS.map((entry) => entry.label)}
            value={SORT_OPTIONS.find((entry) => entry.key === sort)?.label || 'Interest'}
            onChange={(label) => {
              const next = SORT_OPTIONS.find((entry) => entry.label === label);
              if (next) setSort(next.key);
            }}
          />

          <SectionTitle>Discovered Players</SectionTitle>
          <View style={styles.listStack}>
            {recruitingHub.recruits.length ? (
              recruitingHub.recruits.map((recruit) => (
                <ReferenceCard key={recruit.recruitId} onPress={() => onOpenRecruitProfile(recruit.recruitId)}>
                  <View style={styles.discoveredHeader}>
                    <View style={styles.smallCountryBadge}>
                      <Text style={styles.smallCountryBadgeText}>{recruit.nationality.slice(0, 3).toUpperCase()}</Text>
                    </View>
                    <View style={styles.reportCopy}>
                      <View style={styles.nameRow}>
                        <Text style={styles.reportName}>{recruit.name}</Text>
                        {recruit.scoutedThisWeek ? <Pill label="New" tone="accent" /> : null}
                      </View>
                      <Text style={styles.reportSub}>
                        {recruit.positionLabel} · Age {recruit.age} · {recruit.archetypeLabel}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.microGrid}>
                    <MicroLabel label="OVR" value={recruit.estimatedOverallRange} />
                    <MicroLabel label="POT" value={recruit.estimatedPotentialRange} />
                    <MicroLabel label="Conf." value={recruit.confidenceLabel} />
                    <MicroLabel label="Fit" value={recruit.fitLabel} accent={getFitAccent(recruit.fitLabel)} />
                  </View>
                  <View style={styles.recruitFooter}>
                    <Pill label={recruit.priorityRecommendation} tone={getReadinessTone(recruit.priorityRecommendation)} />
                    <Text style={styles.footerHint}>{recruit.scoutingProgressLabel}</Text>
                  </View>
                </ReferenceCard>
              ))
            ) : (
              <ReferenceCard>
                <Text style={styles.emptyText}>No recruits match the current filter.</Text>
              </ReferenceCard>
            )}
          </View>
        </>
      )}
    </AppShell>
  );
}

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.88,
  },
  panelTabs: {
    marginBottom: 6,
  },
  metricRow: {
    flexDirection: 'row',
    gap: 8,
  },
  reportHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  reportCopy: {
    flex: 1,
    gap: 2,
  },
  countryBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.bg3,
  },
  countryBadgeText: {
    color: C.text1,
    fontFamily: 'monospace',
    fontSize: 13,
    fontWeight: '700',
  },
  smallCountryBadge: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.bg3,
  },
  smallCountryBadgeText: {
    color: C.text1,
    fontFamily: 'monospace',
    fontSize: 11,
    fontWeight: '700',
  },
  reportName: {
    color: C.text0,
    fontSize: 15,
    fontWeight: '600',
  },
  reportSub: {
    color: C.text2,
    fontSize: 11,
    fontFamily: 'monospace',
  },
  reportBody: {
    marginTop: 12,
    color: C.text1,
    fontSize: 12,
    lineHeight: 18,
  },
  needRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 7,
  },
  needCopy: {
    flex: 1,
    gap: 2,
  },
  needTitle: {
    color: C.text0,
    fontSize: 13,
    fontWeight: '600',
  },
  needReason: {
    color: C.text2,
    fontSize: 11,
    lineHeight: 16,
  },
  actionStack: {
    gap: 10,
  },
  listStack: {
    gap: 10,
  },
  discoveredHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  microGrid: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: C.line,
  },
  recruitFooter: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  footerHint: {
    flex: 1,
    textAlign: 'right',
    color: C.text2,
    fontSize: 10,
    fontFamily: 'monospace',
  },
  emptyText: {
    color: C.text1,
    fontSize: 13,
    lineHeight: 20,
  },
});
