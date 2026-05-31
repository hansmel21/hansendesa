import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

const C = { bg0: '#08080A', bg1: '#101013', bg2: '#16161A', bg3: '#1D1D22', line: 'rgba(255,255,255,0.07)', lineStrong: 'rgba(255,255,255,0.12)', text0: '#F5F5F7', text1: 'rgba(245,245,247,0.66)', text2: 'rgba(245,245,247,0.40)', text3: 'rgba(245,245,247,0.26)', accent: '#E76A33', accentSoft: 'rgba(231,106,51,0.14)', success: '#5BB389', successSoft: 'rgba(91,179,137,0.14)', warn: '#E8B14F', warnSoft: 'rgba(232,177,79,0.14)', danger: '#E26060', dangerSoft: 'rgba(226,96,96,0.14)' };
const FONT_MONO = 'monospace';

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
