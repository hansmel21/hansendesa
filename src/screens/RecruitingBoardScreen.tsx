import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import AppShell from '../components/AppShell';
import {
  Bar,
  C,
  ChoiceChips,
  GhostButton,
  MetricTile,
  MicroLabel,
  Pill,
  PrimaryButton,
  ReferenceCard,
  ReferenceTopBar,
  SectionTitle,
} from '../components/RecruitingReference';
import {
  buildRecruitComparison,
  buildRecruitingBoard,
  type RecruitBoardSortKey,
} from '../engine/recruitingBoardEngine';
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
  onOpenLegacyPrototype?: () => void;
  statusMessage?: string | null;
}

const SORT_OPTIONS: Array<{ key: RecruitBoardSortKey; label: string }> = [
  { key: 'priority', label: 'Priority' },
  { key: 'interest', label: 'Interest' },
  { key: 'fit', label: 'Team Fit' },
  { key: 'estimatedOverall', label: 'OVR' },
  { key: 'estimatedPotential', label: 'POT' },
  { key: 'confidence', label: 'Confidence' },
  { key: 'position', label: 'Position' },
];

const PRIORITY_OPTIONS: Array<{ label: string; value: RecruitBoardPriority }> = [
  { label: 'A', value: 'High' },
  { label: 'B', value: 'Medium' },
  { label: 'C', value: 'Low' },
];

function mapPriorityChip(priority: RecruitBoardPriority) {
  if (priority === 'High') return { label: 'A', tone: 'warn' as const };
  if (priority === 'Medium') return { label: 'B', tone: 'accent' as const };
  return { label: 'C', tone: 'muted' as const };
}

