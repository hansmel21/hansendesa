import React from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import Button from '../components/Button';
import Card from '../components/Card';

interface MainMenuScreenProps {
  hasContinueSave: boolean;
  onContinue?: () => void;
  onNewGame?: () => void;
  onOpenLegacyPrototype: () => void;
  statusMessage?: string | null;
}

export default function MainMenuScreen({
  hasContinueSave,
  onContinue,
  onNewGame,
  onOpenLegacyPrototype,
  statusMessage,
}: MainMenuScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.shell} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>Liga Endesa Manager</Text>
          <Text style={styles.title}>Basketball Dynasty</Text>
          <Text style={styles.subtitle}>
            Native app shell is now active. The legacy prototype is still available while the React Native structure is
            being migrated.
          </Text>
        </View>

        <Card title="Main Menu" subtitle="Use the legacy prototype as the current playable fallback.">
          <Button
            label="Continue"
            onPress={onContinue}
            disabled={!hasContinueSave}
            caption={hasContinueSave ? 'Resume the latest saved career foundation.' : 'No saved career found.'}
          />
          <Button
            label="New Game"
            onPress={onNewGame}
            variant="secondary"
            caption="Create a native coach profile and choose scheme preferences."
          />
          <Button
            label="Open Legacy Prototype"
            onPress={onOpenLegacyPrototype}
            variant="secondary"
            caption="Launch the current WebView version unchanged."
          />
        </Card>

        <Card title="Migration Status" subtitle="Current safe path">
          <Text style={styles.listItem}>Native menu shell is live.</Text>
          <Text style={styles.listItem}>Legacy prototype remains intact as fallback.</Text>
          <Text style={styles.listItem}>Gameplay screens and simulation flow stay on the legacy path for now.</Text>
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
    gap: 18,
    backgroundColor: '#07090F',
    flexGrow: 1,
  },
  hero: {
    backgroundColor: '#0D1520',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    paddingHorizontal: 22,
    paddingVertical: 24,
    gap: 8,
  },
  eyebrow: {
    color: '#F5A623',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: -1,
  },
  subtitle: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 14,
    lineHeight: 21,
  },
  listItem: {
    color: '#E5E7EB',
    fontSize: 14,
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
