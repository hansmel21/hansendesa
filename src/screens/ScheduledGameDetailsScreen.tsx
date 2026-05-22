import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import ActionGrid from '../components/ActionGrid';
import ActionTile from '../components/ActionTile';
import AppShell from '../components/AppShell';
import PrimaryActionButton from '../components/PrimaryActionButton';
import ScreenHeader from '../components/ScreenHeader';
import SectionCard from '../components/SectionCard';
import StatusPill from '../components/StatusPill';
import { getProjectedGamePlan } from '../engine/gamePlanEngine';
import { getMatchupComparison } from '../engine/matchupPreviewEngine';
import { getCompletedGameResultForWeek, getScheduledGamePreview } from '../engine/scheduleEngine';
import type { CareerSave } from '../models/CareerSave';
import type { ProjectedGamePlan } from '../models/Schedule';

interface ScheduledGameDetailsScreenProps {
  careerSave: CareerSave;
  onBackToWeeklySummary: () => void;
  onOpenPostGameRecap: () => void;
  onSimulateGame: () => void;
  onUseProjectedGamePlan: (gamePlan: ProjectedGamePlan) => void;
  onOpenLegacyPrototype: () => void;
  statusMessage?: string | null;
}

function renderLines(lines: string[]) {
  return lines.map((line) => (
    <Text key={line} style={styles.bullet}>
      • {line}
    </Text>
  ));
}

