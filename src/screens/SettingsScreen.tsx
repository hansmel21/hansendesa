import React, { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import AppShell from '../components/AppShell';

const C = { bg0: '#08080A', bg1: '#101013', bg2: '#16161A', line: 'rgba(255,255,255,0.07)', text0: '#F5F5F7', text1: 'rgba(245,245,247,0.66)', text2: 'rgba(245,245,247,0.40)', accent: '#E76A33' };
const FONT_MONO = 'monospace';

interface SettingsScreenProps {
  onBack: () => void;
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

function ChoiceRow({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (nextValue: string) => void;
}) {
  return (
    <View style={styles.choiceRow}>
      <Text style={styles.choiceLabel}>{label}</Text>
      <View style={styles.choiceList}>
        {options.map((option) => {
          const active = option === value;
          return (
            <Pressable
              key={option}
              onPress={() => onChange(option)}
              style={({ pressed }) => [
                styles.choiceChip,
                active ? styles.choiceChipActive : null,
                pressed ? styles.pressed : null,
              ]}
            >
              <Text style={[styles.choiceChipText, active ? styles.choiceChipTextActive : null]}>{option}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function ToggleRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (nextValue: boolean) => void;
}) {
  return (
    <View style={styles.toggleRow}>
      <Text style={styles.toggleLabel}>{label}</Text>
      <Switch value={value} onValueChange={onChange} trackColor={{ false: '#313138', true: '#E76A33' }} thumbColor="#F5F5F7" />
    </View>
  );
}

export default function SettingsScreen({
  onBack,
  statusMessage,
}: SettingsScreenProps) {
  const [speed, setSpeed] = useState('Normal');
  const [difficulty, setDifficulty] = useState('Pro');
  const [compactUi, setCompactUi] = useState(true);
  const [autosave, setAutosave] = useState(true);

  return (
    <AppShell statusMessage={statusMessage}>
      <View style={styles.topBar}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityRole="button">
          <BackArrow />
        </Pressable>
        <View style={styles.topBarCenter}>
          <Text style={styles.topBarEyebrow}>Native Alpha</Text>
          <Text style={styles.topBarTitle}>Settings</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Gameplay</Text>
        <ChoiceRow label="Sim Speed" value={speed} options={['Slow', 'Normal', 'Fast', 'Instant']} onChange={setSpeed} />
        <ChoiceRow label="Difficulty" value={difficulty} options={['Rookie', 'Pro', 'Veteran']} onChange={setDifficulty} />
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Interface</Text>
        <ToggleRow label="Compact UI" value={compactUi} onChange={setCompactUi} />
        <ToggleRow label="Auto-save after week advance" value={autosave} onChange={setAutosave} />
        <Text style={styles.note}>These controls are alpha-only shell settings for the native pass. Career state, recruiting logic, and the legacy prototype remain unchanged.</Text>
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
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  topBarTitle: {
    color: C.text0,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  card: {
    backgroundColor: C.bg1,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 16,
    padding: 14,
    gap: 14,
  },
  sectionTitle: {
    color: C.text2,
    fontSize: 10,
    fontFamily: FONT_MONO,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  choiceRow: {
    gap: 8,
  },
  choiceLabel: {
    color: C.text1,
    fontSize: 13,
    fontWeight: '600',
  },
  choiceList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  choiceChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: C.bg2,
    borderWidth: 1,
    borderColor: C.line,
  },
  choiceChipActive: {
    backgroundColor: C.accent,
    borderColor: C.accent,
  },
  choiceChipText: {
    color: C.text1,
    fontSize: 12,
    fontWeight: '600',
  },
  choiceChipTextActive: {
    color: C.bg0,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toggleLabel: {
    color: C.text0,
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
    marginRight: 12,
  },
  note: {
    color: C.text2,
    fontSize: 11,
    lineHeight: 17,
  },
  pressed: {
    opacity: 0.82,
  },
});
