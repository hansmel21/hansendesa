import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import ActionGrid from '../components/ActionGrid';
import ActionTile from '../components/ActionTile';
import AppShell from '../components/AppShell';
import PlayerCard from '../components/PlayerCard';
import ScreenHeader from '../components/ScreenHeader';
import SectionCard from '../components/SectionCard';
import StatusPill from '../components/StatusPill';
import type { CareerSave } from '../models/CareerSave';
import type { RotationSlot } from '../models/Rotation';
import { getSelectedTeamFromCareerSave } from '../state/careerStore';

interface TeamRosterScreenProps {
  careerSave: CareerSave;
  onBackToDashboard: () => void;
  onManageRotation: () => void;
  onOpenTeamStats: () => void;
  onOpenLineupAnalysis: () => void;
  onOpenDevelopmentPreview: () => void;
  onOpenPlayerProfile: (playerId: string) => void;
  statusMessage?: string | null;
}

function formatRotationBadge(slot: RotationSlot | null | undefined): string | null {
  if (!slot) return null;
  if (slot.isStarter) return `Starter · ${slot.assignedPosition} · ${slot.minutes} min`;
  return `${slot.role} · ${slot.minutes} min`;
}

const bottomNavItems = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'team', label: 'Team' },
  { key: 'week', label: 'Week' },
  { key: 'recruiting', label: 'Recruiting' },
  { key: 'league', label: 'League' },
];

export default function TeamRosterScreen({
  careerSave,
  onBackToDashboard,
  onManageRotation,
  onOpenTeamStats,
  onOpenLineupAnalysis,
  onOpenDevelopmentPreview,
  onOpenPlayerProfile,
  statusMessage,
}: TeamRosterScreenProps) {
  const selectedTeam = getSelectedTeamFromCareerSave(careerSave);

  const sortedRoster = useMemo(() => {
    if (!selectedTeam?.roster?.length) {
      return [];
    }

    const rotationSlots = selectedTeam.rotation?.slots || [];
    const rotationByPlayerId = new Map(rotationSlots.map((slot) => [slot.playerId, slot]));

    return [...selectedTeam.roster].sort((left, right) => {
      const leftSlot = rotationByPlayerId.get(left.id);
      const rightSlot = rotationByPlayerId.get(right.id);
      if (rotationSlots.length) {
        if (Boolean(leftSlot?.isStarter) !== Boolean(rightSlot?.isStarter)) {
          return leftSlot?.isStarter ? -1 : 1;
        }
        if (leftSlot && rightSlot && leftSlot.rotationOrder !== rightSlot.rotationOrder) {
          return leftSlot.rotationOrder - rightSlot.rotationOrder;
        }
        if (leftSlot && !rightSlot) return -1;
        if (!leftSlot && rightSlot) return 1;
      }
      return right.overallRating - left.overallRating;
    });
  }, [selectedTeam]);

  const rotationByPlayerId = useMemo(
    () => new Map((selectedTeam?.rotation?.slots || []).map((slot) => [slot.playerId, slot])),
    [selectedTeam],
  );

  return (
    <AppShell
      statusMessage={statusMessage}
      bottomNavItems={bottomNavItems}
      currentBottomNavKey="team"
      onBottomNavPress={(key) => {
        if (key === 'dashboard') onBackToDashboard();
      }}
    >
      <ScreenHeader
        eyebrow="Team"
        title={selectedTeam?.name || 'Team Roster'}
        subtitle={selectedTeam ? `${selectedTeam.leagueLevel} league · ${selectedTeam.roster.length} players` : 'No selected team'}
        rightContent={<StatusPill label={selectedTeam?.rotation ? 'Rotation saved' : 'No rotation'} tone={selectedTeam?.rotation ? 'success' : 'warning'} />}
      />

      <SectionCard title="Roster Overview" subtitle="Selected-team roster and rotation context.">
        <Text style={styles.meta}>Selected Team: {selectedTeam?.name || 'Unavailable'}</Text>
        <Text style={styles.meta}>League Level: {selectedTeam?.leagueLevel || 'Unavailable'}</Text>
        <Text style={styles.meta}>Rotation Status: {selectedTeam?.rotation ? 'Saved rotation found.' : 'No saved rotation yet.'}</Text>
      </SectionCard>

      <SectionCard title="Primary Actions" subtitle="Keep the main team-management actions together.">
        <ActionGrid>
          <ActionTile title="Manage Rotation" subtitle="Open the native rotation manager." onPress={onManageRotation} disabled={!selectedTeam?.roster?.length} />
          <ActionTile title="Team Stats" subtitle="Season totals and simple averages." onPress={onOpenTeamStats} disabled={!selectedTeam?.roster?.length} />
          <ActionTile title="Lineup Analysis" subtitle="Review saved rotation strength." onPress={onOpenLineupAnalysis} disabled={!selectedTeam?.rotation} />
          <ActionTile title="Development Preview" subtitle="Descriptive growth outlook only." onPress={onOpenDevelopmentPreview} disabled={!selectedTeam?.roster?.length} />
        </ActionGrid>
      </SectionCard>

      <SectionCard title="Roster" subtitle="Starters appear first when a saved rotation exists.">
        {!selectedTeam?.roster?.length ? (
          <Text style={styles.empty}>No roster is available for the selected team yet.</Text>
        ) : (
          <View style={styles.list}>
            {sortedRoster.map((player) => (
              <PlayerCard
                key={player.id}
                player={player}
                badgeLabel={formatRotationBadge(rotationByPlayerId.get(player.id))}
                onPress={() => onOpenPlayerProfile(player.id)}
              />
            ))}
          </View>
        )}
      </SectionCard>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  meta: {
    color: '#E5E7EB',
    fontSize: 13,
    lineHeight: 20,
  },
  list: {
    gap: 12,
  },
  empty: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 13,
    lineHeight: 20,
  },
});
