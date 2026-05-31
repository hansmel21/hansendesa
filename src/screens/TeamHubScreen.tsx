// D:\endesa\src\screens\TeamHubScreen.tsx
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getTeamLeaders } from '../engine/teamLeadersEngine';
import { getPlayerFormLabel } from '../engine/playerTrendEngine';
import { getSelectedTeamSeasonStatsSummary } from '../engine/playerSeasonStatsEngine';
import { getSelectedTeamFromCareerSave } from '../state/careerStore';
import type { CareerSave } from '../models/CareerSave';
import AnimatedSegmentedTabs from '../components/AnimatedSegmentedTabs';
import AppShell from '../components/AppShell';

const C = { bg0: '#08080A', bg1: '#101013', bg2: '#16161A', bg3: '#1D1D22', line: 'rgba(255,255,255,0.07)', lineStrong: 'rgba(255,255,255,0.12)', text0: '#F5F5F7', text1: 'rgba(245,245,247,0.66)', text2: 'rgba(245,245,247,0.40)', text3: 'rgba(245,245,247,0.26)', accent: '#E76A33', accentSoft: 'rgba(231,106,51,0.14)', success: '#5BB389', successSoft: 'rgba(91,179,137,0.14)', warn: '#E8B14F', warnSoft: 'rgba(232,177,79,0.14)', danger: '#E26060', dangerSoft: 'rgba(226,96,96,0.14)' };
const FONT_MONO = 'monospace';

interface TeamHubScreenProps {
  careerSave: CareerSave;
  initialTab?: InitialTabKey;
  onBackToDashboard: () => void;
  onOpenPlayerProfile: (playerId: string) => void;
  onOpenWeeklySummary: () => void;
  onOpenRecruiting: () => void;
  onOpenLeagueTable: () => void;
  onCareerSaveChange: (nextCareerSave: CareerSave) => void;
  onSaveRotation: (nextCareerSave: CareerSave) => Promise<void>;
  onOpenDevelopmentPreview: () => void;
  onOpenRotationManager: () => void;
  statusMessage?: string | null;
}

const bottomNavItems = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'team', label: 'Team' },
  { key: 'week', label: 'Week' },
  { key: 'recruiting', label: 'Scouting' },
  { key: 'league', label: 'League' },
];

const POSITION_ORDER = ['PG', 'SG', 'SF', 'PF', 'C'];
const POSITION_FULL: Record<string, string> = {
  PG: 'Point Guard',
  SG: 'Shooting Guard',
  SF: 'Small Forward',
  PF: 'Power Forward',
  C: 'Center',
};
type TabKey = 'roster' | 'rotation' | 'stats' | 'development';
type InitialTabKey = TabKey | 'lineup';

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: 'roster', label: 'Roster' },
  { key: 'rotation', label: 'Rotation' },
  { key: 'stats', label: 'Stats' },
  { key: 'development', label: 'Development' },
];

function SectionTitle({ label }: { label: string }) {
  return <Text style={styles.sectionTitle}>{label}</Text>;
}

function FormPill({ form }: { form: string }) {
  const normalized = form.toLowerCase();
  const isHot = normalized === 'hot';
  const isCold = normalized === 'cold';
  const isMuted = normalized === 'limited sample' || normalized === 'no games yet';
  const bg = isHot ? C.accentSoft : isCold ? C.dangerSoft : isMuted ? C.bg3 : C.successSoft;
  const color = isHot ? C.accent : isCold ? C.danger : isMuted ? C.text2 : C.success;
  const label = form === 'No games yet' ? 'No Games' : form === 'Limited sample' ? 'Limited' : form;
  return (
    <View style={[styles.formPill, { backgroundColor: bg }]}>
      <Text style={[styles.formPillText, { color }]}>{label}</Text>
    </View>
  );
}

