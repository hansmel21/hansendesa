import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import ActionGrid from '../components/ActionGrid';
import ActionTile from '../components/ActionTile';
import AppShell from '../components/AppShell';
import PrimaryActionButton from '../components/PrimaryActionButton';
import RecruitCard from '../components/RecruitCard';
import RecruitingBoardUpdateCard from '../components/RecruitingBoardUpdateCard';
import RecruitingNeedCard from '../components/RecruitingNeedCard';
import ScreenHeader from '../components/ScreenHeader';
import SectionCard from '../components/SectionCard';
import StatusPill from '../components/StatusPill';
import { getActiveRecruitingSummary } from '../engine/recruitingContactEngine';
import { getDecisionResponseSummary } from '../engine/recruitingDecisionResponseEngine';
import { getDecisionStageSummary } from '../engine/recruitingDecisionStageEngine';
import { getOfferReviewSummary } from '../engine/recruitingOfferEngine';
import { buildOfferQueueSummary } from '../engine/recruitingOfferQueueEngine';
import {
  buildRecruitingHub,
  type RecruitFilterKey,
  type RecruitSortKey,
} from '../engine/recruitingHubEngine';
import { getLatestRecruitingBoardUpdates, getRecruitingBoardSummaryCounts } from '../engine/recruitingReadinessEngine';
import type { CareerSave } from '../models/CareerSave';

interface RecruitingScreenProps {
  careerSave: CareerSave;
  onBackToDashboard: () => void;
  onOpenRecruitProfile: (recruitId: string) => void;
  onOpenRecruitingBoard: () => void;
  onOpenRecruitingPursuit: () => void;
  onOpenOfferQueue: () => void;
  onOpenRecruitingOffers: () => void;
  onOpenLegacyPrototype: () => void;
  statusMessage?: string | null;
}

const FILTERS: Array<{ key: RecruitFilterKey; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'guards', label: 'Guards' },
  { key: 'wings', label: 'Wings' },
  { key: 'bigs', label: 'Bigs' },
  { key: 'highPotential', label: 'High Potential' },
  { key: 'goodFit', label: 'Good Fit' },
];

const SORTS: Array<{ key: RecruitSortKey; label: string }> = [
  { key: 'interest', label: 'Interest' },
  { key: 'fit', label: 'Fit' },
  { key: 'estimatedOverall', label: 'Estimated OVR' },
  { key: 'estimatedPotential', label: 'Estimated POT' },
];

const bottomNavItems = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'team', label: 'Team' },
  { key: 'week', label: 'Week' },
  { key: 'recruiting', label: 'Recruiting' },
  { key: 'league', label: 'League' },
];

