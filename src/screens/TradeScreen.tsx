import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import AppShell from '../components/AppShell';
import type { CareerSave } from '../models/CareerSave';
import type { Player } from '../models/Player';
import type { Team } from '../models/Team';
import { getSelectedTeamFromCareerSave } from '../state/careerStore';
import {
  computeGroupValue,
  computeTradeValue,
  executeTrade,
  getTradeWindowStatus,
  isTradeWindowOpen,
} from '../engine/tradeEngine';
import { C, FONT_MONO } from '../theme';

interface TradeScreenProps {
  careerSave: CareerSave;
  onBack: () => void;
  onCareerSaveUpdate: (next: CareerSave) => void;
  statusMessage?: string | null;
}

function OvrBadge({ ovr, pot }: { ovr: number; pot?: number }) {
  return (
    <View style={badge.wrap}>
      <Text style={badge.ovr}>{ovr}</Text>
      {pot !== undefined ? <Text style={badge.pot}>{pot}</Text> : null}
    </View>
  );
}

const badge = StyleSheet.create({
  wrap: { alignItems: 'center', minWidth: 36 },
  ovr: { color: C.text0, fontSize: 15, fontWeight: '700', fontFamily: FONT_MONO },
  pot: { color: C.text2, fontSize: 10, fontFamily: FONT_MONO, marginTop: -1 },
});

function PlayerRow({
  player,
  selected,
  onToggle,
  disabled,
}: {
  player: Player;
  selected: boolean;
  onToggle: () => void;
  disabled?: boolean;
}) {
  const val = computeTradeValue(player);
  return (
    <Pressable
      onPress={disabled ? undefined : onToggle}
      style={[styles.playerRow, selected ? styles.playerRowSelected : null, disabled ? { opacity: 0.45 } : null]}
      accessibilityRole="checkbox"
    >
      <View style={[styles.checkBox, selected ? styles.checkBoxOn : null]}>
        {selected ? <Text style={styles.checkMark}>✓</Text> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.playerName} numberOfLines={1}>{player.name}</Text>
        <Text style={styles.playerSub}>{player.primaryPosition} · Age {player.age}</Text>
      </View>
      <OvrBadge ovr={player.ovr ?? 0} />
      <Text style={styles.valLabel}>{val}</Text>
    </Pressable>
  );
}

function ValueBar({
  offeredValue,
  requestedValue,
}: {
  offeredValue: number;
  requestedValue: number;
}) {
  const total = offeredValue + requestedValue || 1;
  const offeredPct = (offeredValue / total) * 100;
  const fair = Math.abs(offeredValue - requestedValue) / Math.max(1, offeredValue) < 0.18;
  return (
    <View style={vbar.wrap}>
      <View style={vbar.row}>
        <Text style={vbar.label}>Your offer</Text>
        <Text style={[vbar.val, { color: C.accent }]}>{offeredValue}</Text>
        <View style={{ flex: 1 }} />
        <Text style={[vbar.val, { color: fair ? C.success : C.danger }]}>{requestedValue}</Text>
        <Text style={vbar.label}>Their ask</Text>
      </View>
      <View style={vbar.track}>
        <View style={[vbar.fill, { width: `${offeredPct}%`, backgroundColor: C.accent }]} />
      </View>
      {!fair ? (
        <Text style={vbar.warn}>⚠ Large value gap — CPU likely to reject</Text>
      ) : (
        <Text style={[vbar.warn, { color: C.success }]}>✓ Values are roughly balanced</Text>
      )}
    </View>
  );
}

const vbar = StyleSheet.create({
  wrap: { marginTop: 12, marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 6, gap: 6 },
  label: { color: C.text2, fontSize: 11, fontFamily: FONT_MONO },
  val: { fontSize: 14, fontWeight: '700', fontFamily: FONT_MONO },
  track: { height: 5, borderRadius: 3, backgroundColor: C.bg3, overflow: 'hidden' },
  fill: { height: 5, borderRadius: 3 },
  warn: { color: C.danger, fontSize: 11, fontFamily: FONT_MONO, marginTop: 5 },
});

