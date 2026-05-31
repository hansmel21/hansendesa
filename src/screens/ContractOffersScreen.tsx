import React, { useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { CareerDraft } from '../models/CareerSave';

const C = { bg0: '#08080A', bg1: '#101013', bg2: '#16161A', bg3: '#1D1D22', line: 'rgba(255,255,255,0.07)', lineStrong: 'rgba(255,255,255,0.12)', text0: '#F5F5F7', text1: 'rgba(245,245,247,0.66)', text2: 'rgba(245,245,247,0.40)', text3: 'rgba(245,245,247,0.26)', accent: '#E76A33', accentSoft: 'rgba(231,106,51,0.14)', danger: '#E26060' };
const FONT_MONO = 'monospace';

function formatSalary(baseSalary: number): string {
  return `€${Math.round(baseSalary / 1000)}k`;
}

function formatRisk(jobSecurity: string): string {
  if (jobSecurity === 'fragile') return 'High';
  if (jobSecurity === 'moderate') return 'Med';
  return 'Low';
}

function prestigeStars(prestige: number): string {
  const n = prestige < 50 ? 1 : prestige < 70 ? 2 : 3;
  return '★'.repeat(n) + '☆'.repeat(3 - n);
}

interface ContractOffersScreenProps {
  draft: CareerDraft;
  onBack: () => void;
  onAccept: (offerId: string) => void;
  statusMessage?: string | null;
}

export default function ContractOffersScreen({ draft, onBack, onAccept, statusMessage }: ContractOffersScreenProps) {
  const offers = draft.contractOffers || [];
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const canSign = Boolean(selectedId);

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <View style={{ width: 0, height: 0, borderTopWidth: 5, borderBottomWidth: 5, borderRightWidth: 8, borderTopColor: 'transparent', borderBottomColor: 'transparent', borderRightColor: C.text0 }} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>New Career · 3 of 3</Text>
          <Text style={styles.topBarTitle}>Offers</Text>
        </View>
      </View>

      {/* Progress */}
      <View style={styles.progressRow}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={[styles.progressDot, styles.progressActive]} />
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionLabel}>Contract Offers</Text>
        <View style={{ gap: 10 }}>
          {offers.map((offer) => {
            const active = offer.id === selectedId;
            const monogram = offer.teamName.slice(0, 3).toUpperCase();
            const salary = formatSalary(offer.contractValue.baseSalary);
            const term = `${offer.contractYears}y`;
            const risk = formatRisk(offer.jobSecurity);
            const goal = offer.boardExpectations[0]?.split(' ').slice(0, 2).join(' ') || '—';
            const stars = prestigeStars(offer.teamPrestige);

            return (
              <Pressable key={offer.id} onPress={() => setSelectedId(offer.id)} style={[styles.card, active && styles.cardActive]}>
                <View style={styles.cardHeader}>
                  <View style={styles.monogram}>
                    <Text style={styles.monogramText}>{monogram}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.teamName}>{offer.teamName}</Text>
                    <Text style={styles.teamMeta}>OVR {offer.rosterStrength} · {stars} Prestige</Text>
                  </View>
                  {active ? (
                    <View style={styles.selectedPill}>
                      <Text style={styles.selectedPillText}>Selected</Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.statsRow}>
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>{salary}</Text>
                    <Text style={styles.statLabel}>Salary</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>{term}</Text>
                    <Text style={styles.statLabel}>Term</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>{risk}</Text>
                    <Text style={styles.statLabel}>Risk</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>{goal}</Text>
                    <Text style={styles.statLabel}>Goal</Text>
                  </View>
                </View>

                <Text style={styles.boardText}>
                  Board: <Text style={styles.boardValue}>{offer.boardExpectations[0] || '—'}</Text>
                </Text>
              </Pressable>
            );
          })}

          {!offers.length ? (
            <Text style={styles.empty}>No offers available.</Text>
          ) : null}

          {statusMessage ? (
            <View style={styles.notice}>
              <Text style={styles.noticeText}>{statusMessage}</Text>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Bottom action */}
      <View style={styles.bottomAction}>
        <Pressable
          onPress={() => { if (selectedId) onAccept(selectedId); }}
          disabled={!canSign}
          style={({ pressed }) => [styles.primaryBtn, !canSign && styles.primaryBtnDisabled, pressed && canSign && styles.primaryBtnPressed]}
        >
          <Text style={[styles.primaryBtnText, !canSign && styles.primaryBtnTextMuted]}>
            {canSign ? 'Sign Contract' : 'Pick a Team First'}
          </Text>
          {canSign ? (
            <View style={{ width: 0, height: 0, borderTopWidth: 6, borderBottomWidth: 6, borderLeftWidth: 9, borderTopColor: 'transparent', borderBottomColor: 'transparent', borderLeftColor: C.bg0 }} />
          ) : null}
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
  scroll: { paddingHorizontal: 20, paddingBottom: 24 },
  sectionLabel: { color: C.text2, fontSize: 11, fontFamily: FONT_MONO, fontWeight: '500', letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 10, paddingHorizontal: 4 },
  card: { backgroundColor: C.bg1, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 16 },
  cardActive: { borderColor: C.accent, backgroundColor: C.accentSoft },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  monogram: { width: 40, height: 40, borderRadius: 11, backgroundColor: C.bg3, alignItems: 'center', justifyContent: 'center' },
  monogramText: { color: C.text0, fontSize: 12, fontWeight: '700', fontFamily: FONT_MONO, letterSpacing: 0.5 },
  teamName: { color: C.text0, fontSize: 15, fontWeight: '600' },
  teamMeta: { color: C.text2, fontSize: 11, fontFamily: FONT_MONO, letterSpacing: 0.3, marginTop: 2 },
  selectedPill: { backgroundColor: C.accent, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  selectedPillText: { color: C.bg0, fontSize: 11, fontWeight: '700', fontFamily: FONT_MONO },
  statsRow: { flexDirection: 'row', paddingTop: 14, borderTopWidth: 1, borderTopColor: C.line, marginBottom: 12 },
  statItem: { flex: 1, alignItems: 'center', gap: 3 },
  statDivider: { width: 1, backgroundColor: C.line, marginVertical: 2 },
  statValue: { color: C.text0, fontSize: 14, fontWeight: '600', fontFamily: FONT_MONO },
  statLabel: { color: C.text2, fontSize: 10, fontFamily: FONT_MONO, letterSpacing: 0.6, textTransform: 'uppercase' },
  boardText: { color: C.text1, fontSize: 12 },
  boardValue: { color: C.text0, fontWeight: '500' },
  empty: { color: C.text2, fontSize: 13, lineHeight: 20 },
  notice: { backgroundColor: C.accentSoft, borderWidth: 1, borderColor: 'rgba(231,106,51,0.28)', borderRadius: 14, padding: 14 },
  noticeText: { color: C.accent, fontSize: 13, fontWeight: '700' },
  bottomAction: { paddingHorizontal: 20, paddingBottom: 24, paddingTop: 8 },
  primaryBtn: { backgroundColor: C.accent, borderRadius: 14, minHeight: 52, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  primaryBtnDisabled: { backgroundColor: C.bg3 },
  primaryBtnPressed: { opacity: 0.88 },
  primaryBtnText: { color: C.bg0, fontSize: 16, fontWeight: '600', letterSpacing: -0.1 },
  primaryBtnTextMuted: { color: C.text2 },
});
