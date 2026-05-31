import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import AppShell from '../components/AppShell';
import { C, MetricTile, Pill, ReferenceCard, ReferenceTopBar, SectionTitle } from '../components/RecruitingReference';
import { getAvailableScoutCandidates } from '../engine/scoutGenerationEngine';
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
  const availableScouts = useMemo(() => getAvailableScoutCandidates(careerSave, 5), [careerSave]);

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
      <ReferenceTopBar title="Scouts" eyebrow="Scouting Staff" onBack={onBackToScouting} />

      <View style={styles.metricRow}>
        <MetricTile value={agents.length} label="Hired" />
        <MetricTile value={careerSave.state.scoutingMissions.length} label="Assignments" />
        <MetricTile value={careerSave.state.recruitingState?.discoveredRecruitIds.length || 0} label="Discovered" accent />
      </View>

      <SectionTitle>Hired Scouts</SectionTitle>
      {agents.length ? (
        agents.map((agent) => (
          <ReferenceCard key={agent.id}>
            <View style={styles.agentHeader}>
              <View style={styles.agentBadge}>
                <Text style={styles.agentBadgeText}>{agent.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</Text>
              </View>
              <View style={styles.agentCopy}>
                <Text style={styles.agentName}>{agent.name}</Text>
                <Text style={styles.agentSub}>Lvl {agent.level || 1} · {agent.archetype}</Text>
              </View>
              <Pill label={`Disc ${agent.discoveryAbility || 60}`} tone="accent" />
            </View>
            <View style={styles.statRow}>
              <Text style={styles.statText}>Off {agent.stats.offense}</Text>
              <Text style={styles.statText}>Def {agent.stats.defense}</Text>
              <Text style={styles.statText}>Eff {agent.stats.efficiency}</Text>
              <Text style={styles.statText}>Pot {agent.stats.potential}</Text>
            </View>
            <Text style={styles.regionText}>Regions: {(agent.regionalKnowledge || []).join(', ') || 'General Europe'}</Text>
          </ReferenceCard>
        ))
      ) : (
        <ReferenceCard>
          <Text style={styles.placeholder}>No scouts hired yet. Hire one below, then create an assignment to begin discovering players over future weeks.</Text>
        </ReferenceCard>
      )}

      <SectionTitle>Available Scouts</SectionTitle>
      {availableScouts.map((scout) => (
        <ReferenceCard key={scout.id}>
          <View style={styles.agentHeader}>
            <View style={styles.agentBadge}>
              <Text style={styles.agentBadgeText}>{scout.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</Text>
            </View>
            <View style={styles.agentCopy}>
              <Text style={styles.agentName}>{scout.name}</Text>
              <Text style={styles.agentSub}>Lvl {scout.level} · {scout.archetype}</Text>
            </View>
            <Pill label={`€${Math.round(scout.cost / 1000)}k`} tone="muted" />
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statText}>Eff {scout.stats.efficiency}</Text>
            <Text style={styles.statText}>Pot {scout.stats.potential}</Text>
            <Text style={styles.statText}>Inf {scout.stats.influence}</Text>
            <Text style={styles.statText}>Disc {scout.discoveryAbility}</Text>
          </View>
          <Pressable onPress={() => onHireScout(scout.id)} style={({ pressed }) => [styles.hireBtn, pressed ? styles.pressed : null]} accessibilityRole="button">
            <Text style={styles.hireBtnText}>Hire Scout</Text>
          </Pressable>
        </ReferenceCard>
      ))}
    </AppShell>
  );
}

const styles = StyleSheet.create({
  metricRow: {
    flexDirection: 'row',
    gap: 8,
  },
  agentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  agentBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: C.bg3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  agentBadgeText: {
    color: C.text1,
    fontFamily: 'monospace',
    fontSize: 12,
    fontWeight: '700',
  },
  agentCopy: {
    flex: 1,
    gap: 2,
  },
  agentName: {
    color: C.text0,
    fontSize: 14,
    fontWeight: '600',
  },
  agentSub: {
    color: C.text2,
    fontSize: 11,
    fontFamily: 'monospace',
  },
  statRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
    flexWrap: 'wrap',
  },
  statText: {
    color: C.text1,
    fontSize: 11,
    fontFamily: 'monospace',
  },
  regionText: {
    marginTop: 10,
    color: C.text2,
    fontSize: 11,
    fontFamily: 'monospace',
  },
  hireBtn: {
    marginTop: 12,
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
  placeholder: {
    color: C.text1,
    fontSize: 12,
    lineHeight: 18,
  },
  pressed: {
    opacity: 0.82,
  },
});
