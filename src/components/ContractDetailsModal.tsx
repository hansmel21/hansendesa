import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { CoachContractOffer } from '../models/Contract';
import Button from './Button';

interface ContractDetailsModalProps {
  offer: CoachContractOffer | null;
  visible: boolean;
  onClose: () => void;
  onAccept: (offerId: string) => void;
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

export default function ContractDetailsModal({ offer, visible, onClose, onAccept }: ContractDetailsModalProps) {
  if (!offer) {
    return null;
  }

  return (
    <Modal animationType="slide" transparent visible={visible} onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>{offer.teamName}</Text>
            <Pressable onPress={onClose} style={styles.closeButton}>
              <Text style={styles.closeLabel}>Close</Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <DetailRow label="League" value="Primary League" />
            <DetailRow label="Current Standing" value={`#${offer.currentStanding}`} />
            <DetailRow label="Team Prestige" value={`${offer.teamPrestige}`} />
            <DetailRow label="Roster Strength" value={`${offer.rosterStrength}`} />
            <DetailRow label="Budget Level" value={offer.budgetLevel.toUpperCase()} />
            <DetailRow label="Contract Length" value={`${offer.contractYears} years`} />
            <DetailRow label="Salary" value={`€${(offer.contractValue.baseSalary / 1000000).toFixed(2)}M`} />
            <DetailRow label="Total Value" value={`€${(offer.contractValue.totalValue / 1000000).toFixed(2)}M`} />
            <DetailRow label="Offensive Fit" value={`${offer.offensiveSchemeFit}`} />
            <DetailRow label="Defensive Fit" value={`${offer.defensiveSchemeFit}`} />
            <DetailRow label="Job Security" value={offer.jobSecurityLabel} />
            <Text style={styles.sectionTitle}>Board Expectations</Text>
            {offer.boardExpectations.map((expectation) => (
              <Text key={expectation} style={styles.bullet}>
                • {expectation}
              </Text>
            ))}
            <Text style={styles.sectionTitle}>Team Situation</Text>
            <Text style={styles.paragraph}>{offer.teamSituation}</Text>
            <Text style={styles.sectionTitle}>Why They Want You</Text>
            <Text style={styles.paragraph}>{offer.interestReason}</Text>
          </ScrollView>

          <View style={styles.footer}>
            <Button
              label={offer.status === 'accepted' ? 'Contract Accepted' : 'Accept Contract'}
              onPress={() => onAccept(offer.id)}
              disabled={offer.status === 'accepted'}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '88%',
    backgroundColor: '#101013',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    paddingTop: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  title: {
    color: '#F5F5F7',
    fontSize: 20,
    fontWeight: '900',
    flex: 1,
  },
  closeButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  closeLabel: {
    color: '#E76A33',
    fontSize: 13,
    fontWeight: '800',
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 10,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 16,
  },
  detailLabel: {
    color: 'rgba(255,255,255,0.58)',
    fontSize: 12,
    fontWeight: '700',
  },
  detailValue: {
    color: '#F5F5F7',
    fontSize: 13,
    fontWeight: '800',
    flexShrink: 1,
    textAlign: 'right',
  },
  sectionTitle: {
    color: '#E76A33',
    fontSize: 13,
    fontWeight: '800',
    marginTop: 8,
  },
  bullet: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 13,
    lineHeight: 20,
  },
  paragraph: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 13,
    lineHeight: 20,
  },
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    paddingTop: 8,
  },
});
