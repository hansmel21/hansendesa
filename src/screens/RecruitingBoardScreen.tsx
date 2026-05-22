import React, { useMemo, useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import Button from '../components/Button';
import Card from '../components/Card';
import RecruitBoardSummary from '../components/RecruitBoardSummary';
import RecruitingBoardUpdateCard from '../components/RecruitingBoardUpdateCard';
import RecruitComparisonCard from '../components/RecruitComparisonCard';
import RecruitingBoardCard from '../components/RecruitingBoardCard';
import { getActiveRecruitingSummary } from '../engine/recruitingContactEngine';
import { buildOfferQueueSummary } from '../engine/recruitingOfferQueueEngine';
import {
  buildRecruitComparison,
  buildRecruitingBoard,
  type RecruitBoardSortKey,
} from '../engine/recruitingBoardEngine';
import {
  getLatestRecruitingBoardUpdates,
  getRecruitingBoardSummaryCounts,
} from '../engine/recruitingReadinessEngine';
import type { CareerSave } from '../models/CareerSave';
import type { RecruitBoardPriority } from '../models/Recruiting';

interface RecruitingBoardScreenProps {
  careerSave: CareerSave;
  onBackToRecruiting: () => void;
  onBackToDashboard: () => void;
  onOpenRecruitingPursuit: () => void;
  onOpenOfferQueue: () => void;
  onOpenRecruitingOffers: () => void;
  onOpenRecruitProfile: (recruitId: string) => void;
  onUpdatePriority: (recruitId: string, priority: RecruitBoardPriority) => void;
  onOpenLegacyPrototype: () => void;
  statusMessage?: string | null;
}

const SORTS: Array<{ key: RecruitBoardSortKey; label: string }> = [
  { key: 'priority', label: 'Priority' },
  { key: 'interest', label: 'Interest' },
  { key: 'fit', label: 'Team Fit' },
  { key: 'estimatedOverall', label: 'Estimated Overall' },
  { key: 'estimatedPotential', label: 'Estimated Potential' },
  { key: 'confidence', label: 'Scouting Confidence' },
  { key: 'position', label: 'Position' },
];

export default function RecruitingBoardScreen({
  careerSave,
  onBackToRecruiting,
  onBackToDashboard,
  onOpenRecruitingPursuit,
  onOpenOfferQueue,
  onOpenRecruitingOffers,
  onOpenRecruitProfile,
  onUpdatePriority,
  onOpenLegacyPrototype,
  statusMessage,
}: RecruitingBoardScreenProps) {
  const [sortBy, setSortBy] = useState<RecruitBoardSortKey>('priority');
  const [comparisonIds, setComparisonIds] = useState<string[]>([]);
  const board = useMemo(() => buildRecruitingBoard(careerSave, sortBy), [careerSave, sortBy]);
  const comparison = useMemo(() => buildRecruitComparison(careerSave, comparisonIds), [careerSave, comparisonIds]);
  const readinessCounts = useMemo(() => getRecruitingBoardSummaryCounts(careerSave), [careerSave]);
  const activeRecruitingSummary = useMemo(() => getActiveRecruitingSummary(careerSave), [careerSave]);
  const offerQueueSummary = useMemo(() => buildOfferQueueSummary(careerSave), [careerSave]);
  const latestBoardUpdates = useMemo(() => getLatestRecruitingBoardUpdates(careerSave, 3), [careerSave]);

  function toggleCompare(recruitId: string) {
    setComparisonIds((current) => {
      if (current.includes(recruitId)) {
        return current.filter((id) => id !== recruitId);
      }
      if (current.length >= 2) {
        return [current[1], recruitId];
      }
      return [...current, recruitId];
    });
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.shell} showsVerticalScrollIndicator={false}>
        {board ? (
          <>
            <Card title="Recruiting Board" subtitle={`${board.teamName} · Season ${board.season} · Week ${board.week}`}>
              <Text style={styles.meta}>Recruiting Environment: {board.recruitingEnvironment}</Text>
              <Text style={styles.meta}>Saved Watchlist Board: {board.recruits.length} recruits</Text>
            </Card>

            <RecruitBoardSummary summary={board.summary} />

            <Card title="Board Readiness" subtitle="Who is ready, who still needs scouting, and where the current board risk sits.">
              <Text style={styles.meta}>Watchlisted Recruits: {readinessCounts.watchlistedCount}</Text>
              <Text style={styles.meta}>Ready To Pursue: {readinessCounts.readyToPursueCount}</Text>
              <Text style={styles.meta}>Need More Scouting: {readinessCounts.scoutMoreFirstCount}</Text>
              <Text style={styles.meta}>High Priority Targets: {readinessCounts.highPriorityTargetCount}</Text>
              <Text style={styles.meta}>Low Interest Risks: {readinessCounts.lowInterestRiskCount}</Text>
              <Text style={styles.meta}>Poor Team Fits: {readinessCounts.poorTeamFitCount}</Text>
              <Text style={styles.meta}>Active Recruiting: {activeRecruitingSummary.activeRecruitCount}</Text>
              <Text style={styles.meta}>Warm Leads: {activeRecruitingSummary.warmLeadsCount}</Text>
              <Text style={styles.meta}>Need Follow-Up: {activeRecruitingSummary.needsFollowUpCount}</Text>
              <Text style={styles.meta}>Offer Queue: {offerQueueSummary.totalQueued}</Text>
              <Text style={styles.meta}>Ready For Offer: {offerQueueSummary.readyForOfferCount}</Text>
            </Card>

            <Card title="Board Sort" subtitle="Reorder your saved board without changing the recruit pool.">
              <View style={styles.chipRow}>
                {SORTS.map((entry) => (
                  <Pressable
                    key={entry.key}
                    accessibilityRole="button"
                    onPress={() => setSortBy(entry.key)}
                    style={[styles.chip, sortBy === entry.key ? styles.chipActive : null]}
                  >
                    <Text style={[styles.chipText, sortBy === entry.key ? styles.chipTextActive : null]}>{entry.label}</Text>
                  </Pressable>
                ))}
              </View>
            </Card>

            <RecruitComparisonCard comparison={comparison} />

            <Card title="Latest Board Updates" subtitle="Saved weekly board updates are tied to the active career save.">
              {latestBoardUpdates.length ? (
                <View style={styles.list}>
                  {latestBoardUpdates.map((update) => (
                    <RecruitingBoardUpdateCard key={update.id} update={update} />
                  ))}
                </View>
              ) : (
                <Text style={styles.empty}>
                  Advance the week with watchlisted recruits on your board to generate saved board updates here.
                </Text>
              )}
            </Card>

            <Card title="Watchlist Board" subtitle="All saved watchlisted recruits.">
              {board.recruits.length ? (
                <View style={styles.list}>
                  {board.recruits.map((recruit) => (
                    <RecruitingBoardCard
                      key={recruit.recruitId}
                      recruit={recruit}
                      isSelectedForCompare={comparisonIds.includes(recruit.recruitId)}
                      onOpenProfile={() => onOpenRecruitProfile(recruit.recruitId)}
                      onToggleCompare={() => toggleCompare(recruit.recruitId)}
                      onChangePriority={(priority) => onUpdatePriority(recruit.recruitId, priority)}
                    />
                  ))}
                </View>
              ) : (
                <Text style={styles.empty}>
                  No recruits on your board yet. Add prospects from the recruiting pool to start building your board.
                </Text>
              )}
            </Card>
          </>
        ) : (
          <Card title="Recruiting Board">
            <Text style={styles.empty}>No selected team is available for the recruiting board.</Text>
          </Card>
        )}

        <Card title="Actions">
          <Button label="Back To Recruiting" onPress={onBackToRecruiting} />
          <Button label="Recruiting Pursuit" onPress={onOpenRecruitingPursuit} variant="secondary" />
          <Button label="Offer Queue" onPress={onOpenOfferQueue} variant="secondary" />
          <Button label="Recruiting Offers" onPress={onOpenRecruitingOffers} variant="secondary" />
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
