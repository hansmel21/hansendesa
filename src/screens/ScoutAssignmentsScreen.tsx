import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import AppShell from '../components/AppShell';
import { C, Bar, MetricTile, Pill, ReferenceCard, ReferenceTopBar, SectionTitle } from '../components/RecruitingReference';
import { SCOUTING_REGIONS, SCOUTING_TARGET_TYPES } from '../engine/scoutAssignmentEngine';
import type { CareerSave } from '../models/CareerSave';
import type { ScoutingRegion, ScoutingTargetType } from '../models/ScoutingAssignment';

interface ScoutAssignmentsScreenProps {
  careerSave: CareerSave;
  onBackToScouting: () => void;
  onOpenDashboard: () => void;
  onOpenTeam: () => void;
  onOpenWeek: () => void;
  onOpenLeague: () => void;
  onCreateAssignment: (scoutId: string, region: ScoutingRegion, targetType: ScoutingTargetType) => void;
  statusMessage?: string | null;
}

const TARGET_DESCRIPTIONS: Record<ScoutingTargetType, string> = {
  'Youth prospects': 'Mayor probabilidad de encontrar jugadores sub-21 con potencial de desarrollo.',
  'Professional players': 'Centrado en jugadores experimentados listos para contribuir inmediatamente.',
  'Specific position': 'Sesga los resultados hacia jugadores que encajan en una posición concreta.',
  'Specific archetype': 'Busca perfiles con arquetipos concretos (base director, escolta anotador, etc.).',
  'Hidden gems': 'Aumenta las posibilidades de descubrir talentos infravalorados en ligas secundarias.',
  'High-potential players': 'Mayor peso en jugadores con alto techo de desarrollo, aunque tarden en madurar.',
  'Immediate contributors': 'Prioriza jugadores con impacto inmediato sobre el alto potencial.',
};

const bottomNavItems = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'team', label: 'Team' },
  { key: 'week', label: 'Week' },
  { key: 'recruiting', label: 'Scouting' },
  { key: 'league', label: 'League' },
];

export default function ScoutAssignmentsScreen({
  careerSave,
  onBackToScouting,
  onOpenDashboard,
  onOpenTeam,
  onOpenWeek,
  onOpenLeague,
  onCreateAssignment,
  statusMessage,
}: ScoutAssignmentsScreenProps) {
  const missions = careerSave.state.scoutingMissions || [];
  const activeMissions = missions.filter((m) => m.status === 'active');
  const scouts = careerSave.state.recruitingAgents || [];
  const availableScouts = useMemo(
    () => scouts.filter((scout) => !activeMissions.some((mission) => mission.agentId === scout.id)),
    [activeMissions, scouts],
  );

  const [selectedScoutId, setSelectedScoutId] = useState<string | null>(availableScouts[0]?.id ?? null);
  const [selectedRegion, setSelectedRegion] = useState<ScoutingRegion>('Spain Primary League');
  const [selectedTargetType, setSelectedTargetType] = useState<ScoutingTargetType>('High-potential players');

  const noScouts = scouts.length === 0;
  const allBusy = !noScouts && availableScouts.length === 0;
  const canCreate = !noScouts && !allBusy && selectedScoutId !== null;
  const discovered = careerSave.state.recruitingState?.discoveredRecruitIds?.length || 0;

  return (
    <AppShell
      statusMessage={statusMessage}
      bottomNavItems={bottomNavItems}
      currentBottomNavKey="recruiting"
      onBottomNavPress={(key) => {
        if (key === 'dashboard') onOpenDashboard();
        if (key === 'team') onOpenTeam();
        if (key === 'week') onOpenWeek();
        if (key === 'recruiting') onBackToScouting();
        if (key === 'league') onOpenLeague();
      }}
    >
      <ReferenceTopBar title="Misiones de scouting" eyebrow="Asignaciones" onBack={onBackToScouting} />

      <View style={styles.metricRow}>
        <MetricTile value={activeMissions.length} label="Activas" />
        <MetricTile value={availableScouts.length} label="Disponibles" />
        <MetricTile value={discovered} label="Descubiertos" accent />
      </View>

      {/* Create assignment form */}
      <SectionTitle>Nueva misión</SectionTitle>

      {noScouts ? (
        <ReferenceCard>
          <Text style={styles.emptyTitle}>Sin exploradores</Text>
          <Text style={styles.emptyText}>
            Primero contrata un explorador en la pestaña "Explorador". Sin staff no puedes crear misiones.
          </Text>
        </ReferenceCard>
      ) : allBusy ? (
        <ReferenceCard>
          <Text style={styles.emptyTitle}>Todos en misión</Text>
          <Text style={styles.emptyText}>
            Todos tus exploradores tienen una asignación activa. Avanza semanas para que completen su misión o espera a que termine el período de exploración.
          </Text>
        </ReferenceCard>
      ) : (
        <ReferenceCard>
          {/* Scout selector */}
          <Text style={styles.label}>Explorador</Text>
          <View style={styles.chipRow}>
            {availableScouts.map((scout) => {
              const active = scout.id === selectedScoutId;
              return (
                <Pressable
                  key={scout.id}
                  onPress={() => setSelectedScoutId(scout.id)}
                  style={[styles.chip, active ? styles.chipActive : null]}
                >
                  <Text style={[styles.chipText, active ? styles.chipTextActive : null]}>{scout.name}</Text>
                </Pressable>
              );
            })}
          </View>

          {/* Region selector */}
          <Text style={styles.label}>Región</Text>
          <View style={styles.chipRow}>
            {SCOUTING_REGIONS.map((region) => {
              const active = region === selectedRegion;
              return (
                <Pressable
                  key={region}
                  onPress={() => setSelectedRegion(region)}
                  style={[styles.chip, active ? styles.chipActive : null]}
                >
                  <Text style={[styles.chipText, active ? styles.chipTextActive : null]}>{region}</Text>
                </Pressable>
              );
            })}
          </View>

          {/* Target type selector */}
          <Text style={styles.label}>Tipo de objetivo</Text>
          <Text style={styles.targetHint}>
            El tipo de objetivo no filtra los resultados — aumenta la probabilidad de encontrar ese perfil.
          </Text>
          <View style={styles.chipRow}>
            {SCOUTING_TARGET_TYPES.map((type) => {
              const active = type === selectedTargetType;
              return (
                <Pressable
                  key={type}
                  onPress={() => setSelectedTargetType(type)}
                  style={[styles.chip, active ? styles.chipActive : null]}
                >
                  <Text style={[styles.chipText, active ? styles.chipTextActive : null]}>{type}</Text>
                </Pressable>
              );
            })}
          </View>

          {/* Description of selected target */}
          <View style={styles.descBox}>
            <Text style={styles.descText}>{TARGET_DESCRIPTIONS[selectedTargetType]}</Text>
          </View>

          <Pressable
            onPress={() => {
              if (!selectedScoutId || !canCreate) return;
              onCreateAssignment(selectedScoutId, selectedRegion, selectedTargetType);
            }}
            style={({ pressed }) => [styles.createBtn, pressed ? styles.pressed : null]}
            accessibilityRole="button"
            disabled={!canCreate}
          >
            <Text style={styles.createBtnText}>Crear misión</Text>
          </Pressable>
        </ReferenceCard>
      )}

      {/* Active missions */}
      <SectionTitle>Misiones activas</SectionTitle>
      {activeMissions.length ? (
        activeMissions.map((mission) => {
          const scout = scouts.find((s) => s.id === mission.agentId);
          const progressPct = Math.min(100, Math.round(mission.weeksElapsed * 14));
          return (
            <ReferenceCard key={mission.assignmentId || `${mission.agentId}_${mission.leagueId}`}>
              <View style={styles.missionHeader}>
                <View style={styles.missionInfo}>
                  <Text style={styles.missionRegion}>{mission.regionLabel || mission.leagueId}</Text>
                  <Text style={styles.missionMeta}>{scout?.name ?? mission.agentId} · {mission.targetType}</Text>
                </View>
                <Pill label={`${mission.visiblePlayerIds.length} jugadores`} tone="accent" />
              </View>

              <View style={styles.progressRow}>
                <Bar value={progressPct} />
              </View>
              <View style={styles.missionStats}>
                <Text style={styles.missionStat}>Semana inicio: {mission.weekStarted}</Text>
                <Text style={styles.missionStat}>Sem. activas: {mission.weeksElapsed}</Text>
                <Text style={styles.missionStat}>Informes: {mission.visiblePlayerIds.length}</Text>
              </View>
            </ReferenceCard>
          );
        })
      ) : (
        <ReferenceCard>
          <Text style={styles.emptyText}>
            No hay misiones activas. Crea una arriba — los jugadores descubiertos aparecerán en las siguientes semanas conforme el explorador trabaje en la zona.
          </Text>
        </ReferenceCard>
      )}
    </AppShell>
  );
}

