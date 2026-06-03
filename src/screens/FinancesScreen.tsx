import React, { useMemo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import AppShell from '../components/AppShell';
import type { CareerSave } from '../models/CareerSave';
import type { Player } from '../models/Player';
import { getSelectedTeamFromCareerSave } from '../state/careerStore';
import {
  SALARY_CAP,
  LUXURY_TAX_THRESHOLD,
  buildCapSummary,
  computeFairExtensionSalary,
  derivePlayerSalary,
  formatSalary,
  getWeeklySponsorIncome,
  proposeExtension,
  resolveExtensionOffer,
} from '../engine/financesEngine';
import { C, FONT_MONO } from '../theme';

interface FinancesScreenProps {
  careerSave: CareerSave;
  onBack: () => void;
  onCareerSaveUpdate: (next: CareerSave) => void;
  statusMessage?: string | null;
}

function CapBar({ payroll }: { payroll: number }) {
  const capPct = Math.min(100, (payroll / LUXURY_TAX_THRESHOLD) * 100);
  const softCapPct = (SALARY_CAP / LUXURY_TAX_THRESHOLD) * 100;
  const isOverSoft = payroll > SALARY_CAP;
  const isOverLux = payroll > LUXURY_TAX_THRESHOLD;

  return (
    <View style={cb.wrap}>
      <View style={cb.track}>
        <View style={[cb.fill, { width: `${capPct}%`, backgroundColor: isOverLux ? C.danger : isOverSoft ? '#E6A030' : C.success }]} />
        {/* Soft cap marker */}
        <View style={[cb.marker, { left: `${softCapPct}%` }]} />
      </View>
      <View style={cb.labels}>
        <Text style={cb.label}>€0</Text>
        <Text style={[cb.label, { color: C.text1 }]}>Cap {formatSalary(SALARY_CAP)}</Text>
        <Text style={cb.label}>Lux {formatSalary(LUXURY_TAX_THRESHOLD)}</Text>
      </View>
    </View>
  );
}

const cb = StyleSheet.create({
  wrap: { marginVertical: 10 },
  track: { height: 8, borderRadius: 4, backgroundColor: C.bg3, overflow: 'visible', position: 'relative' },
  fill: { height: 8, borderRadius: 4 },
  marker: { position: 'absolute', top: -3, width: 2, height: 14, backgroundColor: C.text2, borderRadius: 1 },
  labels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 5 },
  label: { color: C.text2, fontSize: 10, fontFamily: FONT_MONO },
});

function PlayerSalaryRow({
  player,
  onExtend,
}: {
  player: Player;
  onExtend: (player: Player) => void;
}) {
  const salary = derivePlayerSalary(player);
  const fair = computeFairExtensionSalary(player);
  const paidFairly = salary >= fair * 0.85;

  return (
    <View style={styles.salaryRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.playerName} numberOfLines={1}>{player.name}</Text>
        <Text style={styles.playerSub}>
          {player.primaryPosition} · Age {player.age} · OVR {player.ovr ?? '—'}
          {player.contractYearsRemaining ? `  ·  ${player.contractYearsRemaining}yr left` : ''}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 4 }}>
        <Text style={[styles.salaryAmt, !paidFairly ? { color: C.danger } : null]}>
          {formatSalary(salary)}
        </Text>
        <Pressable onPress={() => onExtend(player)} style={styles.extendBtn}>
          <Text style={styles.extendBtnText}>Extend</Text>
        </Pressable>
      </View>
    </View>
  );
}

