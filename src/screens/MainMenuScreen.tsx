import React from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import AnimatedPressable from '../components/AnimatedPressable';
import FadeSlideIn from '../components/FadeSlideIn';

const C = { bg0: '#08080A', bg1: '#101013', bg2: '#16161A', bg3: '#1D1D22', line: 'rgba(255,255,255,0.07)', lineStrong: 'rgba(255,255,255,0.12)', text0: '#F5F5F7', text1: 'rgba(245,245,247,0.66)', text2: 'rgba(245,245,247,0.40)', text3: 'rgba(245,245,247,0.26)', accent: '#E76A33', accentSoft: 'rgba(231,106,51,0.14)', success: '#5BB389', successSoft: 'rgba(91,179,137,0.14)', warn: '#E8B14F', warnSoft: 'rgba(232,177,79,0.14)', danger: '#E26060', dangerSoft: 'rgba(226,96,96,0.14)' };
const R = { sm: 8, md: 12, lg: 18, xl: 24, pill: 999 };
const FONT_MONO = 'monospace';

interface MainMenuScreenProps {
  hasContinueSave: boolean;
  onContinue?: () => void;
  onNewGame?: () => void;
  onOpenLoadCareer?: () => void;
  onOpenSettings?: () => void;
  onOpenLegacyPrototype: () => void;
  statusMessage?: string | null;
}

export default function MainMenuScreen({
  hasContinueSave,
  onContinue,
  onNewGame,
  onOpenLoadCareer,
  onOpenSettings,
  onOpenLegacyPrototype,
  statusMessage,
}: MainMenuScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.shell} showsVerticalScrollIndicator={false}>
        {/* Wordmark */}
        <FadeSlideIn delay={0}>
          <View style={styles.wordmark}>
            <Text style={styles.eyebrow}>S1 · Spanish Pro Basketball</Text>
            <Text style={styles.title}>
              Endesa<Text style={styles.titleDot}>.</Text>
            </Text>
            <Text style={styles.tagline}>
              A career simulation. Coach a club, scout a region, build a dynasty.
            </Text>
          </View>
        </FadeSlideIn>

        {/* Menu items */}
        <FadeSlideIn delay={120}>
          <View style={styles.menu}>
            {hasContinueSave ? (
              <MenuItem
                label="Continue Career"
                sub="Resume the latest saved career"
                onPress={onContinue}
              />
            ) : null}
            <MenuItem
              label="New Career"
              sub="Create a coach, pick a scheme, sign with a club"
              onPress={onNewGame}
            />
            <MenuItem
              label="Load Career"
              sub="Browse save slots and reload an existing career"
              onPress={onOpenLoadCareer}
            />
            <MenuItem
              label="Settings"
              sub="Speed, UI density, and alpha options"
              onPress={onOpenSettings}
            />
            <View style={styles.legacyWrap}>
              <Pressable onPress={onOpenLegacyPrototype} style={({ pressed }) => [styles.legacyButton, pressed && styles.menuItemPressed]}>
                <Text style={styles.legacyLabel}>Legacy Prototype</Text>
              </Pressable>
            </View>
          </View>
        </FadeSlideIn>

        {statusMessage ? (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>{statusMessage}</Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function MenuItem({
  label,
  sub,
  onPress,
}: {
  label: string;
  sub: string;
  onPress?: () => void;
}) {
  return (
    <AnimatedPressable onPress={onPress} style={styles.menuItem}>
      <View style={styles.menuItemText}>
        <Text style={styles.menuItemLabel}>{label}</Text>
        <Text style={styles.menuItemSub}>{sub}</Text>
      </View>
      <Text style={styles.menuItemArrow}>›</Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: C.bg0,
  },
  shell: {
    paddingHorizontal: 24,
    paddingTop: 110,
    paddingBottom: 56,
    flexGrow: 1,
    gap: 0,
    backgroundColor: C.bg0,
  },
  wordmark: {
    gap: 8,
    marginBottom: 40,
  },
  eyebrow: {
    color: C.text2,
    fontSize: 11,
    fontFamily: FONT_MONO,
    fontWeight: '500',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  title: {
    color: C.text0,
    fontSize: 44,
    fontWeight: '700',
    letterSpacing: -1.8,
    lineHeight: 48,
  },
  titleDot: {
    color: C.accent,
  },
  tagline: {
    color: C.text1,
    fontSize: 14,
    lineHeight: 20,
    maxWidth: 260,
    marginTop: 2,
  },
  menu: {
    gap: 10,
    marginTop: 'auto',
    marginBottom: 0,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: C.bg1,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.line,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  menuItemPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.99 }],
  },
  menuItemText: {
    gap: 2,
  },
  menuItemLabel: {
    color: C.text0,
    fontSize: 15,
    fontWeight: '500',
  },
  menuItemSub: {
    color: C.text2,
    fontSize: 11,
  },
  legacyWrap: {
    paddingTop: 4,
    alignItems: 'flex-start',
  },
  legacyButton: {
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  legacyLabel: {
    color: C.text2,
    fontSize: 12,
    fontFamily: FONT_MONO,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  menuItemArrow: {
    color: C.text3,
    fontSize: 18,
  },
  notice: {
    backgroundColor: C.accentSoft,
    borderWidth: 1,
    borderColor: 'rgba(231,106,51,0.28)',
    borderRadius: R.lg,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 20,
  },
  noticeText: {
    color: C.accent,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
});
