import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import AppShell from '../components/AppShell';
import type { SeasonAwardsResult, AwardWinner, AllLeagueTeam } from '../engine/seasonAwardsEngine';
import { computeSeasonAwards } from '../engine/seasonAwardsEngine';
import type { CareerSave } from '../models/CareerSave';
import { C, FONT_MONO } from '../theme';

interface AwardsScreenProps {
  careerSave: CareerSave;
  onBack: () => void;
  statusMessage?: string | null;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function SectionHeader({ label }: { label: string }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionHeaderText}>{label.toUpperCase()}</Text>
    </View>
  );
}

function AwardCard({ label, winner, runnerUp }: { label: string; winner: AwardWinner | null; runnerUp?: AwardWinner | null }) {
  if (!winner) {
    return (
      <View style={styles.awardCard}>
        <Text style={styles.awardLabel}>{label}</Text>
        <Text style={styles.noWinner}>No qualifying player this season.</Text>
      </View>
    );
  }
  return (
    <View style={styles.awardCard}>
      <Text style={styles.awardLabel}>{label}</Text>
      <View style={styles.winnerRow}>
        <View style={styles.positionBadge}>
          <Text style={styles.positionBadgeText}>{winner.position}</Text>
        </View>
        <View style={styles.winnerInfo}>
          <Text style={styles.winnerName}>{winner.playerName}</Text>
          <Text style={styles.winnerTeam}>{winner.teamName}</Text>
        </View>
        <View style={styles.winnerStats}>
          <Text style={styles.winnerStatLine}>{winner.statLine}</Text>
          <Text style={styles.winnerAge}>Age {winner.age} · OVR {winner.overallRating}</Text>
        </View>
      </View>
      {winner.blurb ? <Text style={styles.blurb}>{winner.blurb}</Text> : null}
      {runnerUp ? (
        <View style={styles.runnerUpRow}>
          <Text style={styles.runnerUpLabel}>Runner-up: </Text>
          <Text style={styles.runnerUpName}>{runnerUp.playerName}</Text>
          <Text style={styles.runnerUpTeam}> · {runnerUp.teamName} · {runnerUp.statLine}</Text>
        </View>
      ) : null}
    </View>
  );
}

function AllTeamCard({ team }: { team: AllLeagueTeam }) {
  if (team.players.length === 0) {
    return (
      <View style={styles.awardCard}>
        <Text style={styles.awardLabel}>{team.label}</Text>
        <Text style={styles.noWinner}>Not enough qualifying players.</Text>
      </View>
    );
  }
  return (
    <View style={styles.awardCard}>
      <Text style={styles.awardLabel}>{team.label}</Text>
      {team.players.map((p, i) => (
        <View key={p.playerId} style={[styles.allTeamRow, i < team.players.length - 1 && styles.allTeamDivider]}>
          <Text style={styles.allTeamRank}>{i + 1}</Text>
          <View style={styles.positionBadgeSmall}>
            <Text style={styles.positionBadgeText}>{p.position}</Text>
          </View>
          <View style={styles.allTeamInfo}>
            <Text style={styles.allTeamName}>{p.playerName}</Text>
            <Text style={styles.allTeamTeam}>{p.teamName}</Text>
          </View>
          <Text style={styles.allTeamStats}>{p.statLine}</Text>
        </View>
      ))}
    </View>
  );
}

// ─── Main screen ─────────────────────────────────────────────────────────────

