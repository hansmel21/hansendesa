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
  const scouts = careerSave.state.recruitingAgents || [];
  const availableScouts = useMemo(
    () => scouts.filter((scout) => !missions.some((mission) => mission.agentId === scout.id && mission.status !== 'completed')),
    [missions, scouts],
  );
  const [selectedScoutId, setSelectedScoutId] = useState<string | null>(availableScouts[0]?.id || null);
  const [selectedRegion, setSelectedRegion] = useState<ScoutingRegion>('Spain Primary League');
  const [selectedTargetType, setSelectedTargetType] = useState<ScoutingTargetType>('High-potential players');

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
      <ReferenceTopBar title="Assignments" eyebrow="Scouting Missions" onBack={onBackToScouting} />

      <View style={styles.metricRow}>
        <MetricTile value={missions.length} label="Active" />
        <MetricTile value={scouts.length} label="Scouts" />
        <MetricTile value={careerSave.state.recruitingState?.discoveredRecruitIds.length || 0} label="Discovered" accent />
      </View>

      <SectionTitle>Create Assignment</SectionTitle>
      <ReferenceCard>
        <Text style={styles.label}>Scout</Text>
        <View style={styles.choiceWrap}>
          {availableScouts.length ? availableScouts.map((scout) => {
            const active = scout.id === selectedScoutId;
            return (
              <Pressable key={scout.id} onPress={() => setSelectedScoutId(scout.id)} style={[styles.choiceChip, active ? styles.choiceChipActive : null]}>
                <Text style={[styles.choiceText, active ? styles.choiceTextActive : null]}>{scout.name}</Text>
              </Pressable>
            );
          }) : (
            <Text style={styles.placeholder}>Hire a scout first.</Text>
          )}
        </View>

        <Text style={styles.label}>Region</Text>
        <View style={styles.choiceWrap}>
          {SCOUTING_REGIONS.map((region) => {
            const active = region === selectedRegion;
            return (
              <Pressable key={region} onPress={() => setSelectedRegion(region)} style={[styles.choiceChip, active ? styles.choiceChipActive : null]}>
                <Text style={[styles.choiceText, active ? styles.choiceTextActive : null]}>{region}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.label}>Target</Text>
        <View style={styles.choiceWrap}>
          {SCOUTING_TARGET_TYPES.map((type) => {
            const active = type === selectedTargetType;
            return (
              <Pressable key={type} onPress={() => setSelectedTargetType(type)} style={[styles.choiceChip, active ? styles.choiceChipActive : null]}>
                <Text style={[styles.choiceText, active ? styles.choiceTextActive : null]}>{type}</Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          onPress={() => {
            if (!selectedScoutId) return;
            onCreateAssignment(selectedScoutId, selectedRegion, selectedTargetType);
          }}
          style={({ pressed }) => [styles.assignBtn, pressed ? styles.pressed : null, !selectedScoutId ? styles.assignBtnDisabled : null]}
          accessibilityRole="button"
          disabled={!selectedScoutId}
        >
          <Text style={styles.assignBtnText}>Create Assignment</Text>
        </Pressable>
      </ReferenceCard>

      <SectionTitle>Active Assignments</SectionTitle>
      {missions.length ? (
        missions.map((mission) => {
          const scout = scouts.find((entry) => entry.id === mission.agentId);
          return (
            <ReferenceCard key={mission.assignmentId || `${mission.agentId}_${mission.leagueId}`}>
              <View style={styles.assignmentHeader}>
                <View style={styles.assignmentCopy}>
                  <Text style={styles.title}>{mission.regionLabel || mission.leagueId}</Text>
                  <Text style={styles.sub}>{scout?.name || mission.agentId} · {mission.targetType || 'General'} · Week {mission.weekStarted}</Text>
                </View>
                <Pill label={`${mission.visiblePlayerIds.length} found`} tone="accent" />
              </View>
              <View style={styles.progressWrap}>
                <Bar value={Math.min(100, mission.weeksElapsed * 20)} />
              </View>
              <Text style={styles.progressText}>Weeks active {mission.weeksElapsed} · Reports filed {mission.visiblePlayerIds.length}</Text>
            </ReferenceCard>
          );
        })
      ) : (
        <ReferenceCard>
          <Text style={styles.placeholder}>No active assignments. Create one above and discovered players will begin appearing on future week advances.</Text>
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
    marginTop: 10,
    marginBottom: 8,
    color: C.text2,
    fontSize: 10,
    fontWeight: '700',
    fontFamily: 'monospace',
    textTransform: 'uppercase',
  },
  choiceWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  choiceChip: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: C.bg2,
    borderWidth: 1,
    borderColor: C.line,
  },
  choiceChipActive: {
    backgroundColor: C.accent,
    borderColor: C.accent,
  },
  choiceText: {
    color: C.text1,
    fontSize: 11,
    fontWeight: '600',
  },
  choiceTextActive: {
    color: C.bg0,
  },
  assignBtn: {
    marginTop: 14,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: C.accent,
  },
  assignBtnDisabled: {
    opacity: 0.45,
  },
  assignBtnText: {
    color: C.bg0,
    fontSize: 12,
    fontWeight: '700',
  },
  assignmentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  assignmentCopy: {
    flex: 1,
    gap: 2,
  },
  title: {
    color: C.text0,
    fontSize: 14,
    fontWeight: '600',
  },
  sub: {
    color: C.text2,
    fontSize: 11,
    fontFamily: 'monospace',
  },
  progressWrap: {
    marginTop: 12,
  },
  progressText: {
    marginTop: 8,
    color: C.text1,
    fontSize: 11,
    fontFamily: 'monospace',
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
