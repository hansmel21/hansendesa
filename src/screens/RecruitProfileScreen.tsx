import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import AppShell from '../components/AppShell';
import {
  Bar,
  BigStat,
  BulletLine,
  C,
  GhostButton,
  Pill,
  PrimaryButton,
  ReferenceCard,
  ReferenceTopBar,
  SectionTitle,
} from '../components/RecruitingReference';
import { buildRecruitingContactViewModel } from '../engine/recruitingContactEngine';
import { buildDecisionResponseViewModel } from '../engine/recruitingDecisionResponseEngine';
import { buildDecisionStageViewModel } from '../engine/recruitingDecisionStageEngine';
import { getOfferForRecruit } from '../engine/recruitingOfferEngine';
import { buildOfferReadinessViewModel } from '../engine/recruitingOfferReadinessEngine';
import {
  canAddRecruitToOfferQueue,
  getOfferQueuePriority,
  getOfferQueueStatus,
  isRecruitInOfferQueue,
} from '../engine/recruitingOfferQueueEngine';
import { buildRecruitProfileViewModel } from '../engine/recruitingHubEngine';
import { getRecruitReadiness } from '../engine/recruitingReadinessEngine';
import type { CareerSave } from '../models/CareerSave';

interface RecruitProfileScreenProps {
  careerSave: CareerSave;
  recruitId: string | null;
  onBack: () => void;
  backButtonLabel?: string;
  onBackToDashboard: () => void;
  onOpenRecruitingBoard: () => void;
  onOpenRecruitingPursuit: () => void;
  onOpenRecruitingOffers: () => void;
  onOpenOfferQueue: () => void;
  onOpenOfferDraft: (recruitId: string) => void;
  onToggleWatchlist: (recruitId: string) => void;
  onScoutMore: (recruitId: string) => void;
  onStartRecruiting: (recruitId: string) => void;
  onContactRecruit: (recruitId: string) => void;
  onAddToOfferQueue: (recruitId: string) => void;
  onRemoveFromOfferQueue: (recruitId: string) => void;
  onSendOffer: (offerId: string) => void;
  onShowPlaceholderMessage: (message: string) => void;
  onOpenLegacyPrototype?: () => void;
  statusMessage?: string | null;
}

function getTone(label: string | null) {
  if (!label) return 'muted' as const;
  const lower = label.toLowerCase();
  if (lower.includes('ready') || lower.includes('interested') || lower.includes('positive')) return 'accent' as const;
  if (lower.includes('risk') || lower.includes('poor') || lower.includes('stalled') || lower.includes('losing')) return 'danger' as const;
  if (lower.includes('follow') || lower.includes('warm') || lower.includes('close')) return 'warn' as const;
  return 'muted' as const;
}

