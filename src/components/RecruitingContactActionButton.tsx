import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

interface RecruitingContactActionButtonProps {
  label: string;
  disabled?: boolean;
  onPress: () => void;
  note?: string;
}

export default function RecruitingContactActionButton({
  label,
  disabled = false,
  onPress,
  note,
}: RecruitingContactActionButtonProps) {
  return (
    <View style={styles.shell}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.button,
          disabled ? styles.buttonDisabled : null,
          pressed && !disabled ? styles.buttonPressed : null,
        ]}
      >
        <Text style={[styles.label, disabled ? styles.labelDisabled : null]}>{label}</Text>
      </Pressable>
      {note ? <Text style={styles.note}>{note}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    gap: 6,
  },
  button: {
    backgroundColor: '#1D4ED8',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: 'rgba(147,197,253,0.22)',
  },
  buttonDisabled: {
    backgroundColor: '#1F2937',
    borderColor: 'rgba(255,255,255,0.07)',
  },
  buttonPressed: {
    opacity: 0.88,
  },
  label: {
    color: '#EFF6FF',
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
  labelDisabled: {
    color: '#94A3B8',
  },
  note: {
    color: '#F5F5F7',
    fontSize: 12,
    lineHeight: 18,
  },
});
