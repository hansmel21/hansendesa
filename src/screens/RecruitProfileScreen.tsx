import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import ActionGrid from '../components/ActionGrid';
import ActionTile from '../components/ActionTile';
import AppShell from '../components/AppShell';
import EmptyStateCard from '../components/EmptyStateCard';
import PrimaryActionButton from '../components/PrimaryActionButton';
import RecruitRatingRange from '../components/RecruitRatingRange';
import RecruitingContactActionButton from '../components/RecruitingContactActionButton';
import RecruitingContactCard from '../components/RecruitingContactCard';
import RecruitingDecisionResponseBadge from '../components/RecruitingDecisionResponseBadge';
import RecruitingDecisionStageBadge from '../components/RecruitingDecisionStageBadge';
import RecruitingOfferStatusBadge from '../components/RecruitingOfferStatusBadge';
import RecruitingOfferReadinessCard from '../components/RecruitingOfferReadinessCard';
import RecruitingReadinessCard from '../components/RecruitingReadinessCard';
import ScoutingActionButton from '../components/ScoutingActionButton';
import ScoutingBadge from '../components/ScoutingBadge';
import ScoutingProgressCard from '../components/ScoutingProgressCard';
import ScreenHeader from '../components/ScreenHeader';
import SectionCard from '../components/SectionCard';
import StatusPill from '../components/StatusPill';
import { buildRecruitingContactViewModel } from '../engine/recruitingContactEngine';
import { buildDecisionResponseViewModel } from '../engine/recruitingDecisionResponseEngine';
import { buildDecisionStageViewModel } from '../engine/recruitingDecisionStageEngine';
import { getOfferForRecruit } from '../engine/recruitingOfferEngine';
import { buildFollowUpViewModel } from '../engine/recruitingOfferFollowUpEngine';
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
  onOpenLegacyPrototype: () => void;
  statusMessage?: string | null;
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
  const followUpView = useMemo(
    () => (offer ? buildFollowUpViewModel(careerSave, offer.offerId) : null),
    [careerSave, offer],
  );
  const decisionStageView = useMemo(
    () => (offer ? buildDecisionStageViewModel(careerSave, offer.offerId) : null),
    [careerSave, offer],
  );
  const decisionResponseView = useMemo(
    () => (offer ? buildDecisionResponseViewModel(careerSave, offer.offerId) : null),
    [careerSave, offer],
  );
  const isInOfferQueue = useMemo(
    () => (recruitId ? isRecruitInOfferQueue(careerSave, recruitId) : false),
    [careerSave, recruitId],
  );
  const offerQueueStatus = useMemo(
    () => (recruitId && isInOfferQueue ? getOfferQueueStatus(careerSave, recruitId) : null),
    [careerSave, recruitId, isInOfferQueue],
  );
  const offerQueuePriority = useMemo(
    () => (recruitId && isInOfferQueue ? getOfferQueuePriority(careerSave, recruitId) : null),
    [careerSave, recruitId, isInOfferQueue],
  );
  const offerQueueEligibility = useMemo(
    () => (recruitId ? canAddRecruitToOfferQueue(careerSave, recruitId) : { canAdd: false, warning: null }),
    [careerSave, recruitId],
  );

  if (!profile) {
    return (
      <AppShell statusMessage={statusMessage}>
        <ScreenHeader eyebrow="Recruit Profile" title="Prospect Unavailable" subtitle="The selected recruit could not be loaded." />
        <EmptyStateCard title="Recruit Profile" message="The selected recruit could not be found in the active recruiting pool." />
        <SectionCard title="Actions">
          <ActionGrid>
            <ActionTile title={backButtonLabel} onPress={onBack} />
            <ActionTile title="Back To Dashboard" onPress={onBackToDashboard} />
            <ActionTile title="Open Legacy Prototype" onPress={onOpenLegacyPrototype} />
          </ActionGrid>
        </SectionCard>
      </AppShell>
    );
  }

  return (
    <AppShell statusMessage={statusMessage}>
      <ScreenHeader
        eyebrow="Recruit Profile"
        title={profile.name}
        subtitle={`${profile.selectedTeamName} board · Season ${profile.season} · Week ${profile.week}`}
        rightContent={<StatusPill label={profile.priorityRecommendation} tone="accent" />}
      />

      <SectionCard title="Recruit Overview" subtitle="Core context before scouting and actions.">
        <Text style={styles.meta}>Age {profile.age} · {profile.nationality} · {profile.positionLabel}</Text>
        <Text style={styles.meta}>{profile.archetypeLabel}</Text>
        <Text style={styles.meta}>Projected Role: {profile.projectedRole}</Text>
        <View style={styles.pillRow}>
          <ScoutingBadge label={`${profile.confidenceLabel} · ${profile.confidence}%`} />
          <StatusPill label={profile.interestLabel} tone="accent" />
          <StatusPill label={profile.fitLabel} tone="success" />
        </View>
      </SectionCard>

      <SectionCard title="Scouting Report" subtitle="Only estimated ranges are visible at this stage.">
        <View style={styles.rangeRow}>
          <RecruitRatingRange label="Estimated Overall" range={profile.estimatedOverallRange} />
          <RecruitRatingRange label="Estimated Potential" range={profile.estimatedPotentialRange} />
        </View>
        <Text style={styles.meta}>Offense Grade: {profile.letterGrades.offense}</Text>
        <Text style={styles.meta}>Defense Grade: {profile.letterGrades.defense}</Text>
        <Text style={styles.meta}>Athleticism Grade: {profile.letterGrades.athleticism}</Text>
        <Text style={styles.meta}>Potential Grade: {profile.letterGrades.potential}</Text>
        <ScoutingProgressCard
          confidence={profile.confidence}
          confidenceLabel={profile.confidenceLabel}
          scoutingLevel={profile.scoutingLevel}
          scoutingVisits={profile.scoutingVisits}
          lastScoutedWeek={profile.recruit.scouting.lastScoutedWeek}
          progressLabel={profile.scoutingProgressLabel}
          scoutedThisWeek={!profile.canScoutThisWeek}
        />
      </SectionCard>

      <SectionCard title="Team Fit" subtitle="Why this recruit does or does not fit the selected team.">
        {readiness ? <RecruitingReadinessCard readiness={readiness} /> : null}
        <Text style={styles.meta}>Priority Recommendation: {profile.priorityRecommendation}</Text>
        {profile.fitReasons.map((reason) => (
          <Text key={reason} style={styles.bullet}>• {reason}</Text>
        ))}
        {profile.relatedNeeds.length ? (
          profile.relatedNeeds.map((need) => (
            <Text key={need.id} style={styles.bullet}>• {need.title}: {need.reason}</Text>
          ))
        ) : (
          <Text style={styles.emptyText}>This recruit is more of a general option than a direct current need.</Text>
        )}
      </SectionCard>

      <SectionCard title="Board And Watchlist" subtitle="Keep board actions grouped together.">
        {offerQueueStatus ? <Text style={styles.meta}>Queue Status: {offerQueueStatus}</Text> : null}
        {offerQueuePriority ? <Text style={styles.meta}>Planned Priority: {offerQueuePriority}</Text> : null}
        {offerQueueEligibility.warning ? <Text style={styles.warning}>• {offerQueueEligibility.warning}</Text> : null}
        <ActionGrid>
          <ActionTile
            title={profile.isWatchlisted ? 'Remove From Watchlist' : 'Add To Watchlist'}
            subtitle="Toggle the saved board watchlist state."
            onPress={() => onToggleWatchlist(profile.recruitId)}
          />
          <ActionTile
            title="Recruiting Board"
            subtitle="Open watchlisted board view."
            onPress={onOpenRecruitingBoard}
            disabled={!profile.isWatchlisted}
          />
          <ActionTile
            title="Add To Offer Queue"
            subtitle="Plan a near-term non-binding offer path."
            onPress={() => onAddToOfferQueue(profile.recruitId)}
            disabled={!offerQueueEligibility.canAdd || isInOfferQueue}
          />
          <ActionTile
            title="Remove From Offer Queue"
            subtitle="Remove this recruit from the offer queue."
            onPress={() => onRemoveFromOfferQueue(profile.recruitId)}
            disabled={!isInOfferQueue}
          />
        </ActionGrid>
      </SectionCard>

      <SectionCard title="Contact And Recruiting Actions" subtitle="Scouting, contact, and pursuit actions stay separate from offers.">
        {contact ? <RecruitingContactCard contact={contact} /> : null}
        {offerReadiness ? (
          <RecruitingOfferReadinessCard
            readiness={offerReadiness}
            onShowPlaceholder={() => onShowPlaceholderMessage('Offer logic remains non-binding. This screen only exposes planning and review layers.')}
          />
        ) : null}
        <ScoutingActionButton disabled={!profile.canScoutThisWeek} onPress={() => onScoutMore(profile.recruitId)} />
        {!contact ? (
          <RecruitingContactActionButton
            label="Start Recruiting"
            onPress={() => onStartRecruiting(profile.recruitId)}
            note="This creates a saved non-signing contact thread and starts early relationship tracking."
          />
        ) : (
          <RecruitingContactActionButton
            label={contact.actionLabel}
            disabled={!contact.canContactThisWeek}
            onPress={() => onContactRecruit(profile.recruitId)}
            note={
              contact.canContactThisWeek
                ? 'You can log one contact or follow-up per week for this recruit.'
                : 'You already contacted this recruit this week. Advance the week to follow up again.'
            }
          />
        )}
        <ActionGrid>
          <ActionTile title="Recruiting Pursuit" subtitle="Active target planning view." onPress={onOpenRecruitingPursuit} disabled={!contact} />
          <ActionTile title="Recruiting Offers" subtitle="Saved non-binding offers." onPress={onOpenRecruitingOffers} disabled={!offer} />
        </ActionGrid>
      </SectionCard>

      {offer ? (
        <SectionCard title="Offer Status" subtitle="Non-binding offer packages only. No commitments or signings are possible.">
          <View style={styles.pillRow}>
            <RecruitingOfferStatusBadge status={offer.status} />
            {decisionStageView ? <RecruitingDecisionStageBadge stage={decisionStageView.decisionStage} /> : null}
            {decisionResponseView ? <RecruitingDecisionResponseBadge response={decisionResponseView.decisionResponse} /> : null}
          </View>
          <Text style={styles.meta}>Package Type: {offer.packageType}</Text>
          <Text style={styles.meta}>Priority: {offer.priority}</Text>
          <Text style={styles.meta}>Role Promise: {offer.rolePromise}</Text>
          <Text style={styles.meta}>Development Pitch: {offer.developmentPitch}</Text>
          <Text style={styles.meta}>Playing Time Pitch: {offer.playingTimePitch}</Text>
          <Text style={styles.meta}>Projected Risk: {offer.projectedImpact.risk}</Text>
          {offer.reviewState ? <Text style={styles.meta}>Offer Interest: {offer.reviewState.offerInterest}</Text> : null}
          {followUpView ? <Text style={styles.meta}>Soft Response: {followUpView.softResponseLabel}</Text> : null}
          {decisionStageView ? <Text style={styles.meta}>Decision Window: {decisionStageView.projectedDecisionWindow}</Text> : null}
          {decisionResponseView ? <Text style={styles.meta}>Recommended Closing Action: {decisionResponseView.recommendedClosingAction}</Text> : null}
          <PrimaryActionButton label="Open Offer Draft" onPress={() => onOpenOfferDraft(profile.recruitId)} />
          {offer.status === 'Prepared' ? (
            <PrimaryActionButton
              label="Send Offer"
              caption="Non-binding only. Commitments are not implemented yet."
              onPress={() => onSendOffer(offer.offerId)}
            />
          ) : null}
        </SectionCard>
      ) : null}

      <SectionCard title="Notes And History" subtitle="Scouting and revealed context stay grouped at the bottom.">
        {profile.revealedDetails.length ? profile.revealedDetails.map((detail) => (
          <Text key={detail} style={styles.bullet}>• {detail}</Text>
        )) : <Text style={styles.emptyText}>Scout this recruit more to unlock clearer details.</Text>}
        {profile.strengths.length ? <Text style={styles.meta}>Strengths: {profile.strengths.join(' · ')}</Text> : null}
        {profile.weaknesses.length ? <Text style={styles.meta}>Weaknesses: {profile.weaknesses.join(' · ')}</Text> : null}
        {profile.scoutingNotes.map((note) => (
          <Text key={note} style={styles.bullet}>• {note}</Text>
        ))}
      </SectionCard>

      <SectionCard title="Actions">
        <ActionGrid>
          <ActionTile title={backButtonLabel} subtitle="Return to the previous recruiting screen." onPress={onBack} />
          <ActionTile title="Back To Dashboard" subtitle="Return to the career hub." onPress={onBackToDashboard} />
          <ActionTile title="Open Legacy Prototype" subtitle="Open the WebView fallback." onPress={onOpenLegacyPrototype} />
        </ActionGrid>
      </SectionCard>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  meta: {
    color: '#E5E7EB',
    fontSize: 13,
    lineHeight: 20,
  },
  bullet: {
    color: '#E5E7EB',
    fontSize: 13,
    lineHeight: 20,
  },
  rangeRow: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  info: {
    color: '#D7E6FF',
    fontSize: 11,
    fontWeight: '700',
  },
  warning: {
    color: '#F5A623',
    fontSize: 13,
    lineHeight: 20,
  },
  emptyText: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 13,
    lineHeight: 20,
  },
});
