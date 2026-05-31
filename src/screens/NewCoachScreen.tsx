import React, { useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import type { NewCoachProfileInput } from '../state/careerStore';

const C = { bg0: '#08080A', bg1: '#101013', bg2: '#16161A', bg3: '#1D1D22', line: 'rgba(255,255,255,0.07)', lineStrong: 'rgba(255,255,255,0.12)', text0: '#F5F5F7', text1: 'rgba(245,245,247,0.66)', text2: 'rgba(245,245,247,0.40)', text3: 'rgba(245,245,247,0.26)', accent: '#E76A33', accentSoft: 'rgba(231,106,51,0.14)', danger: '#E26060' };
const FONT_MONO = 'monospace';

const BACKGROUNDS = ['Former Player', 'College Coach', 'Analyst', 'Assistant'];
const PERSONALITIES = [
  { id: 'Disciplinarian', desc: 'Building culture. Slow growth, high loyalty.' },
  { id: 'Tactician',      desc: 'Plan first, execute second. Scheme bonuses.' },
  { id: "Players' Coach", desc: 'Trust the room. Morale and chemistry buffs.' },
  { id: 'Builder',        desc: 'Develop young talent at the expense of wins.' },
];

interface NewCoachScreenProps {
  initialValues?: Partial<NewCoachProfileInput>;
  onBack: () => void;
  onNext: (profile: NewCoachProfileInput) => void;
}

export default function NewCoachScreen({ initialValues, onBack, onNext }: NewCoachScreenProps) {
  const initName = initialValues
    ? `${initialValues.firstName || ''} ${initialValues.lastName || ''}`.trim()
    : '';
  const [name, setName] = useState(initName);
  const [background, setBackground] = useState('Former Player');
  const [personality, setPersonality] = useState('Tactician');
  const [error, setError] = useState<string | null>(null);

  function submit() {
    const trimmed = name.trim();
    if (!trimmed || trimmed.length < 2) {
      setError('Enter your coach name.');
      return;
    }
    setError(null);
    const parts = trimmed.split(' ');
    const lastName = parts.length > 1 ? parts.pop()! : parts[0];
    const firstName = parts.join(' ') || lastName;
    onNext({ firstName, lastName, age: 35, nationality: 'Spanish' });
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <View style={{ width: 0, height: 0, borderTopWidth: 5, borderBottomWidth: 5, borderRightWidth: 8, borderTopColor: 'transparent', borderBottomColor: 'transparent', borderRightColor: C.text0 }} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>New Career · 1 of 3</Text>
          <Text style={styles.topBarTitle}>Coach</Text>
        </View>
      </View>

      {/* Progress */}
      <View style={styles.progressRow}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={[styles.progressDot, i < 1 ? styles.progressActive : styles.progressInactive]} />
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* Identity */}
        <Text style={styles.sectionLabel}>Identity</Text>
        <View style={styles.card}>
          <Text style={styles.fieldLabel}>Name</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Coach name"
            placeholderTextColor={C.text3}
            style={styles.input}
            autoCapitalize="words"
          />
          <Text style={[styles.fieldLabel, { marginTop: 14 }]}>Background</Text>
          <View style={styles.chipRow}>
            {BACKGROUNDS.map((b) => {
              const active = b === background;
              return (
                <Pressable key={b} onPress={() => setBackground(b)} style={[styles.chip, active && styles.chipActive]}>
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{b}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Personality */}
        <Text style={[styles.sectionLabel, { marginTop: 16 }]}>Personality</Text>
        <View style={{ gap: 8 }}>
          {PERSONALITIES.map((p) => {
            const active = p.id === personality;
            return (
              <Pressable key={p.id} onPress={() => setPersonality(p.id)} style={[styles.radioCard, active && styles.radioCardActive]}>
                <View style={[styles.radio, active && styles.radioActive]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.radioTitle}>{p.id}</Text>
                  <Text style={styles.radioDesc}>{p.desc}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}
      </ScrollView>

      {/* Bottom action */}
      <View style={styles.bottomAction}>
        <Pressable onPress={submit} style={({ pressed }) => [styles.primaryBtn, pressed && styles.primaryBtnPressed]}>
          <Text style={styles.primaryBtnText}>Continue</Text>
          <View style={{ width: 0, height: 0, borderTopWidth: 6, borderBottomWidth: 6, borderLeftWidth: 9, borderTopColor: 'transparent', borderBottomColor: 'transparent', borderLeftColor: C.bg0 }} />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: C.bg0 },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12 },
  backBtn: { width: 36, height: 36, borderRadius: 10, borderWidth: 1, borderColor: C.line, backgroundColor: C.bg1, alignItems: 'center', justifyContent: 'center' },
  eyebrow: { color: C.text2, fontSize: 10, fontFamily: FONT_MONO, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 2 },
  topBarTitle: { color: C.text0, fontSize: 20, fontWeight: '600', letterSpacing: -0.3 },
  progressRow: { flexDirection: 'row', gap: 6, paddingHorizontal: 20, paddingBottom: 8 },
  progressDot: { flex: 1, height: 3, borderRadius: 999 },
  progressActive: { backgroundColor: C.accent },
  progressInactive: { backgroundColor: C.bg3 },
  scroll: { paddingHorizontal: 20, paddingBottom: 24, gap: 0 },
  sectionLabel: { color: C.text2, fontSize: 11, fontFamily: FONT_MONO, fontWeight: '500', letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 10, paddingHorizontal: 4 },
  card: { backgroundColor: C.bg1, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 16, gap: 0 },
  fieldLabel: { color: C.text2, fontSize: 11, fontFamily: FONT_MONO, letterSpacing: 0.6, textTransform: 'uppercase', marginBottom: 8 },
  input: { backgroundColor: C.bg2, color: C.text0, borderWidth: 1, borderColor: C.line, borderRadius: 10, fontSize: 15, fontWeight: '500', paddingHorizontal: 12, paddingVertical: 10 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingVertical: 7, paddingHorizontal: 12, backgroundColor: C.bg2, borderWidth: 1, borderColor: C.line, borderRadius: 10 },
  chipActive: { backgroundColor: C.text0, borderColor: C.text0 },
  chipText: { color: C.text1, fontSize: 12, fontWeight: '500' },
  chipTextActive: { color: C.bg0 },
  radioCard: { backgroundColor: C.bg1, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  radioCardActive: { borderColor: C.accent, backgroundColor: C.accentSoft },
  radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 1, borderColor: C.lineStrong },
  radioActive: { backgroundColor: C.accent, borderColor: C.accent },
  radioTitle: { color: C.text0, fontSize: 14, fontWeight: '600' },
  radioDesc: { color: C.text2, fontSize: 12, marginTop: 2 },
  error: { color: C.danger, fontSize: 12, fontWeight: '600', marginTop: 8 },
  bottomAction: { paddingHorizontal: 20, paddingBottom: 24, paddingTop: 8 },
  primaryBtn: { backgroundColor: C.accent, borderRadius: 14, minHeight: 52, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  primaryBtnPressed: { opacity: 0.88 },
  primaryBtnText: { color: C.bg0, fontSize: 16, fontWeight: '600', letterSpacing: -0.1 },
});
