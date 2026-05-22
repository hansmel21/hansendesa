import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

type StatusTone = 'accent' | 'success' | 'warning' | 'danger' | 'muted';

interface StatusPillProps {
  label: string;
  tone?: StatusTone;
}

const toneStyles: Record<StatusTone, { backgroundColor: string; borderColor: string; color: string }> = {
  accent: {
    backgroundColor: 'rgba(59,130,246,0.12)',
    borderColor: 'rgba(59,130,246,0.22)',
    color: '#93C5FD',
  },
  success: {
    backgroundColor: 'rgba(34,197,94,0.12)',
    borderColor: 'rgba(34,197,94,0.24)',
    color: '#86EFAC',
  },
  warning: {
    backgroundColor: 'rgba(245,166,35,0.12)',
    borderColor: 'rgba(245,166,35,0.24)',
    color: '#F5A623',
  },
  danger: {
    backgroundColor: 'rgba(239,68,68,0.12)',
    borderColor: 'rgba(239,68,68,0.24)',
    color: '#FCA5A5',
  },
  muted: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderColor: 'rgba(255,255,255,0.10)',
    color: '#CBD5E1',
  },
};

export default function StatusPill({ label, tone = 'muted' }: StatusPillProps) {
  const theme = toneStyles[tone];
  return (
    <View style={[styles.pill, { backgroundColor: theme.backgroundColor, borderColor: theme.borderColor }]}>
      <Text style={[styles.label, { color: theme.color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  label: {
    fontSize: 10,
    fontWeight: '800',
  },
});
