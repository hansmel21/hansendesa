import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { CoachContractOffer } from '../models/Contract';

interface TeamOfferCardProps {
  offer: CoachContractOffer;
  onPress: () => void;
}

export default function TeamOfferCard({ offer, onPress }: TeamOfferCardProps) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.header}>
        <Text style={styles.teamName}>{offer.teamName}</Text>
        <Text style={styles.standing}>#{offer.currentStanding}</Text>
      </View>
      <Text style={styles.meta}>
        Prestige {offer.teamPrestige} · Roster {offer.rosterStrength} · {offer.budgetLevel.toUpperCase()} budget
      </Text>
      <Text style={styles.reason}>{offer.interestReason}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#16161A',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    padding: 16,
    gap: 6,
  },
  pressed: {
    opacity: 0.92,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  teamName: {
    color: '#F5F5F7',
    fontSize: 16,
    fontWeight: '800',
    flex: 1,
  },
  standing: {
    color: '#E76A33',
    fontSize: 18,
    fontWeight: '900',
  },
  meta: {
    color: 'rgba(255,255,255,0.58)',
    fontSize: 12,
    lineHeight: 18,
  },
  reason: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 13,
    lineHeight: 19,
  },
});
