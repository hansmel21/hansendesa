import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import AppShell from '../components/AppShell';
import { generateLeagueNews } from '../engine/leagueNewsEngine';
import { buildWeeklyRoundup, type RoundupTarget } from '../engine/weeklyRoundupEngine';
import type { CareerSave } from '../models/CareerSave';
import { C, FONT_MONO } from '../theme';


const bottomNavItems = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'team', label: 'Team' },
  { key: 'week', label: 'Week' },
  { key: 'recruiting', label: 'Scouting' },
  { key: 'league', label: 'League' },
];

interface WeeklyRoundupScreenProps {
  careerSave: CareerSave;
  target: RoundupTarget | null;
  onBackToWeeklySummary: () => void;
  onBackToDashboard: () => void;
  onOpenDashboard: () => void;
  onOpenTeam: () => void;
  onOpenWeek: () => void;
  onOpenRecruiting: () => void;
  onOpenLeagueTable: () => void;
  onOpenSelectedRecap: (gameId: string) => void;
  onOpenLegacyPrototype?: () => void;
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

function HeadlineCard({ label, value, sub, tone }: { label: string; value: string; sub: string; tone: string }) {
  const color = tone === 'success' ? C.success : tone === 'warn' ? C.warn : tone === 'danger' ? C.danger : C.accent;
  return (
    <View style={styles.headlineCard}>
      <Text style={styles.headlineLabel}>{label}</Text>
      <Text style={[styles.headlineValue, { color }]}>{value}</Text>
      <Text style={styles.headlineSub}>{sub}</Text>
    </View>
  );
}

export default function WeeklyRoundupScreen({
  careerSave,
  target,
  onBackToWeeklySummary,
  onOpenDashboard,
  onOpenTeam,
  onOpenWeek,
  onOpenRecruiting,
  onOpenLeagueTable,
  onOpenSelectedRecap,
  statusMessage,
}: WeeklyRoundupScreenProps) {
  const roundup = useMemo(() => (target ? buildWeeklyRoundup(careerSave, target.season, target.week) : null), [careerSave, target]);
  const leagueNews = useMemo(() => generateLeagueNews(careerSave), [careerSave]);

  return (
    <AppShell
      statusMessage={statusMessage}
      bottomNavItems={bottomNavItems}
      currentBottomNavKey="league"
      onBottomNavPress={(key) => {
        if (key === 'dashboard') onOpenDashboard();
        if (key === 'team') onOpenTeam();
        if (key === 'week') onOpenWeek();
        if (key === 'recruiting') onOpenRecruiting();
        if (key === 'league') onOpenLeagueTable();
      }}
    >
      <View style={styles.topBar}>
        <Pressable onPress={onOpenLeagueTable} style={styles.backBtn} accessibilityRole="button">
          <BackArrow />
        </Pressable>
        <View style={styles.topBarCenter}>
          <Text style={styles.topBarEyebrow}>Spanish Pro · League-Wide</Text>
          <Text style={styles.topBarTitle}>Week {roundup?.week || target?.week || careerSave.state.week} Roundup</Text>
        </View>
      </View>

      {roundup ? (
        <>
          <View style={styles.headlineGrid}>
            <HeadlineCard
              label="Biggest Win"
              value={roundup.biggestWin ? `${roundup.biggestWin.winnerTeamName}` : '—'}
              sub={roundup.biggestWin ? `${Math.abs(roundup.biggestWin.homeScore - roundup.biggestWin.awayScore)}-point margin` : 'No result'}
              tone="success"
            />
            <HeadlineCard
              label="Closest Game"
              value={roundup.closestGame ? `${Math.abs(roundup.closestGame.homeScore - roundup.closestGame.awayScore)} pts` : '—'}
              sub={roundup.closestGame ? `${roundup.closestGame.homeTeamName} vs ${roundup.closestGame.awayTeamName}` : 'No result'}
              tone="warn"
            />
            <HeadlineCard
              label="Upset"
              value={roundup.potentialUpset ? 'Possible' : '—'}
              sub={roundup.potentialUpset || 'No major upset signal'}
              tone="danger"
            />
            <HeadlineCard
              label="Top Scoring"
              value={roundup.highestScoringTeam ? `${roundup.highestScoringTeam.points} pts` : '—'}
              sub={roundup.highestScoringTeam ? roundup.highestScoringTeam.teamName : 'No result'}
              tone="accent"
            />
          </View>

          <Text style={styles.sectionTitle}>All Results</Text>
          <View style={styles.resultsCard}>
            {roundup.allResults.map((result, index) => (
              <Pressable
                key={result.gameId}
                onPress={() => result.isSelectedTeamGame ? onOpenSelectedRecap(result.gameId) : undefined}
                style={({ pressed }) => [styles.resultRow, index < roundup.allResults.length - 1 ? styles.rowBorder : null, pressed && result.isSelectedTeamGame ? styles.pressed : null]}
                accessibilityRole={result.isSelectedTeamGame ? 'button' : undefined}
              >
                <View style={styles.resultSideRight}>
                  <Text style={[styles.teamText, result.homeScore > result.awayScore ? styles.teamWinner : styles.teamLoser]}>{result.homeTeamName}</Text>
                </View>
                <Text style={styles.scoreCell}>{result.homeScore}</Text>
                <Text style={styles.scoreCell}>{result.awayScore}</Text>
                <View style={styles.resultSideLeft}>
                  <Text style={[styles.teamText, result.awayScore > result.homeScore ? styles.teamWinner : styles.teamLoser]}>{result.awayTeamName}</Text>
                </View>
              </Pressable>
            ))}
          </View>

          <Text style={styles.sectionTitle}>League News</Text>
          <View style={styles.newsCard}>
            {leagueNews.map((item, i) => (
              <View key={i} style={[styles.newsRow, i < leagueNews.length - 1 ? styles.newsRowBorder : null]}>
                <Text style={styles.newsBullet}>›</Text>
                <Text style={styles.newsText}>{item}</Text>
              </View>
            ))}
          </View>

          <Pressable onPress={onBackToWeeklySummary} style={({ pressed }) => [styles.secondaryBtn, pressed ? styles.pressed : null]} accessibilityRole="button">
            <Text style={styles.secondaryBtnText}>Back To Weekly Checklist</Text>
          </Pressable>
        </>
      ) : (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>No weekly roundup target is available yet.</Text>
        </View>
      )}
    </AppShell>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 12,
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.bg2,
    borderRadius: 10,
  },
  topBarCenter: {
    flex: 1,
  },
  topBarEyebrow: {
    color: C.text2,
    fontSize: 10,
    fontWeight: '600',
    fontFamily: FONT_MONO,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  topBarTitle: {
    color: C.text0,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  headlineGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  headlineCard: {
    width: '48%',
    backgroundColor: C.bg1,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 14,
    padding: 14,
  },
  headlineLabel: {
    color: C.text2,
    fontSize: 10,
    fontFamily: FONT_MONO,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  headlineValue: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 6,
  },
  headlineSub: {
    color: C.text2,
    fontSize: 11,
    marginTop: 2,
  },
  sectionTitle: {
    color: C.text2,
    fontSize: 11,
    fontWeight: '700',
    fontFamily: FONT_MONO,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    paddingHorizontal: 4,
    marginBottom: 10,
    marginTop: 4,
  },
  resultsCard: {
    backgroundColor: C.bg1,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 18,
    overflow: 'hidden',
  },
  newsCard: {
    backgroundColor: C.bg1,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 18,
    overflow: 'hidden',
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  newsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 11,
    alignItems: 'flex-start',
  },
  newsRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  newsBullet: {
    color: C.accent,
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
  },
  newsText: {
    flex: 1,
    color: C.text1,
    fontSize: 13,
    lineHeight: 19,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 6,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  pressed: {
    opacity: 0.7,
  },
  resultSideRight: {
    flex: 1,
    alignItems: 'flex-end',
  },
  resultSideLeft: {
    flex: 1,
    alignItems: 'flex-start',
  },
  teamText: {
    color: C.text1,
    fontSize: 13,
    fontWeight: '500',
  },
  teamWinner: {
    color: C.text0,
    fontWeight: '700',
  },
  teamLoser: {
    color: C.text2,
  },
  scoreCell: {
    color: C.text0,
    fontSize: 15,
    fontWeight: '700',
    fontFamily: FONT_MONO,
    width: 28,
    textAlign: 'center',
  },
  secondaryBtn: {
    backgroundColor: C.bg1,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  secondaryBtnText: {
    color: C.text1,
    fontSize: 14,
    fontWeight: '600',
  },
  emptyCard: {
    backgroundColor: C.bg1,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
  },
  emptyText: {
    color: C.text2,
    fontSize: 13,
    textAlign: 'center',
  },
});