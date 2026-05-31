import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { RecruitingBoardCardViewModel } from '../engine/recruitingBoardEngine';
import type { RecruitBoardPriority } from '../models/Recruiting';
import RecruitPriorityBadge from './RecruitPriorityBadge';
import RecruitRatingRange from './RecruitRatingRange';
import OfferPreparationStatusBadge from './OfferPreparationStatusBadge';
import RecruitingContactStatusBadge from './RecruitingContactStatusBadge';
import RecruitingOfferStatusBadge from './RecruitingOfferStatusBadge';
import RecruitingStatusBadge from './RecruitingStatusBadge';
import ScoutingBadge from './ScoutingBadge';

interface RecruitingBoardCardProps {
  recruit: RecruitingBoardCardViewModel;
  isSelectedForCompare: boolean;
  onOpenProfile: () => void;
  onToggleCompare: () => void;
  onChangePriority: (priority: RecruitBoardPriority) => void;
}

const PRIORITIES: RecruitBoardPriority[] = ['High', 'Medium', 'Low'];

export default function RecruitingBoardCard({
  recruit,
  isSelectedForCompare,
  onOpenProfile,
  onToggleCompare,
  onChangePriority,
}: RecruitingBoardCardProps) {
  return (
    <View style={styles.card}>
      <Pressable accessibilityRole="button" onPress={onOpenProfile} style={({ pressed }) => [styles.headerArea, pressed ? styles.pressed : null]}>
        <View style={styles.header}>
          <View style={styles.copy}>
            <Text style={styles.name}>{recruit.name}</Text>
            <Text style={styles.meta}>
              Age {recruit.age} · {recruit.nationality} · {recruit.positionLabel}
            </Text>
            <Text style={styles.meta}>{recruit.archetypeLabel}</Text>
          </View>
          <RecruitPriorityBadge priority={recruit.boardPriority} />
        </View>
      </Pressable>

      <View style={styles.rangeRow}>
        <RecruitRatingRange label="Est. OVR" range={recruit.estimatedOverallRange} />
        <RecruitRatingRange label="Est. POT" range={recruit.estimatedPotentialRange} />
      </View>

      <View style={styles.badgeRow}>
        <RecruitingStatusBadge label={recruit.readinessLabel} />
        <ScoutingBadge label={`${recruit.confidenceLabel} · ${recruit.confidence}%`} />
        <Text style={styles.info}>Interest: {recruit.interestLabel}</Text>
        <Text style={styles.info}>Fit: {recruit.fitLabel}</Text>
      </View>

      <Text style={styles.line}>Need Match: {recruit.teamNeedMatch}</Text>
      <Text style={styles.line}>Priority Recommendation: {recruit.priorityRecommendation}</Text>
      <Text style={styles.line}>Readiness Reason: {recruit.readinessReason}</Text>
      <Text style={styles.line}>Suggested Next Action: {recruit.suggestedNextAction}</Text>
      <Text style={styles.line}>Risk Note: {recruit.riskLevel}</Text>
      {recruit.contactStatus ? (
        <>
          <View style={styles.badgeRow}>
            <RecruitingContactStatusBadge status={recruit.contactStatus} />
            {recruit.relationshipScore != null ? <Text style={styles.info}>Relationship: {recruit.relationshipScore}</Text> : null}
            {recruit.contactedThisWeek ? <Text style={styles.info}>Contacted This Week</Text> : null}
          </View>
          {recruit.offerReadinessLabel ? <Text style={styles.line}>Offer Readiness: {recruit.offerReadinessLabel}</Text> : null}
          {recruit.offerStatus ? (
            <View style={styles.badgeRow}>
              <RecruitingOfferStatusBadge status={recruit.offerStatus} />
              {recruit.offerReviewLabel ? <Text style={styles.info}>Review: {recruit.offerReviewLabel}</Text> : null}
            </View>
          ) : null}
          {recruit.offerQueueStatus ? (
            <View style={styles.badgeRow}>
              <OfferPreparationStatusBadge status={recruit.offerQueueStatus} />
              {recruit.offerQueuePriority ? <Text style={styles.info}>Offer Queue Priority: {recruit.offerQueuePriority}</Text> : null}
            </View>
          ) : null}
          <Text style={styles.line}>Contact Action: {recruit.contactActionLabel}</Text>
          {recruit.latestContactNote ? <Text style={styles.line}>Latest Contact Note: {recruit.latestContactNote}</Text> : null}
        </>
      ) : null}
      <Text style={styles.line}>Scouting Visits: {recruit.scoutingVisits} · Last Week: {recruit.recruit.scouting.lastScoutedWeek ?? '—'}</Text>

      <View style={styles.priorityRow}>
        {PRIORITIES.map((priority) => (
          <Pressable
            key={priority}
            accessibilityRole="button"
            onPress={() => onChangePriority(priority)}
            style={[styles.priorityChip, recruit.boardPriority === priority ? styles.priorityChipActive : null]}
          >
            <Text style={[styles.priorityChipText, recruit.boardPriority === priority ? styles.priorityChipTextActive : null]}>{priority}</Text>
          </Pressable>
        ))}
      </View>

      <Pressable accessibilityRole="button" onPress={onToggleCompare} style={[styles.compareChip, isSelectedForCompare ? styles.compareChipActive : null]}>
        <Text style={[styles.compareChipText, isSelectedForCompare ? styles.compareChipTextActive : null]}>
          {isSelectedForCompare ? 'Selected For Compare' : 'Select For Compare'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#101013',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    padding: 14,
    gap: 10,
  },
  headerArea: {
    borderRadius: 14,
  },
  pressed: {
    transform: [{ scale: 0.99 }],
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  copy: {
    flex: 1,
    gap: 3,
  },
  name: {
    color: '#F5F5F7',
    fontSize: 15,
    fontWeight: '800',
  },
  meta: {
    color: '#94A3B8',
    fontSize: 11,
    lineHeight: 16,
  },
  rangeRow: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  info: {
    color: '#F5F5F7',
    fontSize: 11,
    fontWeight: '700',
  },
  line: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 12,
    lineHeight: 18,
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  priorityChip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#16161A',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  priorityChipActive: {
    backgroundColor: 'rgba(231,106,51,0.14)',
    borderColor: 'rgba(231,106,51,0.28)',
  },
  priorityChipText: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 11,
    fontWeight: '700',
  },
  priorityChipTextActive: {
    color: '#E76A33',
  },
  compareChip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#16161A',
    borderWidth: 1,
    borderColor: 'rgba(59,130,246,0.18)',
  },
  compareChipActive: {
    backgroundColor: 'rgba(59,130,246,0.14)',
    borderColor: 'rgba(59,130,246,0.28)',
  },
  compareChipText: {
    color: '#E76A33',
    fontSize: 11,
    fontWeight: '700',
  },
  compareChipTextActive: {
    color: '#DBEAFE',
  },
});