function mapStatusTone(status: string | null) {
  if (!status) return 'muted' as const;
  const lower = status.toLowerCase();
  if (lower.includes('warm') || lower.includes('offer') || lower.includes('ready')) return 'accent' as const;
  if (lower.includes('risk') || lower.includes('poor') || lower.includes('stalled')) return 'danger' as const;
  if (lower.includes('follow')) return 'warn' as const;
  return 'muted' as const;
}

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

  if (!board) {
    return (
      <AppShell statusMessage={statusMessage}>
        <ReferenceTopBar title="Recruiting Board" eyebrow="Board" onBack={onBackToRecruiting} />
        <ReferenceCard>
          <Text style={styles.emptyText}>No selected team is available for the recruiting board.</Text>
        </ReferenceCard>
      </AppShell>
    );
  }

  return (
    <AppShell statusMessage={statusMessage}>
      <ReferenceTopBar
        title="Recruiting Board"
        eyebrow={`${board.recruits.length} watched · ${board.teamName}`}
        onBack={onBackToRecruiting}
      />

      <View style={styles.metricRow}>
        <MetricTile value={board.summary.highPriorityCount} label="Priority A" accent />
        <MetricTile value={board.summary.mediumPriorityCount} label="Priority B" />
        <MetricTile value={board.summary.averageScoutingConfidence} label="Avg Conf." sub="%" />
      </View>

      <SectionTitle>Sort</SectionTitle>
      <ChoiceChips
        options={SORT_OPTIONS.map((entry) => entry.label)}
        value={SORT_OPTIONS.find((entry) => entry.key === sortBy)?.label || 'Priority'}
        onChange={(label) => {
          const next = SORT_OPTIONS.find((entry) => entry.label === label);
          if (next) setSortBy(next.key);
        }}
      />

      {comparison.recruits.length ? (
        <>
          <SectionTitle>Compare</SectionTitle>
          <ReferenceCard>
            <View style={styles.compareGrid}>
              {comparison.recruits.map((recruit) => (
                <View key={recruit.recruitId} style={styles.compareColumn}>
                  <Text style={styles.compareName}>{recruit.name}</Text>
                  <Text style={styles.compareSub}>{recruit.positionLabel}</Text>
                  <View style={styles.compareStats}>
                    <MicroLabel label="OVR" value={recruit.estimatedOverallRange} />
                    <MicroLabel label="POT" value={recruit.estimatedPotentialRange} />
                    <MicroLabel label="Fit" value={recruit.fitLabel} />
                  </View>
                </View>
              ))}
            </View>
            <Text style={styles.compareNote}>{comparison.comparisonNote}</Text>
          </ReferenceCard>
        </>
      ) : null}

      <SectionTitle>Board</SectionTitle>
      <View style={styles.listStack}>
        {board.recruits.length ? (
          board.recruits.map((recruit) => {
            const priorityChip = mapPriorityChip(recruit.boardPriority);
            const statusLabel = recruit.offerStatus || recruit.offerQueueStatus || recruit.contactStatus || recruit.readinessLabel;
            return (
              <ReferenceCard key={recruit.recruitId} onPress={() => onOpenRecruitProfile(recruit.recruitId)}>
                <View style={styles.cardHeader}>
                  <View style={styles.prioritySquareWrap}>
                    <View style={[styles.prioritySquare, priorityChip.tone === 'warn' ? styles.prioritySquareWarn : null]}>
                      <Text style={[styles.prioritySquareText, priorityChip.tone === 'warn' ? styles.prioritySquareTextWarn : null]}>
                        {priorityChip.label}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.cardCopy}>
                    <Text style={styles.playerName}>{recruit.name}</Text>
                    <Text style={styles.playerMeta}>
                      {recruit.positionLabel} · {recruit.estimatedOverallRange} OVR · {recruit.teamNeedMatch}
                    </Text>
                  </View>
                  <Pill label={statusLabel} tone={mapStatusTone(statusLabel)} />
                </View>

                <View style={styles.interestRow}>
                  <Text style={styles.interestLabel}>Interest</Text>
                  <View style={styles.interestBarWrap}>
                    <Bar value={recruit.interestScore} color={recruit.interestScore >= 60 ? C.success : recruit.interestScore >= 40 ? C.warn : C.text3} />
                  </View>
                  <Text style={styles.interestValue}>{Math.round(recruit.interestScore)}%</Text>
                </View>

                <View style={styles.microGrid}>
                  <MicroLabel label="Conf." value={recruit.confidenceLabel} />
                  <MicroLabel label="Fit" value={recruit.fitLabel} />
                  <MicroLabel label="Ready" value={recruit.offerReadinessLabel || recruit.readinessLabel} />
                </View>

                <View style={styles.priorityRow}>
                  {PRIORITY_OPTIONS.map((option) => {
                    const active = recruit.boardPriority === option.value;
                    return (
                      <Pressable
                        key={option.value}
                        onPress={() => onUpdatePriority(recruit.recruitId, option.value)}
                        style={({ pressed }) => [styles.priorityButton, active ? styles.priorityButtonActive : null, pressed ? styles.pressed : null]}
                      >
                        <Text style={[styles.priorityButtonText, active ? styles.priorityButtonTextActive : null]}>{option.label}</Text>
                      </Pressable>
                    );
                  })}
                  <Pressable
                    onPress={() => toggleCompare(recruit.recruitId)}
                    style={({ pressed }) => [
                      styles.compareButton,
                      comparisonIds.includes(recruit.recruitId) ? styles.compareButtonActive : null,
                      pressed ? styles.pressed : null,
                    ]}
                  >
                    <Text style={[styles.compareButtonText, comparisonIds.includes(recruit.recruitId) ? styles.compareButtonTextActive : null]}>
                      Compare
                    </Text>
                  </Pressable>
                </View>
              </ReferenceCard>
            );
          })
        ) : (
          <ReferenceCard>
            <Text style={styles.emptyText}>No recruits are on the board yet.</Text>
          </ReferenceCard>
        )}
      </View>

      <View style={styles.actionStack}>
        <PrimaryButton label="Open Pursuit Dashboard" sub="Warm leads, follow-up, and queue" onPress={onOpenRecruitingPursuit} />
        <GhostButton label="Offer Queue" onPress={onOpenOfferQueue} />
        <GhostButton label="Offers · Decision" onPress={onOpenRecruitingOffers} />
        <GhostButton label="Back To Dashboard" onPress={onBackToDashboard} />
        {__DEV__ && <GhostButton label="Open Legacy Prototype" onPress={onOpenLegacyPrototype} />}
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.88,
  },
  metricRow: {
    flexDirection: 'row',
    gap: 8,
  },
  compareGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  compareColumn: {
    flex: 1,
    gap: 6,
  },
  compareName: {
    color: C.text0,
    fontSize: 14,
    fontWeight: '700',
  },
  compareSub: {
    color: C.text2,
    fontSize: 11,
    fontFamily: 'monospace',
  },
  compareStats: {
    flexDirection: 'row',
    gap: 8,
  },
  compareNote: {
    marginTop: 12,
    color: C.text2,
    fontSize: 11,
    lineHeight: 16,
  },
  listStack: {
    gap: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  prioritySquareWrap: {
    justifyContent: 'center',
  },
  prioritySquare: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.bg3,
  },
  prioritySquareWarn: {
    backgroundColor: C.warnSoft,
  },
  prioritySquareText: {
    color: C.text1,
    fontSize: 13,
    fontFamily: 'monospace',
    fontWeight: '700',
  },
  prioritySquareTextWarn: {
    color: C.warn,
  },
  cardCopy: {
    flex: 1,
    gap: 2,
  },
  playerName: {
    color: C.text0,
    fontSize: 14,
    fontWeight: '600',
  },
  playerMeta: {
    color: C.text2,
    fontSize: 11,
    fontFamily: 'monospace',
  },
  interestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  interestLabel: {
    minWidth: 56,
    color: C.text2,
    fontSize: 10,
    fontFamily: 'monospace',
    textTransform: 'uppercase',
  },
  interestBarWrap: {
    flex: 1,
  },
  interestValue: {
    minWidth: 36,
    textAlign: 'right',
    color: C.text1,
    fontSize: 11,
    fontFamily: 'monospace',
  },
  microGrid: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: C.line,
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  priorityButton: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.bg2,
    borderWidth: 1,
    borderColor: C.line,
  },
  priorityButtonActive: {
    backgroundColor: C.accent,
    borderColor: C.accent,
  },
  priorityButtonText: {
    color: C.text1,
    fontSize: 12,
    fontWeight: '700',
  },
  priorityButtonTextActive: {
    color: C.bg0,
  },
  compareButton: {
    flex: 1,
    minHeight: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.bg2,
    borderWidth: 1,
    borderColor: C.line,
  },
  compareButtonActive: {
    backgroundColor: C.accentSoft,
    borderColor: 'rgba(231,106,51,0.28)',
  },
  compareButtonText: {
    color: C.text1,
    fontSize: 12,
    fontWeight: '600',
  },
  compareButtonTextActive: {
    color: C.accent,
  },
  actionStack: {
    gap: 10,
  },
  emptyText: {
    color: C.text1,
    fontSize: 13,
    lineHeight: 20,
  },
});
