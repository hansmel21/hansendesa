import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C, FONT_MONO } from '../theme';

const R = { sm: 8, md: 12, lg: 18, xl: 24, pill: 999 };

interface ButtonProps {
  label: string;
  onPress?: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary';
  caption?: string;
}

export default function Button({
  label,
  onPress,
  disabled = false,
  variant = 'primary',
  caption,
}: ButtonProps) {
  const isPrimary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        isPrimary ? styles.primary : styles.ghost,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}
    >
      <View style={styles.inner}>
        <View style={styles.textCol}>
          <Text
            style={[
              styles.label,
              !isPrimary && styles.ghostLabel,
              disabled && styles.disabledLabel,
            ]}
          >
            {label}
          </Text>
          {caption ? (
            <Text style={[styles.caption, !isPrimary && styles.ghostCaption, disabled && styles.disabledCaption]}>
              {caption}
            </Text>
          ) : null}
        </View>
        <Text style={[styles.arrow, !isPrimary && styles.ghostArrow, disabled && styles.disabledArrow]}>
          →
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    width: '100%',
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  primary: {
    backgroundColor: C.accent,
    borderColor: C.accent,
  },
  ghost: {
    backgroundColor: 'transparent',
    borderColor: C.lineStrong,
  },
  disabled: {
    backgroundColor: C.bg3,
    borderColor: C.line,
    opacity: 0.78,
  },
  pressed: {
    transform: [{ scale: 0.99 }],
    opacity: 0.9,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  textCol: {
    flex: 1,
    gap: 2,
  },
  label: {
    color: C.bg0,
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0,
  },
  ghostLabel: {
    color: C.text0,
  },
  disabledLabel: {
    color: C.text2,
  },
  caption: {
    color: 'rgba(8,8,10,0.72)',
    fontSize: 12,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.2,
  },
  ghostCaption: {
    color: C.text2,
  },
  disabledCaption: {
    color: C.text3,
  },
  arrow: {
    color: C.bg0,
    fontSize: 16,
    fontWeight: '400',
  },
  ghostArrow: {
    color: C.text2,
  },
  disabledArrow: {
    color: C.text3,
  },
});
