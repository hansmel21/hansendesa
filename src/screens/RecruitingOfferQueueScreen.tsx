import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import AppShell from '../components/AppShell';
import {
  C,
  GhostButton,
  MetricTile,
  Pill,
  PrimaryButton,
  ReferenceCard,
  ReferenceTopBar,
  SectionTitle,
} from '../components/RecruitingReference';
import { buildOfferQueueDashboard } from '../engine/recruitingOfferQueueEngine';
import type { CareerSave } from '../models/CareerSave';
import type { RecruitBoardPriority } from '../models/Recruiting';

interface RecruitingOfferQueueScreenProps {
  careerSave: CareerSave;
  onBackToRecruiting: () => void;
  onOpenRecruitingPursuit: () => void;
  onOpenRecruitingBoard: () => void;
  onOpenRecruitingOffers: () => void;
  onBackToDashboard: () => void;
  onOpenRecruitProfile: (recruitId: string) => void;
  onOpenOfferDraft: (recruitId: string) => void;
  onRemoveRecruit: (recruitId: string) => void;
  onUpdatePriority: (recruitId: string, priority: RecruitBoardPriority) => void;
  onOpenLegacyPrototype?: () => void;
  statusMessage?: string | null;
}

const PRIORITY_OPTIONS: RecruitBoardPriority[] = ['High', 'Medium', 'Low'];

function getTone(label: string | null) {
  if (!label) return 'muted' as const;
  const lower = label.toLowerCase();
  if (lower.includes('ready')) return 'accent' as const;
  if (lower.includes('risk')) return 'danger' as const;
  if (lower.includes('work') || lower.includes('preparing') || lower.includes('almost')) return 'warn' as const;
  return 'muted' as const;
}

export default function RecruitingOfferQueueScreen({
  careerSave,
  onBackToRecruiting,
  onOpenRecruitingPursuit,
  onOpenRecruitingBoard,
  onOpenRecruitingOffers,
  onBackToDashboard,
  onOpenRecruitProfile,
  onOpenOfferDraft,
  onRemoveRecruit,
  onUpdatePriority,
  onOpenLegacyPrototype,
  statusMessage,
}: RecruitingOfferQueueScreenProps) {
  const dashboard = useMemo(() => buildOfferQueueDashboard(careerSave), [careerSave]);

  if (!dashboard) {
    return (
      <AppShell statusMessage={statusMessage}>
        <ReferenceTopBar title="Offer Queue" eyebrow="Queue" onBack={onBackToRecruiting} />
        <ReferenceCard>
          <Text style={styles.emptyText}>No selected team is available for the offer queue.</Text>
        </ReferenceCard>
      </AppShell>
    );
  }

  return (
    <AppShell statusMessage={statusMessage}>
      <ReferenceTopBar
        title="Offer Queue"
        eyebrow={`${dashboard.teamName} · Season ${dashboard.season} · Week ${dashboard.week}`}
        onBack={onBackToRecruiting}
      />

      <View style={styles.metricRow}>
        <MetricTile value={dashboard.summary.totalQueued} label="Queued" />
        <MetricTile value={dashboard.summary.readyForOfferCount} label="Ready" accent />
        <MetricTile value={dashboard.summary.highRiskCount} label="High Risk" />
      </View>

      <SectionTitle>Queued Recruits</SectionTitle>
      <View style={styles.listStack}>
        {dashboard.recruits.length ? (
          dashboard.recruits.map((recruit) => (
            <ReferenceCard key={recruit.recruitId} onPress={() => onOpenRecruitProfile(recruit.recruitId)}>
              <View style={styles.cardHeader}>
                <View style={styles.cardCopy}>
                  <Text style={styles.playerName}>{recruit.name}</Text>
                  <Text style={styles.playerMeta}>
                    {recruit.positionLabel} · {recruit.archetypeLabel}
                  </Text>
                </View>
                <Pill label={recruit.queueStatus} tone={getTone(recruit.queueStatus)} />
              </View>

              <View style={styles.metaGrid}>
                <View style={styles.metaBox}>
                  <Text style={styles.metaLabel}>Fit</Text>
                  <Text style={styles.metaValue}>{recruit.fitLabel}</Text>
                </View>
                <View style={styles.metaBox}>
                  <Text style={styles.metaLabel}>Readiness</Text>
                  <Text style={styles.metaValue}>{recruit.offerReadinessLabel}</Text>
                </View>
                <View style={styles.metaBox}>
                  <Text style={styles.metaLabel}>Offer</Text>
                  <Text style={styles.metaValue}>{recruit.offerStatus || 'None'}</Text>
                </View>
              </View>

              <Text style={styles.note}>{recruit.suggestedNextStep}</Text>
              {recruit.warnings.length ? <Text style={styles.warning}>{recruit.warnings[0]}</Text> : null}

              <View style={styles.priorityRow}>
                {PRIORITY_OPTIONS.map((priority) => {
                  const active = recruit.plannedOfferPriority === priority;
                  return (
                    <Pressable
                      key={priority}
                      onPress={() => onUpdatePriority(recruit.recruitId, priority)}
                      style={({ pressed }) => [styles.priorityButton, active ? styles.priorityButtonActive : null, pressed ? styles.pressed : null]}
                    >
                      <Text style={[styles.priorityButtonText, active ? styles.priorityButtonTextActive : null]}>
                        {priority}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.actionRow}>
                <View style={styles.actionColumn}>
                  <GhostButton label="Draft Offer" onPress={() => onOpenOfferDraft(recruit.recruitId)} disabled={!recruit.canCreateDraftOffer} />
                </View>
                <View style={styles.actionColumn}>
                  <GhostButton label="Remove" onPress={() => onRemoveRecruit(recruit.recruitId)} />
                </View>
              </View>
            </ReferenceCard>
          ))
        ) : (
          <ReferenceCard>
            <Text style={styles.emptyText}>No recruits are in the offer queue yet.</Text>
          </ReferenceCard>
        )}
      </View>

      <View style={styles.actionStack}>
        <PrimaryButton label="Open Recruiting Offers" sub="Prepared, sent, and under review" onPress={onOpenRecruitingOffers} />
        <GhostButton label="Active Pursuit" onPress={onOpenRecruitingPursuit} />
        <GhostButton label="Recruiting Board" onPress={onOpenRecruitingBoard} />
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
  listStack: {
    gap: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
  metaGrid: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  metaBox: {
    flex: 1,
    backgroundColor: C.bg3,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 3,
  },
  metaLabel: {
    color: C.text2,
    fontSize: 9,
    fontFamily: 'monospace',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  metaValue: {
    color: C.text0,
    fontSize: 11,
    fontWeight: '700',
  },
  note: {
    marginTop: 12,
    color: C.text1,
    fontSize: 12,
    lineHeight: 18,
  },
  warning: {
    marginTop: 6,
    color: C.warn,
    fontSize: 11,
    lineHeight: 16,
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  priorityButton: {
    flex: 1,
    minHeight: 34,
    borderRadius: 10,
    backgroundColor: C.bg2,
    borderWidth: 1,
    borderColor: C.line,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  priorityButtonActive: {
    backgroundColor: C.accent,
    borderColor: C.accent,
  },
  priorityButtonText: {
    color: C.text1,
    fontSize: 11,
    fontWeight: '700',
  },
  priorityButtonTextActive: {
    color: C.bg0,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  actionColumn: {
    flex: 1,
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
