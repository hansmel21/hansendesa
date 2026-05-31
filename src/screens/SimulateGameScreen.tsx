import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import AppShell from '../components/AppShell';
import type { SimpleGameSimulationResult } from '../engine/simpleGameSimulationEngine';
import { getCompletedGameResultForWeek, getScheduledGamePreview } from '../engine/scheduleEngine';
import type { CareerSave } from '../models/CareerSave';
import type { PlayByPlayEvent, SimpleScheduledGameResult } from '../models/Game';
import { getSelectedTeamFromCareerSave } from '../state/careerStore';

const C = { bg0: '#08080A', bg1: '#101013', bg2: '#16161A', bg3: '#1D1D22', line: 'rgba(255,255,255,0.07)', lineStrong: 'rgba(255,255,255,0.12)', text0: '#F5F5F7', text1: 'rgba(245,245,247,0.66)', text2: 'rgba(245,245,247,0.40)', text3: 'rgba(245,245,247,0.26)', accent: '#E76A33', accentSoft: 'rgba(231,106,51,0.14)' };
const FONT_MONO = 'monospace';

interface SimulateGameScreenProps {
  careerSave: CareerSave;
  onBackToPrepareGame: () => void;
  onBackToWeeklySummary: () => void;
  onSimulateGame: () => Promise<SimpleGameSimulationResult>;
  onOpenPostGameRecap: () => void;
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

function Monogram({ name, color }: { name: string; color: string }) {
  return (
    <View style={[styles.monogram, { backgroundColor: color }]}>
      <Text style={styles.monogramText}>{name.slice(0, 3).toUpperCase()}</Text>
    </View>
  );
}

function SimSide({
  name,
  color,
  score,
  isLeading,
  alignRight = false,
}: {
  name: string;
  color: string;
  score: number;
  isLeading: boolean;
  alignRight?: boolean;
}) {
  return (
    <View style={[styles.simSide, alignRight ? styles.simSideReverse : null]}>
      <Monogram name={name} color={color} />
      <View style={{ minWidth: 0, alignItems: alignRight ? 'flex-end' : 'flex-start' }}>
        <Text style={[styles.sideScore, { color: isLeading ? C.text0 : C.text1 }]}>{score}</Text>
        <Text style={styles.sideCode}>{name.slice(0, 3).toUpperCase()}</Text>
      </View>
    </View>
  );
}

export default function SimulateGameScreen({
  careerSave,
  onBackToPrepareGame,
  onBackToWeeklySummary,
  onSimulateGame,
  onOpenPostGameRecap,
  statusMessage,
}: SimulateGameScreenProps) {
  const preview = useMemo(() => getScheduledGamePreview(careerSave), [careerSave]);
  const selectedTeam = useMemo(() => getSelectedTeamFromCareerSave(careerSave), [careerSave]);
  const completedGame = useMemo(() => getCompletedGameResultForWeek(careerSave, careerSave.state.week), [careerSave]);

  const [quarter, setQuarter] = useState(completedGame ? 4 : 1);
  const [clock, setClock] = useState(completedGame ? '00:00' : '10:00');
  const [usScore, setUsScore] = useState(() => {
    if (!completedGame || !selectedTeam) return 0;
    return completedGame.homeTeamId === selectedTeam.id ? completedGame.homeScore : completedGame.awayScore;
  });
  const [oppScore, setOppScore] = useState(() => {
    if (!completedGame || !selectedTeam) return 0;
    return completedGame.homeTeamId === selectedTeam.id ? completedGame.awayScore : completedGame.homeScore;
  });
  const [feed, setFeed] = useState<PlayByPlayEvent[]>(completedGame?.playByPlay || []);
  const [feedIndex, setFeedIndex] = useState(-1);
  const [isRunning, setIsRunning] = useState(false);
  const [isPreparing, setIsPreparing] = useState(false);
  const [done, setDone] = useState(Boolean(completedGame));
  const [gameResult, setGameResult] = useState<SimpleScheduledGameResult | null>(completedGame || null);

  const selectedTeamName = selectedTeam?.name || 'Selected Team';
  const opponentName = preview?.opponentTeamName || 'Opponent';
  const selectedTeamColor = selectedTeam?.primaryColor ?? C.accent;

  function applyFinalScore(finalResult: SimpleScheduledGameResult) {
    if (!selectedTeam) {
      return;
    }
    setQuarter(4);
    setClock('00:00');
    setUsScore(finalResult.homeTeamId === selectedTeam.id ? finalResult.homeScore : finalResult.awayScore);
    setOppScore(finalResult.homeTeamId === selectedTeam.id ? finalResult.awayScore : finalResult.homeScore);
    setDone(true);
    setIsRunning(false);
  }

  function applyPlayEvent(event: PlayByPlayEvent) {
    if (!selectedTeam || !gameResult) {
      return;
    }
    setQuarter(event.quarter);
    setClock(event.clock);
    const selectedIsHome = gameResult.homeTeamId === selectedTeam.id;
    setUsScore(selectedIsHome ? event.homeScore : event.awayScore);
    setOppScore(selectedIsHome ? event.awayScore : event.homeScore);
  }

  useEffect(() => {
    if (!isRunning || done || !feed.length || !gameResult) {
      return;
    }

    const timeout = setTimeout(() => {
      const nextIndex = feedIndex + 1;
      if (nextIndex >= feed.length) {
        applyFinalScore(gameResult);
        return;
      }
      const event = feed[nextIndex];
      setFeedIndex(nextIndex);
      applyPlayEvent(event);
    }, 260);

    return () => clearTimeout(timeout);
  }, [done, feed, feedIndex, gameResult, isRunning]);

  async function ensureSimulationLoaded(skipToFinal = false) {
    if (gameResult) {
      if (skipToFinal) {
        applyFinalScore(gameResult);
      } else {
        setIsRunning(true);
      }
      return;
    }

    setIsPreparing(true);
    const result = await onSimulateGame();
    setIsPreparing(false);

    if (!result.ok || !result.gameResult || !selectedTeam) {
      return;
    }

    setGameResult(result.gameResult);
    setFeed(result.gameResult.playByPlay || []);
    setFeedIndex(-1);
    setUsScore(0);
    setOppScore(0);
    setQuarter(1);
    setClock('10:00');

    if (skipToFinal) {
      applyFinalScore(result.gameResult);
      return;
    }

    setDone(false);
    setIsRunning(true);
  }

  if (!preview || !selectedTeam) {
    return (
      <AppShell statusMessage={statusMessage}>
        <View style={styles.topBar}>
          <Pressable onPress={onBackToPrepareGame} style={styles.backBtn} accessibilityRole="button">
            <BackArrow />
          </Pressable>
          <View style={styles.topBarCenter}>
            <Text style={styles.topBarEyebrow}>Week {careerSave.state.week}</Text>
            <Text style={styles.topBarTitle}>Simulate</Text>
          </View>
        </View>
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>No scheduled game is available to simulate.</Text>
        </View>
      </AppShell>
    );
  }

  const visibleFeed = feed.slice(0, Math.max(feedIndex + 1, done ? feed.length : 0)).reverse();

  return (
    <AppShell statusMessage={statusMessage}>
      <View style={styles.topBar}>
        <Pressable onPress={onBackToPrepareGame} style={styles.backBtn} accessibilityRole="button">
          <BackArrow />
        </Pressable>
        <View style={styles.topBarCenter}>
          <Text style={styles.topBarEyebrow}>Q{quarter} · {clock}</Text>
          <Text style={styles.topBarTitle}>Simulate</Text>
        </View>
      </View>

      <View style={styles.scoreCard}>
        <View style={styles.scoreboard}>
          <SimSide name={selectedTeamName} color={selectedTeamColor} score={usScore} isLeading={usScore >= oppScore} />
          <View style={styles.centerClock}>
            <Text style={styles.centerClockLabel}>Q{quarter}</Text>
            <Text style={styles.centerClockValue}>{clock}</Text>
          </View>
          <SimSide name={opponentName} color={C.bg3} score={oppScore} isLeading={oppScore > usScore} alignRight />
        </View>
      </View>

      {!done ? (
        <View style={styles.controlRow}>
          <Pressable
            onPress={() => {
              if (isRunning) {
                setIsRunning(false);
                return;
              }
              void ensureSimulationLoaded(false);
            }}
            style={({ pressed }) => [styles.primaryControl, pressed ? styles.pressed : null]}
            accessibilityRole="button"
            disabled={isPreparing}
          >
            <Text style={styles.primaryControlText}>
              {isPreparing ? 'Preparing...' : isRunning ? 'Pause' : gameResult ? 'Resume' : 'Start Simulation'}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              if (isPreparing) {
                return;
              }
              void ensureSimulationLoaded(true);
            }}
            style={({ pressed }) => [styles.secondaryControl, pressed ? styles.pressed : null]}
            accessibilityRole="button"
          >
            <Text style={styles.secondaryControlText}>Skip Final</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.doneActions}>
          <Pressable onPress={onOpenPostGameRecap} style={({ pressed }) => [styles.primaryControl, pressed ? styles.pressed : null]} accessibilityRole="button">
            <Text style={styles.primaryControlText}>View Recap</Text>
          </Pressable>
          <Pressable onPress={onBackToWeeklySummary} style={({ pressed }) => [styles.secondaryControlWide, pressed ? styles.pressed : null]} accessibilityRole="button">
            <Text style={styles.secondaryControlText}>Weekly Hub</Text>
          </Pressable>
        </View>
      )}

      <View style={styles.feedCard}>
        <Text style={styles.feedTitle}>Play-By-Play</Text>
        {visibleFeed.length === 0 && !done ? (
          <View style={styles.emptyFeed}>
            <Text style={styles.emptyFeedText}>Start the simulation to play the game forward.</Text>
          </View>
        ) : null}
        {visibleFeed.map((event, index) => {
          const isUs = event.teamId === selectedTeam.id;
          return (
            <View key={`${event.quarter}_${event.clock}_${index}`} style={[styles.feedRow, index < visibleFeed.length - 1 ? styles.feedDivider : null]}>
              <View style={[styles.feedBadge, { backgroundColor: isUs ? C.accentSoft : C.bg3 }]}>
                <Text style={[styles.feedBadgeText, { color: isUs ? C.accent : C.text1 }]}>{event.pointsAdded ? `+${event.pointsAdded}` : '•'}</Text>
              </View>
              <Text style={styles.feedText}>{event.description.replace(/^Q\d\s\d{1,2}:\d{2}\s-\s/, '')}</Text>
              <Text style={styles.feedClock}>Q{event.quarter} {event.clock}</Text>
            </View>
          );
        })}
      </View>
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
  scoreCard: {
    backgroundColor: C.bg1,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.line,
    overflow: 'hidden',
  },
  scoreboard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 22,
  },
  simSide: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  simSideReverse: {
    flexDirection: 'row-reverse',
  },
  monogram: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monogramText: {
    color: C.text0,
    fontSize: 11,
    fontWeight: '700',
    fontFamily: FONT_MONO,
    letterSpacing: 0.5,
  },
  sideScore: {
    fontSize: 30,
    fontWeight: '700',
    fontFamily: FONT_MONO,
    letterSpacing: -1,
    lineHeight: 30,
  },
  sideCode: {
    color: C.text2,
    fontSize: 10,
    fontWeight: '600',
    fontFamily: FONT_MONO,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 4,
  },
  centerClock: {
    width: 84,
    alignItems: 'center',
  },
  centerClockLabel: {
    color: C.text2,
    fontSize: 10,
    fontWeight: '700',
    fontFamily: FONT_MONO,
    textTransform: 'uppercase',
    letterSpacing: 1.1,
  },
  centerClockValue: {
    color: C.text0,
    fontSize: 18,
    fontWeight: '700',
    fontFamily: FONT_MONO,
    marginTop: 4,
  },
  controlRow: {
    flexDirection: 'row',
    gap: 8,
  },
  doneActions: {
    gap: 8,
  },
  primaryControl: {
    flex: 1,
    backgroundColor: C.accent,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  primaryControlText: {
    color: C.bg0,
    fontSize: 14,
    fontWeight: '700',
  },
  secondaryControl: {
    width: 108,
    backgroundColor: C.bg2,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.lineStrong,
    paddingVertical: 15,
    alignItems: 'center',
  },
  secondaryControlWide: {
    backgroundColor: C.bg2,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.lineStrong,
    paddingVertical: 15,
    alignItems: 'center',
  },
  secondaryControlText: {
    color: C.text0,
    fontSize: 13,
    fontWeight: '600',
  },
  feedCard: {
    backgroundColor: C.bg1,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.line,
    overflow: 'hidden',
  },
  feedTitle: {
    color: C.text2,
    fontSize: 11,
    fontWeight: '700',
    fontFamily: FONT_MONO,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
  },
  emptyFeed: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    alignItems: 'center',
  },
  emptyFeedText: {
    color: C.text2,
    fontSize: 13,
  },
  feedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  feedDivider: {
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  feedBadge: {
    width: 28,
    height: 24,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    fontFamily: FONT_MONO,
  },
  feedText: {
    flex: 1,
    color: C.text0,
    fontSize: 13,
    lineHeight: 18,
  },
  feedClock: {
    color: C.text2,
    fontSize: 11,
    fontFamily: FONT_MONO,
  },
  emptyCard: {
    backgroundColor: C.bg1,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.line,
    padding: 20,
  },
  emptyText: {
    color: C.text1,
    fontSize: 13,
    lineHeight: 19,
  },
  pressed: {
    opacity: 0.78,
  },
});
