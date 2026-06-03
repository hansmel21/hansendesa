import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import AppShell from '../components/AppShell';
import {
  C,
  ChoiceChips,
  GhostButton,
  Pill,
  PrimaryButton,
  ReferenceCard,
  ReferenceTopBar,
  SectionTitle,
} from '../components/RecruitingReference';
import { buildDecisionResponseViewModel } from '../engine/recruitingDecisionResponseEngine';
import { buildDecisionStageViewModel } from '../engine/recruitingDecisionStageEngine';
import {
  buildOfferDraftViewModel,
  getDefaultOfferDraftInput,
  type RecruitingOfferDraftInput,
} from '../engine/recruitingOfferEngine';
import type { CareerSave } from '../models/CareerSave';
import type {
  RecruitBoardPriority,
  RecruitingDevelopmentPitch,
  RecruitingOfferFollowUpType,
  RecruitingOfferPackageType,
  RecruitingPlayingTimePitch,
  RecruitingRolePromise,
} from '../models/Recruiting';

interface RecruitingOfferDraftScreenProps {
  careerSave: CareerSave;
  recruitId: string | null;
  onBack: () => void;
  backButtonLabel?: string;
  onOpenRecruitProfile: (recruitId: string) => void;
  onOpenRecruitingOffers: () => void;
  onSaveDraft: (recruitId: string, input: RecruitingOfferDraftInput) => void;
  onUpdateDraft: (offerId: string, input: RecruitingOfferDraftInput) => void;
  onMarkPrepared: (offerId: string) => void;
  onSendOffer: (offerId: string) => void;
  onWithdrawOffer: (offerId: string) => void;
  onFollowUpOffer: (offerId: string, type: RecruitingOfferFollowUpType) => void;
  onOpenLegacyPrototype?: () => void;
  statusMessage?: string | null;
}

const PACKAGE_TYPES: RecruitingOfferPackageType[] = [
  'Balanced Offer',
  'Development Focus',
  'Playing Time Focus',
  'Star Opportunity',
  'Long-Term Project',
  'Team Need Fit',
];

const PRIORITIES: RecruitBoardPriority[] = ['High', 'Medium', 'Low'];
const ROLE_PROMISES: RecruitingRolePromise[] = [
  'No Promise',
  'Rotation Opportunity',
  'Bench Role',
  'Future Starter Path',
  'Immediate Contributor',
];
const DEVELOPMENT_PITCHES: RecruitingDevelopmentPitch[] = [
  'Standard Development',
  'High Development Focus',
  'Long-Term Growth Plan',
  'Skill-Specific Development',
];
const PLAYING_TIME_PITCHES: RecruitingPlayingTimePitch[] = [
  'Earned Minutes',
  'Compete for Rotation',
  'Early Bench Minutes',
  'Potential Starter Minutes',
];

function ChoiceSection({
  title,
  value,
  options,
  onChange,
}: {
  title: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <>
      <SectionTitle>{title}</SectionTitle>
      <ChoiceChips options={options} value={value} onChange={onChange} />
    </>
  );
}

