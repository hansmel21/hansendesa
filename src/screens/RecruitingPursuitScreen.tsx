import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import AppShell from '../components/AppShell';
import {
  Bar,
  C,
  GhostButton,
  Pill,
  PrimaryButton,
  ReferenceCard,
  ReferenceTopBar,
  SectionTitle,
} from '../components/RecruitingReference';
import { buildRecruitingPursuitDashboard, type RecruitingPursuitCardViewModel } from '../engine/recruitingPursuitEngine';
import type { CareerSave } from '../models/CareerSave';

interface RecruitingPursuitScreenProps {
  careerSave: CareerSave;
  onBackToRecruiting: () => void;
  onOpenRecruitingBoard: () => void;
  onOpenOfferQueue: () => void;
  onOpenRecruitingOffers: () => void;
  onBackToDashboard: () => void;
  onOpenRecruitProfile: (recruitId: string) => void;
  onAddToOfferQueue: (recruitId: string) => void;
  onRemoveFromOfferQueue: (recruitId: string) => void;
  onOpenLegacyPrototype?: () => void;
  statusMessage?: string | null;
}

function getStatusTone(label: string | null) {
  if (!label) return 'muted' as const;
  const lower = label.toLowerCase();
  if (lower.includes('warm') || lower.includes('ready') || lower.includes('positive')) return 'accent' as const;
  if (lower.includes('stalled') || lower.includes('risk') || lower.includes('losing')) return 'danger' as const;
  if (lower.includes('follow') || lower.includes('close')) return 'warn' as const;
  return 'muted' as const;
}

function PursuitCard({
  target,
  onOpenRecruitProfile,
  onAddToOfferQueue,
  onRemoveFromOfferQueue,
}: {
  target: RecruitingPursuitCardViewModel;
  onOpenRecruitProfile: (recruitId: string) => void;
  onAddToOfferQueue: (recruitId: string) => void;
  onRemoveFromOfferQueue: (recruitId: string) => void;
}) {
  const interestValue = Math.max(0, Math.min(100, target.relationshipScore + target.interestMomentum));
  return (
    <ReferenceCard onPress={() => onOpenRecruitProfile(target.recruitId)}>
      <View style={styles.cardHeader}>
        <View style={styles.cardCopy}>
          <Text style={styles.playerName}>{target.name}</Text>
          <Text style={styles.playerMeta}>
            {target.positionLabel} · {target.archetypeLabel}
          </Text>
        </View>
        <Pill label={target.contactStatus} tone={getStatusTone(target.contactStatus)} />
      </View>

      <View style={styles.pipelineRow}>
        <View style={styles.pipelineLabelWrap}>
          <Text style={styles.pipelineLabel}>Pursuit</Text>
        </View>
        <View style={styles.pipelineBarWrap}>
          <Bar value={interestValue} color={target.isVeryClose ? C.accent : target.isDecisionStalled ? C.danger : C.success} />
        </View>
        <Text style={styles.pipelineValue}>{interestValue}%</Text>
      </View>

      <View style={styles.metaGrid}>
        <View style={styles.metaBox}>
          <Text style={styles.metaLabel}>Priority</Text>
          <Text style={styles.metaValue}>{target.boardPriority}</Text>
        </View>
        <View style={styles.metaBox}>
          <Text style={styles.metaLabel}>Fit</Text>
          <Text style={styles.metaValue}>{target.fitLabel}</Text>
        </View>
        <View style={styles.metaBox}>
          <Text style={styles.metaLabel}>Offer</Text>
          <Text style={styles.metaValue}>{target.offerReadinessLabel}</Text>
        </View>
      </View>

      <Text style={styles.note}>{target.latestContactNote}</Text>
      {target.suggestedFollowUpAction ? <Text style={styles.subNote}>Next: {target.suggestedFollowUpAction}</Text> : null}

      <View style={styles.actionRow}>
        {target.isInOfferQueue ? (
          <GhostButton label="Remove From Queue" onPress={() => onRemoveFromOfferQueue(target.recruitId)} />
        ) : (
          <GhostButton
            label="Add To Queue"
            onPress={() => onAddToOfferQueue(target.recruitId)}
            disabled={!target.canAddToOfferQueue}
          />
        )}
      </View>
    </ReferenceCard>
  );
}

function PursuitSection({
  title,
  items,
  onOpenRecruitProfile,
  onAddToOfferQueue,
  onRemoveFromOfferQueue,
}: {
  title: string;
  items: RecruitingPursuitCardViewModel[];
  onOpenRecruitProfile: (recruitId: string) => void;
  onAddToOfferQueue: (recruitId: string) => void;
  onRemoveFromOfferQueue: (recruitId: string) => void;
}) {
  if (!items.length) {
    return null;
  }

  return (
    <>
      <SectionTitle>{title}</SectionTitle>
      <View style={styles.listStack}>
        {items.map((item) => (
          <PursuitCard
            key={item.recruitId}
            target={item}
            onOpenRecruitProfile={onOpenRecruitProfile}
            onAddToOfferQueue={onAddToOfferQueue}
            onRemoveFromOfferQueue={onRemoveFromOfferQueue}
          />
        ))}
      </View>
    </>
  );
}

