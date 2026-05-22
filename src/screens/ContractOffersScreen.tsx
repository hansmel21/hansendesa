import React, { useMemo, useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import ContractDetailsModal from '../components/ContractDetailsModal';
import TeamOfferCard from '../components/TeamOfferCard';
import Card from '../components/Card';
import Button from '../components/Button';
import type { CoachContractOffer } from '../models/Contract';
import type { CareerDraft } from '../models/CareerSave';

interface ContractOffersScreenProps {
  draft: CareerDraft;
  onBack: () => void;
  onAccept: (offerId: string) => void;
  statusMessage?: string | null;
}

export default function ContractOffersScreen({ draft, onBack, onAccept, statusMessage }: ContractOffersScreenProps) {
  const offers = draft.contractOffers || [];
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);

  const selectedOffer = useMemo<CoachContractOffer | null>(
    () => offers.find((offer) => offer.id === selectedOfferId) || null,
    [offers, selectedOfferId],
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.shell} showsVerticalScrollIndicator={false}>
        <Card
          title="Contract Offers"
          subtitle={`${draft.coach.name} has ${offers.length} beginner opportunities from the primary league.`}
        >
          {offers.map((offer) => (
            <TeamOfferCard key={offer.id} offer={offer} onPress={() => setSelectedOfferId(offer.id)} />
          ))}

          {!offers.length ? (
            <Text style={styles.empty}>No offers are currently available for this coach draft.</Text>
          ) : null}

          {statusMessage ? (
            <View style={styles.notice}>
              <Text style={styles.noticeText}>{statusMessage}</Text>
            </View>
          ) : null}

          <Button label="Back" onPress={onBack} variant="secondary" />
        </Card>
      </ScrollView>

      <ContractDetailsModal
        offer={selectedOffer}
        visible={Boolean(selectedOffer)}
        onClose={() => setSelectedOfferId(null)}
        onAccept={(offerId) => {
          onAccept(offerId);
          setSelectedOfferId(null);
        }}
      />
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
  },
  empty: {
    color: 'rgba(255,255,255,0.58)',
    fontSize: 13,
    lineHeight: 19,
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
