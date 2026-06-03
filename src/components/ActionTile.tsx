import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import StatusPill from './StatusPill';
import { C, FONT_MONO } from '../theme';

const R = { sm: 8, md: 12, lg: 18, xl: 24, pill: 999 };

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
      {statusLabel ? (
        <View style={styles.statusRow}>
          <StatusPill label={statusLabel} tone={disabled ? 'muted' : 'accent'} />
        </View>
      ) : null}
      <Text style={[styles.title, disabled ? styles.disabledTitle : null]}>{title}</Text>
      {subtitle ? (
        <Text style={[styles.subtitle, disabled ? styles.disabledSubtitle : null]}>{subtitle}</Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    width: '48%',
    minWidth: 144,
    backgroundColor: C.bg1,
    borderRadius: R.md,
    borderWidth: 1,
    borderColor: C.line,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 5,
  },
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.98 }],
  },
  statusRow: {
    marginBottom: 2,
  },
  title: {
    color: C.text0,
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 18,
  },
  subtitle: {
    color: C.text2,
    fontSize: 12,
    lineHeight: 17,
  },
  disabledTitle: {
    color: C.text2,
  },
  disabledSubtitle: {
    color: C.text3,
  },
});
