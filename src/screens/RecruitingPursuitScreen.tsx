import React, { useMemo } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import Button from '../components/Button';
import Card from '../components/Card';
import RecruitingPipelineSummary from '../components/RecruitingPipelineSummary';
import RecruitingPriorityActionCard from '../components/RecruitingPriorityActionCard';
import RecruitingPursuitCard from '../components/RecruitingPursuitCard';
import { getDecisionResponseSummary, getOffersNeedingReassurance, getVeryCloseOffers } from '../engine/recruitingDecisionResponseEngine';
import { getDecisionStageSummary } from '../engine/recruitingDecisionStageEngine';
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
  onOpenLegacyPrototype: () => void;
  statusMessage?: string | null;
}

function renderTargetSection(
  title: string,
  subtitle: string,
  targets: RecruitingPursuitCardViewModel[],
  onOpenRecruitProfile: (recruitId: string) => void,
  onAddToOfferQueue: (recruitId: string) => void,
  onRemoveFromOfferQueue: (recruitId: string) => void,
) {
  return (
    <Card title={title} subtitle={subtitle}>
      {targets.length ? (
        <View style={styles.list}>
          {targets.map((target) => (
            <RecruitingPursuitCard
              key={target.recruitId}
              target={target}
              onOpenProfile={() => onOpenRecruitProfile(target.recruitId)}
              onAddToOfferQueue={() => onAddToOfferQueue(target.recruitId)}
              onRemoveFromOfferQueue={() => onRemoveFromOfferQueue(target.recruitId)}
            />
          ))}
        </View>
      ) : (
        <Text style={styles.empty}>No targets match this pursuit bucket yet.</Text>
      )}
    </Card>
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
  const decisionStageSummary = useMemo(() => getDecisionStageSummary(careerSave), [careerSave]);
  const decisionResponseSummary = useMemo(() => getDecisionResponseSummary(careerSave), [careerSave]);
  const veryCloseOffers = useMemo(() => getVeryCloseOffers(careerSave), [careerSave]);
  const reassuranceOffers = useMemo(() => getOffersNeedingReassurance(careerSave), [careerSave]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.shell} showsVerticalScrollIndicator={false}>
        {dashboard ? (
          <>
            <Card title="Recruiting Pursuit" subtitle={`${dashboard.teamName} · Season ${dashboard.season} · Week ${dashboard.week}`}>
              <Text style={styles.meta}>Active pursuit planning is derived from saved scouting, board, and contact progress.</Text>
            </Card>

            <RecruitingPipelineSummary
              activeRecruitCount={dashboard.summary.activeRecruitCount}
              warmLeadsCount={dashboard.summary.warmLeadsCount}
              needsFollowUpCount={dashboard.summary.needsFollowUpCount}
              stalledCount={dashboard.summary.stalledCount}
              offerReadyCount={dashboard.offerReadyCount}
              suggestedFocusCount={dashboard.suggestedNextWeekFocus.length}
            />

            <RecruitingPriorityActionCard
              title="Suggested Next-Week Focus"
              subtitle="These targets rise to the top of the current native pursuit plan."
              items={dashboard.suggestedNextWeekFocus.map((target) => `${target.name}: ${target.suggestedAction}`)}
            />

            <Card title="Decision Watch" subtitle="Offer paths that are moving closer to a decision without creating commitments.">
              <Text style={styles.meta}>Offers Near Decision: {decisionStageSummary.offersNearDecisionCount}</Text>
              <Text style={styles.meta}>Stalled Decision Offers: {decisionStageSummary.stalledDecisionOffersCount}</Text>
              <Text style={styles.meta}>Leaning Positive: {decisionStageSummary.leaningPositiveCount}</Text>
              <Text style={styles.meta}>Leaning Negative: {decisionStageSummary.leaningNegativeCount}</Text>
              <Text style={styles.meta}>Decision Soon: {decisionStageSummary.decisionSoonCount}</Text>
            </Card>

            <Card title="Decision Response Watch" subtitle="Close-readiness and reassurance signals for active offer paths.">
              <Text style={styles.meta}>Very Close Offers: {decisionResponseSummary.veryCloseOffersCount}</Text>
              <Text style={styles.meta}>Need Reassurance: {decisionResponseSummary.offersNeedingReassuranceCount}</Text>
              <Text style={styles.meta}>Strong Positive Signals: {decisionResponseSummary.strongPositiveSignalsCount}</Text>
              <Text style={styles.meta}>Losing Momentum: {decisionResponseSummary.losingMomentumCount}</Text>
              {veryCloseOffers.length ? (
                <Text style={styles.meta}>Closest Target: {veryCloseOffers[0]?.decisionResponse}</Text>
              ) : null}
              {reassuranceOffers.length ? (
                <Text style={styles.meta}>Top Reassurance Need: {reassuranceOffers[0]?.decisionResponse}</Text>
              ) : null}
            </Card>

            {renderTargetSection('Warm Leads', 'Targets who are currently warming up as serious pursuits.', dashboard.warmLeads, onOpenRecruitProfile, onAddToOfferQueue, onRemoveFromOfferQueue)}
            {renderTargetSection('Need Follow-Up', 'Targets that should get attention next week.', dashboard.needsFollowUp, onOpenRecruitProfile, onAddToOfferQueue, onRemoveFromOfferQueue)}
            {renderTargetSection('Stalled Targets', 'Targets whose current path looks shaky.', dashboard.stalledTargets, onOpenRecruitProfile, onAddToOfferQueue, onRemoveFromOfferQueue)}
            {renderTargetSection('High-Priority Targets', 'Active recruits with high board priority.', dashboard.highPriorityTargets, onOpenRecruitProfile, onAddToOfferQueue, onRemoveFromOfferQueue)}
            {renderTargetSection('Best Team Fits', 'Active recruits who best match roster need and current structure.', dashboard.bestTeamFitTargets, onOpenRecruitProfile, onAddToOfferQueue, onRemoveFromOfferQueue)}
            {renderTargetSection('All Active Targets', 'Every recruit currently in active contact.', dashboard.activeTargets, onOpenRecruitProfile, onAddToOfferQueue, onRemoveFromOfferQueue)}
          </>
        ) : (
          <Card title="Recruiting Pursuit">
            <Text style={styles.empty}>No selected team is available for recruiting pursuit planning.</Text>
          </Card>
        )}

        <Card title="Actions">
          <Button label="Back To Recruiting" onPress={onBackToRecruiting} />
          <Button label="Recruiting Board" onPress={onOpenRecruitingBoard} variant="secondary" />
          <Button label="Offer Queue" onPress={onOpenOfferQueue} variant="secondary" />
          <Button label="Recruiting Offers" onPress={onOpenRecruitingOffers} variant="secondary" />
          <Button label="Back To Dashboard" onPress={onBackToDashboard} variant="secondary" />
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
  list: {
    gap: 12,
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
