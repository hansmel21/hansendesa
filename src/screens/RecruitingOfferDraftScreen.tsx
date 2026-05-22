import React, { useEffect, useMemo, useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import Button from '../components/Button';
import Card from '../components/Card';
import RecruitingDecisionResponseActionCard from '../components/RecruitingDecisionResponseActionCard';
import RecruitingDecisionResponseCard from '../components/RecruitingDecisionResponseCard';
import RecruitingDecisionStageCard from '../components/RecruitingDecisionStageCard';
import RecruitingDecisionTimeline from '../components/RecruitingDecisionTimeline';
import RecruitingOfferFollowUpCard from '../components/RecruitingOfferFollowUpCard';
import RecruitingOfferImpactCard from '../components/RecruitingOfferImpactCard';
import RecruitingOfferPackageCard from '../components/RecruitingOfferPackageCard';
import RecruitingOfferResponseCard from '../components/RecruitingOfferResponseCard';
import RecruitingOfferReviewTimeline from '../components/RecruitingOfferReviewTimeline';
import RecruitingOfferStatusBadge from '../components/RecruitingOfferStatusBadge';
import { buildDecisionResponseViewModel } from '../engine/recruitingDecisionResponseEngine';
import { buildDecisionStageViewModel } from '../engine/recruitingDecisionStageEngine';
import { buildFollowUpViewModel } from '../engine/recruitingOfferFollowUpEngine';
import {
  buildOfferDraftViewModel,
  getDefaultOfferDraftInput,
  type RecruitingOfferDraftInput,
} from '../engine/recruitingOfferEngine';
import type { CareerSave } from '../models/CareerSave';
import type {
  RecruitBoardPriority,
  RecruitingDevelopmentPitch,
  RecruitingOfferPackageType,
  RecruitingOfferFollowUpType,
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
  onOpenLegacyPrototype: () => void;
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
  const followUpView = useMemo(
    () => (draftView?.currentOffer ? buildFollowUpViewModel(careerSave, draftView.currentOffer.offerId) : null),
    [careerSave, draftView],
  );
  const decisionStageView = useMemo(
    () => (draftView?.currentOffer ? buildDecisionStageViewModel(careerSave, draftView.currentOffer.offerId) : null),
    [careerSave, draftView],
  );
  const decisionResponseView = useMemo(
    () => (draftView?.currentOffer ? buildDecisionResponseViewModel(careerSave, draftView.currentOffer.offerId) : null),
    [careerSave, draftView],
  );

  if (!draftView || !recruitId || !draftInput) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.shell}>
          <Card title="Recruiting Offer Draft">
            <Text style={styles.empty}>The selected recruit could not be loaded for offer drafting.</Text>
          </Card>
          <Card title="Actions">
            <Button label={backButtonLabel} onPress={onBack} />
            <Button label="Open Legacy Prototype" onPress={onOpenLegacyPrototype} variant="secondary" />
          </Card>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const currentOffer = draftView.currentOffer;
  const canEdit = !currentOffer || currentOffer.status === 'Draft' || currentOffer.status === 'Prepared';
  const canMarkPrepared = Boolean(currentOffer && currentOffer.status === 'Draft');
  const canSend = Boolean(currentOffer && currentOffer.status === 'Prepared');
  const canWithdraw = Boolean(currentOffer && currentOffer.status !== 'Withdrawn');

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.shell} showsVerticalScrollIndicator={false}>
        <Card title="Offer Draft" subtitle={`${draftView.recruitName} · ${draftView.positionLabel} · ${draftView.archetypeLabel}`}>
          <Text style={styles.meta}>Estimated Overall: {draftView.estimatedOverallRange}</Text>
          <Text style={styles.meta}>Estimated Potential: {draftView.estimatedPotentialRange}</Text>
          <Text style={styles.meta}>Scouting Confidence: {draftView.scoutingConfidence}</Text>
          <Text style={styles.meta}>Relationship Score: {draftView.relationshipScore}</Text>
          <Text style={styles.meta}>Interest Momentum: {draftView.interestMomentum}</Text>
          <Text style={styles.meta}>Offer Readiness: {draftView.offerReadinessLabel}</Text>
          <Text style={styles.meta}>Team Fit: {draftView.teamFitLabel}</Text>
          <Text style={styles.meta}>
            Team Needs Matched: {draftView.teamNeedMatches.length ? draftView.teamNeedMatches.join(' · ') : 'General roster fit'}
          </Text>
          {currentOffer ? (
            <View style={styles.badgeRow}>
              <RecruitingOfferStatusBadge status={currentOffer.status} />
              <Text style={styles.meta}>Current Offer Status</Text>
            </View>
          ) : null}
        </Card>

        <RecruitingOfferPackageCard
          title="Package Type"
          subtitle="Shape the tone of the non-binding offer package."
          options={PACKAGE_TYPES}
          selected={draftInput.packageType}
          onSelect={(value) => setDraftInput((current) => current ? { ...current, packageType: value as RecruitingOfferPackageType } : current)}
        />

        <RecruitingOfferPackageCard
          title="Priority"
          subtitle="This is internal queue urgency only."
          options={PRIORITIES}
          selected={draftInput.priority}
          onSelect={(value) => setDraftInput((current) => current ? { ...current, priority: value as RecruitBoardPriority } : current)}
        />

        <RecruitingOfferPackageCard
          title="Role Promise"
          subtitle="Do not over-promise if the fit or relationship is still shaky."
          options={ROLE_PROMISES}
          selected={draftInput.rolePromise}
          onSelect={(value) => setDraftInput((current) => current ? { ...current, rolePromise: value as RecruitingRolePromise } : current)}
        />

        <RecruitingOfferPackageCard
          title="Development Pitch"
          subtitle="This remains descriptive only. No player development changes are applied."
          options={DEVELOPMENT_PITCHES}
          selected={draftInput.developmentPitch}
          onSelect={(value) => setDraftInput((current) => current ? { ...current, developmentPitch: value as RecruitingDevelopmentPitch } : current)}
        />

        <RecruitingOfferPackageCard
          title="Playing Time Pitch"
          subtitle="Keep the pitch realistic relative to roster need and offer readiness."
          options={PLAYING_TIME_PITCHES}
          selected={draftInput.playingTimePitch}
          onSelect={(value) => setDraftInput((current) => current ? { ...current, playingTimePitch: value as RecruitingPlayingTimePitch } : current)}
        />

        <RecruitingOfferImpactCard impact={draftView.projectedImpact} />

        {currentOffer && followUpView ? (
          <>
            {decisionStageView ? <RecruitingDecisionStageCard decisionStage={decisionStageView} /> : null}
            {decisionResponseView ? (
              <>
                <RecruitingDecisionResponseCard response={decisionResponseView} />
                <RecruitingDecisionResponseActionCard
                  response={decisionResponseView}
                  history={(currentOffer.reviewState?.decisionResponseHistory || []).slice(0, 4)}
                />
              </>
            ) : null}
            <RecruitingOfferResponseCard followUp={followUpView} />
            <RecruitingOfferFollowUpCard
              followUp={followUpView}
              onFollowUp={(type) => onFollowUpOffer(currentOffer.offerId, type)}
            />
            <RecruitingOfferReviewTimeline offer={currentOffer} />
            <RecruitingDecisionTimeline offer={currentOffer} />
          </>
        ) : null}

        <Card title="Offer Warnings" subtitle="Non-binding planning guardrails.">
          {draftView.warnings.length ? (
            draftView.warnings.map((warning) => (
              <Text key={warning} style={styles.warning}>
                • {warning}
              </Text>
            ))
          ) : (
            <Text style={styles.note}>No major warning flags stand out for this draft package.</Text>
          )}
        </Card>

        <Card title="Draft Actions">
          <Button
            label={currentOffer ? 'Save Draft Changes' : 'Save Draft Offer'}
            onPress={() => {
              if (currentOffer) {
                onUpdateDraft(currentOffer.offerId, draftInput);
                return;
              }
              onSaveDraft(recruitId, draftInput);
            }}
            disabled={!canEdit}
            caption={currentOffer ? 'Update the saved draft or prepared package.' : 'Create the initial non-binding offer draft.'}
          />
          <Button
            label="Mark As Prepared"
            onPress={() => currentOffer && onMarkPrepared(currentOffer.offerId)}
            disabled={!canMarkPrepared}
            variant="secondary"
            caption="Prepared offers can be sent, but still do not create commitments."
          />
          <Button
            label="Send Offer"
            onPress={() => currentOffer && onSendOffer(currentOffer.offerId)}
            disabled={!canSend}
            variant="secondary"
            caption="Send as non-binding only. No acceptance or signing is possible yet."
          />
          <Button
            label="Withdraw Offer"
            onPress={() => currentOffer && onWithdrawOffer(currentOffer.offerId)}
            disabled={!canWithdraw}
            variant="secondary"
          />
        </Card>

        <Card title="Actions">
          <Button label={backButtonLabel} onPress={onBack} />
          <Button label="Recruiting Offers" onPress={onOpenRecruitingOffers} variant="secondary" />
          <Button label="Recruit Profile" onPress={() => onOpenRecruitProfile(recruitId)} variant="secondary" />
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
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  warning: {
    color: '#F5A623',
    fontSize: 13,
    lineHeight: 20,
  },
  note: {
    color: '#D7E6FF',
    fontSize: 13,
    lineHeight: 20,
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
