import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import Button from './Button';
import Card from './Card';
import RecruitingDecisionStageBadge from './RecruitingDecisionStageBadge';
import RecruitingDecisionResponseBadge from './RecruitingDecisionResponseBadge';
import RecruitingOfferStatusBadge from './RecruitingOfferStatusBadge';
import type { RecruitingOfferCardViewModel } from '../engine/recruitingOfferEngine';
import type { RecruitingDecisionResponse, RecruitingDecisionStage } from '../models/Recruiting';

interface RecruitingOfferCardProps {
  offer: RecruitingOfferCardViewModel;
  onOpenDraft: () => void;
  onOpenRecruitProfile: () => void;
  onSendOffer?: () => void;
}

export default function RecruitingOfferCard({
  offer,
  onOpenDraft,
  onOpenRecruitProfile,
  onSendOffer,
}: RecruitingOfferCardProps) {
  return (
    <Card title={offer.recruitName} subtitle={`${offer.positionLabel} · ${offer.archetypeLabel}`}>
      <View style={styles.header}>
        <RecruitingOfferStatusBadge status={offer.status} />
        <Text style={styles.meta}>Priority: {offer.priority}</Text>
        {offer.decisionStage ? <RecruitingDecisionStageBadge stage={offer.decisionStage as RecruitingDecisionStage} /> : null}
        {offer.decisionResponse ? <RecruitingDecisionResponseBadge response={offer.decisionResponse as RecruitingDecisionResponse} /> : null}
      </View>

      <Text style={styles.meta}>Package Type: {offer.packageType}</Text>
      <Text style={styles.meta}>Role Promise: {offer.rolePromise}</Text>
      <Text style={styles.meta}>Development Pitch: {offer.developmentPitch}</Text>
      <Text style={styles.meta}>Playing Time Pitch: {offer.playingTimePitch}</Text>
      <Text style={styles.meta}>Projected Risk: {offer.projectedImpact.risk}</Text>
      <Text style={styles.meta}>Board Recommendation: {offer.projectedImpact.boardRecommendation}</Text>
      {offer.reviewLabel ? <Text style={styles.meta}>Review Label: {offer.reviewLabel}</Text> : null}
      {offer.offerInterest != null ? <Text style={styles.meta}>Offer Interest: {offer.offerInterest}</Text> : null}
      {offer.projectedDecisionWindow ? <Text style={styles.meta}>Projected Decision Window: {offer.projectedDecisionWindow}</Text> : null}
      {offer.finalDecisionReadinessScore != null ? (
        <Text style={styles.meta}>Decision Readiness: {offer.finalDecisionReadinessScore}/100</Text>
      ) : null}
      {offer.closeReadinessLabel ? <Text style={styles.meta}>Close Readiness: {offer.closeReadinessLabel}</Text> : null}
      {offer.recommendedClosingAction ? <Text style={styles.meta}>Recommended Closing Action: {offer.recommendedClosingAction}</Text> : null}
      <Text style={styles.note}>{offer.latestNote}</Text>
      {offer.warning ? <Text style={styles.warning}>• {offer.warning}</Text> : null}

      <View style={styles.actions}>
        <Button label={offer.canEdit ? 'Open Draft / Edit' : 'Open Offer'} onPress={onOpenDraft} />
        <Button label="Recruit Profile" onPress={onOpenRecruitProfile} variant="secondary" />
        {offer.canSend && onSendOffer ? (
          <Button label="Send Offer" onPress={onSendOffer} variant="secondary" caption="Non-binding only. No commitment is created." />
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  meta: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 13,
    lineHeight: 20,
  },
  note: {
    color: '#F5F5F7',
    fontSize: 13,
    lineHeight: 20,
  },
  warning: {
    color: '#E76A33',
    fontSize: 13,
    lineHeight: 19,
  },
  actions: {
    gap: 10,
    marginTop: 4,
  },
});
