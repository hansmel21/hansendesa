import React, { useMemo } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import Button from '../components/Button';
import Card from '../components/Card';
import LineupUnitCard from '../components/LineupUnitCard';
import RotationInsightCard from '../components/RotationInsightCard';
import { buildLineupAnalysis } from '../engine/lineupAnalysisEngine';
import type { CareerSave } from '../models/CareerSave';

interface LineupAnalysisScreenProps {
  careerSave: CareerSave;
  onBackToDashboard: () => void;
  onOpenTeamRoster: () => void;
  onOpenRotation: () => void;
  onOpenTeamStats: () => void;
  onOpenLegacyPrototype: () => void;
  statusMessage?: string | null;
}

export default function LineupAnalysisScreen({
  careerSave,
  onBackToDashboard,
  onOpenTeamRoster,
  onOpenRotation,
  onOpenTeamStats,
  onOpenLegacyPrototype,
  statusMessage,
}: LineupAnalysisScreenProps) {
  const analysis = useMemo(() => buildLineupAnalysis(careerSave), [careerSave]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.shell} showsVerticalScrollIndicator={false}>
        <Card
          title="Lineup Analysis"
          subtitle={analysis ? `${analysis.selectedTeamName} · Season ${analysis.currentSeason} · Week ${analysis.currentWeek}` : 'No saved rotation yet.'}
        >
          <Text style={styles.meta}>Selected Team: {analysis?.selectedTeamName || 'Unavailable'}</Text>
          <Text style={styles.meta}>Season: {analysis?.currentSeason || careerSave.state.season}</Text>
          <Text style={styles.meta}>Week: {analysis?.currentWeek || careerSave.state.week}</Text>
          <Text style={styles.meta}>Rotation Status: {analysis?.rotationStatus || 'No saved rotation yet. Set your rotation before viewing lineup analysis.'}</Text>
        </Card>

        {!analysis ? (
          <Card title="Lineup Analysis Unavailable">
            <Text style={styles.empty}>No saved rotation yet. Set your rotation before viewing lineup analysis.</Text>
          </Card>
        ) : (
          <>
            <Card title="Unit Analysis" subtitle="On-paper lineup strength only. No chemistry, morale, injuries, or fatigue are being modeled here.">
              <View style={styles.list}>
                {analysis.units.map((unit) => (
                  <LineupUnitCard key={unit.key} unit={unit} />
                ))}
              </View>
            </Card>

            <Card title="Rotation Insights" subtitle="Simple coaching reads from saved rotation structure and recent form.">
              <View style={styles.list}>
                {analysis.rotationInsights.map((insight) => (
                  <RotationInsightCard key={insight} insight={insight} />
                ))}
              </View>
            </Card>

            <Card title="Scheme Fit Notes" subtitle="Fit is based on current team schemes and saved rotation assignments.">
              <View style={styles.list}>
                {analysis.schemeFitNotes.map((note) => (
                  <Text key={note} style={styles.bullet}>
                    • {note}
                  </Text>
                ))}
              </View>
            </Card>

            <Card title="Recent Form Notes" subtitle="Form impacts the outlook note only. It does not change player ratings or unit scores.">
              <View style={styles.list}>
                {analysis.recentFormNotes.map((note) => (
                  <Text key={note} style={styles.bullet}>
                    • {note}
                  </Text>
                ))}
              </View>
            </Card>
          </>
        )}

        <Card title="Actions">
          <Button label="Back To Dashboard" onPress={onBackToDashboard} />
          <Button label="Team Roster" onPress={onOpenTeamRoster} variant="secondary" />
          <Button label="Manage Rotation" onPress={onOpenRotation} variant="secondary" />
          <Button label="Team Stats" onPress={onOpenTeamStats} variant="secondary" />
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
    backgroundColor: '#08080A',
  },
  shell: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
    flexGrow: 1,
    gap: 18,
  },
  meta: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 13,
    lineHeight: 20,
  },
  list: {
    gap: 12,
  },
  bullet: {
    color: 'rgba(245,245,247,0.66)',
    fontSize: 13,
    lineHeight: 19,
  },
  empty: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 13,
    lineHeight: 20,
  },
  notice: {
    backgroundColor: 'rgba(231,106,51,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(231,106,51,0.28)',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  noticeText: {
    color: '#E76A33',
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
});
