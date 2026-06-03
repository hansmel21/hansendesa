import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { DimensionValue } from 'react-native';

import AppShell from '../components/AppShell';
import { getProjectedGamePlan } from '../engine/gamePlanEngine';
import { getMatchupComparison } from '../engine/matchupPreviewEngine';
import { getCompletedGameResultForWeek, getScheduledGamePreview } from '../engine/scheduleEngine';
import { getRotationReadiness } from '../engine/weeklySimulationEngine';
import type { CareerSave } from '../models/CareerSave';
import type { ProjectedGamePlan } from '../models/Schedule';
import { getSelectedTeamFromCareerSave } from '../state/careerStore';
import { C, FONT_MONO } from '../theme';


const bottomNavItems = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'team', label: 'Team' },
  { key: 'week', label: 'Week' },
  { key: 'recruiting', label: 'Scouting' },
  { key: 'league', label: 'League' },
];

interface ScheduledGameDetailsScreenProps {
  careerSave: CareerSave;
  onBackToWeeklySummary: () => void;
  onOpenPostGameRecap: () => void;
  onSaveGamePlan: (gamePlan: ProjectedGamePlan) => Promise<boolean>;
  onOpenSimulateGame: () => void;
  onOpenDashboard: () => void;
  onOpenTeamHub: () => void;
  onOpenRecruiting: () => void;
  onOpenLeagueTable: () => void;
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

function SectionTitle({ label }: { label: string }) {
  return <Text style={styles.sectionTitle}>{label}</Text>;
}

function Monogram({ name, color, size = 40 }: { name: string; color: string; size?: number }) {
  return (
    <View style={[styles.monogram, { backgroundColor: color, width: size, height: size, borderRadius: size * 0.28 }]}>
      <Text style={[styles.monogramText, { fontSize: size * 0.32 }]}>{name.slice(0, 3).toUpperCase()}</Text>
    </View>
  );
}

function MatchupBar({
  label,
  us,
  them,
  teamColor,
}: {
  label: string;
  us: number;
  them: number;
  teamColor: string;
}) {
  const diff = us - them;
  const usWidth: DimensionValue = `${Math.max(0, Math.min(100, us))}%`;
  const themWidth: DimensionValue = `${Math.max(0, Math.min(100, them))}%`;
  return (
    <View style={styles.matchupRow}>
      <Text style={styles.matchupLabel}>{label}</Text>
      <View style={styles.matchupTrack}>
        <View style={styles.matchupHalf}>
          <View style={[styles.matchupFill, { width: usWidth, backgroundColor: teamColor, alignSelf: 'flex-end' }]} />
        </View>
        <View style={styles.matchupDivider} />
        <View style={styles.matchupHalf}>
          <View style={[styles.matchupFill, { width: themWidth, backgroundColor: C.bg3 }]} />
        </View>
      </View>
      <Text style={[styles.matchupDiff, { color: diff >= 0 ? C.success : C.danger }]}>
        {diff >= 0 ? `+${diff}` : diff}
      </Text>
    </View>
  );
}

function ChoiceRow({
  label,
  options,
  selected,
  onSelect,
  last = false,
}: {
  label: string;
  options: string[];
  selected: string;
  onSelect: (value: string) => void;
  last?: boolean;
}) {
  return (
    <View style={[styles.choiceRow, !last ? styles.choiceBorder : null]}>
      <Text style={styles.choiceLabel}>{label}</Text>
      <View style={styles.choiceList}>
        {options.map((option) => {
          const active = option === selected;
          return (
            <Pressable
              key={option}
              onPress={() => onSelect(option)}
              style={({ pressed }) => [
                styles.choiceChip,
                active ? styles.choiceChipActive : styles.choiceChipInactive,
                pressed ? { opacity: 0.82 } : null,
              ]}
              accessibilityRole="button"
            >
              <Text style={[styles.choiceChipText, active ? styles.choiceChipTextActive : styles.choiceChipTextInactive]}>
                {option}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function resolveOffenseChoice(plan: ProjectedGamePlan | null): string {
  const focus = plan?.offensiveFocus?.toLowerCase() || '';
  if (focus.includes('pick and roll')) return 'Pick & Roll';
  if (focus.includes('isolation')) return 'Iso Heavy';
  if (focus.includes('guards') || focus.includes('three-point')) return 'Pace & Space';
  return 'Motion';
}

function resolveDefenseChoice(plan: ProjectedGamePlan | null): string {
  const focus = plan?.defensiveFocus?.toLowerCase() || '';
  if (focus.includes('turnover') || focus.includes('pressure')) return 'Aggressive';
  if (focus.includes('rim') || focus.includes('paint')) return 'Drop';
  if (focus.includes('balanced')) return 'Zone';
  return 'Switch';
}

function resolvePaceChoice(plan: ProjectedGamePlan | null): string {
  if (plan?.recommendedPace === 'Fast pace') return 'Up-tempo';
  if (plan?.recommendedPace === 'Slow half-court pace') return 'Slow';
  return 'Balanced';
}

function resolveFocusChoice(plan: ProjectedGamePlan | null): string {
  const emphasis = `${plan?.rotationEmphasis || ''} ${plan?.coachingNote || ''}`.toLowerCase();
  if (emphasis.includes('transition')) return 'Limit transition';
  if (emphasis.includes('glass') || emphasis.includes('rebound')) return 'Crash glass';
  if (emphasis.includes('guard') || emphasis.includes('pg')) return 'Slow their PG';
  return 'Force long 2s';
}

function toStoredPace(choice: string): ProjectedGamePlan['recommendedPace'] {
  if (choice === 'Up-tempo') return 'Fast pace';
  if (choice === 'Slow') return 'Slow half-court pace';
  return 'Balanced pace';
}

function buildManualGamePlan(
  basePlan: ProjectedGamePlan,
  offenseChoice: string,
  defenseChoice: string,
  paceChoice: string,
  focusChoice: string,
): ProjectedGamePlan {
  const alignedChoices = [
    offenseChoice === resolveOffenseChoice(basePlan),
    defenseChoice === resolveDefenseChoice(basePlan),
    paceChoice === resolvePaceChoice(basePlan),
  ].filter(Boolean).length;

  return {
    ...basePlan,
    offensiveFocus: offenseChoice,
    defensiveFocus: defenseChoice,
    recommendedPace: toStoredPace(paceChoice),
    rotationEmphasis: focusChoice,
    suggestedAdjustment: `${focusChoice}. ${basePlan.suggestedAdjustment}`,
    riskLevel: alignedChoices >= 2 ? basePlan.riskLevel : alignedChoices === 1 ? 'Medium' : 'High',
    confidenceLevel: alignedChoices >= 2 ? basePlan.confidenceLevel : alignedChoices === 1 ? 'Moderate confidence' : 'Low confidence',
    coachingNote: `${basePlan.coachingNote} Focus this week: ${focusChoice}.`,
  };
}

export default function ScheduledGameDetailsScreen({
  careerSave,
  onBackToWeeklySummary,
  onOpenPostGameRecap,
  onSaveGamePlan,
  onOpenSimulateGame,
  onOpenDashboard,
  onOpenTeamHub,
  onOpenRecruiting,
  onOpenLeagueTable,
  statusMessage,
}: ScheduledGameDetailsScreenProps) {
  const preview = useMemo(() => getScheduledGamePreview(careerSave), [careerSave]);
  const comparison = useMemo(() => getMatchupComparison(careerSave), [careerSave]);
  const projectedGamePlan = useMemo(() => getProjectedGamePlan(careerSave), [careerSave]);
  const completedGame = useMemo(() => getCompletedGameResultForWeek(careerSave, careerSave.state.week), [careerSave]);
  const selectedTeam = useMemo(() => getSelectedTeamFromCareerSave(careerSave), [careerSave]);
  const rotationReadiness = useMemo(() => getRotationReadiness(careerSave), [careerSave]);
  const [isSaving, setIsSaving] = useState(false);
  const [playsTab, setPlaysTab] = useState<'summary' | number>('summary');

  const [offenseChoice, setOffenseChoice] = useState(() => resolveOffenseChoice(projectedGamePlan));
  const [defenseChoice, setDefenseChoice] = useState(() => resolveDefenseChoice(projectedGamePlan));
  const [paceChoice, setPaceChoice] = useState(() => resolvePaceChoice(projectedGamePlan));
  const [focusChoice, setFocusChoice] = useState(() => resolveFocusChoice(projectedGamePlan));

  const isCompleted = Boolean(completedGame || preview?.status === 'completed');
  const teamColor = selectedTeam?.primaryColor ?? C.accent;

  const difficultyTone = comparison?.matchupDifficulty === 'Very Difficult' || comparison?.matchupDifficulty === 'Difficult'
    ? { bg: C.warnSoft, fg: C.warn }
    : comparison?.matchupDifficulty === 'Balanced'
      ? { bg: C.bg3, fg: C.text1 }
      : { bg: C.successSoft, fg: C.success };

  async function handleSavePlan() {
    if (!projectedGamePlan || isSaving) {
      return;
    }
    setIsSaving(true);
    try {
      const nextPlan = buildManualGamePlan(projectedGamePlan, offenseChoice, defenseChoice, paceChoice, focusChoice);
      const saved = await onSaveGamePlan(nextPlan);
      if (saved) {
        onOpenSimulateGame();
      }
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <AppShell
      statusMessage={statusMessage}
      bottomNavItems={bottomNavItems}
      currentBottomNavKey="week"
      onBottomNavPress={(key) => {
        if (key === 'dashboard') onOpenDashboard();
        if (key === 'team') onOpenTeamHub();
        if (key === 'recruiting') onOpenRecruiting();
        if (key === 'league') onOpenLeagueTable();
      }}
    >
      <View style={styles.topBar}>
        <Pressable onPress={onBackToWeeklySummary} style={styles.backBtn} accessibilityRole="button">
          <BackArrow />
        </Pressable>
        <View style={styles.topBarCenter}>
          <Text style={styles.topBarEyebrow}>Week {careerSave.state.week}</Text>
          <Text style={styles.topBarTitle}>Prepare For Game</Text>
        </View>
      </View>

      {isCompleted && completedGame ? (() => {
        const plays = completedGame.playByPlay || [];
        const byQuarter: Record<number, typeof plays> = {};
        plays.forEach((e) => {
          if (!byQuarter[e.quarter]) byQuarter[e.quarter] = [];
          byQuarter[e.quarter].push(e);
        });
        const quarters = Object.keys(byQuarter).map(Number).sort((a, b) => a - b);
        return (
          <View style={styles.resultCard}>
            <View style={styles.resultScoreRow}>
              <Text style={styles.resultScore}>{completedGame.homeScore}</Text>
              <Text style={styles.resultDash}>-</Text>
              <Text style={styles.resultScore}>{completedGame.awayScore}</Text>
            </View>

            {/* Sub-tabs */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.playsTabRow} contentContainerStyle={styles.playsTabRowContent}>
              <Pressable onPress={() => setPlaysTab('summary')} style={[styles.playsTabChip, playsTab === 'summary' && styles.playsTabChipActive]}>
                <Text style={[styles.playsTabLabel, playsTab === 'summary' && styles.playsTabLabelActive]}>Summary</Text>
              </Pressable>
              {quarters.map((q) => (
                <Pressable key={q} onPress={() => setPlaysTab(q)} style={[styles.playsTabChip, playsTab === q && styles.playsTabChipActive]}>
                  <Text style={[styles.playsTabLabel, playsTab === q && styles.playsTabLabelActive]}>Q{q}</Text>
                </Pressable>
              ))}
            </ScrollView>

            {playsTab === 'summary' ? (
              <>
                <Text style={styles.resultSummary}>{completedGame.summaryText}</Text>
                <View style={styles.postGameActionWrap}>
                  <Pressable onPress={onOpenPostGameRecap} style={({ pressed }) => [styles.postGamePrimaryBtn, pressed ? styles.pressed : null]} accessibilityRole="button">
                    <Text style={styles.primaryBtnText}>View Full Recap</Text>
                  </Pressable>
                </View>
                <Pressable onPress={onBackToWeeklySummary} style={({ pressed }) => [styles.linkBtn, pressed ? styles.pressed : null]} accessibilityRole="button">
                  <Text style={styles.linkBtnText}>Open Weekly Checklist</Text>
                </Pressable>
              </>
            ) : (
              <ScrollView style={styles.playsBox} nestedScrollEnabled showsVerticalScrollIndicator>
                {(byQuarter[playsTab as number] || []).map((event) => (
                  <View key={`${event.quarter}_${event.clock}_${event.description}`} style={styles.playsRow}>
                    <Text style={styles.playsClock}>{event.clock}</Text>
                    <Text style={styles.playsText}>{event.description.replace(/^Q\d\s\d{1,2}:\d{2}\s-\s/, '')}</Text>
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        );
      })() : null}

      {!isCompleted && preview ? (
        <>
          {!rotationReadiness.hasSavedRotation ? (
            <View style={styles.noticeCard}>
              <Text style={styles.noticeTitle}>Rotation Needed</Text>
              <Text style={styles.noticeBody}>Set your rotation before simulating the game. You can still review the matchup and projected game plan from here.</Text>
            </View>
          ) : null}

          <View style={styles.opponentCard}>
            <View style={styles.opponentRow}>
              <Monogram name={preview.opponentTeamName} color={C.bg3} size={42} />
              <View style={styles.opponentInfo}>
                <Text style={styles.opponentName}>{preview.opponentTeamName}</Text>
                <Text style={styles.opponentMeta}>
                  {preview.selectedTeamName} {preview.isHomeGame ? 'vs' : '@'} {preview.opponentTeamName}
                </Text>
                <Text style={styles.opponentMeta}>
                  OVR {preview.opponentRosterStrength != null ? Math.round(preview.opponentRosterStrength) : '—'} · {preview.isHomeGame ? 'Home' : 'Away'}
                </Text>
              </View>
              <View style={[styles.difficultyPill, { backgroundColor: difficultyTone.bg }]}>
                <Text style={[styles.difficultyPillText, { color: difficultyTone.fg }]}>
                  {comparison?.matchupDifficulty || 'Balanced'}
                </Text>
              </View>
            </View>
          </View>

          {comparison ? (
            <>
              <SectionTitle label="Matchup Comparison" />
              <View style={styles.card}>
                <MatchupBar label="Offense" us={comparison.selectedTeam.offenseRating} them={comparison.opponentTeam.offenseRating} teamColor={teamColor} />
                <View style={styles.divider} />
                <MatchupBar label="Defense" us={comparison.selectedTeam.defenseRating} them={comparison.opponentTeam.defenseRating} teamColor={teamColor} />
                <View style={styles.divider} />
                <MatchupBar label="Starters" us={comparison.selectedTeam.starterStrength ?? comparison.selectedTeam.overallRating} them={comparison.opponentTeam.starterStrength ?? comparison.opponentTeam.overallRating} teamColor={teamColor} />
                <View style={styles.divider} />
                <MatchupBar label="Bench" us={comparison.selectedTeam.benchStrength ?? comparison.selectedTeam.overallRating} them={comparison.opponentTeam.benchStrength ?? comparison.opponentTeam.overallRating} teamColor={teamColor} />
              </View>
              <View style={styles.noteCard}>
                <Text style={styles.noteLabel}>Game Read</Text>
                <Text style={styles.noteBody}>{comparison.tacticalPreview}</Text>
              </View>
            </>
          ) : null}

          <SectionTitle label="Projected Game Plan" />
          <View style={styles.card}>
            <ChoiceRow label="Offense" options={['Motion', 'Pick & Roll', 'Iso Heavy', 'Pace & Space']} selected={offenseChoice} onSelect={setOffenseChoice} />
            <ChoiceRow label="Defense" options={['Switch', 'Drop', 'Aggressive', 'Zone']} selected={defenseChoice} onSelect={setDefenseChoice} />
            <ChoiceRow label="Pace" options={['Slow', 'Balanced', 'Up-tempo']} selected={paceChoice} onSelect={setPaceChoice} />
            <ChoiceRow label="Focus" options={['Slow their PG', 'Crash glass', 'Force long 2s', 'Limit transition']} selected={focusChoice} onSelect={setFocusChoice} last />
          </View>

          <Pressable
            onPress={handleSavePlan}
            disabled={!projectedGamePlan || isSaving || !rotationReadiness.hasSavedRotation}
            style={({ pressed }) => [
              styles.primaryBtn,
              (!projectedGamePlan || isSaving || !rotationReadiness.hasSavedRotation) ? styles.disabledBtn : null,
              pressed && projectedGamePlan && !isSaving && rotationReadiness.hasSavedRotation ? styles.pressed : null,
            ]}
            accessibilityRole="button"
          >
            <Text style={styles.primaryBtnText}>{isSaving ? 'Saving Game Plan...' : 'Use Game Plan · Simulate Game'}</Text>
          </Pressable>

          <Pressable onPress={onBackToWeeklySummary} style={({ pressed }) => [styles.secondaryBtn, pressed ? styles.pressed : null]} accessibilityRole="button">
            <Text style={styles.secondaryBtnText}>Open Weekly Checklist</Text>
          </Pressable>
        </>
      ) : null}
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
  sectionTitle: {
    color: C.text2,
    fontSize: 11,
    fontWeight: '700',
    fontFamily: FONT_MONO,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    paddingHorizontal: 4,
    marginBottom: 10,
    marginTop: 4,
  },
  monogram: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  monogramText: {
    color: C.text0,
    fontWeight: '800',
    fontFamily: FONT_MONO,
    letterSpacing: 0.6,
  },
  card: {
    backgroundColor: C.bg1,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.line,
    overflow: 'hidden',
  },
  opponentCard: {
    backgroundColor: C.bg1,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.line,
    padding: 16,
  },
  opponentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  opponentInfo: {
    flex: 1,
    gap: 3,
  },
  opponentName: {
    color: C.text0,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  opponentMeta: {
    color: C.text2,
    fontSize: 11,
    fontFamily: FONT_MONO,
  },
  difficultyPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  difficultyPillText: {
    fontSize: 11,
    fontWeight: '700',
    fontFamily: FONT_MONO,
  },
  matchupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  matchupLabel: {
    color: C.text1,
    fontSize: 12,
    fontWeight: '500',
    width: 58,
  },
  matchupTrack: {
    flex: 1,
    flexDirection: 'row',
    height: 6,
    borderRadius: 3,
    backgroundColor: C.bg3,
    overflow: 'hidden',
  },
  matchupHalf: {
    flex: 1,
    justifyContent: 'center',
  },
  matchupDivider: {
    width: 1,
    backgroundColor: C.lineStrong,
  },
  matchupFill: {
    height: 6,
    borderRadius: 3,
  },
  matchupDiff: {
    width: 32,
    textAlign: 'right',
    fontSize: 11,
    fontWeight: '700',
    fontFamily: FONT_MONO,
  },
  divider: {
    height: 1,
    backgroundColor: C.line,
    marginHorizontal: 16,
  },
  noteCard: {
    backgroundColor: C.bg1,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.line,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  noteLabel: {
    color: C.text2,
    fontSize: 10,
    fontWeight: '700',
    fontFamily: FONT_MONO,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  noteBody: {
    color: C.text1,
    fontSize: 13,
    lineHeight: 19,
  },
  choiceRow: {
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  choiceBorder: {
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  choiceLabel: {
    color: C.text2,
    fontSize: 9,
    fontWeight: '700',
    fontFamily: FONT_MONO,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  choiceList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  choiceChip: {
    paddingHorizontal: 11,
    paddingVertical: 13,
    borderRadius: 9,
  },
  choiceChipActive: {
    backgroundColor: C.text0,
  },
  choiceChipInactive: {
    backgroundColor: C.bg2,
    borderWidth: 1,
    borderColor: C.line,
  },
  choiceChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  choiceChipTextActive: {
    color: C.bg0,
  },
  choiceChipTextInactive: {
    color: C.text1,
  },
  primaryBtn: {
    backgroundColor: C.accent,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: C.bg0,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  secondaryBtn: {
    backgroundColor: C.bg2,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.lineStrong,
    paddingVertical: 14,
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: C.text0,
    fontSize: 14,
    fontWeight: '600',
  },
  linkBtn: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  postGameActionWrap: {
    width: '100%',
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 8,
  },
  postGamePrimaryBtn: {
    flex: 1,
    backgroundColor: C.accent,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  postGameSecondaryBtn: {
    flex: 1,
    backgroundColor: C.bg2,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.lineStrong,
    paddingVertical: 14,
    alignItems: 'center',
  },
  linkBtnText: {
    color: C.text2,
    fontSize: 12,
    fontWeight: '600',
    fontFamily: FONT_MONO,
  },
  disabledBtn: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.78,
  },
  noticeCard: {
    backgroundColor: C.accentSoft,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(231,106,51,0.28)',
    padding: 14,
    gap: 6,
  },
  noticeTitle: {
    color: C.accent,
    fontSize: 13,
    fontWeight: '700',
    fontFamily: FONT_MONO,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  noticeBody: {
    color: C.text1,
    fontSize: 12,
    lineHeight: 18,
  },
  resultCard: {
    backgroundColor: C.bg1,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.line,
    paddingTop: 24,
    paddingBottom: 16,
    paddingHorizontal: 16,
    gap: 14,
  },
  playsTabRow: {
    marginHorizontal: -4,
  },
  playsTabRowContent: {
    gap: 6,
    paddingHorizontal: 4,
  },
  playsTabChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: C.bg3,
    borderWidth: 1,
    borderColor: C.line,
  },
  playsTabChipActive: {
    backgroundColor: C.accent,
    borderColor: C.accent,
  },
  playsTabLabel: {
    color: C.text2,
    fontSize: 12,
    fontWeight: '700',
    fontFamily: FONT_MONO,
  },
  playsTabLabelActive: {
    color: C.bg0,
  },
  playsBox: {
    maxHeight: 340,
  },
  playsRow: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
    alignItems: 'flex-start',
  },
  playsClock: {
    width: 48,
    color: C.accent,
    fontSize: 10,
    fontWeight: '700',
    fontFamily: FONT_MONO,
  },
  playsText: {
    flex: 1,
    color: C.text1,
    fontSize: 12,
    lineHeight: 17,
  },
  resultScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  resultScore: {
    color: C.text0,
    fontSize: 42,
    fontWeight: '800',
    fontFamily: FONT_MONO,
    letterSpacing: -2,
  },
  resultDash: {
    color: C.text2,
    fontSize: 22,
    fontWeight: '500',
    fontFamily: FONT_MONO,
  },
  resultSummary: {
    color: C.text1,
    fontSize: 13,
    lineHeight: 19,
  },
});