function RosterPane({
  careerSave,
  onOpenPlayerProfile,
}: {
  careerSave: CareerSave;
  onOpenPlayerProfile: (id: string) => void;
}) {
  const selectedTeam = useMemo(() => getSelectedTeamFromCareerSave(careerSave), [careerSave]);
  const roster = selectedTeam?.roster ?? [];
  const slots = selectedTeam?.rotation?.slots ?? [];

  const grouped = useMemo(() => {
    const map: Record<string, typeof roster> = {};
    POSITION_ORDER.forEach((pos) => { map[pos] = []; });
    roster.forEach((p) => {
      const pos = p.primaryPosition ?? 'PG';
      if (!map[pos]) map[pos] = [];
      map[pos].push(p);
    });
    return map;
  }, [roster]);

  if (!roster.length) {
    return (
      <View style={styles.emptyState}>
        <Text style={styles.emptyStateText}>No roster loaded.</Text>
      </View>
    );
  }

  return (
    <>
      {POSITION_ORDER.map((pos) => {
        const players = grouped[pos] ?? [];
        if (!players.length) return null;
        return (
          <View key={pos}>
            <SectionTitle label={`${pos} · ${POSITION_FULL[pos] ?? pos}`} />
            <View style={styles.card}>
              {players.map((player, idx) => {
                const slot = slots.find((s) => s.playerId === player.id);
                const mins = slot?.minutes != null ? `${slot.minutes}m` : '—';
                const role = slot?.isStarter
                  ? 'Starter'
                  : slot?.role === 'bench'
                  ? 'Bench'
                  : 'Reserve';
                const formVal = getPlayerFormLabel(careerSave, player.id);
                const isLast = idx === players.length - 1;
                return (
                  <React.Fragment key={player.id}>
                    <Pressable
                      onPress={() => onOpenPlayerProfile(player.id)}
                      accessibilityRole="button"
                      style={({ pressed }) => [styles.playerRow, pressed ? { opacity: 0.72 } : null]}
                    >
                      <Text style={styles.playerPosBadge}>{pos}</Text>
                      <View style={styles.playerInfo}>
                        <Text style={styles.playerName}>{player.name}</Text>
                        <Text style={styles.playerMeta}>{role} · Age {player.age} · {mins} MPG</Text>
                      </View>
                      <FormPill form={formVal} />
                      <Text style={styles.playerOVR}>{player.overallRating}</Text>
                      <View style={styles.chevronWrap}>
                        <View style={styles.chevron} />
                      </View>
                    </Pressable>
                    {!isLast ? <View style={styles.rowDivider} /> : null}
                  </React.Fragment>
                );
              })}
            </View>
          </View>
        );
      })}
    </>
  );
}