export default function RecruitingPursuitScreen({
  careerSave,
  onBackToRecruiting,
  onOpenRecruitingBoard,
  onOpenOfferQueue,
  onOpenRecruitingOffers,
  onBackToDashboard,
  onOpenRecruitProfile,
  onAddToOfferQueue,
  onRemoveFromOfferQueue,
  onOpenLegacyPrototype,
  statusMessage,
}: RecruitingPursuitScreenProps) {
  const dashboard = useMemo(() => buildRecruitingPursuitDashboard(careerSave), [careerSave]);

  if (!dashboard) {
    return (
      <AppShell statusMessage={statusMessage}>
        <ReferenceTopBar title="Pursuit" eyebrow="Recruiting" onBack={onBackToRecruiting} />
        <ReferenceCard>
          <Text style={styles.emptyText}>No selected team is available for recruiting pursuit planning.</Text>
        </ReferenceCard>
      </AppShell>
    );
  }

  return (
    <AppShell statusMessage={statusMessage}>
      <ReferenceTopBar
        title="Pursuit"
        eyebrow={`${dashboard.teamName} · Season ${dashboard.season} · Week ${dashboard.week}`}
        onBack={onBackToRecruiting}
      />

      <ReferenceCard padded={false}>
        <View style={styles.stageGrid}>
          <View style={styles.stageBlock}>
            <Text style={styles.stageValue}>{dashboard.summary.activeRecruitCount}</Text>
            <Text style={styles.stageLabel}>Watching</Text>
          </View>
          <View style={styles.stageBlock}>
            <Text style={[styles.stageValue, styles.stageAccent]}>{dashboard.summary.warmLeadsCount}</Text>
            <Text style={styles.stageLabel}>Pursuit</Text>
          </View>
          <View style={styles.stageBlock}>
            <Text style={[styles.stageValue, styles.stageAccent]}>{dashboard.offerReadyCount}</Text>
            <Text style={styles.stageLabel}>Queue</Text>
          </View>
          <View style={styles.stageBlockNoBorder}>
            <Text style={styles.stageValue}>{dashboard.suggestedNextWeekFocus.length}</Text>
            <Text style={styles.stageLabel}>Focus</Text>
          </View>
        </View>
      </ReferenceCard>

      <SectionTitle>Suggested Focus</SectionTitle>
      <ReferenceCard>
        {dashboard.suggestedNextWeekFocus.length ? (
          dashboard.suggestedNextWeekFocus.slice(0, 4).map((target) => (
            <View key={target.recruitId} style={styles.focusRow}>
              <View style={styles.cardCopy}>
                <Text style={styles.playerName}>{target.name}</Text>
                <Text style={styles.playerMeta}>{target.suggestedAction}</Text>
              </View>
              <Pill label={target.offerReadinessLabel} tone={getStatusTone(target.offerReadinessLabel)} />
            </View>
          ))
        ) : (
          <Text style={styles.emptyText}>No focus targets stand out yet.</Text>
        )}
      </ReferenceCard>

      <PursuitSection
        title="Warm Leads"
        items={dashboard.warmLeads}
        onOpenRecruitProfile={onOpenRecruitProfile}
        onAddToOfferQueue={onAddToOfferQueue}
        onRemoveFromOfferQueue={onRemoveFromOfferQueue}
      />
      <PursuitSection
        title="Need Follow-Up"
        items={dashboard.needsFollowUp}
        onOpenRecruitProfile={onOpenRecruitProfile}
        onAddToOfferQueue={onAddToOfferQueue}
        onRemoveFromOfferQueue={onRemoveFromOfferQueue}
      />
      <PursuitSection
        title="Stalled Targets"
        items={dashboard.stalledTargets}
        onOpenRecruitProfile={onOpenRecruitProfile}
        onAddToOfferQueue={onAddToOfferQueue}
        onRemoveFromOfferQueue={onRemoveFromOfferQueue}
      />

      <View style={styles.actionStack}>
        <PrimaryButton label="Review Offer Queue" sub="Convert warm leads into offers" onPress={onOpenOfferQueue} />
        <GhostButton label="Recruiting Board" onPress={onOpenRecruitingBoard} />
        <GhostButton label="Offers · Decision" onPress={onOpenRecruitingOffers} />
        <GhostButton label="Back To Dashboard" onPress={onBackToDashboard} />
        {__DEV__ && <GhostButton label="Open Legacy Prototype" onPress={onOpenLegacyPrototype} />}
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  stageGrid: {
    flexDirection: 'row',
  },
  stageBlock: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRightWidth: 1,
    borderRightColor: C.line,
  },
  stageBlockNoBorder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
  },
  stageValue: {
    color: C.text0,
    fontSize: 18,
    fontWeight: '500',
    fontFamily: 'monospace',
  },
  stageAccent: {
    color: C.accent,
  },
  stageLabel: {
    color: C.text2,
    fontSize: 10,
    fontFamily: 'monospace',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 4,
  },
  focusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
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
  pipelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  pipelineLabelWrap: {
    minWidth: 56,
  },
  pipelineLabel: {
    color: C.text2,
    fontSize: 10,
    fontFamily: 'monospace',
    textTransform: 'uppercase',
  },
  pipelineBarWrap: {
    flex: 1,
  },
  pipelineValue: {
    minWidth: 36,
    textAlign: 'right',
    color: C.text1,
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
  subNote: {
    marginTop: 6,
    color: C.text2,
    fontSize: 10,
    fontFamily: 'monospace',
  },
  actionRow: {
    marginTop: 12,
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