export default function RecruitingOfferDraftScreen({
  careerSave,
  recruitId,
  onBack,
  backButtonLabel = 'Back To Offer Queue',
  onOpenRecruitProfile,
  onOpenRecruitingOffers,
  onSaveDraft,
  onUpdateDraft,
  onMarkPrepared,
  onSendOffer,
  onWithdrawOffer,
  onFollowUpOffer,
  onOpenLegacyPrototype,
  statusMessage,
}: RecruitingOfferDraftScreenProps) {
  const defaultInput = useMemo(
    () => (recruitId ? getDefaultOfferDraftInput(careerSave, recruitId) : null),
    [careerSave, recruitId],
  );
  const [draftInput, setDraftInput] = useState<RecruitingOfferDraftInput | null>(defaultInput);

  useEffect(() => {
    setDraftInput(defaultInput);
  }, [defaultInput]);

  const draftView = useMemo(
    () => (recruitId && draftInput ? buildOfferDraftViewModel(careerSave, recruitId, draftInput) : null),
    [careerSave, recruitId, draftInput],
  );
  const decisionStage = useMemo(
    () => (draftView?.currentOffer ? buildDecisionStageViewModel(careerSave, draftView.currentOffer.offerId) : null),
    [careerSave, draftView],
  );
  const decisionResponse = useMemo(
    () => (draftView?.currentOffer ? buildDecisionResponseViewModel(careerSave, draftView.currentOffer.offerId) : null),
    [careerSave, draftView],
  );

  if (!draftView || !recruitId || !draftInput) {
    return (
      <AppShell statusMessage={statusMessage}>
        <ReferenceTopBar title="Offer Draft" eyebrow="Recruiting" onBack={onBack} />
        <ReferenceCard>
          <Text style={styles.emptyText}>The selected recruit could not be loaded for offer drafting.</Text>
        </ReferenceCard>
      </AppShell>
    );
  }

  const currentOffer = draftView.currentOffer;
  const canEdit = !currentOffer || currentOffer.status === 'Draft' || currentOffer.status === 'Prepared';
  const canMarkPrepared = Boolean(currentOffer && currentOffer.status === 'Draft');
  const canSend = Boolean(currentOffer && currentOffer.status === 'Prepared');
  const canWithdraw = Boolean(currentOffer && currentOffer.status !== 'Withdrawn');

  return (
    <AppShell statusMessage={statusMessage}>
      <ReferenceTopBar
        title="Offer Draft"
        eyebrow={`${draftView.recruitName} · ${draftView.positionLabel} · ${draftView.archetypeLabel}`}
        onBack={onBack}
      />

      <ReferenceCard>
        <Text style={styles.heroTitle}>{draftView.recruitName}</Text>
        <Text style={styles.heroSub}>
          {draftView.estimatedOverallRange} OVR · {draftView.estimatedPotentialRange} POT · {draftView.teamFitLabel}
        </Text>
        <View style={styles.stateRow}>
          <Pill label={draftView.offerReadinessLabel} tone="accent" />
          {currentOffer ? <Pill label={currentOffer.status} tone="warn" /> : <Pill label="No Offer Saved" tone="muted" />}
        </View>
        {decisionStage ? <Text style={styles.note}>Decision stage: {decisionStage.decisionStage}</Text> : null}
        {decisionResponse ? <Text style={styles.subNote}>Closing action: {decisionResponse.recommendedClosingAction}</Text> : null}
      </ReferenceCard>

      <ChoiceSection
        title="Package Type"
        value={draftInput.packageType}
        options={PACKAGE_TYPES}
        onChange={(value) => setDraftInput((current) => (current ? { ...current, packageType: value as RecruitingOfferPackageType } : current))}
      />
      <ChoiceSection
        title="Priority"
        value={draftInput.priority}
        options={PRIORITIES}
        onChange={(value) => setDraftInput((current) => (current ? { ...current, priority: value as RecruitBoardPriority } : current))}
      />
      <ChoiceSection
        title="Role Promise"
        value={draftInput.rolePromise}
        options={ROLE_PROMISES}
        onChange={(value) => setDraftInput((current) => (current ? { ...current, rolePromise: value as RecruitingRolePromise } : current))}
      />
      <ChoiceSection
        title="Development Pitch"
        value={draftInput.developmentPitch}
        options={DEVELOPMENT_PITCHES}
        onChange={(value) => setDraftInput((current) => (current ? { ...current, developmentPitch: value as RecruitingDevelopmentPitch } : current))}
      />
      <ChoiceSection
        title="Playing Time Pitch"
        value={draftInput.playingTimePitch}
        options={PLAYING_TIME_PITCHES}
        onChange={(value) => setDraftInput((current) => (current ? { ...current, playingTimePitch: value as RecruitingPlayingTimePitch } : current))}
      />

      <SectionTitle>Projected Impact</SectionTitle>
      <ReferenceCard>
        <View style={styles.fitRow}>
          <Text style={styles.fitKey}>Relationship</Text>
          <Text style={styles.fitValue}>{draftView.projectedImpact.relationshipImpact}</Text>
        </View>
        <View style={styles.fitRow}>
          <Text style={styles.fitKey}>Interest</Text>
          <Text style={styles.fitValue}>{draftView.projectedImpact.interestImpact}</Text>
        </View>
        <View style={styles.fitRow}>
          <Text style={styles.fitKey}>Risk</Text>
          <Text style={styles.fitValue}>{draftView.projectedImpact.risk}</Text>
        </View>
        <View style={styles.fitRowLast}>
          <Text style={styles.fitKey}>Board read</Text>
          <Text style={styles.fitValue}>{draftView.projectedImpact.boardRecommendation}</Text>
        </View>
      </ReferenceCard>

      <SectionTitle>Warnings</SectionTitle>
      <ReferenceCard>
        {draftView.warnings.length ? (
          draftView.warnings.map((warning) => (
            <Text key={warning} style={styles.warning}>
              {warning}
            </Text>
          ))
        ) : (
          <Text style={styles.emptyText}>No major warning flags stand out for this draft package.</Text>
        )}
      </ReferenceCard>

      <View style={styles.actionStack}>
        <PrimaryButton
          label={currentOffer ? 'Save Draft Changes' : 'Save Draft Offer'}
          sub={currentOffer ? 'Update the saved package' : 'Create the initial non-binding offer draft'}
          onPress={() => {
            if (currentOffer) {
              onUpdateDraft(currentOffer.offerId, draftInput);
              return;
            }
            onSaveDraft(recruitId, draftInput);
          }}
          disabled={!canEdit}
        />
        <GhostButton label="Mark As Prepared" onPress={() => currentOffer && onMarkPrepared(currentOffer.offerId)} disabled={!canMarkPrepared} />
        <GhostButton label="Send Offer" onPress={() => currentOffer && onSendOffer(currentOffer.offerId)} disabled={!canSend} />
        <GhostButton label="Follow Up" onPress={() => currentOffer && onFollowUpOffer(currentOffer.offerId, 'Check In')} disabled={!currentOffer} />
        <GhostButton label="Withdraw Offer" onPress={() => currentOffer && onWithdrawOffer(currentOffer.offerId)} disabled={!canWithdraw} />
        <GhostButton label="Recruit Profile" onPress={() => onOpenRecruitProfile(recruitId)} />
        <GhostButton label="Recruiting Offers" onPress={onOpenRecruitingOffers} />
        <GhostButton label={backButtonLabel} onPress={onBack} />
        {__DEV__ && <GhostButton label="Open Legacy Prototype" onPress={onOpenLegacyPrototype} />}
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  heroTitle: {
    color: C.text0,
    fontSize: 16,
    fontWeight: '700',
  },
  heroSub: {
    color: C.text2,
    fontSize: 11,
    fontFamily: 'monospace',
    marginTop: 2,
  },
  stateRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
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
  warning: {
    color: C.warn,
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 6,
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
