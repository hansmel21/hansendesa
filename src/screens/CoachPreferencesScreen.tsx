import React, { useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import Button from '../components/Button';
import Card from '../components/Card';
import { DEFENSIVE_SCHEME_IDS, DEFENSIVE_SCHEMES, OFFENSIVE_SCHEME_IDS, OFFENSIVE_SCHEMES } from '../data/schemes';
import type { CareerDraft } from '../models/CareerSave';
import type { DefensiveSchemeId, OffensiveSchemeId } from '../models/Ratings';

interface CoachPreferencesScreenProps {
  draft: CareerDraft;
  onBack: () => void;
  onNext: (preferences: { offensiveScheme: OffensiveSchemeId; defensiveScheme: DefensiveSchemeId }) => void;
}

function SchemeOption({
  title,
  description,
  selected,
  onPress,
}: {
  title: string;
  description: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.schemeCard, selected && styles.schemeCardSelected, pressed && styles.schemePressed]}>
      <Text style={[styles.schemeTitle, selected && styles.schemeTitleSelected]}>{title}</Text>
      <Text style={styles.schemeDescription}>{description}</Text>
    </Pressable>
  );
}

export default function CoachPreferencesScreen({ draft, onBack, onNext }: CoachPreferencesScreenProps) {
  const [offensiveScheme, setOffensiveScheme] = useState<OffensiveSchemeId | null>(draft.preferredOffensiveScheme);
  const [defensiveScheme, setDefensiveScheme] = useState<DefensiveSchemeId | null>(draft.preferredDefensiveScheme);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function submit() {
    if (!offensiveScheme || !defensiveScheme) {
      setErrorMessage('Choose both a preferred offensive scheme and defensive scheme.');
      return;
    }
    setErrorMessage(null);
    onNext({ offensiveScheme, defensiveScheme });
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.shell} showsVerticalScrollIndicator={false}>
        <Card
          title="Coach Preferences"
          subtitle={`${draft.coach.name} will use these scheme preferences later in the native career flow.`}
        >
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Preferred Offensive Scheme</Text>
            {OFFENSIVE_SCHEME_IDS.map((schemeId) => (
              <SchemeOption
                key={schemeId}
                title={OFFENSIVE_SCHEMES[schemeId].label}
                description={OFFENSIVE_SCHEMES[schemeId].description}
                selected={offensiveScheme === schemeId}
                onPress={() => setOffensiveScheme(schemeId)}
              />
            ))}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Preferred Defensive Scheme</Text>
            {DEFENSIVE_SCHEME_IDS.map((schemeId) => (
              <SchemeOption
                key={schemeId}
                title={DEFENSIVE_SCHEMES[schemeId].label}
                description={DEFENSIVE_SCHEMES[schemeId].description}
                selected={defensiveScheme === schemeId}
                onPress={() => setDefensiveScheme(schemeId)}
              />
            ))}
          </View>

          {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}

          <Button label="Continue To Save Slot" onPress={submit} />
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
  section: {
    gap: 10,
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  schemeCard: {
    backgroundColor: '#141B27',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 14,
    gap: 6,
  },
  schemeCardSelected: {
    borderColor: '#F5A623',
    backgroundColor: 'rgba(245,166,35,0.12)',
  },
  schemePressed: {
    opacity: 0.92,
  },
  schemeTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  schemeTitleSelected: {
    color: '#F5A623',
  },
  schemeDescription: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
    lineHeight: 18,
  },
  error: {
    color: '#FCA5A5',
    fontSize: 12,
    fontWeight: '700',
  },
});