const styles = StyleSheet.create({
  metricRow: {
    flexDirection: 'row',
    gap: 8,
  },
  label: {
    marginTop: 14,
    marginBottom: 8,
    color: C.text2,
    fontSize: 10,
    fontWeight: '700',
    fontFamily: 'monospace',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  targetHint: {
    marginBottom: 8,
    color: C.text2,
    fontSize: 11,
    fontStyle: 'italic',
    lineHeight: 15,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: C.bg2,
    borderWidth: 1,
    borderColor: C.line,
  },
  chipActive: {
    backgroundColor: C.accent,
    borderColor: C.accent,
  },
  chipText: {
    color: C.text1,
    fontSize: 11,
    fontWeight: '600',
  },
  chipTextActive: {
    color: C.bg0,
  },
  descBox: {
    marginTop: 12,
    padding: 10,
    borderRadius: 8,
    backgroundColor: C.bg2,
  },
  descText: {
    color: C.text1,
    fontSize: 11,
    lineHeight: 16,
  },
  createBtn: {
    marginTop: 16,
    alignItems: 'center',
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: C.accent,
  },
  createBtnText: {
    color: C.bg0,
    fontSize: 13,
    fontWeight: '700',
  },
  missionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  missionInfo: {
    flex: 1,
    gap: 3,
  },
  missionRegion: {
    color: C.text0,
    fontSize: 14,
    fontWeight: '600',
  },
  missionMeta: {
    color: C.text2,
    fontSize: 11,
    fontFamily: 'monospace',
  },
  progressRow: {
    marginTop: 12,
  },
  missionStats: {
    flexDirection: 'row',
    marginTop: 8,
    gap: 14,
    flexWrap: 'wrap',
  },
  missionStat: {
    color: C.text1,
    fontSize: 11,
    fontFamily: 'monospace',
  },
  emptyTitle: {
    color: C.text0,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 6,
  },
  emptyText: {
    color: C.text1,
    fontSize: 12,
    lineHeight: 18,
  },
  pressed: {
    opacity: 0.82,
  },
});
