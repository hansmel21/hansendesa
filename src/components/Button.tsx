import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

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
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        variant === 'primary' ? styles.primary : styles.secondary,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}
    >
      <Text style={[styles.label, variant === 'secondary' && styles.secondaryLabel, disabled && styles.disabledLabel]}>
        {label}
      </Text>
      {caption ? <Text style={[styles.caption, disabled && styles.disabledCaption]}>{caption}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderWidth: 1,
    gap: 2,
  },
  primary: {
    backgroundColor: '#F5A623',
    borderColor: '#F5A623',
  },
  secondary: {
    backgroundColor: '#141B27',
    borderColor: 'rgba(255,255,255,0.1)',
  },
  disabled: {
    backgroundColor: '#111722',
    borderColor: 'rgba(255,255,255,0.06)',
    opacity: 0.78,
  },
  pressed: {
    transform: [{ scale: 0.99 }],
  },
  label: {
    color: '#071019',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  secondaryLabel: {
    color: '#F8FAFC',
  },
  disabledLabel: {
    color: 'rgba(255,255,255,0.65)',
  },
  caption: {
    color: 'rgba(7,16,25,0.72)',
    fontSize: 10,
    fontWeight: '600',
  },
  disabledCaption: {
    color: 'rgba(255,255,255,0.4)',
  },
});
