import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import AppShell from '../components/AppShell';
import type { SaveSlot } from '../state/saveStore';

const C = { bg0: '#08080A', bg1: '#101013', bg2: '#16161A', bg3: '#1D1D22', line: 'rgba(255,255,255,0.07)', text0: '#F5F5F7', text1: 'rgba(245,245,247,0.66)', text2: 'rgba(245,245,247,0.40)', text3: 'rgba(245,245,247,0.26)', accent: '#E76A33', accentSoft: 'rgba(231,106,51,0.14)' };
const FONT_MONO = 'monospace';

interface LoadCareerScreenProps {
  slots: SaveSlot[];
  onBack: () => void;
  onOpenSlot: (slotId: string) => void;
  statusMessage?: string | null;
}

function BackArrow() {
  return (
    <View
      style={{
        width: 0,
        height: 0,
        borderTopWidth: 5,
        borderBottomWidth: 5,
        borderRightWidth: 8,
        borderTopColor: 'transparent',
        borderBottomColor: 'transparent',
        borderRightColor: C.text0,
      }}
    />
  );
}

function getSlotMeta(slot: SaveSlot) {
  if (slot.save) {
    return {
      headline: slot.save.metadata.name,
      subline: `Season ${slot.save.metadata.currentSeason} · Week ${slot.save.metadata.currentWeek}`,
      action: 'Load Career',
      disabled: false,
      tone: 'save' as const,
    };
  }

  if (slot.draft) {
    return {
      headline: slot.draft.coach.name,
      subline: slot.draft.contractOffers?.length ? 'Contract offers in progress' : 'Coach creation in progress',
      action: 'Resume Draft',
      disabled: false,
      tone: 'draft' as const,
    };
  }

  return {
    headline: 'Empty Slot',
    subline: 'No saved career or draft in this slot',
    action: 'Unavailable',
    disabled: true,
    tone: 'empty' as const,
  };
}

export default function LoadCareerScreen({
  slots,
  onBack,
  onOpenSlot,
  statusMessage,
}: LoadCareerScreenProps) {
  return (
    <AppShell statusMessage={statusMessage}>
      <View style={styles.topBar}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityRole="button">
          <BackArrow />
        </Pressable>
        <View style={styles.topBarCenter}>
          <Text style={styles.topBarEyebrow}>Load · Manage</Text>
          <Text style={styles.topBarTitle}>Load Career</Text>
        </View>
      </View>

      <View style={styles.slotStack}>
        {slots.map((slot) => {
          const meta = getSlotMeta(slot);
          return (
            <View key={slot.slotId} style={[styles.slotCard, meta.tone === 'empty' ? styles.emptyCard : null]}>
              <View style={styles.slotHeader}>
                <View style={styles.slotBadge}>
                  <Text style={styles.slotBadgeText}>{slot.label.replace('Save Slot ', 'S')}</Text>
                </View>
                <View style={styles.slotCopy}>
                  <Text style={[styles.slotTitle, meta.tone === 'empty' ? styles.slotTitleMuted : null]}>{meta.headline}</Text>
                  <Text style={styles.slotSub}>{meta.subline}</Text>
                </View>
              </View>

              <Pressable
                onPress={() => onOpenSlot(slot.slotId)}
                disabled={meta.disabled}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.slotAction,
                  meta.disabled ? styles.slotActionDisabled : null,
                  pressed && !meta.disabled ? styles.pressed : null,
                ]}
              >
                <Text style={[styles.slotActionText, meta.disabled ? styles.slotActionTextDisabled : null]}>{meta.action}</Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 8,
    paddingBottom: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: C.bg2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarCenter: {
    flex: 1,
  },
  topBarEyebrow: {
    color: C.text2,
    fontSize: 10,
    fontFamily: FONT_MONO,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  topBarTitle: {
    color: C.text0,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  slotStack: {
    gap: 10,
  },
  slotCard: {
    backgroundColor: C.bg1,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 16,
    padding: 14,
    gap: 14,
  },
  emptyCard: {
    borderStyle: 'dashed',
    backgroundColor: 'transparent',
  },
  slotHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  slotBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: C.bg3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotBadgeText: {
    color: C.text1,
    fontFamily: FONT_MONO,
    fontSize: 12,
    fontWeight: '700',
  },
  slotCopy: {
    flex: 1,
    gap: 2,
  },
  slotTitle: {
    color: C.text0,
    fontSize: 15,
    fontWeight: '600',
  },
  slotTitleMuted: {
    color: C.text2,
  },
  slotSub: {
    color: C.text2,
    fontSize: 11,
    fontFamily: FONT_MONO,
  },
  slotAction: {
    height: 42,
    borderRadius: 12,
    backgroundColor: C.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotActionDisabled: {
    backgroundColor: C.bg2,
    borderWidth: 1,
    borderColor: C.line,
  },
  slotActionText: {
    color: C.bg0,
    fontSize: 13,
    fontWeight: '700',
  },
  slotActionTextDisabled: {
    color: C.text2,
  },
  pressed: {
    opacity: 0.82,
  },
});