export default function AwardsScreen({ careerSave, onBack, statusMessage }: AwardsScreenProps) {
  const awards = useMemo(() => computeSeasonAwards(careerSave), [careerSave]);

  const individualAwards = awards.awards.filter((a) =>
    ['mvp', 'dpoy', 'roty', 'sixthMan', 'mostImproved'].includes(a.id)
  );

  return (
    <AppShell statusMessage={statusMessage}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityRole="button">
          <View style={styles.backArrow} />
        </Pressable>
        <View style={styles.topBarCenter}>
          <Text style={styles.topBarEyebrow}>Season {awards.season}</Text>
          <Text style={styles.topBarTitle}>End of Season Awards</Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        {/* Individual awards */}
        <SectionHeader label="Individual Awards" />
        {individualAwards.map((award) => (
          <AwardCard
            key={award.id}
            label={award.label}
            winner={award.winner}
            runnerUp={award.runnerUp}
          />
        ))}

        {/* All-ACB teams */}
        <SectionHeader label="All-League Teams" />
        <AllTeamCard team={awards.allAcbFirst} />
        <AllTeamCard team={awards.allAcbSecond} />

        {/* All-Rookie team */}
        <SectionHeader label="All-Rookie Team" />
        <AllTeamCard team={awards.allRookieTeam} />

        <View style={{ height: 32 }} />
      </ScrollView>
    </AppShell>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', paddingTop: 8, paddingBottom: 12, gap: 12 },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg2, borderRadius: 10 },
  backArrow: { width: 0, height: 0, borderTopWidth: 5, borderBottomWidth: 5, borderRightWidth: 8, borderTopColor: 'transparent', borderBottomColor: 'transparent', borderRightColor: C.text0 },
  topBarCenter: { flex: 1 },
  topBarEyebrow: { color: C.text2, fontSize: 10, fontWeight: '600', fontFamily: FONT_MONO, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 2 },
  topBarTitle: { color: C.text0, fontSize: 20, fontWeight: '700', letterSpacing: -0.3 },

  scrollContent: { paddingBottom: 16, gap: 0 },

  sectionHeader: { paddingHorizontal: 2, paddingTop: 20, paddingBottom: 8 },
  sectionHeaderText: { color: C.text2, fontSize: 10, fontWeight: '700', fontFamily: FONT_MONO, letterSpacing: 1.1 },

  awardCard: {
    backgroundColor: C.bg1,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.line,
    padding: 16,
    marginBottom: 10,
  },
  awardLabel: { color: C.accent, fontSize: 10, fontWeight: '700', fontFamily: FONT_MONO, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 10 },
  noWinner: { color: C.text2, fontSize: 13 },

  winnerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  positionBadge: { width: 34, height: 34, borderRadius: 10, backgroundColor: C.bg3, alignItems: 'center', justifyContent: 'center' },
  positionBadgeText: { color: C.text1, fontSize: 10, fontWeight: '800', fontFamily: FONT_MONO },
  winnerInfo: { flex: 1 },
  winnerName: { color: C.text0, fontSize: 16, fontWeight: '700', letterSpacing: -0.2 },
  winnerTeam: { color: C.text2, fontSize: 12, marginTop: 1 },
  winnerStats: { alignItems: 'flex-end' },
  winnerStatLine: { color: C.text0, fontSize: 12, fontWeight: '600', fontFamily: FONT_MONO },
  winnerAge: { color: C.text2, fontSize: 10, fontFamily: FONT_MONO, marginTop: 2 },

  blurb: { color: C.text1, fontSize: 12, lineHeight: 18, marginTop: 4, paddingTop: 10, borderTopWidth: 1, borderTopColor: C.line },

  runnerUpRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: C.line },
  runnerUpLabel: { color: C.text2, fontSize: 11, fontFamily: FONT_MONO },
  runnerUpName: { color: C.text1, fontSize: 11, fontWeight: '700', fontFamily: FONT_MONO },
  runnerUpTeam: { color: C.text2, fontSize: 11, fontFamily: FONT_MONO },

  allTeamRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  allTeamDivider: { borderBottomWidth: 1, borderBottomColor: C.line },
  allTeamRank: { color: C.text2, fontSize: 12, fontWeight: '700', fontFamily: FONT_MONO, width: 16, textAlign: 'center' },
  positionBadgeSmall: { width: 28, height: 28, borderRadius: 8, backgroundColor: C.bg3, alignItems: 'center', justifyContent: 'center' },
  allTeamInfo: { flex: 1 },
  allTeamName: { color: C.text0, fontSize: 13, fontWeight: '600' },
  allTeamTeam: { color: C.text2, fontSize: 11, marginTop: 1 },
  allTeamStats: { color: C.text1, fontSize: 11, fontFamily: FONT_MONO, textAlign: 'right' },
});