export default function RecruitingScreen({
  careerSave,
  onBackToDashboard,
  onOpenRecruitProfile,
  onOpenRecruitingBoard,
  onOpenRecruitingPursuit,
  onOpenOfferQueue,
  onOpenRecruitingOffers,
  onOpenLegacyPrototype,
  statusMessage,
}: RecruitingScreenProps) {
  const [filter, setFilter] = useState<RecruitFilterKey>('all');
  const [sort, setSort] = useState<RecruitSortKey>('interest');
  const recruitingHub = useMemo(() => buildRecruitingHub(careerSave, { filter, sort }), [careerSave, filter, sort]);
  const readinessCounts = useMemo(() => getRecruitingBoardSummaryCounts(careerSave), [careerSave]);
  const activeRecruitingSummary = useMemo(() => getActiveRecruitingSummary(careerSave), [careerSave]);
  const offerQueueSummary = useMemo(() => buildOfferQueueSummary(careerSave), [careerSave]);
  const offerSummary = useMemo(() => getOfferReviewSummary(careerSave), [careerSave]);
  const decisionStageSummary = useMemo(() => getDecisionStageSummary(careerSave), [careerSave]);
  const decisionResponseSummary = useMemo(() => getDecisionResponseSummary(careerSave), [careerSave]);
  const latestBoardUpdates = useMemo(() => getLatestRecruitingBoardUpdates(careerSave, 2), [careerSave]);

  return (
    <AppShell
      statusMessage={statusMessage}
      bottomNavItems={bottomNavItems}
      currentBottomNavKey="recruiting"
      onBottomNavPress={(key) => {
        if (key === 'dashboard') onBackToDashboard();
      }}
    >
      <ScreenHeader
        eyebrow="Recruiting Hub"
        title={recruitingHub?.teamName || 'Recruiting'}
        subtitle={recruitingHub ? `Season ${recruitingHub.season} · Week ${recruitingHub.week}` : 'No selected team'}
        rightContent={
          recruitingHub ? <StatusPill label={recruitingHub.recruitingEnvironment} tone="accent" /> : undefined
        }
      />

      {recruitingHub ? (
        <>
          <SectionCard title="Recruiting Overview" subtitle="Keep the high-level board state at the top.">
            <View style={styles.summaryGrid}>
              <View style={styles.summaryBox}>
                <Text style={styles.summaryLabel}>Watchlist</Text>
                <Text style={styles.summaryValue}>{recruitingHub.watchlistCount}</Text>
              </View>
              <View style={styles.summaryBox}>
                <Text style={styles.summaryLabel}>Active Recruits</Text>
                <Text style={styles.summaryValue}>{activeRecruitingSummary.activeRecruitCount}</Text>
              </View>
              <View style={styles.summaryBox}>
                <Text style={styles.summaryLabel}>Offer Queue</Text>
                <Text style={styles.summaryValue}>{offerQueueSummary.totalQueued}</Text>
              </View>
              <View style={styles.summaryBox}>
                <Text style={styles.summaryLabel}>Near Decision</Text>
                <Text style={styles.summaryValue}>{decisionStageSummary.offersNearDecisionCount}</Text>
              </View>
            </View>
            <Text style={styles.note}>{recruitingHub.overviewNote}</Text>
          </SectionCard>

          <SectionCard title="Team Needs" subtitle="Roster and rotation-driven recruiting needs.">
            {recruitingHub.needs.length ? (
              <View style={styles.stack}>
                {recruitingHub.needs.map((need) => (
                  <RecruitingNeedCard key={need.id} need={need} />
                ))}
              </View>
            ) : (
              <Text style={styles.emptyText}>No strong recruiting need stands out yet.</Text>
            )}
          </SectionCard>

          <SectionCard title="Primary Recruiting Actions" subtitle="Move through board, pursuit, queue, and offers from one place.">
            <ActionGrid>
              <ActionTile title="Recruiting Board" subtitle={`${readinessCounts.watchlistedCount} watchlisted`} onPress={onOpenRecruitingBoard} />
              <ActionTile title="Recruiting Pursuit" subtitle={`${activeRecruitingSummary.activeRecruitCount} active targets`} onPress={onOpenRecruitingPursuit} />
              <ActionTile title="Offer Queue" subtitle={`${offerQueueSummary.totalQueued} planned offers`} onPress={onOpenOfferQueue} />
              <ActionTile title="Recruiting Offers" subtitle={`${offerSummary.sentCount + offerSummary.underReviewCount} sent / under review`} onPress={onOpenRecruitingOffers} />
            </ActionGrid>
          </SectionCard>

          <SectionCard title="Board Updates" subtitle="Quick weekly recruiting movement.">
            {latestBoardUpdates.length ? (
              <View style={styles.stack}>
                {latestBoardUpdates.map((update) => (
                  <RecruitingBoardUpdateCard key={update.id} update={update} />
                ))}
              </View>
            ) : (
              <Text style={styles.emptyText}>No recruiting board updates have been generated yet.</Text>
            )}
          </SectionCard>

          <SectionCard title="Recruit Pool Controls" subtitle="Keep filters and sorting above the pool.">
            <Text style={styles.controlLabel}>Filter</Text>
            <View style={styles.chipRow}>
              {FILTERS.map((entry) => (
                <Pressable
                  key={entry.key}
                  accessibilityRole="button"
                  onPress={() => setFilter(entry.key)}
                  style={[styles.chip, filter === entry.key ? styles.chipActive : null]}
                >
                  <Text style={[styles.chipText, filter === entry.key ? styles.chipTextActive : null]}>{entry.label}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.controlLabel}>Sort</Text>
            <View style={styles.chipRow}>
              {SORTS.map((entry) => (
                <Pressable
                  key={entry.key}
                  accessibilityRole="button"
                  onPress={() => setSort(entry.key)}
                  style={[styles.chip, sort === entry.key ? styles.chipActive : null]}
                >
                  <Text style={[styles.chipText, sort === entry.key ? styles.chipTextActive : null]}>{entry.label}</Text>
                </Pressable>
              ))}
            </View>
          </SectionCard>

          <SectionCard title="Recruit Pool" subtitle="Tap a recruit to open the native prospect profile.">
            {recruitingHub.recruits.length ? (
              <View style={styles.stack}>
                {recruitingHub.recruits.map((recruit) => (
                  <RecruitCard key={recruit.recruitId} recruit={recruit} onPress={() => onOpenRecruitProfile(recruit.recruitId)} />
                ))}
              </View>
            ) : (
              <Text style={styles.emptyText}>No recruits match the current filter.</Text>
            )}
          </SectionCard>

          <SectionCard title="Recruiting Signals" subtitle="Offer and decision layers stay visible without flooding the screen.">
            <View style={styles.summaryGrid}>
              <View style={styles.summaryBox}>
                <Text style={styles.summaryLabel}>Prepared</Text>
                <Text style={styles.summaryValue}>{offerSummary.preparedCount}</Text>
              </View>
              <View style={styles.summaryBox}>
                <Text style={styles.summaryLabel}>Need Follow-Up</Text>
                <Text style={styles.summaryValue}>{offerSummary.needsFollowUpCount}</Text>
              </View>
              <View style={styles.summaryBox}>
                <Text style={styles.summaryLabel}>Very Close</Text>
                <Text style={styles.summaryValue}>{decisionResponseSummary.veryCloseOffersCount}</Text>
              </View>
              <View style={styles.summaryBox}>
                <Text style={styles.summaryLabel}>Reassurance</Text>
                <Text style={styles.summaryValue}>{decisionResponseSummary.offersNeedingReassuranceCount}</Text>
              </View>
            </View>
          </SectionCard>

          <SectionCard title="System Actions" subtitle="Fallback and high-level navigation.">
            <ActionGrid>
              <ActionTile title="Back To Dashboard" subtitle="Return to the main career hub." onPress={onBackToDashboard} />
              <ActionTile title="Open Legacy Prototype" subtitle="Open the WebView fallback." onPress={onOpenLegacyPrototype} />
            </ActionGrid>
          </SectionCard>
        </>
      ) : (
        <SectionCard title="Recruiting Hub">
          <Text style={styles.emptyText}>No selected team is available for this recruiting view.</Text>
        </SectionCard>
      )}
    </AppShell>
  );
}

const styles = StyleSheet.create({
  summaryGrid: {
    gap: 10,
  },
  summaryBox: {
    backgroundColor: '#141C2B',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    padding: 12,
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
    fontSize: 14,
    fontWeight: '800',
  },
  stack: {
    gap: 12,
  },
  note: {
    color: '#CBD5E1',
    fontSize: 13,
    lineHeight: 19,
  },
  emptyText: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 13,
    lineHeight: 20,
  },
  controlLabel: {
    color: '#F5A623',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#141B27',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  chipActive: {
    backgroundColor: 'rgba(245,166,35,0.14)',
    borderColor: 'rgba(245,166,35,0.28)',
  },
  chipText: {
    color: '#CBD5E1',
    fontSize: 11,
    fontWeight: '700',
  },
  chipTextActive: {
    color: '#F5A623',
  },
});