export default function RecruitProfileScreen({
  careerSave,
  recruitId,
  onBack,
  backButtonLabel = 'Back To Recruiting',
  onBackToDashboard,
  onOpenRecruitingBoard,
  onOpenRecruitingPursuit,
  onOpenRecruitingOffers,
  onOpenOfferQueue,
  onOpenOfferDraft,
  onToggleWatchlist,
  onScoutMore,
  onStartRecruiting,
  onContactRecruit,
  onAddToOfferQueue,
  onRemoveFromOfferQueue,
  onSendOffer,
  onShowPlaceholderMessage,
  onOpenLegacyPrototype,
  statusMessage,
}: RecruitProfileScreenProps) {
  const profile = useMemo(
    () => (recruitId ? buildRecruitProfileViewModel(careerSave, recruitId) : null),
    [careerSave, recruitId],
  );
  const readiness = useMemo(
    () => (recruitId ? getRecruitReadiness(careerSave, recruitId) : null),
    [careerSave, recruitId],
  );
  const contact = useMemo(
    () => (recruitId ? buildRecruitingContactViewModel(careerSave, recruitId) : null),
    [careerSave, recruitId],
  );
  const offerReadiness = useMemo(
    () => (recruitId ? buildOfferReadinessViewModel(careerSave, recruitId) : null),
    [careerSave, recruitId],
  );
  const offer = useMemo(
    () => (recruitId ? getOfferForRecruit(careerSave, recruitId) : null),
    [careerSave, recruitId],
  );
  const decisionStage = useMemo(
    () => (offer ? buildDecisionStageViewModel(careerSave, offer.offerId) : null),
    [careerSave, offer],
  );
  const decisionResponse = useMemo(
    () => (offer ? buildDecisionResponseViewModel(careerSave, offer.offerId) : null),
    [careerSave, offer],
  );
  const inQueue = useMemo(
    () => (recruitId ? isRecruitInOfferQueue(careerSave, recruitId) : false),
    [careerSave, recruitId],
  );
  const offerQueueStatus = useMemo(
    () => (recruitId && inQueue ? getOfferQueueStatus(careerSave, recruitId) : null),
    [careerSave, recruitId, inQueue],
  );
  const offerQueuePriority = useMemo(
    () => (recruitId && inQueue ? getOfferQueuePriority(careerSave, recruitId) : null),
    [careerSave, recruitId, inQueue],
  );
  const offerQueueEligibility = useMemo(
    () => (recruitId ? canAddRecruitToOfferQueue(careerSave, recruitId) : { canAdd: false, warning: null }),
    [careerSave, recruitId],
  );

  if (!profile) {
    return (
      <AppShell statusMessage={statusMessage}>
        <ReferenceTopBar title="Recruit Profile" eyebrow="Prospect unavailable" onBack={onBack} />
        <ReferenceCard>
          <Text style={styles.emptyText}>The selected recruit could not be found in the active recruiting pool.</Text>
        </ReferenceCard>
      </AppShell>
    );
  }

  const confidenceProgress = profile.confidenceLabel === 'Very High'
    ? 94
    : profile.confidenceLabel === 'High'
      ? 82
      : profile.confidenceLabel === 'Medium'
        ? 56
        : profile.confidenceLabel === 'Low'
          ? 34
          : 18;

  return (
    <AppShell statusMessage={statusMessage}>
      <ReferenceTopBar
        title={profile.name}
        eyebrow={`${profile.positionLabel} · ${profile.nationality} · Age ${profile.age}`}
        onBack={onBack}
      />

      <ReferenceCard padded={false}>
        <View style={styles.bigStatGrid}>
          <BigStat value={profile.estimatedOverallRange} label="Est. OVR" />
          <BigStat value={profile.estimatedPotentialRange} label="Est. POT" accent />
          <BigStat value={profile.confidenceLabel} label="Confidence" />
        </View>
        <View style={styles.progressWrap}>
          <Text style={styles.progressLabel}>Scouting progress</Text>
          <Bar value={confidenceProgress} />
        </View>
      </ReferenceCard>

      <SectionTitle>Read</SectionTitle>
      <ReferenceCard>
        <View style={styles.readBlock}>
          <Text style={[styles.subsectionLabel, { color: C.success }]}>Strengths</Text>
          {(profile.strengths.length ? profile.strengths : ['Additional scouting will surface reliable strengths.']).map((entry) => (
            <BulletLine key={`strength-${entry}`} text={entry} tone="success" />
          ))}
        </View>
        <View style={styles.readBlock}>
          <Text style={[styles.subsectionLabel, { color: C.danger }]}>Risks</Text>
          {(profile.weaknesses.length ? profile.weaknesses : ['No major risk flags have been isolated yet.']).map((entry) => (
            <BulletLine key={`risk-${entry}`} text={entry} tone="danger" />
          ))}
        </View>
      </ReferenceCard>

      <SectionTitle>Fit With {profile.selectedTeamName}</SectionTitle>
      <ReferenceCard>
        <View style={styles.fitRow}>
          <Text style={styles.fitKey}>Position need</Text>
          <Text style={styles.fitValue}>{profile.teamNeedMatches[0] || 'General roster fit'}</Text>
        </View>
        <View style={styles.fitRow}>
          <Text style={styles.fitKey}>Scheme match</Text>
          <Text style={styles.fitValue}>{profile.fitLabel}</Text>
        </View>
        <View style={styles.fitRow}>
          <Text style={styles.fitKey}>Board read</Text>
          <Text style={styles.fitValue}>{readiness?.label || 'Scout More First'}</Text>
        </View>
        <View style={styles.fitRowLast}>
          <Text style={styles.fitKey}>Offer path</Text>
          <Text style={styles.fitValue}>{offerReadiness?.label || 'Not Ready'}</Text>
        </View>
      </ReferenceCard>

      <View style={styles.primaryStack}>
        <PrimaryButton
          label={profile.isWatchlisted ? 'Remove from Recruiting Board' : 'Add to Recruiting Board'}
          sub={profile.priorityRecommendation}
          onPress={() => onToggleWatchlist(profile.recruitId)}
        />
        <GhostButton label="Scout More - assign follow-up" onPress={() => onScoutMore(profile.recruitId)} disabled={!profile.canScoutThisWeek} />
      </View>

      <SectionTitle>Actions</SectionTitle>
      <View style={styles.actionGrid}>
        <GhostButton
          label={contact ? contact.actionLabel : 'Start Recruiting'}
          onPress={() => {
            if (contact) {
              onContactRecruit(profile.recruitId);
            } else {
              onStartRecruiting(profile.recruitId);
            }
          }}
          disabled={contact ? !contact.canContactThisWeek : false}
        />
        <GhostButton
          label={inQueue ? 'Remove From Queue' : 'Add To Queue'}
          onPress={() => {
            if (inQueue) {
              onRemoveFromOfferQueue(profile.recruitId);
              return;
            }
            onAddToOfferQueue(profile.recruitId);
          }}
          disabled={!inQueue && !offerQueueEligibility.canAdd}
        />
        <GhostButton label="Open Offer Draft" onPress={() => onOpenOfferDraft(profile.recruitId)} />
        <GhostButton label="Recruiting Board" onPress={onOpenRecruitingBoard} />
      </View>

      <SectionTitle>Recruiting State</SectionTitle>
      <ReferenceCard>
        <View style={styles.stateRow}>
          <Pill label={contact?.status || 'Not Contacted'} tone={getTone(contact?.status || null)} />
          <Pill label={offerQueueStatus || 'No Queue Slot'} tone={getTone(offerQueueStatus)} />
          <Pill label={offer?.status || 'No Offer'} tone={getTone(offer?.status || null)} />
        </View>
        {contact ? <Text style={styles.note}>{contact.latestContactNote}</Text> : <Text style={styles.note}>No recruiting contact has been logged yet.</Text>}
        {offerQueuePriority ? <Text style={styles.subNote}>Queue Priority: {offerQueuePriority}</Text> : null}
        {offerQueueEligibility.warning ? <Text style={styles.warning}>{offerQueueEligibility.warning}</Text> : null}
        {decisionStage ? <Text style={styles.subNote}>Decision Stage: {decisionStage.decisionStage}</Text> : null}
        {decisionResponse ? <Text style={styles.subNote}>Closing Read: {decisionResponse.recommendedClosingAction}</Text> : null}
      </ReferenceCard>

      <View style={styles.secondaryStack}>
        <GhostButton label="Pursuit Dashboard" onPress={onOpenRecruitingPursuit} />
        <GhostButton label="Offer Queue" onPress={onOpenOfferQueue} />
        <GhostButton label="Offers · Decision" onPress={onOpenRecruitingOffers} />
        {offer?.status === 'Prepared' ? <GhostButton label="Send Offer" onPress={() => onSendOffer(offer.offerId)} /> : null}
        <GhostButton
          label={backButtonLabel}
          onPress={onBack}
        />
        <GhostButton label="Back To Dashboard" onPress={onBackToDashboard} />
        <GhostButton
          label="Offer Logic Notes"
          onPress={() => onShowPlaceholderMessage('Offers remain non-binding. This flow now mirrors the UI_UX layout while keeping the current recruiting simulation rules intact.')}
        />
        {__DEV__ && <GhostButton label="Open Legacy Prototype" onPress={onOpenLegacyPrototype} />}
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  bigStatGrid: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  progressWrap: {
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  progressLabel: {
    color: C.text2,
    fontSize: 11,
    fontFamily: 'monospace',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  readBlock: {
    marginBottom: 12,
  },
  subsectionLabel: {
    fontSize: 11,
    fontFamily: 'monospace',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  fitRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  fitRowLast: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    paddingTop: 8,
  },
  fitKey: {
    color: C.text2,
    fontSize: 11,
    fontFamily: 'monospace',
  },
  fitValue: {
    flex: 1,
    textAlign: 'right',
    color: C.text0,
    fontSize: 12,
    fontWeight: '600',
  },
  primaryStack: {
    gap: 10,
  },
  actionGrid: {
    gap: 10,
  },
  stateRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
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
  warning: {
    marginTop: 6,
    color: C.warn,
    fontSize: 11,
    lineHeight: 16,
  },
  secondaryStack: {
    gap: 10,
  },
  emptyText: {
    color: C.text1,
    fontSize: 13,
    lineHeight: 20,
  },
});
