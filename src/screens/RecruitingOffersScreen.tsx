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
import { buildRecruitingOffersDashboard } from '../engine/recruitingOfferEngine';
import type { CareerSave } from '../models/CareerSave';
import type { RecruitingOfferFollowUpType } from '../models/Recruiting';

interface RecruitingOffersScreenProps {
  careerSave: CareerSave;
  onBackToRecruiting: () => void;
  onOpenOfferQueue: () => void;
  onBackToDashboard: () => void;
  onOpenOfferDraft: (recruitId: string) => void;
  onOpenRecruitProfile: (recruitId: string) => void;
  onSendOffer: (offerId: string) => void;
  onFollowUpOffer: (offerId: string, type: RecruitingOfferFollowUpType) => void;
  onOpenLegacyPrototype?: () => void;
  statusMessage?: string | null;
}

function getTone(label: string | null) {
  if (!label) return 'muted' as const;
  const lower = label.toLowerCase();
  if (lower.includes('prepared') || lower.includes('positive') || lower.includes('very interested')) return 'accent' as const;
  if (lower.includes('follow') || lower.includes('review') || lower.includes('considering')) return 'warn' as const;
  if (lower.includes('cool') || lower.includes('negative') || lower.includes('rejected')) return 'danger' as const;
  return 'muted' as const;
}

export default function RecruitingOffersScreen({
  careerSave,
  onBackToRecruiting,
  onOpenOfferQueue,
  onBackToDashboard,
  onOpenOfferDraft,
  onOpenRecruitProfile,
  onSendOffer,
  onFollowUpOffer,
  onOpenLegacyPrototype,
  statusMessage,
}: RecruitingOffersScreenProps) {
  const dashboard = useMemo(() => buildRecruitingOffersDashboard(careerSave), [careerSave]);

  if (!dashboard) {
    return (
      <AppShell statusMessage={statusMessage}>
        <ReferenceTopBar title="Offers" eyebrow="Pursuit · Decision" onBack={onBackToRecruiting} />
        <ReferenceCard>
          <Text style={styles.emptyText}>No selected team is available for recruiting offers.</Text>
        </ReferenceCard>
      </AppShell>
    );
  }

  return (
    <AppShell statusMessage={statusMessage}>
      <ReferenceTopBar
        title="Offers"
        eyebrow={`${dashboard.teamName} · Season ${dashboard.season} · Week ${dashboard.week}`}
        onBack={onBackToRecruiting}
      />

      <ReferenceCard padded={false}>
        <View style={styles.stageGrid}>
          <View style={styles.stageBlock}>
            <Text style={styles.stageValue}>{dashboard.summary.draftCount}</Text>
            <Text style={styles.stageLabel}>Draft</Text>
          </View>
          <View style={styles.stageBlock}>
            <Text style={[styles.stageValue, styles.stageAccent]}>{dashboard.summary.preparedCount}</Text>
            <Text style={styles.stageLabel}>Prepared</Text>
          </View>
          <View style={styles.stageBlock}>
            <Text style={[styles.stageValue, styles.stageAccent]}>{dashboard.summary.underReviewCount}</Text>
            <Text style={styles.stageLabel}>Review</Text>
          </View>
          <View style={styles.stageBlockNoBorder}>
            <Text style={styles.stageValue}>{dashboard.summary.offersNearDecisionCount}</Text>
            <Text style={styles.stageLabel}>Decision</Text>
          </View>
        </View>
      </ReferenceCard>

      <View style={styles.metricRow}>
        <MetricTile value={dashboard.summary.needsFollowUpCount} label="Follow-Up" />
        <MetricTile value={dashboard.summary.veryCloseOffersCount} label="Very Close" accent />
        <MetricTile value={dashboard.summary.offersNeedingReassuranceCount} label="Reassure" />
      </View>

      <SectionTitle>Active Offers</SectionTitle>
      <View style={styles.listStack}>
        {dashboard.offers.length ? (
          dashboard.offers.map((offer) => (
            <ReferenceCard key={offer.offerId} onPress={() => onOpenRecruitProfile(offer.recruitId)}>
              <View style={styles.cardHeader}>
                <View style={styles.cardCopy}>
                  <Text style={styles.playerName}>{offer.recruitName}</Text>
                  <Text style={styles.playerMeta}>
                    Stage · {offer.decisionStage || offer.status} · {offer.positionLabel}
                  </Text>
                </View>
                <Pill label={offer.status} tone={getTone(offer.status)} />
              </View>

              <View style={styles.metaGrid}>
                <View style={styles.metaBox}>
                  <Text style={styles.metaLabel}>Package</Text>
                  <Text style={styles.metaValue}>{offer.packageType}</Text>
                </View>
                <View style={styles.metaBox}>
                  <Text style={styles.metaLabel}>Role</Text>
                  <Text style={styles.metaValue}>{offer.rolePromise}</Text>
                </View>
                <View style={styles.metaBox}>
                  <Text style={styles.metaLabel}>Close</Text>
                  <Text style={styles.metaValue}>{offer.closeReadinessLabel || 'Building'}</Text>
                </View>
              </View>

              <Text style={styles.note}>{offer.latestNote}</Text>
              {offer.recommendedClosingAction ? <Text style={styles.subNote}>Next: {offer.recommendedClosingAction}</Text> : null}

              <View style={styles.actionRow}>
                <View style={styles.actionColumn}>
                  <GhostButton label="Adjust" onPress={() => onOpenOfferDraft(offer.recruitId)} />
                </View>
                <View style={styles.actionColumn}>
                  <GhostButton label="Follow Up" onPress={() => onFollowUpOffer(offer.offerId, 'Check In')} />
                </View>
                {offer.canSend ? (
                  <View style={styles.actionColumn}>
                    <GhostButton label="Send" onPress={() => onSendOffer(offer.offerId)} />
                  </View>
                ) : null}
              </View>
            </ReferenceCard>
          ))
        ) : (
          <ReferenceCard>
            <Text style={styles.emptyText}>No saved offers yet.</Text>
          </ReferenceCard>
        )}
      </View>

      <View style={styles.actionStack}>
        <PrimaryButton label="Open Offer Queue" sub="Draft new packages from queued targets" onPress={onOpenOfferQueue} />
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
    fontSize: 15,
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
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: C.line,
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
