import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import AppShell from '../components/AppShell';
import { C, Pill, ReferenceCard, ReferenceTopBar, SectionTitle } from '../components/RecruitingReference';
import { isUserTeamPromoted, isUserTeamRelegated } from '../engine/relegationEngine';
import type { CareerSave } from '../models/CareerSave';

interface RelegationScreenProps {
  careerSave: CareerSave;
  onBack: () => void;
  onOpenDashboard: () => void;
  onOpenTeam: () => void;
  onOpenWeek: () => void;
  onOpenLeague: () => void;
  statusMessage?: string | null;
}

const bottomNavItems = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'team', label: 'Team' },
  { key: 'week', label: 'Week' },
  { key: 'recruiting', label: 'Scouting' },
  { key: 'league', label: 'League' },
];

export default function RelegationScreen({
  careerSave,
  onBack,
  onOpenDashboard,
  onOpenTeam,
  onOpenWeek,
  onOpenLeague,
  statusMessage,
}: RelegationScreenProps) {
  const result = careerSave.state.relegationResult;

  if (!result) {
    return (
      <AppShell
        statusMessage={statusMessage}
        bottomNavItems={bottomNavItems}
        currentBottomNavKey="dashboard"
        onBottomNavPress={(key) => {
          if (key === 'dashboard') onOpenDashboard();
          if (key === 'team') onOpenTeam();
          if (key === 'week') onOpenWeek();
          if (key === 'league') onOpenLeague();
        }}
      >
        <ReferenceTopBar title="Relegation" eyebrow="End of Season" onBack={onBack} />
        <ReferenceCard>
          <Text style={styles.emptyText}>Relegation results are not yet available. Complete the playoff bracket first.</Text>
        </ReferenceCard>
      </AppShell>
    );
  }

  const userRelegated = isUserTeamRelegated(careerSave, result);
  const userPromoted = isUserTeamPromoted(careerSave, result);
  const relegatedSet = new Set(result.relegatedTeamIds);
  const promotedSet = new Set(result.promotedTeamIds);

  return (
    <AppShell
      statusMessage={statusMessage}
      bottomNavItems={bottomNavItems}
      currentBottomNavKey="dashboard"
      onBottomNavPress={(key) => {
        if (key === 'dashboard') onOpenDashboard();
        if (key === 'team') onOpenTeam();
        if (key === 'week') onOpenWeek();
        if (key === 'league') onOpenLeague();
      }}
    >
      <ReferenceTopBar
        title="Ascensos y descensos"
        eyebrow={`Temporada ${result.season}`}
        onBack={onBack}
      />

      {/* User team alert */}
      {userRelegated ? (
        <View style={[styles.alertBanner, styles.alertRelegated]}>
          <Text style={styles.alertTitle}>TU EQUIPO DESCIENDE</Text>
          <Text style={styles.alertText}>
            Tu equipo ha terminado en la zona de descenso y jugará en LEB Oro la próxima temporada. Puedes iniciar la nueva temporada desde el dashboard.
          </Text>
        </View>
      ) : userPromoted ? (
        <View style={[styles.alertBanner, styles.alertPromoted]}>
          <Text style={styles.alertTitle}>TU EQUIPO ASCIENDE</Text>
          <Text style={styles.alertText}>
            ¡Enhorabuena! Tu equipo ha ascendido a la Liga Endesa (ACB) para la próxima temporada.
          </Text>
        </View>
      ) : null}

      {/* Relegated teams */}
      <SectionTitle>Descienden a LEB Oro</SectionTitle>
      <ReferenceCard>
        {result.relegatedTeamNames.map((name, i) => (
          <View key={result.relegatedTeamIds[i]} style={[styles.teamRow, i < result.relegatedTeamNames.length - 1 ? styles.teamRowBorder : null]}>
            <View style={styles.rankBadge}>
              <Text style={styles.rankText}>↓</Text>
            </View>
            <View style={styles.teamInfo}>
              <Text style={styles.teamName}>{name}</Text>
              <Text style={styles.teamMeta}>ACB → LEB Oro</Text>
            </View>
            <Pill label="Desciende" tone="muted" />
          </View>
        ))}
      </ReferenceCard>

      {/* Promoted teams */}
      <SectionTitle>Ascienden a ACB</SectionTitle>
      <ReferenceCard>
        {result.promotedTeamNames.map((name, i) => (
          <View key={result.promotedTeamIds[i]} style={[styles.teamRow, i < result.promotedTeamNames.length - 1 ? styles.teamRowBorder : null]}>
            <View style={[styles.rankBadge, styles.rankBadgeAccent]}>
              <Text style={[styles.rankText, styles.rankTextAccent]}>↑</Text>
            </View>
            <View style={styles.teamInfo}>
              <Text style={styles.teamName}>{name}</Text>
              <Text style={styles.teamMeta}>LEB Oro → ACB</Text>
            </View>
            <Pill label="Asciende" tone="accent" />
          </View>
        ))}
      </ReferenceCard>

      {/* Final ACB table */}
      <SectionTitle>Clasificación final ACB</SectionTitle>
      <ReferenceCard>
        {result.acbFinalTable.map((row) => {
          const isRelegated = relegatedSet.has(row.teamId);
          const isUser = row.teamId === careerSave.selectedTeamId;
          return (
            <View
              key={row.teamId}
              style={[
                styles.tableRow,
                isRelegated ? styles.tableRowRelegated : null,
                isUser ? styles.tableRowUser : null,
              ]}
            >
              <Text style={[styles.tableRank, isRelegated ? styles.textFade : null]}>{row.rank}</Text>
              <Text style={[styles.tableName, isUser ? styles.tableNameUser : isRelegated ? styles.textFade : null]} numberOfLines={1}>
                {row.teamName}
              </Text>
              <Text style={[styles.tableRecord, isRelegated ? styles.textFade : null]}>
                {row.wins}–{row.losses}
              </Text>
            </View>
          );
        })}
      </ReferenceCard>

      {/* LEB Oro final table */}
      <SectionTitle>Clasificación final LEB Oro</SectionTitle>
      <ReferenceCard>
        {result.lebOroFinalTable.map((row) => {
          const isPromoted = promotedSet.has(row.teamId);
          return (
            <View
              key={row.teamId}
              style={[
                styles.tableRow,
                isPromoted ? styles.tableRowPromoted : null,
              ]}
            >
              <Text style={[styles.tableRank, isPromoted ? styles.textAccent : null]}>{row.rank}</Text>
              <Text style={[styles.tableName, isPromoted ? styles.textAccent : null]} numberOfLines={1}>
                {row.teamName}
              </Text>
              <Text style={[styles.tableRecord, isPromoted ? styles.textAccent : null]}>
                {row.wins}–{row.losses}
              </Text>
            </View>
          );
        })}
      </ReferenceCard>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  alertBanner: {
    marginTop: 2,
    marginBottom: 6,
    padding: 14,
    borderRadius: 12,
    borderLeftWidth: 4,
  },
  alertRelegated: {
    backgroundColor: C.bg2,
    borderLeftColor: C.text2,
  },
  alertPromoted: {
    backgroundColor: C.bg2,
    borderLeftColor: C.accent,
  },
  alertTitle: {
    color: C.text0,
    fontSize: 11,
    fontWeight: '700',
    fontFamily: 'monospace',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  alertText: {
    color: C.text1,
    fontSize: 12,
    lineHeight: 18,
  },
  teamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  teamRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  rankBadge: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: C.bg3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankBadgeAccent: {
    backgroundColor: C.accent,
  },
  rankText: {
    color: C.text1,
    fontSize: 14,
    fontWeight: '700',
  },
  rankTextAccent: {
    color: C.bg0,
  },
  teamInfo: {
    flex: 1,
    gap: 2,
  },
  teamName: {
    color: C.text0,
    fontSize: 14,
    fontWeight: '600',
  },
  teamMeta: {
    color: C.text2,
    fontSize: 11,
    fontFamily: 'monospace',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  tableRowRelegated: {
    opacity: 0.55,
  },
  tableRowPromoted: {
    opacity: 1,
  },
  tableRowUser: {
    opacity: 1,
  },
  tableRank: {
    width: 22,
    color: C.text2,
    fontSize: 12,
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  tableName: {
    flex: 1,
    color: C.text0,
    fontSize: 12,
    fontWeight: '500',
  },
  tableNameUser: {
    color: C.accent,
    fontWeight: '700',
  },
  tableRecord: {
    width: 44,
    color: C.text1,
    fontSize: 12,
    fontFamily: 'monospace',
    textAlign: 'right',
  },
  textFade: {
    color: C.text2,
  },
  textAccent: {
    color: C.accent,
    fontWeight: '700',
  },
  emptyText: {
    color: C.text1,
    fontSize: 12,
    lineHeight: 18,
  },
});
