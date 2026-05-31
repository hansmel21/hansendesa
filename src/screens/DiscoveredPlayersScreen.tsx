import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import AppShell from '../components/AppShell';
import { C, MicroLabel, Pill, ReferenceCard, ReferenceTopBar, SectionTitle } from '../components/RecruitingReference';
import { buildRecruitingHub } from '../engine/recruitingHubEngine';
import type { CareerSave } from '../models/CareerSave';

interface DiscoveredPlayersScreenProps {
  careerSave: CareerSave;
  onBackToScouting: () => void;
  onOpenRecruitProfile: (recruitId: string) => void;
  onOpenDashboard: () => void;
  onOpenTeam: () => void;
  onOpenWeek: () => void;
  onOpenScouting: () => void;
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

function getFitAccent(label: string) {
  return label.toLowerCase().includes('good') || label.toLowerCase().includes('excellent');
}

export default function DiscoveredPlayersScreen({
  careerSave,
  onBackToScouting,
  onOpenRecruitProfile,
  onOpenDashboard,
  onOpenTeam,
  onOpenWeek,
  onOpenScouting,
  onOpenLeague,
  statusMessage,
}: DiscoveredPlayersScreenProps) {
  const hub = useMemo(() => buildRecruitingHub(careerSave, { filter: 'all', sort: 'interest' }), [careerSave]);

  return (
    <AppShell
      statusMessage={statusMessage}
      bottomNavItems={bottomNavItems}
      currentBottomNavKey="recruiting"
      onBottomNavPress={(key) => {
        if (key === 'dashboard') onOpenDashboard();
        if (key === 'team') onOpenTeam();
        if (key === 'week') onOpenWeek();
        if (key === 'recruiting') onOpenScouting();
        if (key === 'league') onOpenLeague();
      }}
    >
      <ReferenceTopBar title="Discovered Players" eyebrow="Scouting Reports" onBack={onBackToScouting} />

      <SectionTitle>Reports</SectionTitle>
      {hub?.recruits.length ? (
        <View style={styles.stack}>
          {hub.recruits.map((recruit) => (
            <ReferenceCard key={recruit.recruitId} onPress={() => onOpenRecruitProfile(recruit.recruitId)}>
              <View style={styles.header}>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{recruit.nationality.slice(0, 3).toUpperCase()}</Text>
                </View>
                <View style={styles.copy}>
                  <View style={styles.nameRow}>
                    <Text style={styles.name}>{recruit.name}</Text>
                    {recruit.scoutedThisWeek ? <Pill label="New" tone="accent" /> : null}
                  </View>
                  <Text style={styles.sub}>{recruit.positionLabel} · Age {recruit.age} · {recruit.archetypeLabel}</Text>
                </View>
              </View>
              <View style={styles.microGrid}>
                <MicroLabel label="OVR" value={recruit.estimatedOverallRange} />
                <MicroLabel label="POT" value={recruit.estimatedPotentialRange} />
                <MicroLabel label="Conf." value={recruit.confidenceLabel} />
                <MicroLabel label="Fit" value={recruit.fitLabel} accent={getFitAccent(recruit.fitLabel)} />
              </View>
            </ReferenceCard>
          ))}
        </View>
      ) : (
        <ReferenceCard>
          <Text style={styles.empty}>No discovered players yet. Hire a scout and let an assignment run for a few weeks.</Text>
        </ReferenceCard>
      )}
    </AppShell>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  badge: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.bg3,
  },
  badgeText: {
    color: C.text1,
    fontFamily: 'monospace',
    fontSize: 11,
    fontWeight: '700',
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  name: {
    color: C.text0,
    fontSize: 15,
    fontWeight: '600',
  },
  sub: {
    color: C.text2,
    fontSize: 11,
    fontFamily: 'monospace',
  },
  microGrid: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: C.line,
  },
  empty: {
    color: C.text1,
    fontSize: 12,
    lineHeight: 18,
  },
});
