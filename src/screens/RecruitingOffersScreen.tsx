import React, { useMemo } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import Button from '../components/Button';
import Card from '../components/Card';
import RecruitingDecisionResponseActionCard from '../components/RecruitingDecisionResponseActionCard';
import RecruitingDecisionResponseCard from '../components/RecruitingDecisionResponseCard';
import RecruitingDecisionStageCard from '../components/RecruitingDecisionStageCard';
import RecruitingDecisionTimeline from '../components/RecruitingDecisionTimeline';
import RecruitingOfferCard from '../components/RecruitingOfferCard';
import RecruitingOfferFollowUpCard from '../components/RecruitingOfferFollowUpCard';
import RecruitingOfferResponseCard from '../components/RecruitingOfferResponseCard';
import RecruitingOfferReviewTimeline from '../components/RecruitingOfferReviewTimeline';
import { buildDecisionResponseViewModel, getDecisionResponseSummary, getOffersNeedingReassurance, getVeryCloseOffers } from '../engine/recruitingDecisionResponseEngine';
import { buildDecisionStageViewModel, getOffersNearDecision, getStalledDecisionOffers } from '../engine/recruitingDecisionStageEngine';
import { buildRecruitingOffersDashboard } from '../engine/recruitingOfferEngine';
import { buildFollowUpViewModel } from '../engine/recruitingOfferFollowUpEngine';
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
  onOpenLegacyPrototype: () => void;
  statusMessage?: string | null;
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
  const nearDecisionOffers = useMemo(() => getOffersNearDecision(careerSave), [careerSave]);
  const stalledDecisionOffers = useMemo(() => getStalledDecisionOffers(careerSave), [careerSave]);
  const decisionResponseSummary = useMemo(() => getDecisionResponseSummary(careerSave), [careerSave]);
  const veryCloseOffers = useMemo(() => getVeryCloseOffers(careerSave), [careerSave]);
  const reassuranceOffers = useMemo(() => getOffersNeedingReassurance(careerSave), [careerSave]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.shell} showsVerticalScrollIndicator={false}>
        {dashboard ? (
          <>
            <Card title="Recruiting Offers" subtitle={`${dashboard.teamName} · Season ${dashboard.season} · Week ${dashboard.week}`}>
              <Text style={styles.meta}>Offers are non-binding in this pass. No commitment, signing, or roster change can happen yet.</Text>
            </Card>

            <Card title="Offer Summary" subtitle="Saved offer packages by current status.">
              <Text style={styles.meta}>Draft Offers: {dashboard.summary.draftCount}</Text>
              <Text style={styles.meta}>Prepared Offers: {dashboard.summary.preparedCount}</Text>
              <Text style={styles.meta}>Sent Offers: {dashboard.summary.sentCount}</Text>
              <Text style={styles.meta}>Under Review: {dashboard.summary.underReviewCount}</Text>
              <Text style={styles.meta}>Needs Follow-Up: {dashboard.summary.needsFollowUpCount}</Text>
              <Text style={styles.meta}>Withdrawn: {dashboard.summary.withdrawnCount}</Text>
              <Text style={styles.meta}>Followed Up This Week: {dashboard.summary.followedUpThisWeekCount}</Text>
              <Text style={styles.meta}>Positive Responses: {dashboard.summary.positiveResponsesCount}</Text>
              <Text style={styles.meta}>Cooling Off: {dashboard.summary.coolingOffCount}</Text>
              <Text style={styles.meta}>Offers Near Decision: {dashboard.summary.offersNearDecisionCount}</Text>
              <Text style={styles.meta}>Stalled Decision Offers: {dashboard.summary.stalledDecisionOffersCount}</Text>
              <Text style={styles.meta}>Leaning Positive: {dashboard.summary.leaningPositiveCount}</Text>
              <Text style={styles.meta}>Leaning Negative: {dashboard.summary.leaningNegativeCount}</Text>
              <Text style={styles.meta}>Decision Soon: {dashboard.summary.decisionSoonCount}</Text>
              <Text style={styles.meta}>Very Close Offers: {dashboard.summary.veryCloseOffersCount}</Text>
              <Text style={styles.meta}>Need Reassurance: {dashboard.summary.offersNeedingReassuranceCount}</Text>
              <Text style={styles.meta}>Strong Positive Signals: {dashboard.summary.strongPositiveSignalsCount}</Text>
              <Text style={styles.meta}>Losing Momentum: {dashboard.summary.losingMomentumCount}</Text>
              {dashboard.summary.latestReviewNotes.length ? (
                <View style={styles.noteList}>
                  {dashboard.summary.latestReviewNotes.map((note) => (
                    <Text key={note} style={styles.note}>• {note}</Text>
                  ))}
                </View>
              ) : null}
              {dashboard.summary.latestFollowUpNotes.length ? (
                <View style={styles.noteList}>
                  {dashboard.summary.latestFollowUpNotes.map((note) => (
                    <Text key={note} style={styles.note}>• {note}</Text>
                  ))}
                </View>
              ) : null}
              {dashboard.summary.latestDecisionNotes.length ? (
                <View style={styles.noteList}>
                  {dashboard.summary.latestDecisionNotes.map((note) => (
                    <Text key={note} style={styles.note}>• {note}</Text>
                  ))}
                </View>
              ) : null}
              {dashboard.summary.latestDecisionResponseNotes.length ? (
                <View style={styles.noteList}>
                  {dashboard.summary.latestDecisionResponseNotes.map((note) => (
                    <Text key={note} style={styles.note}>• {note}</Text>
                  ))}
                </View>
              ) : null}
            </Card>

            <Card title="Decision Stage Summary" subtitle="These offers are moving closer to a future decision without creating commitments yet.">
              <Text style={styles.meta}>Near Decision: {nearDecisionOffers.length}</Text>
              <Text style={styles.meta}>Stalled: {stalledDecisionOffers.length}</Text>
              {nearDecisionOffers.length ? (
                <View style={styles.noteList}>
                  {nearDecisionOffers.slice(0, 3).map((offer) => (
                    <Text key={offer.offerId} style={styles.note}>• {offer.decisionStage}: {offer.latestDecisionNote}</Text>
                  ))}
                </View>
              ) : (
                <Text style={styles.empty}>No offers are near a decision window yet.</Text>
              )}
            </Card>

            <Card title="Decision Response Summary" subtitle="Pre-commitment responses and closing guidance only.">
              <Text style={styles.meta}>Very Close: {decisionResponseSummary.veryCloseOffersCount}</Text>
              <Text style={styles.meta}>Need Reassurance: {decisionResponseSummary.offersNeedingReassuranceCount}</Text>
              <Text style={styles.meta}>Strong Positive Signals: {decisionResponseSummary.strongPositiveSignalsCount}</Text>
              <Text style={styles.meta}>Losing Momentum: {decisionResponseSummary.losingMomentumCount}</Text>
              {veryCloseOffers.length ? (
                <View style={styles.noteList}>
                  {veryCloseOffers.slice(0, 2).map((offer) => (
                    <Text key={offer.offerId} style={styles.note}>• {offer.decisionResponse}: {offer.recommendedClosingAction}</Text>
                  ))}
                </View>
              ) : null}
              {reassuranceOffers.length ? (
                <View style={styles.noteList}>
                  {reassuranceOffers.slice(0, 2).map((offer) => (
                    <Text key={offer.offerId} style={styles.note}>• {offer.decisionResponse}: {offer.decisionResponseReason}</Text>
                  ))}
                </View>
              ) : null}
            </Card>

            <Card title="Saved Offers" subtitle="Edit drafts, review prepared packages, and track non-binding review status.">
              {dashboard.offers.length ? (
                <View style={styles.list}>
                  {dashboard.offers.map((offer) => (
                    <View key={offer.offerId} style={styles.offerStack}>
                      <RecruitingOfferCard
                        offer={offer}
                        onOpenDraft={() => onOpenOfferDraft(offer.recruitId)}
                        onOpenRecruitProfile={() => onOpenRecruitProfile(offer.recruitId)}
                        onSendOffer={offer.canSend ? () => onSendOffer(offer.offerId) : undefined}
                      />
                      {(() => {
                        const followUp = buildFollowUpViewModel(careerSave, offer.offerId);
                        const offerEntity = careerSave.state.recruitingState?.offers?.[offer.offerId] || null;
                        const decisionStage = buildDecisionStageViewModel(careerSave, offer.offerId);
                        const decisionResponse = buildDecisionResponseViewModel(careerSave, offer.offerId);
                        if (!followUp || !offerEntity) {
                          return null;
                        }
                        return (
                          <>
                            {decisionStage ? <RecruitingDecisionStageCard decisionStage={decisionStage} /> : null}
                            {decisionResponse ? (
                              <>
                                <RecruitingDecisionResponseCard response={decisionResponse} />
                                <RecruitingDecisionResponseActionCard
                                  response={decisionResponse}
                                  history={(offerEntity.reviewState?.decisionResponseHistory || []).slice(0, 4)}
                                />
                              </>
                            ) : null}
                            <RecruitingOfferResponseCard followUp={followUp} />
                            <RecruitingOfferFollowUpCard
                              followUp={followUp}
                              onFollowUp={(type) => onFollowUpOffer(offer.offerId, type)}
                            />
                            <RecruitingOfferReviewTimeline offer={offerEntity} />
                            <RecruitingDecisionTimeline offer={offerEntity} />
                          </>
                        );
                      })()}
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={styles.empty}>No saved offers yet. Build a draft from the offer queue first.</Text>
              )}
            </Card>
          </>
        ) : (
          <Card title="Recruiting Offers">
            <Text style={styles.empty}>No selected team is available for the recruiting offers view.</Text>
          </Card>
        )}

        <Card title="Actions">
          <Button label="Back To Recruiting" onPress={onBackToRecruiting} />
          <Button label="Offer Queue" onPress={onOpenOfferQueue} variant="secondary" />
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
  noteList: {
    gap: 8,
    marginTop: 4,
  },
  note: {
    color: '#D7E6FF',
    fontSize: 13,
    lineHeight: 20,
  },
  list: {
    gap: 12,
  },
  offerStack: {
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
