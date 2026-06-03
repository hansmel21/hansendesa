import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import AppShell from '../components/AppShell';
import { C, MetricTile, Pill, ReferenceCard, ReferenceTopBar, SectionTitle } from '../components/RecruitingReference';
import { getAvailableScoutCandidates } from '../engine/scoutGenerationEngine';
import { MAX_SCOUTS } from '../engine/scoutAssignmentEngine';
import type { CareerSave } from '../models/CareerSave';

interface ScoutsScreenProps {
  careerSave: CareerSave;
  onBackToScouting: () => void;
  onOpenDashboard: () => void;
  onOpenTeam: () => void;
  onOpenWeek: () => void;
  onOpenLeague: () => void;
  onHireScout: (scoutId: string) => void;
  statusMessage?: string | null;
}

const bottomNavItems = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'team', label: 'Team' },
  { key: 'week', label: 'Week' },
  { key: 'recruiting', label: 'Scouting' },
  { key: 'league', label: 'League' },
];

export default function ScoutsScreen({
  careerSave,
  onBackToScouting,
  onOpenDashboard,
  onOpenTeam,
  onOpenWeek,
  onOpenLeague,
  onHireScout,
  statusMessage,
}: ScoutsScreenProps) {
  const agents = careerSave.state.recruitingAgents || [];
  const atCap = agents.length >= MAX_SCOUTS;
  const availableScouts = useMemo(() => getAvailableScoutCandidates(careerSave, 6), [careerSave]);
  const activeMissions = (careerSave.state.scoutingMissions || []).filter((m) => m.status === 'active');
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
      <ReferenceTopBar title="Scouting Staff" eyebrow="Recruitment" onBack={onBackToScouting} />

      {/* Key metrics */}
      <View style={styles.metricRow}>
        <MetricTile value={`${agents.length}/${MAX_SCOUTS}`} label="Scouts hired" />
        <MetricTile value={activeMissions.length} label="On assignment" />
        <MetricTile value={discovered} label="Discovered" accent />
      </View>

      {/* Cap warning */}
      {atCap ? (
        <View style={styles.capBanner}>
          <Text style={styles.capBannerText}>
            Plantilla completa — tienes {MAX_SCOUTS} exploradores contratados. Prescinde de uno para fichar otro.
          </Text>
        </View>
      ) : null}

      {/* Hired scouts */}
      <SectionTitle>Exploradores contratados</SectionTitle>
      {agents.length ? (
        agents.map((agent) => {
          const onMission = activeMissions.some((m) => m.agentId === agent.id);
          return (
            <ReferenceCard key={agent.id}>
              <View style={styles.agentRow}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {agent.name.split(' ').map((p) => p[0]).slice(0, 2).join('')}
                  </Text>
                </View>
                <View style={styles.agentInfo}>
                  <Text style={styles.agentName}>{agent.name}</Text>
                  <Text style={styles.agentMeta}>{agent.archetype} · Temp. {agent.hiredSeason}</Text>
                </View>
                <Pill label={onMission ? 'En misión' : 'Disponible'} tone={onMission ? 'accent' : 'muted'} />
              </View>

              <View style={styles.statsGrid}>
                <View style={styles.statItem}>
                  <Text style={styles.statVal}>{agent.stats.efficiency}</Text>
                  <Text style={styles.statLbl}>Eficiencia</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statVal}>{agent.stats.potential}</Text>
                  <Text style={styles.statLbl}>Potencial</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statVal}>{agent.stats.influence}</Text>
                  <Text style={styles.statLbl}>Influencia</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statVal}>{agent.discoveryAbility || 60}</Text>
                  <Text style={styles.statLbl}>Descubrimiento</Text>
                </View>
              </View>

              {(agent.regionalKnowledge || []).length > 0 ? (
                <Text style={styles.regions}>
                  Regiones: {(agent.regionalKnowledge || []).join(' · ')}
                </Text>
              ) : null}
            </ReferenceCard>
          );
        })
      ) : (
        <ReferenceCard>
          <Text style={styles.emptyText}>
            Aún no tienes exploradores. Contrata uno abajo y crea una misión para empezar a descubrir jugadores semana a semana.
          </Text>
        </ReferenceCard>
      )}

      {/* Available to hire */}
      {!atCap ? (
        <>
          <SectionTitle>Exploradores disponibles</SectionTitle>
          {availableScouts.map((scout) => (
            <ReferenceCard key={scout.id}>
              <View style={styles.agentRow}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {scout.name.split(' ').map((p) => p[0]).slice(0, 2).join('')}
                  </Text>
                </View>
                <View style={styles.agentInfo}>
                  <Text style={styles.agentName}>{scout.name}</Text>
                  <Text style={styles.agentMeta}>Nivel {scout.level} · {scout.archetype}</Text>
                </View>
                <Pill label={`€${Math.round(scout.cost / 1000)}k`} tone="muted" />
              </View>

              <View style={styles.statsGrid}>
                <View style={styles.statItem}>
                  <Text style={styles.statVal}>{scout.stats.efficiency}</Text>
                  <Text style={styles.statLbl}>Eficiencia</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statVal}>{scout.stats.potential}</Text>
                  <Text style={styles.statLbl}>Potencial</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statVal}>{scout.stats.influence}</Text>
                  <Text style={styles.statLbl}>Influencia</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statVal}>{scout.discoveryAbility}</Text>
                  <Text style={styles.statLbl}>Descubrimiento</Text>
                </View>
              </View>

              <Pressable
                onPress={() => onHireScout(scout.id)}
                style={({ pressed }) => [styles.hireBtn, pressed ? styles.pressed : null]}
                accessibilityRole="button"
              >
                <Text style={styles.hireBtnText}>Contratar explorador</Text>
              </Pressable>
            </ReferenceCard>
          ))}
        </>
      ) : null}
    </AppShell>
  );
}

const styles = StyleSheet.create({
  metricRow: {
    flexDirection: 'row',
    gap: 8,
  },
  capBanner: {
    marginTop: 2,
    marginBottom: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: C.bg2,
    borderLeftWidth: 3,
    borderLeftColor: C.accent,
  },
  capBannerText: {
    color: C.text1,
    fontSize: 12,
    lineHeight: 17,
  },
  agentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: C.bg3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: C.text1,
    fontFamily: 'monospace',
    fontSize: 13,
    fontWeight: '700',
  },
  agentInfo: {
    flex: 1,
    gap: 3,
  },
  agentName: {
    color: C.text0,
    fontSize: 14,
    fontWeight: '600',
  },
  agentMeta: {
    color: C.text2,
    fontSize: 11,
    fontFamily: 'monospace',
  },
  statsGrid: {
    flexDirection: 'row',
    marginTop: 14,
    gap: 0,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  statVal: {
    color: C.text0,
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'monospace',
  },
  statLbl: {
    color: C.text2,
    fontSize: 9,
    textTransform: 'uppercase',
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  regions: {
    marginTop: 10,
    color: C.text2,
    fontSize: 11,
    fontFamily: 'monospace',
  },
  hireBtn: {
    marginTop: 14,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: C.accent,
  },
  hireBtnText: {
    color: C.bg0,
    fontSize: 12,
    fontWeight: '700',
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
