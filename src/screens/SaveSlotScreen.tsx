import React from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import Button from '../components/Button';
import Card from '../components/Card';
import { DEFENSIVE_SCHEMES, OFFENSIVE_SCHEMES } from '../data/schemes';
import type { CareerDraft } from '../models/CareerSave';
import type { SaveSlot } from '../state/saveStore';

interface SaveSlotScreenProps {
  draft: CareerDraft | null;
  slots: SaveSlot[];
  selectedSlotId?: string | null;
  mode: 'new' | 'continue';
  onBack: () => void;
  onSaveToSlot: (slotId: string) => void;
  onReturnToMenu: () => void;
  statusMessage?: string | null;
}

export default function SaveSlotScreen({
  draft,
  slots,
  selectedSlotId = null,
  mode,
  onBack,
  onSaveToSlot,
  onReturnToMenu,
  statusMessage,
}: SaveSlotScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.shell} showsVerticalScrollIndicator={false}>
        <Card
          title="Save Slot"
          subtitle={
            mode === 'new'
              ? 'Coach profile created. Contract offers will be added next.'
              : 'Draft loaded. Contract offers will be added next.'
          }
        >
          {draft ? (
            <View style={styles.profileSummary}>
              <Text style={styles.profileName}>{draft.coach.name}</Text>
              <Text style={styles.profileMeta}>
                Age {draft.coach.age} · {draft.coach.nationality || 'Nationality pending'}
              </Text>
              <Text style={styles.profileMeta}>
                {draft.preferredOffensiveScheme ? `Offense: ${OFFENSIVE_SCHEMES[draft.preferredOffensiveScheme].label}` : 'Offense pending'} ·{' '}
                {draft.preferredDefensiveScheme ? `Defense: ${DEFENSIVE_SCHEMES[draft.preferredDefensiveScheme].label}` : 'Defense pending'}
              </Text>
            </View>
          ) : (
            <Text style={styles.profileMeta}>No draft is currently loaded.</Text>
          )}

          {slots.map((slot) => {
            const isSelected = slot.slotId === selectedSlotId;
            const slotCoachName = slot.save?.state.coaches.find((coach) => coach.id === slot.save?.metadata.controlledCoachId)?.name
              || slot.draft?.coach.name
              || 'Empty slot';
            const slotDescription = slot.save
              ? `Season ${slot.save.metadata.currentSeason} · Week ${slot.save.metadata.currentWeek}`
              : slot.draft
                ? 'Draft saved · Contract offers next'
                : 'Available';

            return (
              <Card key={slot.slotId} title={slot.label} subtitle={`${slotCoachName} · ${slotDescription}`}>
                {mode === 'new' ? (
                  <Button
                    label={isSelected ? 'Saved To This Slot' : 'Save Draft Here'}
                    onPress={() => onSaveToSlot(slot.slotId)}
                    disabled={!draft}
                    variant={isSelected ? 'primary' : 'secondary'}
                    caption={isSelected ? 'Current draft target.' : 'Store the coach draft in this slot.'}
                  />
                ) : (
                  <Button
                    label={isSelected ? 'Current Draft Slot' : 'Load Draft Here'}
                    onPress={() => onSaveToSlot(slot.slotId)}
                    disabled={!slot.draft}
                    variant={isSelected ? 'primary' : 'secondary'}
                    caption={slot.draft ? 'Open this draft foundation.' : 'No draft saved in this slot.'}
                  />
                )}
              </Card>
            );
          })}

          {statusMessage ? (
            <View style={styles.notice}>
              <Text style={styles.noticeText}>{statusMessage}</Text>
            </View>
          ) : null}

          <Button label="Return To Menu" onPress={onReturnToMenu} />
          <Button label="Back" onPress={onBack} variant="secondary" />
        </Card>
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
  },
  profileSummary: {
    backgroundColor: '#141B27',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 14,
    gap: 5,
  },
  profileName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  profileMeta: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 12,
    lineHeight: 18,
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
