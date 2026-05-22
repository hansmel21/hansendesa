import React, { useMemo } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import Button from '../components/Button';
import Card from '../components/Card';
import LeagueResultCard from '../components/LeagueResultCard';
import {
  buildWeeklyRoundup,
  type RoundupTarget,
} from '../engine/weeklyRoundupEngine';
import type { CareerSave } from '../models/CareerSave';

interface WeeklyRoundupScreenProps {
  careerSave: CareerSave;
  target: RoundupTarget | null;
  onBackToWeeklySummary: () => void;
  onBackToDashboard: () => void;
  onOpenLeagueTable: () => void;
  onOpenSelectedRecap: (gameId: string) => void;
  onOpenLegacyPrototype: () => void;
  statusMessage?: string | null;
}

export default function WeeklyRoundupScreen({
  careerSave,
  target,
  onBackToWeeklySummary,
  onBackToDashboard,
  onOpenLeagueTable,
  onOpenSelectedRecap,
  onOpenLegacyPrototype,
  statusMessage,
}: WeeklyRoundupScreenProps) {
  const roundup = useMemo(() => (
    target ? buildWeeklyRoundup(careerSave, target.season, target.week) : null
  ), [careerSave, target]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.shell} showsVerticalScrollIndicator={false}>
        <Card title="Weekly League Roundup" subtitle="All completed primary-league results for the selected week.">
          {roundup ? (
            <>
              <Text style={styles.meta}>Season: {roundup.season}</Text>
              <Text style={styles.meta}>Week: {roundup.week}</Text>
              <Text style={styles.meta}>Games Played: {roundup.gameCount}</Text>
            </>
          ) : (
            <Text style={styles.placeholderText}>No weekly roundup target is available yet.</Text>
          )}
        </Card>

        {roundup ? (
          <>
            {roundup.selectedTeamResult ? (
              <LeagueResultCard
                card={roundup.selectedTeamResult}
                onOpenSelectedRecap={onOpenSelectedRecap}
              />
            ) : null}

            <Card title="Roundup Notes" subtitle="Quick weekly markers derived from completed saved results.">
              <Text style={styles.meta}>
                Biggest Win: {roundup.biggestWin ? `${roundup.biggestWin.winnerTeamName} by ${Math.abs(roundup.biggestWin.homeScore - roundup.biggestWin.awayScore)}` : 'Not available'}
              </Text>
              <Text style={styles.meta}>
                Closest Game: {roundup.closestGame ? `${roundup.closestGame.homeTeamName} ${roundup.closestGame.homeScore}-${roundup.closestGame.awayScore} ${roundup.closestGame.awayTeamName}` : 'Not available'}
              </Text>
              <Text style={styles.meta}>
                Highest Scoring Team: {roundup.highestScoringTeam ? `${roundup.highestScoringTeam.teamName} (${roundup.highestScoringTeam.points})` : 'Not available'}
              </Text>
              {roundup.potentialUpset ? (
                <Text style={styles.meta}>Potential Upset: {roundup.potentialUpset}</Text>
              ) : null}
            </Card>

            <Card title="Other Results" subtitle="All other completed primary-league games for the selected week.">
              <View style={styles.resultList}>
                {roundup.otherResults.map((card) => (
                  <LeagueResultCard
                    key={card.gameId}
                    card={card}
                    onOpenSelectedRecap={onOpenSelectedRecap}
                  />
                ))}
                {!roundup.otherResults.length ? (
                  <Text style={styles.placeholderText}>No other primary-league results were saved for this week.</Text>
                ) : null}
              </View>
            </Card>
          </>
        ) : null}

        <Card title="Actions">
          <Button label="League Table" onPress={onOpenLeagueTable} />
          <Button label="Back To Weekly Summary" onPress={onBackToWeeklySummary} variant="secondary" />
          <Button label="Back To Dashboard" onPress={onBackToDashboard} variant="secondary" />
          <Button label="Open Legacy Prototype" onPress={onOpenLegacyPrototype} variant="secondary" />
        </Card>

        {statusMessage ? (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>{statusMessage}</Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#07090F',
  },
  shell: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
    flexGrow: 1,
    gap: 18,
  },
  meta: {
    color: '#E5E7EB',
    fontSize: 13,
    lineHeight: 20,
  },
  placeholderText: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 13,
    lineHeight: 20,
  },
  resultList: {
    gap: 12,
  },
  notice: {
    backgroundColor: 'rgba(245,166,35,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(245,166,35,0.24)',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  noticeText: {
    color: '#F5A623',
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
});
