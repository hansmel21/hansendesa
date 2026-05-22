import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import StatusPill from './StatusPill';

interface ActionTileProps {
  title: string;
  subtitle?: string;
  statusLabel?: string | null;
  onPress?: () => void;
  disabled?: boolean;
}

export default function ActionTile({
  title,
  subtitle,
  statusLabel,
  onPress,
  disabled = false,
}: ActionTileProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        disabled ? styles.disabled : null,
        pressed && !disabled ? styles.pressed : null,
      ]}
    >
      <View style={styles.topRow}>
        <Text style={[styles.title, disabled ? styles.disabledTitle : null]}>{title}</Text>
        {statusLabel ? <StatusPill label={statusLabel} tone={disabled ? 'muted' : 'accent'} /> : null}
      </View>
      {subtitle ? (
        <Text style={[styles.subtitle, disabled ? styles.disabledSubtitle : null]}>{subtitle}</Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    width: '48%',
    minWidth: 138,
    backgroundColor: '#141C2B',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 10,
    paddingVertical: 10,
    gap: 6,
  },
  disabled: {
    opacity: 0.6,
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
  topRow: {
    gap: 6,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 16,
  },
  subtitle: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 10,
    lineHeight: 14,
  },
  disabledTitle: {
    color: 'rgba(255,255,255,0.72)',
  },
  disabledSubtitle: {
    color: 'rgba(255,255,255,0.42)',
  },
});