function RotationPane({
  careerSave,
  onOpenRotationManager,
}: {
  careerSave: CareerSave;
  onOpenRotationManager: () => void;
}) {
  const selectedTeam = useMemo(() => getSelectedTeamFromCareerSave(careerSave), [careerSave]);
  const rotation = selectedTeam?.rotation;
  const roster = selectedTeam?.roster ?? [];
  const slots = rotation?.slots ?? [];

  const totalMins = rotation?.totalMinutes ?? 0;
  const diff = totalMins - 200;
  const balanceLabel = diff === 0 ? 'Balanced' : `Off by ${Math.abs(diff)}`;
  const balanceColor = diff === 0 ? C.success : C.warn;
  const progressPct = Math.min((totalMins / 200) * 100, 100);

  const starters = slots.filter((s) => s.isStarter);
  const bench = slots.filter((s) => !s.isStarter && s.role === 'bench');
  const deep = slots.filter((s) => !s.isStarter && s.role !== 'bench');

  function getPlayerName(playerId: string) {
    return roster.find((p) => p.id === playerId)?.name ?? playerId;
  }
  function getPlayerOVR(playerId: string) {
    return roster.find((p) => p.id === playerId)?.overallRating ?? 0;
  }

  function RotRow({ slot }: { slot: (typeof slots)[0] }) {
    return (
      <View style={styles.rotRow}>
        <Text style={styles.rotPosBadge}>{slot.assignedPosition}</Text>
        <View style={styles.rotInfo}>
          <Text style={styles.rotName}>{getPlayerName(slot.playerId)}</Text>
          <Text style={styles.rotOVR}>OVR {getPlayerOVR(slot.playerId)}</Text>
        </View>
        <Text style={styles.rotMins}>{slot.minutes}m</Text>
        <View style={styles.dragDots}>
          {[0, 1].map((r) => (
            <View key={r} style={styles.dragDotsRow}>
              {[0, 1].map((c) => (
                <View key={c} style={styles.dragDot} />
              ))}
            </View>
          ))}
        </View>
      </View>
    );
  }

  return (
    <>
      <Pressable
        onPress={onOpenRotationManager}
        style={({ pressed }) => [styles.editRotBtn, styles.editRotBtnTop, pressed ? { opacity: 0.75 } : null]}
        accessibilityRole="button"
      >
        <Text style={[styles.editRotBtnText, styles.editRotBtnTextPrimary]}>Rotation Controls</Text>
      </Pressable>

      <View style={[styles.card, styles.rotStatusCard]}>
        <View style={styles.rotSummaryRow}>
          <Text style={styles.rotSummaryLabel}>Allocated minutes</Text>
          <View style={[styles.rotBalancePill, { backgroundColor: diff === 0 ? C.successSoft : C.warnSoft }]}>
            <Text style={[styles.rotBalancePillText, { color: balanceColor }]}>{balanceLabel}</Text>
          </View>
        </View>
        <View style={styles.rotSummaryValue}>
          <Text style={styles.rotMinsTotal}>{totalMins} / 200</Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progressPct}%`, backgroundColor: diff === 0 ? C.success : C.warn }]} />
        </View>
        <View style={styles.rotStatusGrid}>
          <View style={styles.rotStatusMetric}>
            <Text style={styles.rotStatusValue}>{starters.length}/5</Text>
            <Text style={styles.rotStatusLabel}>Starters</Text>
          </View>
          <View style={styles.rotStatusMetric}>
            <Text style={styles.rotStatusValue}>{bench.length}</Text>
            <Text style={styles.rotStatusLabel}>Bench</Text>
          </View>
          <View style={styles.rotStatusMetric}>
            <Text style={styles.rotStatusValue}>{deep.length}</Text>
            <Text style={styles.rotStatusLabel}>Reserve</Text>
          </View>
        </View>
      </View>

      {starters.length > 0 ? (
        <>
          <SectionTitle label="Starters" />
          <View style={styles.card}>
            {starters.map((slot, idx) => (
              <React.Fragment key={slot.playerId}>
                <RotRow slot={slot} />
                {idx < starters.length - 1 ? <View style={styles.rowDivider} /> : null}
              </React.Fragment>
            ))}
          </View>
        </>
      ) : null}

      {bench.length > 0 ? (
        <>
          <SectionTitle label="Bench" />
          <View style={styles.card}>
            {bench.map((slot, idx) => (
              <React.Fragment key={slot.playerId}>
                <RotRow slot={slot} />
                {idx < bench.length - 1 ? <View style={styles.rowDivider} /> : null}
              </React.Fragment>
            ))}
          </View>
        </>
      ) : null}

      {deep.length > 0 ? (
        <>
          <SectionTitle label="Deep Bench" />
          <View style={styles.card}>
            {deep.map((slot, idx) => (
              <React.Fragment key={slot.playerId}>
                <RotRow slot={slot} />
                {idx < deep.length - 1 ? <View style={styles.rowDivider} /> : null}
              </React.Fragment>
            ))}
          </View>
        </>
      ) : null}

      {!rotation ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>No rotation saved yet.</Text>
        </View>
      ) : null}

    </>
  );
}

function buildSelectedTeamAverages(careerSave: CareerSave) {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);
  if (!selectedTeam) return null;

  const games = careerSave.state.completedGames.filter((game) => (
    game.season === careerSave.state.season
    && (game.homeTeamId === selectedTeam.id || game.awayTeamId === selectedTeam.id)
  ));

  if (!games.length && selectedTeam.seasonStats) {
    return selectedTeam.seasonStats;
  }

  const totals = games.reduce((acc, game) => {
    const teamStats = game.teamStats?.[selectedTeam.id];
    const selectedIsHome = game.homeTeamId === selectedTeam.id;
    acc.games += 1;
    acc.points += teamStats?.points ?? (selectedIsHome ? game.homeScore : game.awayScore);
    acc.pointsAgainst += selectedIsHome ? game.awayScore : game.homeScore;
    acc.rebounds += teamStats?.rebounds ?? 0;
    acc.assists += teamStats?.assists ?? 0;
    acc.turnovers += teamStats?.turnovers ?? 0;
    acc.fgm += teamStats?.fgm ?? 0;
    acc.fga += teamStats?.fga ?? 0;
    acc.tpm += teamStats?.threePm ?? 0;
    acc.tpa += teamStats?.threePa ?? 0;
    acc.ftm += teamStats?.ftm ?? 0;
    acc.fta += teamStats?.fta ?? 0;
    return acc;
  }, {
    games: 0,
    points: 0,
    pointsAgainst: 0,
    rebounds: 0,
    assists: 0,
    turnovers: 0,
    fgm: 0,
    fga: 0,
    tpm: 0,
    tpa: 0,
    ftm: 0,
    fta: 0,
  });

  return totals;
}

function StatsPane({
  careerSave,
  onOpenDevelopmentPreview,
}: {
  careerSave: CareerSave;
  onOpenDevelopmentPreview: () => void;
}) {
  const leaders = useMemo(() => getTeamLeaders(careerSave), [careerSave]);
  const seasonSummary = useMemo(() => getSelectedTeamSeasonStatsSummary(careerSave), [careerSave]);
  const ss = useMemo(() => buildSelectedTeamAverages(careerSave), [careerSave]);
  const games = ss?.games || seasonSummary?.gamesWithBoxScores || 0;

  function avg(val: number | undefined, g: number) {
    if (!val || !g) return '—';
    return (val / g).toFixed(1);
  }
  function pct(made: number | undefined, att: number | undefined) {
    if (!made || !att) return '—';
    return `${((made / att) * 100).toFixed(1)}%`;
  }

  const statGrid = [
    { label: 'PPG', value: avg(ss?.points, games) },
    { label: 'OPP', value: avg(ss?.pointsAgainst, games) },
    { label: 'Net', value: ss && games ? (((ss.points - ss.pointsAgainst) / games)).toFixed(1) : '—' },
    { label: 'FG%', value: pct(ss?.fgm, ss?.fga) },
    { label: '3P%', value: pct(ss?.tpm, ss?.tpa) },
    { label: 'FT%', value: pct(ss?.ftm, ss?.fta) },
    { label: 'RPG', value: avg(ss?.rebounds, games) },
    { label: 'APG', value: avg(ss?.assists, games) },
    { label: 'TOV', value: avg(ss?.turnovers, games) },
  ];

  return (
    <>
      <SectionTitle label={`Team Averages · ${games} games`} />
      <View style={styles.statGrid}>
        {statGrid.map((s) => (
          <View key={s.label} style={styles.statGridCell}>
            <Text style={styles.statGridValue}>{s.value}</Text>
            <Text style={styles.statGridLabel}>{s.label}</Text>
          </View>
        ))}
      </View>

      {leaders.leaders.length > 0 ? (
        <>
          <SectionTitle label="Team Leaders" />
          <View style={styles.card}>
            {leaders.leaders.slice(0, 4).map((entry, idx) => (
              <React.Fragment key={entry.key}>
                <View style={styles.leaderRow}>
                  <Text style={styles.leaderStatLabel}>{entry.label}</Text>
                  <Text style={styles.leaderName}>{entry.playerName}</Text>
                  <Text style={styles.leaderValue}>{entry.value}</Text>
                </View>
                {idx < Math.min(leaders.leaders.length, 4) - 1 ? <View style={styles.rowDivider} /> : null}
              </React.Fragment>
            ))}
          </View>
        </>
      ) : null}

      <SectionTitle label="Development" />
      <View style={styles.card}>
        <Pressable
          onPress={onOpenDevelopmentPreview}
          accessibilityRole="button"
          style={({ pressed }) => [styles.navRow, pressed ? { opacity: 0.7 } : null]}
        >
          <Text style={styles.navRowLabel}>Development Preview</Text>
          <View style={styles.chevronWrap}>
            <View style={styles.chevron} />
          </View>
        </Pressable>
      </View>
    </>
  );
}

function DevelopmentPane({
  careerSave,
  onOpenDevelopmentPreview,
}: {
  careerSave: CareerSave;
  onOpenDevelopmentPreview: () => void;
}) {
  const selectedTeam = useMemo(() => getSelectedTeamFromCareerSave(careerSave), [careerSave]);
  const youngCore = (selectedTeam?.roster || [])
    .filter((player) => player.age <= 23)
    .sort((left, right) => (right.potentialRating - right.overallRating) - (left.potentialRating - left.overallRating))
    .slice(0, 4);

  return (
    <>
      <SectionTitle label="Development Outlook" />
      <View style={styles.card}>
        <Text style={styles.devNote}>
          Development remains a preview layer in this alpha, but role fit, upside, and future growth are available from the current CareerSave.
        </Text>
      </View>

      <SectionTitle label="Young Core" />
      <View style={styles.card}>
        {youngCore.length ? youngCore.map((player, index) => (
          <React.Fragment key={player.id}>
            <View style={styles.leaderRow}>
              <Text style={styles.leaderStatLabel}>{player.primaryPosition}</Text>
              <Text style={styles.leaderName}>{player.name}</Text>
              <Text style={styles.leaderValue}>{player.overallRating}→{player.potentialRating}</Text>
            </View>
            {index < youngCore.length - 1 ? <View style={styles.rowDivider} /> : null}
          </React.Fragment>
        )) : (
          <Text style={styles.emptyStateText}>No young-core development candidates stand out yet.</Text>
        )}
      </View>

      <Pressable
        onPress={onOpenDevelopmentPreview}
        accessibilityRole="button"
        style={({ pressed }) => [styles.editRotBtn, pressed ? { opacity: 0.75 } : null]}
      >
        <Text style={styles.editRotBtnText}>Open Development Preview</Text>
      </Pressable>
    </>
  );
}

export default function TeamHubScreen({
  careerSave,
  initialTab = 'roster',
  onBackToDashboard,
  onOpenPlayerProfile,
  onOpenWeeklySummary,
  onOpenRecruiting,
  onOpenLeagueTable,
  onCareerSaveChange,
  onSaveRotation,
  onOpenDevelopmentPreview,
  onOpenRotationManager,
  statusMessage,
}: TeamHubScreenProps) {
  const normalizedInitialTab: TabKey = initialTab === 'lineup' ? 'rotation' : initialTab;
  const [tab, setTab] = useState<TabKey>(normalizedInitialTab);
  const selectedTeam = useMemo(() => getSelectedTeamFromCareerSave(careerSave), [careerSave]);

  useEffect(() => {
    setTab(initialTab === 'lineup' ? 'rotation' : initialTab);
  }, [initialTab]);

  return (
    <AppShell
      statusMessage={statusMessage}
      bottomNavItems={bottomNavItems}
      currentBottomNavKey="team"
      onBottomNavPress={(key) => {
        if (key === 'dashboard') onBackToDashboard();
        if (key === 'week') onOpenWeeklySummary();
        if (key === 'recruiting') onOpenRecruiting();
        if (key === 'league') onOpenLeagueTable();
      }}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerEyebrow}>{selectedTeam?.name?.toUpperCase() ?? 'TEAM'}</Text>
        <Text style={styles.headerTitle}>Team</Text>
      </View>

      {/* Tab bar */}
      <AnimatedSegmentedTabs<TabKey> tabs={TABS} activeKey={tab} onChange={setTab} style={styles.tabBar} />

      {/* Panes */}
      {tab === 'roster' ? (
        <RosterPane careerSave={careerSave} onOpenPlayerProfile={onOpenPlayerProfile} />
      ) : null}
      {tab === 'rotation' ? (
        <RotationPane careerSave={careerSave} onOpenRotationManager={onOpenRotationManager} />
      ) : null}
      {tab === 'stats' ? (
        <StatsPane careerSave={careerSave} onOpenDevelopmentPreview={onOpenDevelopmentPreview} />
      ) : null}
      {tab === 'development' ? (
        <DevelopmentPane careerSave={careerSave} onOpenDevelopmentPreview={onOpenDevelopmentPreview} />
      ) : null}
    </AppShell>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingTop: 48,
    paddingBottom: 4,
  },
  headerEyebrow: {
    color: C.text2,
    fontSize: 10,
    fontWeight: '600',
    fontFamily: FONT_MONO,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  headerTitle: {
    color: C.text0,
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: 0,
  },
  tabBar: {
    marginBottom: 8,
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
    marginTop: 8,
  },
  card: {
    backgroundColor: C.bg1,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.line,
    overflow: 'hidden',
  },
  rowDivider: {
    height: 1,
    backgroundColor: C.line,
    marginLeft: 16,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  playerPosBadge: {
    color: C.text2,
    fontSize: 10,
    fontFamily: FONT_MONO,
    fontWeight: '600',
    width: 24,
    textAlign: 'center',
  },
  playerInfo: {
    flex: 1,
    gap: 2,
  },
  playerName: {
    color: C.text0,
    fontSize: 14,
    fontWeight: '500',
    letterSpacing: 0,
  },
  playerMeta: {
    color: C.text2,
    fontSize: 11,
    fontFamily: FONT_MONO,
  },
  formPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  formPillText: {
    fontSize: 10,
    fontWeight: '600',
    fontFamily: FONT_MONO,
  },
  playerOVR: {
    color: C.text0,
    fontSize: 15,
    fontWeight: '500',
    fontFamily: FONT_MONO,
    width: 28,
    textAlign: 'right',
  },
  chevronWrap: {
    width: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevron: {
    width: 7,
    height: 7,
    borderTopWidth: 1.5,
    borderRightWidth: 1.5,
    borderColor: C.text2,
    transform: [{ rotate: '45deg' }],
  },
  emptyState: {
    padding: 20,
    alignItems: 'center',
  },
  emptyStateText: {
    color: C.text2,
    fontSize: 13,
    fontFamily: FONT_MONO,
  },
  // Rotation pane
  rotStatusCard: {
    borderColor: C.lineStrong,
    backgroundColor: C.bg1,
  },
  rotSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 6,
    gap: 10,
  },
  rotSummaryLabel: {
    flex: 1,
    color: C.text1,
    fontSize: 13,
    fontWeight: '500',
  },
  rotBalancePill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  rotBalancePillText: {
    fontSize: 10,
    fontWeight: '700',
    fontFamily: FONT_MONO,
  },
  rotSummaryValue: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  rotMinsTotal: {
    color: C.text0,
    fontSize: 22,
    fontWeight: '700',
    fontFamily: FONT_MONO,
  },
  progressTrack: {
    height: 4,
    backgroundColor: C.bg3,
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: 4,
    borderRadius: 2,
  },
  rotStatusGrid: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: C.line,
  },
  rotStatusMetric: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRightWidth: 1,
    borderRightColor: C.line,
  },
  rotStatusValue: {
    color: C.text0,
    fontSize: 15,
    fontWeight: '700',
    fontFamily: FONT_MONO,
  },
  rotStatusLabel: {
    color: C.text2,
    fontSize: 9,
    fontWeight: '700',
    fontFamily: FONT_MONO,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 3,
  },
  rotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  rotPosBadge: {
    color: C.text2,
    fontSize: 10,
    fontFamily: FONT_MONO,
    fontWeight: '600',
    width: 24,
    textAlign: 'center',
  },
  rotInfo: {
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  rotName: {
    color: C.text0,
    fontSize: 14,
    fontWeight: '500',
  },
  rotOVR: {
    color: C.text2,
    fontSize: 11,
    fontFamily: FONT_MONO,
  },
  rotMins: {
    color: C.text0,
    fontSize: 13,
    fontWeight: '600',
    fontFamily: FONT_MONO,
    width: 34,
    textAlign: 'right',
  },
  dragDots: {
    gap: 3,
    opacity: 0.4,
  },
  dragDotsRow: {
    flexDirection: 'row',
    gap: 3,
  },
  dragDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: C.text1,
  },
  editRotBtn: {
    backgroundColor: C.bg2,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.lineStrong,
    marginTop: 4,
  },
  editRotBtnTop: {
    marginTop: 0,
    marginBottom: 10,
    backgroundColor: C.accent,
    borderColor: C.accent,
  },
  editRotBtnText: {
    color: C.text0,
    fontSize: 14,
    fontWeight: '600',
  },
  editRotBtnTextPrimary: {
    color: C.bg0,
    fontWeight: '800',
  },
  // Stats pane
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: C.bg1,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.line,
    overflow: 'hidden',
  },
  statGridCell: {
    width: '33.333%',
    paddingVertical: 14,
    paddingHorizontal: 12,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  statGridValue: {
    color: C.text0,
    fontSize: 18,
    fontWeight: '700',
    fontFamily: FONT_MONO,
    letterSpacing: 0,
    marginBottom: 3,
  },
  statGridLabel: {
    color: C.text2,
    fontSize: 9,
    fontFamily: FONT_MONO,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  leaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 10,
  },
  leaderStatLabel: {
    color: C.text2,
    fontSize: 11,
    fontFamily: FONT_MONO,
    fontWeight: '600',
    width: 70,
  },
  leaderName: {
    flex: 1,
    color: C.text0,
    fontSize: 13,
    fontWeight: '500',
  },
  leaderValue: {
    color: C.text0,
    fontSize: 14,
    fontWeight: '700',
    fontFamily: FONT_MONO,
  },
  devNote: {
    color: C.text1,
    fontSize: 12,
    lineHeight: 18,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  navRowLabel: {
    flex: 1,
    color: C.text0,
    fontSize: 14,
    fontWeight: '500',
  },
});
