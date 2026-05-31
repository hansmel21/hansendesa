import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import Button from './Button';
import Card from './Card';

interface OfferQueueActionCardProps {
  warnings: string[];
  onOpenRecruitingPursuit: () => void;
}

export default function OfferQueueActionCard({
  warnings,
  onOpenRecruitingPursuit,
}: OfferQueueActionCardProps) {
  return (
    <Card title="Offer Queue Notes" subtitle="Offer sending is still disabled in this pass.">
      {warnings.length ? (
        <View style={styles.list}>
          {warnings.map((warning) => (
            <Text key={warning} style={styles.warning}>• {warning}</Text>
          ))}
        </View>
      ) : (
        <Text style={styles.note}>No major offer-preparation warnings are active right now.</Text>
      )}
      <Button
        label="Recruiting Pursuit"
        onPress={onOpenRecruitingPursuit}
        variant="secondary"
        caption="Return to the active pursuit planner before any real offer system is introduced."
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 8,
  },
  warning: {
    color: '#E76A33',
    fontSize: 13,
    lineHeight: 20,
  },
  note: {
    color: '#F5F5F7',
    fontSize: 13,
    lineHeight: 20,
  },
});
