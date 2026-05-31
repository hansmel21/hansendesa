import React, { useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import { DEFENSIVE_SCHEME_IDS, DEFENSIVE_SCHEMES, OFFENSIVE_SCHEME_IDS, OFFENSIVE_SCHEMES } from '../data/schemes';
import type { CareerDraft } from '../models/CareerSave';
import type { DefensiveSchemeId, OffensiveSchemeId } from '../models/Ratings';

const C = { bg0: '#08080A', bg1: '#101013', bg2: '#16161A', bg3: '#1D1D22', line: 'rgba(255,255,255,0.07)', lineStrong: 'rgba(255,255,255,0.12)', text0: '#F5F5F7', text1: 'rgba(245,245,247,0.66)', text2: 'rgba(245,245,247,0.40)', text3: 'rgba(245,245,247,0.26)', accent: '#E76A33', accentSoft: 'rgba(231,106,51,0.14)', danger: '#E26060' };
const FONT_MONO = 'monospace';

interface CoachPreferencesScreenProps {
  draft: CareerDraft;
  onBack: () => void;
  onNext: (preferences: { offensiveScheme: OffensiveSchemeId; defensiveScheme: DefensiveSchemeId }) => void;
}

export default function CoachPreferencesScreen({ draft, onBack, onNext }: CoachPreferencesScreenProps) {
  const [offense, setOffense] = useState<OffensiveSchemeId | null>(draft.preferredOffensiveScheme);
  const [defense, setDefense] = useState<DefensiveSchemeId | null>(draft.preferredDefensiveScheme);
  const [error, setError] = useState<string | null>(null);

  function submit() {
    if (!offense || !defense) {
      setError('Pick one offensive and one defensive scheme.');
      return;
    }
    setError(null);
    onNext({ offensiveScheme: offense, defensiveScheme: defense });
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <View style={{ width: 0, height: 0, borderTopWidth: 5, borderBottomWidth: 5, borderRightWidth: 8, borderTopColor: 'transparent', borderBottomColor: 'transparent', borderRightColor: C.text0 }} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>New Career · 2 of 3</Text>
          <Text style={styles.topBarTitle}>Schemes</Text>
        </View>
      </View>

      {/* Progress */}
      <View style={styles.progressRow}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={[styles.progressDot, i < 2 ? styles.progressActive : styles.progressInactive]} />
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionLabel}>Offensive Scheme</Text>
        <View style={styles.grid}>
          {OFFENSIVE_SCHEME_IDS.map((id) => {
            const scheme = OFFENSIVE_SCHEMES[id];
            const active = id === offense;
            return (
              <Pressable key={id} onPress={() => setOffense(id)} style={[styles.tile, active && styles.tileActive]}>
                <Text style={[styles.tileTitle, active && styles.tileTitleActive]}>{scheme.label}</Text>
                <Text style={styles.tileDesc}>{scheme.description}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.sectionLabel, { marginTop: 16 }]}>Defensive Scheme</Text>
        <View style={styles.grid}>
          {DEFENSIVE_SCHEME_IDS.map((id) => {
            const scheme = DEFENSIVE_SCHEMES[id];
            const active = id === defense;
            return (
              <Pressable key={id} onPress={() => setDefense(id)} style={[styles.tile, active && styles.tileActive]}>
                <Text style={[styles.tileTitle, active && styles.tileTitleActive]}>{scheme.label}</Text>
                <Text style={styles.tileDesc}>{scheme.description}</Text>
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
  scroll: { paddingHorizontal: 20, paddingBottom: 24 },
  sectionLabel: { color: C.text2, fontSize: 11, fontFamily: FONT_MONO, fontWeight: '500', letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 10, paddingHorizontal: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { width: '48%', backgroundColor: C.bg1, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 14, gap: 6 },
  tileActive: { borderColor: C.accent, backgroundColor: C.accentSoft },
  tileTitle: { color: C.text0, fontSize: 14, fontWeight: '600' },
  tileTitleActive: { color: C.accent },
  tileDesc: { color: C.text2, fontSize: 11, lineHeight: 16 },
  error: { color: C.danger, fontSize: 12, fontWeight: '600', marginTop: 12 },
  bottomAction: { paddingHorizontal: 20, paddingBottom: 24, paddingTop: 8 },
  primaryBtn: { backgroundColor: C.accent, borderRadius: 14, minHeight: 52, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  primaryBtnPressed: { opacity: 0.88 },
  primaryBtnText: { color: C.bg0, fontSize: 16, fontWeight: '600', letterSpacing: -0.1 },
});