function ExtensionModal({
  player,
  careerSave,
  onSubmit,
  onClose,
}: {
  player: Player;
  careerSave: CareerSave;
  onSubmit: (years: number, salary: number) => void;
  onClose: () => void;
}) {
  const fair = computeFairExtensionSalary(player);
  const [years, setYears] = useState(2);
  const [salaryInput, setSalaryInput] = useState(String(Math.round(fair / 1_000)));

  const salaryNum = Number(salaryInput) * 1_000;
  const ratio = salaryNum / fair;
  const likeliness = ratio >= 0.9 ? 'Likely ✓' : ratio >= 0.75 ? 'Uncertain ~' : 'Unlikely ✗';
  const likelinessColor = ratio >= 0.9 ? C.success : ratio >= 0.75 ? '#E6A030' : C.danger;

  return (
    <View style={modal.overlay}>
      <View style={modal.card}>
        <Text style={modal.title}>{player.name}</Text>
        <Text style={modal.sub}>Fair market: {formatSalary(fair)} / year</Text>

        {/* Years */}
        <Text style={modal.fieldLabel}>Contract length</Text>
        <View style={modal.yearRow}>
          {[1, 2, 3, 4].map((y) => (
            <Pressable
              key={y}
              onPress={() => setYears(y)}
              style={[modal.yearBtn, years === y ? modal.yearBtnActive : null]}
            >
              <Text style={[modal.yearBtnText, years === y ? modal.yearBtnTextActive : null]}>
                {y}yr
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Salary */}
        <Text style={modal.fieldLabel}>Annual salary (€000s)</Text>
        <TextInput
          style={modal.input}
          value={salaryInput}
          onChangeText={setSalaryInput}
          keyboardType="numeric"
          placeholderTextColor={C.text2}
        />
        <Text style={[modal.likeliness, { color: likelinessColor }]}>Acceptance: {likeliness}</Text>

        {/* Actions */}
        <View style={modal.actions}>
          <Pressable onPress={onClose} style={modal.cancelBtn}>
            <Text style={modal.cancelText}>Cancel</Text>
          </Pressable>
          <Pressable
            onPress={() => onSubmit(years, salaryNum)}
            style={modal.submitBtn}
          >
            <Text style={modal.submitText}>Send Offer</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const modal = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999,
    padding: 24,
  },
  card: {
    backgroundColor: C.bg1,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.line,
    padding: 20,
    width: '100%',
  },
  title: {
    color: C.text0,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 2,
  },
  sub: {
    color: C.text2,
    fontSize: 12,
    fontFamily: FONT_MONO,
    marginBottom: 16,
  },
  fieldLabel: {
    color: C.text2,
    fontSize: 10,
    fontFamily: FONT_MONO,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: 6,
    marginTop: 12,
  },
  yearRow: {
    flexDirection: 'row',
    gap: 8,
  },
  yearBtn: {
    flex: 1,
    paddingVertical: 9,
    backgroundColor: C.bg2,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.line,
  },
  yearBtnActive: {
    backgroundColor: C.accent,
    borderColor: C.accent,
  },
  yearBtnText: {
    color: C.text1,
    fontSize: 13,
    fontWeight: '600',
    fontFamily: FONT_MONO,
  },
  yearBtnTextActive: {
    color: C.text0,
  },
  input: {
    backgroundColor: C.bg2,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.line,
    color: C.text0,
    fontSize: 16,
    fontFamily: FONT_MONO,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  likeliness: {
    fontSize: 12,
    fontFamily: FONT_MONO,
    marginTop: 8,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    backgroundColor: C.bg2,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.line,
  },
  cancelText: {
    color: C.text1,
    fontSize: 14,
    fontWeight: '600',
  },
  submitBtn: {
    flex: 2,
    paddingVertical: 12,
    backgroundColor: C.accent,
    borderRadius: 12,
    alignItems: 'center',
  },
  submitText: {
    color: C.text0,
    fontSize: 14,
    fontWeight: '700',
  },
});

export default function FinancesScreen({
  careerSave,
  onBack,
  onCareerSaveUpdate,
  statusMessage,
}: FinancesScreenProps) {
  const selectedTeam = useMemo(() => getSelectedTeamFromCareerSave(careerSave), [careerSave]);
  const roster = useMemo(() => selectedTeam?.roster ?? [], [selectedTeam]);
  const capSummary = useMemo(() => buildCapSummary(roster), [roster]);
  const sponsorIncome = useMemo(() => getWeeklySponsorIncome(careerSave), [careerSave]);

  const pendingOffers = useMemo(
    () => (careerSave.state.extensionOffers ?? []).filter((o) => o.status === 'pending'),
    [careerSave],
  );
  const settledOffers = useMemo(
    () => (careerSave.state.extensionOffers ?? []).filter((o) => o.status !== 'pending').slice(-5).reverse(),
    [careerSave],
  );

  const [extendingPlayer, setExtendingPlayer] = useState<Player | null>(null);
  const [flashMsg, setFlashMsg] = useState<{ text: string; ok: boolean } | null>(null);

  const sortedRoster = [...roster].sort(
    (a, b) => derivePlayerSalary(b) - derivePlayerSalary(a),
  );

  function handleExtensionSubmit(years: number, salary: number) {
    if (!extendingPlayer) return;
    const proposed = proposeExtension(careerSave, extendingPlayer.id, years, salary);
    if (!proposed.ok) {
      setFlashMsg({ text: proposed.message, ok: false });
      setExtendingPlayer(null);
      return;
    }
    // Immediately resolve (CPU player decides at once)
    const resolved = resolveExtensionOffer(proposed.nextCareerSave, proposed.nextCareerSave.state.extensionOffers?.at(-1)?.id ?? '');
    setFlashMsg({ text: resolved.message, ok: resolved.accepted });
    onCareerSaveUpdate(resolved.nextCareerSave);
    setExtendingPlayer(null);
  }

  return (
    <AppShell statusMessage={statusMessage}>
      {extendingPlayer ? (
        <ExtensionModal
          player={extendingPlayer}
          careerSave={careerSave}
          onSubmit={handleExtensionSubmit}
          onClose={() => setExtendingPlayer(null)}
        />
      ) : null}

      {/* Top bar */}
      <View style={styles.topBar}>
        <Pressable onPress={onBack} style={styles.backBtn} accessibilityRole="button">
          <View style={styles.backArrow} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>Club Management</Text>
          <Text style={styles.title}>Finances</Text>
        </View>
      </View>

      {/* Flash message */}
      {flashMsg ? (
        <Pressable onPress={() => setFlashMsg(null)}>
          <View style={[styles.flash, flashMsg.ok ? styles.flashOk : styles.flashFail]}>
            <Text style={styles.flashText}>{flashMsg.text}</Text>
          </View>
        </Pressable>
      ) : null}

      {/* Cap summary card */}
      <View style={styles.card}>
        <View style={styles.statRow}>
          <View style={styles.statCell}>
            <Text style={styles.statLabel}>Payroll</Text>
            <Text style={[styles.statVal, capSummary.isOverCap ? { color: '#E6A030' } : { color: C.success }]}>
              {formatSalary(capSummary.totalPayroll)}
            </Text>
          </View>
          <View style={styles.statCell}>
            <Text style={styles.statLabel}>Cap Room</Text>
            <Text style={[styles.statVal, capSummary.capRoom < 0 ? { color: C.danger } : { color: C.success }]}>
              {capSummary.capRoom >= 0 ? formatSalary(capSummary.capRoom) : `−${formatSalary(-capSummary.capRoom)}`}
            </Text>
          </View>
          <View style={styles.statCell}>
            <Text style={styles.statLabel}>Lux Tax</Text>
            <Text style={[styles.statVal, capSummary.luxuryTaxOwed > 0 ? { color: C.danger } : null]}>
              {capSummary.luxuryTaxOwed > 0 ? formatSalary(capSummary.luxuryTaxOwed) : '—'}
            </Text>
          </View>
        </View>

        <CapBar payroll={capSummary.totalPayroll} />

        <View style={[styles.statRow, { marginTop: 6 }]}>
          <View style={styles.statCell}>
            <Text style={styles.statLabel}>Roster</Text>
            <Text style={styles.statVal}>{capSummary.playerCount}</Text>
          </View>
          <View style={styles.statCell}>
            <Text style={styles.statLabel}>Sponsor Income</Text>
            <Text style={[styles.statVal, { color: C.success }]}>{formatSalary(sponsorIncome)}</Text>
          </View>
          <View style={styles.statCell}>
            <Text style={styles.statLabel}>Cap</Text>
            <Text style={styles.statVal}>{formatSalary(SALARY_CAP)}</Text>
          </View>
        </View>
      </View>

      {/* Pending extension offers */}
      {pendingOffers.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Pending Extensions</Text>
          {pendingOffers.map((offer) => (
            <View key={offer.id} style={[styles.card, { marginBottom: 8 }]}>
              <Text style={styles.offerPlayer}>{offer.playerName}</Text>
              <Text style={styles.offerDetail}>
                {offer.years}yr · {formatSalary(offer.annualSalary)}/yr — awaiting decision
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {/* Payroll breakdown */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Payroll Breakdown</Text>
        <View style={styles.card}>
          {sortedRoster.map((player, index) => (
            <PlayerSalaryRow
              key={player.id}
              player={player}
              onExtend={setExtendingPlayer}
            />
          ))}
        </View>
      </View>

      {/* Extension history */}
      {settledOffers.length > 0 ? (
        <View style={[styles.section, { marginBottom: 32 }]}>
          <Text style={styles.sectionLabel}>Extension History</Text>
          {settledOffers.map((offer) => (
            <View key={offer.id} style={[styles.historyRow, offer.status === 'accepted' ? styles.historyOk : styles.historyFail]}>
              <Text style={styles.historyName}>{offer.playerName}</Text>
              <Text style={styles.historyDetail}>
                {offer.years}yr · {formatSalary(offer.annualSalary)}/yr
              </Text>
              <View style={[styles.pill, offer.status === 'accepted' ? styles.pillOk : styles.pillFail]}>
                <Text style={styles.pillText}>{offer.status.toUpperCase()}</Text>
              </View>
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
  flash: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 12,
    borderWidth: 1,
  },
  flashOk: { backgroundColor: C.successSoft, borderColor: C.success },
  flashFail: { backgroundColor: C.dangerSoft, borderColor: C.danger },
  flashText: { color: C.text0, fontSize: 13 },
  card: {
    backgroundColor: C.bg1,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.line,
    padding: 14,
    marginBottom: 12,
  },
  statRow: {
    flexDirection: 'row',
    gap: 0,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
  },
  statLabel: {
    color: C.text2,
    fontSize: 10,
    fontFamily: FONT_MONO,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 3,
  },
  statVal: {
    color: C.text0,
    fontSize: 16,
    fontWeight: '700',
    fontFamily: FONT_MONO,
  },
  section: {
    marginBottom: 4,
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
  salaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
    gap: 8,
  },
  playerName: {
    color: C.text0,
    fontSize: 13,
    fontWeight: '600',
  },
  playerSub: {
    color: C.text2,
    fontSize: 10,
    fontFamily: FONT_MONO,
    marginTop: 2,
  },
  salaryAmt: {
    color: C.text0,
    fontSize: 13,
    fontWeight: '700',
    fontFamily: FONT_MONO,
  },
  extendBtn: {
    backgroundColor: C.bg3,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: C.line,
  },
  extendBtnText: {
    color: C.text1,
    fontSize: 10,
    fontWeight: '600',
    fontFamily: FONT_MONO,
  },
  offerPlayer: {
    color: C.text0,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  offerDetail: {
    color: C.text2,
    fontSize: 12,
    fontFamily: FONT_MONO,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 6,
    borderWidth: 1,
    gap: 8,
  },
  historyOk: { backgroundColor: C.successSoft, borderColor: C.success },
  historyFail: { backgroundColor: C.dangerSoft, borderColor: C.danger },
  historyName: { color: C.text0, fontSize: 13, fontWeight: '600', flex: 1 },
  historyDetail: { color: C.text1, fontSize: 11, fontFamily: FONT_MONO },
  pill: {
    borderRadius: 20,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  pillOk: { backgroundColor: C.successSoft },
  pillFail: { backgroundColor: C.dangerSoft },
  pillText: {
    color: C.text0,
    fontSize: 9,
    fontWeight: '700',
    fontFamily: FONT_MONO,
    letterSpacing: 0.5,
  },
});
