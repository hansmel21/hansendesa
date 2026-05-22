import React, { useMemo } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import Button from '../components/Button';
import Card from '../components/Card';
import OfferQueueActionCard from '../components/OfferQueueActionCard';
import RecruitingOfferQueueCard from '../components/RecruitingOfferQueueCard';
import RecruitingOfferQueueSummary from '../components/RecruitingOfferQueueSummary';
import { buildOfferQueueDashboard } from '../engine/recruitingOfferQueueEngine';
import type { CareerSave } from '../models/CareerSave';
import type { RecruitBoardPriority } from '../models/Recruiting';

interface RecruitingOfferQueueScreenProps {
  careerSave: CareerSave;
  onBackToRecruiting: () => void;
  onOpenRecruitingPursuit: () => void;
  onOpenRecruitingBoard: () => void;
  onOpenRecruitingOffers: () => void;
  onBackToDashboard: () => void;
  onOpenRecruitProfile: (recruitId: string) => void;
  onOpenOfferDraft: (recruitId: string) => void;
  onRemoveRecruit: (recruitId: string) => void;
  onUpdatePriority: (recruitId: string, priority: RecruitBoardPriority) => void;
  onOpenLegacyPrototype: () => void;
  statusMessage?: string | null;
}

export default function RecruitingOfferQueueScreen({
  careerSave,
  onBackToRecruiting,
  onOpenRecruitingPursuit,
  onOpenRecruitingBoard,
  onOpenRecruitingOffers,
  onBackToDashboard,
  onOpenRecruitProfile,
  onOpenOfferDraft,
  onRemoveRecruit,
  onUpdatePriority,
  onOpenLegacyPrototype,
  statusMessage,
}: RecruitingOfferQueueScreenProps) {
  const dashboard = useMemo(() => buildOfferQueueDashboard(careerSave), [careerSave]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.shell} showsVerticalScrollIndicator={false}>
        {dashboard ? (
          <>
            <Card title="Offer Preparation Queue" subtitle={`${dashboard.teamName} · Season ${dashboard.season} · Week ${dashboard.week}`}>
              <Text style={styles.meta}>This queue stores planned near-term offer targets. Drafts and non-binding sent offers are now tracked here.</Text>
            </Card>

            <RecruitingOfferQueueSummary summary={dashboard.summary} />

            <OfferQueueActionCard
              warnings={dashboard.recruits.flatMap((recruit) => recruit.warnings).slice(0, 4)}
              onOpenRecruitingPursuit={onOpenRecruitingPursuit}
            />

            <Card title="Offer Actions" subtitle="Draft and track non-binding offers from the queue.">
              <Text style={styles.meta}>Prepared or sent offers still cannot create commitments in this pass.</Text>
              <Button label="View Recruiting Offers" onPress={onOpenRecruitingOffers} variant="secondary" />
            </Card>

            <Card title="Queued Recruits" subtitle="Adjust planned priority and review readiness warnings.">
              {dashboard.recruits.length ? (
                <View style={styles.list}>
                  {dashboard.recruits.map((recruit) => (
                    <RecruitingOfferQueueCard
                      key={recruit.recruitId}
                      recruit={recruit}
                      onOpenProfile={() => onOpenRecruitProfile(recruit.recruitId)}
                      onRemove={() => onRemoveRecruit(recruit.recruitId)}
                      onChangePriority={(priority) => onUpdatePriority(recruit.recruitId, priority)}
                      onOpenDraftOffer={() => onOpenOfferDraft(recruit.recruitId)}
                    />
                  ))}
                </View>
              ) : (
                <Text style={styles.empty}>
                  No recruits are in your offer queue yet. Add active recruiting targets when they are almost ready or ready for an offer.
                </Text>
              )}
            </Card>
          </>
        ) : (
          <Card title="Offer Preparation Queue">
            <Text style={styles.empty}>No selected team is available for the offer queue.</Text>
          </Card>
        )}

        <Card title="Actions">
          <Button label="Back To Recruiting" onPress={onBackToRecruiting} />
          <Button label="Recruiting Offers" onPress={onOpenRecruitingOffers} variant="secondary" />
          <Button label="Recruiting Pursuit" onPress={onOpenRecruitingPursuit} variant="secondary" />
          <Button label="Recruiting Board" onPress={onOpenRecruitingBoard} variant="secondary" />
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
