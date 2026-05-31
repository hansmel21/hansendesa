import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { RecruitingOfferQueueCardViewModel } from '../engine/recruitingOfferQueueEngine';
import type { RecruitBoardPriority } from '../models/Recruiting';
import OfferPreparationStatusBadge from './OfferPreparationStatusBadge';
import RecruitingOfferStatusBadge from './RecruitingOfferStatusBadge';

interface RecruitingOfferQueueCardProps {
  recruit: RecruitingOfferQueueCardViewModel;
  onOpenProfile: () => void;
  onRemove: () => void;
  onChangePriority: (priority: RecruitBoardPriority) => void;
  onOpenDraftOffer?: () => void;
}

const PRIORITIES: RecruitBoardPriority[] = ['High', 'Medium', 'Low'];

export default function RecruitingOfferQueueCard({
  recruit,
  onOpenProfile,
  onRemove,
  onChangePriority,
  onOpenDraftOffer,
}: RecruitingOfferQueueCardProps) {
  return (
    <View style={styles.card}>
      <Pressable accessibilityRole="button" onPress={onOpenProfile} style={({ pressed }) => [styles.headerArea, pressed ? styles.pressed : null]}>
        <View style={styles.header}>
          <View style={styles.copy}>
            <Text style={styles.name}>{recruit.name}</Text>
            <Text style={styles.meta}>{recruit.positionLabel} · {recruit.archetypeLabel}</Text>
            <Text style={styles.meta}>Relationship: {recruit.relationshipScore} · Momentum: {recruit.interestMomentum}</Text>
          </View>
          <OfferPreparationStatusBadge status={recruit.queueStatus} />
        </View>
      </Pressable>

      <Text style={styles.line}>Scouting Confidence: {recruit.scoutingConfidence}%</Text>
      <Text style={styles.line}>Offer Readiness: {recruit.offerReadinessLabel}</Text>
      {recruit.offerStatus ? (
        <View style={styles.offerStatusRow}>
          <Text style={styles.line}>Offer Status:</Text>
          <RecruitingOfferStatusBadge status={recruit.offerStatus} />
        </View>
      ) : null}
      <Text style={styles.line}>Planned Priority: {recruit.plannedOfferPriority}</Text>
      <Text style={styles.line}>Team Fit: {recruit.fitLabel}</Text>
      <Text style={styles.line}>Risk Note: {recruit.riskNote}</Text>
      <Text style={styles.line}>Suggested Next Step: {recruit.suggestedNextStep}</Text>

      {recruit.warnings.length ? (
        <View style={styles.warningList}>
          {recruit.warnings.map((warning) => (
            <Text key={warning} style={styles.warning}>• {warning}</Text>
          ))}
        </View>
      ) : null}

      {recruit.notes.length ? (
        <Text style={styles.note}>Queue Note: {recruit.notes[0]}</Text>
      ) : null}
      {recruit.draftWarning && !recruit.offerStatus ? (
        <Text style={styles.warning}>• {recruit.draftWarning}</Text>
      ) : null}

      <View style={styles.priorityRow}>
        {PRIORITIES.map((priority) => (
          <Pressable
            key={priority}
            accessibilityRole="button"
            onPress={() => onChangePriority(priority)}
            style={[styles.priorityChip, recruit.plannedOfferPriority === priority ? styles.priorityChipActive : null]}
          >
            <Text style={[styles.priorityChipText, recruit.plannedOfferPriority === priority ? styles.priorityChipTextActive : null]}>
              {priority}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.actionRow}>
        {onOpenDraftOffer ? (
          <Pressable accessibilityRole="button" onPress={onOpenDraftOffer} style={styles.actionChipNeutral}>
            <Text style={styles.actionChipNeutralText}>{recruit.offerStatus ? 'Open Offer' : 'Create Draft Offer'}</Text>
          </Pressable>
        ) : null}
        <Pressable accessibilityRole="button" onPress={onRemove} style={styles.actionChip}>
          <Text style={styles.actionChipText}>Remove From Queue</Text>
        </Pressable>
      </View>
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
  line: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 12,
    lineHeight: 18,
  },
  offerStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  warningList: {
    gap: 6,
  },
  warning: {
    color: '#E76A33',
    fontSize: 12,
    lineHeight: 18,
  },
  note: {
    color: '#F5F5F7',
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
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  actionChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#16161A',
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.18)',
  },
  actionChipText: {
    color: '#FCA5A5',
    fontSize: 11,
    fontWeight: '700',
  },
  actionChipNeutral: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#16161A',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  actionChipNeutralText: {
    color: '#F5F5F7',
    fontSize: 11,
    fontWeight: '700',
  },
});
