import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import Button from './Button';
import Card from './Card';
import OfferPreparationStatusBadge from './OfferPreparationStatusBadge';
import RecruitingContactStatusBadge from './RecruitingContactStatusBadge';
import RecruitingDecisionResponseBadge from './RecruitingDecisionResponseBadge';
import RecruitingDecisionStageBadge from './RecruitingDecisionStageBadge';
import RecruitingOfferStatusBadge from './RecruitingOfferStatusBadge';
import RecruitingStatusBadge from './RecruitingStatusBadge';
import type { RecruitingPursuitCardViewModel } from '../engine/recruitingPursuitEngine';
import type { RecruitingDecisionResponse, RecruitingDecisionStage, RecruitingOfferQueueStatus } from '../models/Recruiting';

interface RecruitingPursuitCardProps {
  target: RecruitingPursuitCardViewModel;
  onOpenProfile: () => void;
  onAddToOfferQueue?: () => void;
  onRemoveFromOfferQueue?: () => void;
}

export default function RecruitingPursuitCard({
  target,
  onOpenProfile,
  onAddToOfferQueue,
  onRemoveFromOfferQueue,
}: RecruitingPursuitCardProps) {
  return (
    <Card title={target.name} subtitle={`${target.positionLabel} · ${target.archetypeLabel}`}>
      <View style={styles.badgeRow}>
        <RecruitingContactStatusBadge status={target.contactStatus} />
        <RecruitingStatusBadge label={target.readinessLabel} />
        {target.offerQueueStatus ? <OfferPreparationStatusBadge status={target.offerQueueStatus as RecruitingOfferQueueStatus} /> : null}
        {target.decisionStage ? <RecruitingDecisionStageBadge stage={target.decisionStage as RecruitingDecisionStage} /> : null}
        {target.decisionResponse ? <RecruitingDecisionResponseBadge response={target.decisionResponse as RecruitingDecisionResponse} /> : null}
      </View>
      <Text style={styles.meta}>Board Priority: {target.boardPriority}</Text>
      <Text style={styles.meta}>Relationship Score: {target.relationshipScore}</Text>
      <Text style={styles.meta}>Interest Momentum: {target.interestMomentum}</Text>
      <Text style={styles.meta}>Scouting Confidence: {target.scoutingConfidence}%</Text>
      <Text style={styles.meta}>Team Fit: {target.fitLabel}</Text>
      <Text style={styles.meta}>Offer Readiness: {target.offerReadinessLabel}</Text>
      {target.offerStatus ? <Text style={styles.meta}>Offer Status:</Text> : null}
      {target.offerStatus ? <RecruitingOfferStatusBadge status={target.offerStatus} /> : null}
      {target.offerReviewLabel ? <Text style={styles.meta}>Offer Review: {target.offerReviewLabel}</Text> : null}
      {target.decisionStage ? <Text style={styles.meta}>Decision Stage: {target.decisionStage}</Text> : null}
      {target.projectedDecisionWindow ? <Text style={styles.meta}>Decision Window: {target.projectedDecisionWindow}</Text> : null}
      {target.finalDecisionReadinessScore != null ? <Text style={styles.meta}>Decision Readiness: {target.finalDecisionReadinessScore}/100</Text> : null}
      {target.closeReadinessLabel ? <Text style={styles.meta}>Close Readiness: {target.closeReadinessLabel}</Text> : null}
      {target.recommendedClosingAction ? <Text style={styles.meta}>Recommended Closing Action: {target.recommendedClosingAction}</Text> : null}
      {target.isNearDecision ? <Text style={styles.note}>This recruit is moving toward a near-term decision window.</Text> : null}
      {target.isDecisionStalled ? <Text style={styles.warning}>Decision momentum is stalling for this offer path.</Text> : null}
      {target.isVeryClose ? <Text style={styles.note}>This recruit is very close to a future decision window.</Text> : null}
      {target.needsReassurance ? <Text style={styles.warning}>This recruit still needs reassurance before the path feels secure.</Text> : null}
      {target.softResponseLabel ? <Text style={styles.meta}>Soft Response: {target.softResponseLabel}</Text> : null}
      {target.latestDecisionResponseNote ? <Text style={styles.note}>Latest Decision Response: {target.latestDecisionResponseNote}</Text> : null}
      {target.offerNeedsFollowUp ? <Text style={styles.warning}>Offer package needs follow-up attention.</Text> : null}
      {target.suggestedFollowUpAction ? <Text style={styles.meta}>Suggested Follow-Up: {target.suggestedFollowUpAction}</Text> : null}
      {target.latestOfferNote ? <Text style={styles.note}>Latest Offer Note: {target.latestOfferNote}</Text> : null}
      {target.offerQueueStatus ? <Text style={styles.meta}>Offer Queue Status: {target.offerQueueStatus}</Text> : null}
      {target.plannedOfferPriority ? <Text style={styles.meta}>Planned Offer Priority: {target.plannedOfferPriority}</Text> : null}
      <Text style={styles.meta}>Suggested Action: {target.suggestedAction}</Text>
      <Text style={styles.meta}>Risk Level: {target.riskLevel}</Text>
      <Text style={styles.meta}>Last Contacted Week: {target.lastContactWeek ?? '—'}</Text>
      <Text style={styles.note}>Latest Contact Note: {target.latestContactNote}</Text>
      {!target.isInOfferQueue && target.canAddToOfferQueue && onAddToOfferQueue ? (
        <Button label="Add To Offer Queue" onPress={onAddToOfferQueue} variant="secondary" />
      ) : null}
      {!target.isInOfferQueue && !target.canAddToOfferQueue && target.offerQueueWarning ? (
        <Text style={styles.warning}>{target.offerQueueWarning}</Text>
      ) : null}
      {target.isInOfferQueue && onRemoveFromOfferQueue ? (
        <Button label="Remove From Offer Queue" onPress={onRemoveFromOfferQueue} variant="secondary" />
      ) : null}
      <Button label="Open Recruit Profile" onPress={onOpenProfile} variant="secondary" />
    </Card>
  );
}

const styles = StyleSheet.create({
  badgeRow: {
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
    fontSize: 12,
    lineHeight: 18,
  },
});
