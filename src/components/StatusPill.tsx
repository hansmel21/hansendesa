import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C, FONT_MONO } from '../theme';


type StatusTone = 'accent' | 'success' | 'warning' | 'danger' | 'muted';

interface StatusPillProps {
  label: string;
  tone?: StatusTone;
  onPress?: () => void;
  interactive?: boolean;
}

const toneColors: Record<StatusTone, { bg: string; fg: string; border: string }> = {
  accent:  { bg: C.accentSoft,  fg: C.accent,  border: 'rgba(231,106,51,0.34)' },
  success: { bg: C.successSoft, fg: C.success, border: 'rgba(91,179,137,0.34)' },
  warning: { bg: C.warnSoft,    fg: C.warn,    border: 'rgba(232,177,79,0.36)' },
  danger:  { bg: C.dangerSoft,  fg: C.danger,  border: 'rgba(226,96,96,0.36)' },
  muted:   { bg: C.bg3,         fg: C.text1,   border: C.lineStrong },
};

export default function StatusPill({ label, tone = 'muted', onPress, interactive = false }: StatusPillProps) {
  const { bg, fg, border } = toneColors[tone];
  const pill = (
    <View style={[styles.pill, { backgroundColor: bg, borderColor: border }]}>
      <View style={[styles.dot, { backgroundColor: fg }]} />
      <Text style={[styles.label, { color: fg }]}>{label}</Text>
      {interactive || onPress ? <Text style={[styles.chevron, { color: fg }]}>›</Text> : null}
    </View>
  );
  if (!onPress) {
    return pill;
  }
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [pressed ? styles.pressed : null]}>
      {pill}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    height: 26,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.98 }],
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 999,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    fontFamily: FONT_MONO,
    textTransform: 'uppercase',
    letterSpacing: 0.2,
  },
  chevron: {
    marginLeft: -1,
    fontSize: 15,
    fontWeight: '900',
    lineHeight: 16,
  },
});
