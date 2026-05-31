import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { PlayerProfileViewModel } from '../engine/playerProfileEngine';

interface PlayerProfileHeaderProps {
  profile: PlayerProfileViewModel;
}

function formatPositions(profile: PlayerProfileViewModel): string {
  return profile.player.secondaryPosition
    ? `${profile.player.primaryPosition} / ${profile.player.secondaryPosition}`
    : profile.player.primaryPosition;
}

function formatArchetypes(profile: PlayerProfileViewModel): string {
  return profile.player.secondaryArchetype
    ? `${profile.player.primaryArchetype} / ${profile.player.secondaryArchetype}`
    : profile.player.primaryArchetype;
}

export default function PlayerProfileHeader({ profile }: PlayerProfileHeaderProps) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.copy}>
          <Text style={styles.name}>{profile.player.name}</Text>
          <Text style={styles.meta}>
            Age {profile.player.age} · {formatPositions(profile)}
          </Text>
          <Text style={styles.meta}>{formatArchetypes(profile)}</Text>
          <Text style={styles.meta}>
            {profile.teamContext.selectedTeamName} · {profile.teamContext.leagueLevel} league
          </Text>
          <Text style={styles.role}>{profile.roleLabel}</Text>
        </View>

        <View style={styles.overallBadge}>
          <Text style={styles.overallValue}>{profile.player.overallRating}</Text>
          <Text style={styles.overallLabel}>OVR</Text>
        </View>
      </View>

      <View style={styles.grid}>
        <View style={styles.metric}>
          <Text style={styles.metricLabel}>OFF</Text>
          <Text style={styles.metricValue}>{profile.player.offenseRating}</Text>
        </View>
        <View style={styles.metric}>
          <Text style={styles.metricLabel}>DEF</Text>
          <Text style={styles.metricValue}>{profile.player.defenseRating}</Text>
        </View>
        <View style={styles.metric}>
          <Text style={styles.metricLabel}>ATH</Text>
          <Text style={styles.metricValue}>{profile.player.athleticismRating}</Text>
        </View>
        <View style={styles.metric}>
          <Text style={styles.metricLabel}>POT</Text>
          <Text style={styles.metricValue}>{profile.player.potentialRating}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#101013',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    padding: 16,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  copy: {
    flex: 1,
    gap: 4,
  },
  name: {
    color: '#F5F5F7',
    fontSize: 20,
    fontWeight: '800',
  },
  meta: {
    color: 'rgba(255,255,255,0.66)',
    fontSize: 12,
    lineHeight: 17,
  },
  role: {
    color: '#E76A33',
    fontSize: 12,
    fontWeight: '700',
  },
  overallBadge: {
    minWidth: 68,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: 'rgba(231,106,51,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(231,106,51,0.28)',
  },
  overallValue: {
    color: '#E76A33',
    fontSize: 24,
    fontWeight: '900',
  },
  overallLabel: {
    color: '#E76A33',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  metric: {
    flexGrow: 1,
    minWidth: '22%',
    backgroundColor: '#16161A',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 10,
    gap: 2,
  },
  metricLabel: {
    color: 'rgba(255,255,255,0.48)',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  metricValue: {
    color: '#F5F5F7',
    fontSize: 16,
    fontWeight: '800',
  },
});
