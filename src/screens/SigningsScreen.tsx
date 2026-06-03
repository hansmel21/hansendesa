import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import AppShell from '../components/AppShell';
import {
  C,
  MetricTile,
  Pill,
  ReferenceCard,
  ReferenceTopBar,
  SectionTitle,
} from '../components/RecruitingReference';
import { getCommitmentEvents, getCommittedOffers } from '../engine/commitmentEngine';
import { getRosterCount, getRosterSpotsRemaining, ROSTER_LIMIT } from '../engine/signingEngine';
import type { CareerSave } from '../models/CareerSave';

interface SigningsScreenProps {
  careerSave: CareerSave;
  onBack: () => void;
  onOpenDashboard: () => void;
  onOpenTeam: () => void;
  onOpenWeek: () => void;
  onOpenLeague: () => void;
  onSignPlayer: (offerId: string) => void;
  statusMessage?: string | null;
}

const bottomNavItems = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'team', label: 'Team' },
  { key: 'week', label: 'Week' },
  { key: 'recruiting', label: 'Scouting' },
  { key: 'league', label: 'League' },
];

export default function SigningsScreen({
  careerSave,
  onBack,
  onOpenDashboard,
  onOpenTeam,
  onOpenWeek,
  onOpenLeague,
  onSignPlayer,
  statusMessage,
}: SigningsScreenProps) {
  const committedOffers = getCommittedOffers(careerSave);
  const recentEvents = getCommitmentEvents(careerSave)
    .filter((e) => e.season === careerSave.state.season)
    .slice(0, 10);
  const rosterCount = getRosterCount(careerSave);
  const spotsRemaining = getRosterSpotsRemaining(careerSave);
  const recruitPool = careerSave.state.recruitingState?.recruitPool || [];

  return (
    <AppShell
      statusMessage={statusMessage}
      bottomNavItems={bottomNavItems}
      currentBottomNavKey="recruiting"
      onBottomNavPress={(key) => {
        if (key === 'dashboard') onOpenDashboard();
        if (key === 'team') onOpenTeam();
        if (key === 'week') onOpenWeek();
        if (key === 'recruiting') onBack();
        if (key === 'league') onOpenLeague();
      }}
    >
      <ReferenceTopBar title="Fichajes" eyebrow="Signing Period" onBack={onBack} />

      <View style={styles.metricRow}>
        <MetricTile value={committedOffers.length} label="Commitments" />
        <MetricTile value={`${rosterCount}/${ROSTER_LIMIT}`} label="Roster" />
        <MetricTile value={spotsRemaining} label="Spots left" accent={spotsRemaining > 0} />
      </View>

      {/* Committed players pending signing */}
      <SectionTitle>Committed — Pending Signing</SectionTitle>

      {committedOffers.length === 0 ? (
        <ReferenceCard>
          <Text style={styles.emptyTitle}>No pending commitments</Text>
          <Text style={styles.emptyText}>
            Players commit automatically as your offers build enough momentum week by week. Keep following up on active offers and check back after advancing weeks.
          </Text>
        </ReferenceCard>
      ) : (
        committedOffers.map((offer) => {
          const recruit = recruitPool.find((r) => r.recruitId === offer.recruitId);
          const name = recruit ? `${recruit.firstName} ${recruit.lastName}` : offer.recruitId;
          const positionLabel = recruit ? `${recruit.primaryPosition} · ${recruit.primaryArchetype}` : '';
          const ovr = recruit?.trueProfile.overallRating ?? '?';
          const pot = recruit?.trueProfile.potentialRating ?? '?';
          const canSign = spotsRemaining > 0;

          return (
            <ReferenceCard key={offer.offerId}>
              <View style={styles.playerRow}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {name.split(' ').map((p) => p[0]).slice(0, 2).join('')}
                  </Text>
                </View>
                <View style={styles.playerInfo}>
                  <Text style={styles.playerName}>{name}</Text>
                  <Text style={styles.playerMeta}>{positionLabel}</Text>
                </View>
                <Pill label="Committed" tone="accent" />
              </View>

              <View style={styles.statsRow}>
                <View style={styles.stat}>
                  <Text style={styles.statVal}>{ovr}</Text>
                  <Text style={styles.statLbl}>OVR</Text>
                </View>
                <View style={styles.stat}>
                  <Text style={styles.statVal}>{pot}</Text>
                  <Text style={styles.statLbl}>POT</Text>
                </View>
                <View style={styles.stat}>
                  <Text style={styles.statVal}>{recruit?.age ?? '?'}</Text>
                  <Text style={styles.statLbl}>AGE</Text>
                </View>
              </View>

              {!canSign ? (
                <View style={styles.rosterFullBanner}>
                  <Text style={styles.rosterFullText}>
                    Roster full ({ROSTER_LIMIT}/{ROSTER_LIMIT}). Release a player before signing.
                  </Text>
                </View>
              ) : null}

              <Pressable
                onPress={() => canSign && onSignPlayer(offer.offerId)}
                style={({ pressed }) => [
                  styles.signBtn,
                  !canSign ? styles.signBtnDisabled : null,
                  pressed && canSign ? styles.pressed : null,
                ]}
                disabled={!canSign}
                accessibilityRole="button"
              >
                <Text style={styles.signBtnText}>Sign Player</Text>
              </Pressable>
            </ReferenceCard>
          );
        })
      )}

      {/* Recent commitment history */}
      {recentEvents.length > 0 ? (
        <>
          <SectionTitle>Season activity</SectionTitle>
          {recentEvents.map((event) => (
            <ReferenceCard key={event.id}>
              <View style={styles.eventRow}>
                <View style={styles.eventInfo}>
                  <Text style={styles.eventName}>{event.recruitName}</Text>
                  <Text style={styles.eventMeta}>Week {event.week} · Season {event.season}</Text>
                </View>
                <Pill
                  label={event.outcome === 'committed' ? 'Committed' : 'Rejected'}
                  tone={event.outcome === 'committed' ? 'accent' : 'muted'}
                />
              </View>
              <Text style={styles.eventReason}>{event.reason}</Text>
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
  playerRow: {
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
  playerInfo: {
    flex: 1,
    gap: 3,
  },
  playerName: {
    color: C.text0,
    fontSize: 14,
    fontWeight: '600',
  },
  playerMeta: {
    color: C.text2,
    fontSize: 11,
    fontFamily: 'monospace',
  },
  statsRow: {
    flexDirection: 'row',
    marginTop: 14,
    gap: 0,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  statVal: {
    color: C.text0,
    fontSize: 18,
    fontWeight: '700',
    fontFamily: 'monospace',
  },
  statLbl: {
    color: C.text2,
    fontSize: 9,
    textTransform: 'uppercase',
    fontFamily: 'monospace',
  },
  rosterFullBanner: {
    marginTop: 12,
    padding: 10,
    borderRadius: 8,
    backgroundColor: C.bg2,
    borderLeftWidth: 3,
    borderLeftColor: C.text2,
  },
  rosterFullText: {
    color: C.text1,
    fontSize: 11,
    lineHeight: 16,
  },
  signBtn: {
    marginTop: 14,
    alignItems: 'center',
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: C.accent,
  },
  signBtnDisabled: {
    opacity: 0.4,
  },
  signBtnText: {
    color: C.bg0,
    fontSize: 13,
    fontWeight: '700',
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  eventInfo: {
    flex: 1,
    gap: 3,
  },
  eventName: {
    color: C.text0,
    fontSize: 13,
    fontWeight: '600',
  },
  eventMeta: {
    color: C.text2,
    fontSize: 11,
    fontFamily: 'monospace',
  },
  eventReason: {
    marginTop: 8,
    color: C.text1,
    fontSize: 11,
    lineHeight: 16,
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