export default function TradeScreen({
  careerSave,
  onBack,
  onCareerSaveUpdate,
  statusMessage,
}: TradeScreenProps) {
  const selectedTeam = useMemo(() => getSelectedTeamFromCareerSave(careerSave), [careerSave]);
  const windowOpen = useMemo(() => isTradeWindowOpen(careerSave), [careerSave]);
  const windowStatus = useMemo(() => getTradeWindowStatus(careerSave), [careerSave]);

  const cpuTeams = useMemo(
    () =>
      careerSave.state.teams
        .filter((t) => t.id !== selectedTeam?.id && t.leagueLevel === selectedTeam?.leagueLevel)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [careerSave, selectedTeam],
  );

  const [selectedCpuTeamId, setSelectedCpuTeamId] = useState<string | null>(
    cpuTeams[0]?.id ?? null,
  );
  const [offeredIds, setOfferedIds] = useState<string[]>([]);
  const [requestedIds, setRequestedIds] = useState<string[]>([]);
  const [resultMessage, setResultMessage] = useState<{ text: string; ok: boolean } | null>(null);

  const cpuTeam = careerSave.state.teams.find((t) => t.id === selectedCpuTeamId) ?? null;

  const userRoster = useMemo(
    () => (selectedTeam?.roster ?? []).sort((a, b) => (b.ovr ?? 0) - (a.ovr ?? 0)),
    [selectedTeam],
  );
  const cpuRoster = useMemo(
    () => (cpuTeam?.roster ?? []).sort((a, b) => (b.ovr ?? 0) - (a.ovr ?? 0)),
    [cpuTeam],
  );

  const offeredPlayers = userRoster.filter((p) => offeredIds.includes(p.id));
  const requestedPlayers = cpuRoster.filter((p) => requestedIds.includes(p.id));
  const offeredValue = computeGroupValue(offeredPlayers);
  const requestedValue = computeGroupValue(requestedPlayers);

  function toggleOffered(id: string) {
    setOfferedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    setResultMessage(null);
  }

  function toggleRequested(id: string) {
    setRequestedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    setResultMessage(null);
  }

  function handleTeamSelect(teamId: string) {
    setSelectedCpuTeamId(teamId);
    setRequestedIds([]);
    setResultMessage(null);
  }

  function handlePropose() {
    if (!selectedCpuTeamId || !offeredIds.length || !requestedIds.length) return;
    const result = executeTrade(careerSave, offeredIds, requestedIds, selectedCpuTeamId);
    setResultMessage({ text: result.message, ok: result.ok });
    if (result.ok) {
      setOfferedIds([]);
      setRequestedIds([]);
      onCareerSaveUpdate(result.nextCareerSave);
    } else {
      onCareerSaveUpdate(result.nextCareerSave); // still persist the rejected record
    }
  }

  const canPropose = windowOpen && !!selectedCpuTeamId && offeredIds.length > 0 && requestedIds.length > 0;

  const tradeHistory = [...(careerSave.state.tradeHistory ?? [])].reverse();

  return (
    <AppShell statusMessage={statusMessage}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityRole="button">
          <View style={styles.backArrow} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>Player Moves</Text>
          <Text style={styles.title}>Trades</Text>
        </View>
      </View>

      {/* Window status */}
      <View style={[styles.statusBanner, windowOpen ? styles.statusOpen : styles.statusClosed]}>
        <Text style={styles.statusText}>{windowStatus}</Text>
      </View>

      {!windowOpen ? null : (
        <>
          {/* CPU team selector */}
          <Text style={styles.sectionLabel}>Propose to</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.teamScroll} contentContainerStyle={{ gap: 8 }}>
            {cpuTeams.map((team) => (
              <Pressable
                key={team.id}
                onPress={() => handleTeamSelect(team.id)}
                style={[styles.teamChip, selectedCpuTeamId === team.id ? styles.teamChipActive : null]}
              >
                <Text style={[styles.teamChipText, selectedCpuTeamId === team.id ? styles.teamChipTextActive : null]}>
                  {team.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          {/* Value bar */}
          {(offeredIds.length > 0 || requestedIds.length > 0) ? (
            <ValueBar offeredValue={offeredValue} requestedValue={requestedValue} />
          ) : null}

          {/* Result banner */}
          {resultMessage ? (
            <View style={[styles.resultBanner, resultMessage.ok ? styles.resultOk : styles.resultFail]}>
              <Text style={styles.resultText}>{resultMessage.text}</Text>
            </View>
          ) : null}

          {/* Propose button */}
          <Pressable
            onPress={handlePropose}
            disabled={!canPropose}
            style={({ pressed }) => [styles.proposeBtn, !canPropose ? styles.proposeBtnDisabled : pressed ? { opacity: 0.8 } : null]}
          >
            <Text style={styles.proposeBtnText}>
              {!offeredIds.length || !requestedIds.length
                ? 'Select players on both sides'
                : `Propose Trade`}
            </Text>
          </Pressable>

          {/* Two-column rosters */}
          <View style={styles.rostersRow}>
            {/* Your roster */}
            <View style={{ flex: 1 }}>
              <Text style={styles.rosterHeader}>Your players</Text>
              {userRoster.map((p) => (
                <PlayerRow
                  key={p.id}
                  player={p}
                  selected={offeredIds.includes(p.id)}
                  onToggle={() => toggleOffered(p.id)}
                />
              ))}
            </View>

            <View style={styles.divider} />

            {/* CPU roster */}
            <View style={{ flex: 1 }}>
              <Text style={styles.rosterHeader}>{cpuTeam?.name ?? '—'}</Text>
              {cpuRoster.map((p) => (
                <PlayerRow
                  key={p.id}
                  player={p}
                  selected={requestedIds.includes(p.id)}
                  onToggle={() => toggleRequested(p.id)}
                />
              ))}
            </View>
          </View>
        </>
      )}

      {/* Trade history */}
      {tradeHistory.length > 0 ? (
        <View style={styles.historySection}>
          <Text style={styles.sectionLabel}>Trade History</Text>
          {tradeHistory.slice(0, 10).map((rec) => (
            <View key={rec.id} style={styles.historyCard}>
              <View style={styles.historyHeader}>
                <Text style={styles.historyTeam}>{rec.cpuTeamName}</Text>
                <View style={[styles.outcomePill, rec.outcome === 'accepted' ? styles.pillOk : styles.pillFail]}>
                  <Text style={styles.pillText}>{rec.outcome === 'accepted' ? 'ACCEPTED' : 'REJECTED'}</Text>
                </View>
              </View>
              <Text style={styles.historyDetail}>
                Wk {rec.week} · Offered: {rec.offeredPlayerNames.join(', ')}
              </Text>
              <Text style={styles.historyDetail}>
                Requested: {rec.requestedPlayerNames.join(', ')}
              </Text>
              {rec.rejectionReason ? (
                <Text style={styles.historyReason}>{rec.rejectionReason}</Text>
              ) : null}
            </View>
          ))}
        </View>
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
  backArrow: {
    width: 0,
    height: 0,
    borderTopWidth: 5,
    borderBottomWidth: 5,
    borderRightWidth: 8,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    borderRightColor: C.text0,
  },
  eyebrow: {
    color: C.text2,
    fontSize: 10,
    fontWeight: '600',
    fontFamily: FONT_MONO,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  title: {
    color: C.text0,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  statusBanner: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 14,
    borderWidth: 1,
  },
  statusOpen: {
    backgroundColor: C.successSoft,
    borderColor: C.success,
  },
  statusClosed: {
    backgroundColor: C.dangerSoft,
    borderColor: C.danger,
  },
  statusText: {
    color: C.text0,
    fontSize: 12,
    fontFamily: FONT_MONO,
  },
  sectionLabel: {
    color: C.text2,
    fontSize: 10,
    fontWeight: '600',
    fontFamily: FONT_MONO,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  teamScroll: {
    marginBottom: 14,
  },
  teamChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: C.bg1,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.line,
  },
  teamChipActive: {
    backgroundColor: C.accent,
    borderColor: C.accent,
  },
  teamChipText: {
    color: C.text1,
    fontSize: 12,
    fontWeight: '500',
  },
  teamChipTextActive: {
    color: C.text0,
    fontWeight: '700',
  },
  resultBanner: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 10,
    borderWidth: 1,
  },
  resultOk: {
    backgroundColor: C.successSoft,
    borderColor: C.success,
  },
  resultFail: {
    backgroundColor: C.dangerSoft,
    borderColor: C.danger,
  },
  resultText: {
    color: C.text0,
    fontSize: 13,
    fontWeight: '500',
  },
  proposeBtn: {
    backgroundColor: C.accent,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
    marginBottom: 16,
  },
  proposeBtnDisabled: {
    backgroundColor: C.bg3,
  },
  proposeBtnText: {
    color: C.text0,
    fontSize: 14,
    fontWeight: '700',
  },
  rostersRow: {
    flexDirection: 'row',
    gap: 0,
    marginBottom: 20,
  },
  rosterHeader: {
    color: C.text2,
    fontSize: 10,
    fontWeight: '600',
    fontFamily: FONT_MONO,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  divider: {
    width: 1,
    backgroundColor: C.line,
    marginHorizontal: 8,
    marginVertical: 20,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 10,
    marginBottom: 2,
  },
  playerRowSelected: {
    backgroundColor: C.accentSoft,
  },
  checkBox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: C.line,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  checkBoxOn: {
    backgroundColor: C.accent,
    borderColor: C.accent,
  },
  checkMark: {
    color: C.text0,
    fontSize: 12,
    fontWeight: '700',
  },
  playerName: {
    color: C.text0,
    fontSize: 12,
    fontWeight: '600',
  },
  playerSub: {
    color: C.text2,
    fontSize: 10,
    fontFamily: FONT_MONO,
    marginTop: 1,
  },
  valLabel: {
    color: C.text2,
    fontSize: 10,
    fontFamily: FONT_MONO,
    minWidth: 28,
    textAlign: 'right',
  },
  historySection: {
    marginTop: 8,
    marginBottom: 32,
  },
  historyCard: {
    backgroundColor: C.bg1,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.line,
    padding: 12,
    marginBottom: 8,
  },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  historyTeam: {
    color: C.text0,
    fontSize: 13,
    fontWeight: '600',
  },
  outcomePill: {
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  pillOk: {
    backgroundColor: C.successSoft,
  },
  pillFail: {
    backgroundColor: C.dangerSoft,
  },
  pillText: {
    color: C.text0,
    fontSize: 9,
    fontWeight: '700',
    fontFamily: FONT_MONO,
    letterSpacing: 0.6,
  },
  historyDetail: {
    color: C.text1,
    fontSize: 11,
    fontFamily: FONT_MONO,
    marginTop: 2,
  },
  historyReason: {
    color: C.text2,
    fontSize: 11,
    fontFamily: FONT_MONO,
    marginTop: 4,
    fontStyle: 'italic',
  },
});