export default function ScheduledGameDetailsScreen({
  careerSave,
  onBackToWeeklySummary,
  onOpenPostGameRecap,
  onSimulateGame,
  onUseProjectedGamePlan,
  onOpenLegacyPrototype,
  statusMessage,
}: ScheduledGameDetailsScreenProps) {
  const preview = useMemo(() => getScheduledGamePreview(careerSave), [careerSave]);
  const comparison = useMemo(() => getMatchupComparison(careerSave), [careerSave]);
  const projectedGamePlan = useMemo(() => getProjectedGamePlan(careerSave), [careerSave]);
  const completedGame = useMemo(() => getCompletedGameResultForWeek(careerSave, careerSave.state.week), [careerSave]);
  const savedGamePlan = careerSave.state.weeklyContext?.selectedGamePlan ?? null;
  const activeGamePlan = savedGamePlan || projectedGamePlan;
  const isCompleted = Boolean(completedGame || preview?.status === 'completed');

  return (
    <AppShell statusMessage={statusMessage}>
      <ScreenHeader
        eyebrow="Scheduled Game"
        title={preview ? `${preview.selectedTeamName} ${preview.isHomeGame ? 'vs' : '@'} ${preview.opponentTeamName}` : 'Scheduled Game'}
        subtitle={preview ? `Week ${preview.week} · ${preview.leagueLevel}` : 'No scheduled game preview available'}
        rightContent={<StatusPill label={isCompleted ? 'Completed' : 'Scheduled'} tone={isCompleted ? 'success' : 'accent'} />}
      />

      <SectionCard title="Game Overview" subtitle="Current-week matchup context and saved status.">
        {preview ? (
          <>
            <Text style={styles.meta}>Venue: {preview.isHomeGame ? 'Home' : 'Away'}</Text>
            <Text style={styles.meta}>Opponent Projected Standing: {preview.opponentProjectedStanding ? `#${preview.opponentProjectedStanding}` : 'Not available yet'}</Text>
            <Text style={styles.meta}>Opponent Roster Strength: {preview.opponentRosterStrength ?? 'Not available yet'}</Text>
            <Text style={styles.meta}>Opponent Prestige: {preview.opponentPrestige ?? 'Not available yet'}</Text>
            <Text style={styles.summaryText}>{preview.previewNote}</Text>
            {preview.resultSummary ? <Text style={styles.summaryText}>{preview.resultSummary}</Text> : null}
          </>
        ) : (
          <Text style={styles.empty}>No scheduled opponent preview is available for the current week yet.</Text>
        )}
      </SectionCard>

      <SectionCard title="Primary Actions" subtitle="Review the game plan, simulate, then open recap.">
        {activeGamePlan ? (
          <PrimaryActionButton
            label="Use This Game Plan"
            caption={savedGamePlan ? 'A game plan is already saved for this week.' : 'Save the projected plan into the current weekly context.'}
            onPress={() => projectedGamePlan && onUseProjectedGamePlan(projectedGamePlan)}
            disabled={isCompleted}
          />
        ) : null}
        <ActionGrid>
          <ActionTile title="Simulate Game" subtitle="Runs the native quick result simulation." onPress={onSimulateGame} disabled={isCompleted} statusLabel={isCompleted ? 'Done' : 'Ready'} />
          <ActionTile title="View Box Score / Recap" subtitle="Open the saved recap after simulation." onPress={onOpenPostGameRecap} disabled={!isCompleted} />
          <ActionTile title="Back To Weekly Hub" subtitle="Return to the weekly flow." onPress={onBackToWeeklySummary} />
          <ActionTile title="Open Legacy Prototype" subtitle="Open the WebView fallback." onPress={onOpenLegacyPrototype} />
        </ActionGrid>
      </SectionCard>

      {activeGamePlan ? (
        <SectionCard title="Projected Game Plan" subtitle={savedGamePlan ? 'Saved for the current week.' : 'Generated from the current matchup preview and coach preferences.'}>
          <Text style={styles.meta}>Recommended Pace: {activeGamePlan.recommendedPace}</Text>
          <Text style={styles.meta}>Offensive Focus: {activeGamePlan.offensiveFocus}</Text>
          <Text style={styles.meta}>Defensive Focus: {activeGamePlan.defensiveFocus}</Text>
          <Text style={styles.meta}>Rotation Emphasis: {activeGamePlan.rotationEmphasis}</Text>
          <Text style={styles.meta}>Key Advantage: {activeGamePlan.keyMatchupAdvantage}</Text>
          <Text style={styles.meta}>Key Concern: {activeGamePlan.keyMatchupConcern}</Text>
          <Text style={styles.summaryText}>{activeGamePlan.coachingNote}</Text>
        </SectionCard>
      ) : null}

      {completedGame ? (
        <SectionCard title="Game Result" subtitle="Stored in the active career save for the current week.">
          <Text style={styles.resultScore}>Final: {completedGame.homeScore}-{completedGame.awayScore}</Text>
          <Text style={styles.summaryText}>{completedGame.summaryText}</Text>
          {renderLines(completedGame.keyFactors)}
        </SectionCard>
      ) : null}

      {comparison ? (
        <SectionCard title="Matchup Comparison" subtitle="Saved ratings and rotations only.">
          <Text style={styles.meta}>{comparison.selectedTeam.teamName}: OVR {comparison.selectedTeam.overallRating} · OFF {comparison.selectedTeam.offenseRating} · DEF {comparison.selectedTeam.defenseRating}</Text>
          <Text style={styles.meta}>{comparison.opponentTeam.teamName}: OVR {comparison.opponentTeam.overallRating} · OFF {comparison.opponentTeam.offenseRating} · DEF {comparison.opponentTeam.defenseRating}</Text>
          <Text style={styles.summaryText}>{comparison.tacticalPreview}</Text>
        </SectionCard>
      ) : null}

      {preview ? (
        <SectionCard title="Additional Context" subtitle="Preview, tactical, stakes, and history notes.">
          {renderLines([
            ...preview.matchupOverview,
            ...preview.tacticalNotes,
            ...preview.stakes,
            ...preview.history,
          ])}
        </SectionCard>
      ) : null}
    </AppShell>
  );
}

const styles = StyleSheet.create({
  meta: {
    color: '#E5E7EB',
    fontSize: 13,
    lineHeight: 20,
  },
  summaryText: {
    color: '#E5E7EB',
    fontSize: 13,
    lineHeight: 20,
  },
  resultScore: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  bullet: {
    color: '#E5E7EB',
    fontSize: 13,
    lineHeight: 20,
  },
  empty: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 13,
    lineHeight: 20,
  },
});
