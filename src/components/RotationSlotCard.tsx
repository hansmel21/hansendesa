import React, { useCallback, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';

import type { Player } from '../models/Player';
import type { RotationSlot } from '../models/Rotation';

interface RotationSlotCardProps {
  title: string;
  player: Player;
  slot: RotationSlot;
  isSelected?: boolean;
  isSwapCandidate?: boolean;
  isRecentlySwapped?: boolean;
  onPress?: () => void;
  onSetMinutes?: (minutes: number) => void;
  maxMinutes?: number;
}

const MAX_MINUTES = 40;

export default function RotationSlotCard({
  title,
  player,
  slot,
  isSelected = false,
  isSwapCandidate = false,
  isRecentlySwapped = false,
  onPress,
  onSetMinutes,
  maxMinutes = MAX_MINUTES,
}: RotationSlotCardProps) {
  const [trackWidth, setTrackWidth] = useState(1);
  const trackStartXRef = useRef(0);
  const trackWidthRef = useRef(1);

  const handleTrackLayout = useCallback((event: LayoutChangeEvent) => {
    const nextWidth = Math.max(1, event.nativeEvent.layout.width);
    setTrackWidth(nextWidth);
    trackWidthRef.current = nextWidth;
  }, []);

  const updateMinutesFromPageX = useCallback((pageX: number) => {
    if (!onSetMinutes) return;
    const cappedMax = Math.max(0, Math.min(MAX_MINUTES, maxMinutes));
    const width = Math.max(1, trackWidthRef.current);
    const x = Math.max(0, Math.min(width, pageX - trackStartXRef.current));
    const requestedMinutes = Math.round((x / width) * MAX_MINUTES);
    const nextMinutes = Math.min(requestedMinutes, cappedMax);
    onSetMinutes(nextMinutes);
  }, [maxMinutes, onSetMinutes]);

  const handleTrackGrant = useCallback((event: GestureResponderEvent) => {
    trackStartXRef.current = event.nativeEvent.pageX - event.nativeEvent.locationX;
    updateMinutesFromPageX(event.nativeEvent.pageX);
  }, [updateMinutesFromPageX]);

  const panResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => Boolean(onSetMinutes),
    onMoveShouldSetPanResponder: () => Boolean(onSetMinutes),
    onPanResponderGrant: handleTrackGrant,
    onPanResponderMove: (event) => updateMinutesFromPageX(event.nativeEvent.pageX),
    onPanResponderTerminationRequest: () => false,
  }), [handleTrackGrant, onSetMinutes, updateMinutesFromPageX]);

  const fillPct = Math.max(0, Math.min(100, (slot.minutes / MAX_MINUTES) * 100));

  return (
    <View style={[styles.row, isSwapCandidate ? styles.rowSwapCandidate : null, isSelected ? styles.rowSelected : null, isRecentlySwapped ? styles.rowSwapped : null]}>
      {isSelected ? <View style={styles.selectionRail} /> : null}
      <Pressable
        accessibilityRole={onPress ? 'button' : undefined}
        onPress={onPress}
        style={({ pressed }) => [styles.main, pressed && onPress ? styles.pressed : null]}
      >
        <Text style={styles.slotLabel}>{title.replace(' Starter', '').replace('Bench ', 'B').replace('Reserve ', 'R')}</Text>
        <View style={styles.playerCopy}>
          <View style={styles.headerRow}>
            <Text style={styles.name}>{player.name}</Text>
            <View style={styles.headerBadges}>
              {isSelected ? <Text style={styles.selectedBadge}>Selected</Text> : null}
              {isRecentlySwapped ? <Text style={styles.swappedBadge}>Swapped</Text> : null}
              <Text style={styles.mins}>{slot.minutes} MIN</Text>
            </View>
          </View>
          <Text style={styles.meta}>{player.overallRating} OVR · {player.primaryPosition} · {slot.isStarter ? 'Starter' : 'Bench'}</Text>
        </View>
      </Pressable>

      <View style={styles.minuteControl}>
        <View
          style={styles.sliderTrack}
          onLayout={handleTrackLayout}
          {...panResponder.panHandlers}
        >
          <View style={[styles.sliderFill, { width: `${fillPct}%` }]} />
          <View style={[styles.sliderThumb, { left: `${fillPct}%` }]} />
        </View>
        <View style={styles.sliderLabels}>
          <Text style={styles.sliderLabel}>0</Text>
          <Text style={styles.sliderHint}>drag to set minutes</Text>
          <Text style={styles.sliderLabel}>{MAX_MINUTES}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    position: 'relative',
    gap: 10,
    backgroundColor: '#101013',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  rowSelected: {
    borderColor: '#E76A33',
    backgroundColor: 'rgba(231,106,51,0.12)',
    shadowColor: '#E76A33',
    shadowOpacity: 0.24,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  rowSwapCandidate: {
    borderColor: 'rgba(231,106,51,0.24)',
    backgroundColor: 'rgba(231,106,51,0.045)',
  },
  rowSwapped: {
    borderColor: '#5BB389',
    backgroundColor: 'rgba(91,179,137,0.10)',
  },
  selectionRail: {
    position: 'absolute',
    left: 0,
    top: 12,
    bottom: 12,
    width: 3,
    borderTopRightRadius: 999,
    borderBottomRightRadius: 999,
    backgroundColor: '#E76A33',
  },
  main: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pressed: {
    opacity: 0.9,
  },
  slotLabel: {
    width: 34,
    color: '#E76A33',
    fontSize: 13,
    fontWeight: '900',
  },
  playerCopy: {
    flex: 1,
    gap: 3,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  headerBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  name: {
    flex: 1,
    color: '#F5F5F7',
    fontSize: 14,
    fontWeight: '800',
  },
  mins: {
    color: '#F5F5F7',
    fontSize: 12,
    fontWeight: '800',
    fontFamily: 'monospace',
  },
  selectedBadge: {
    color: '#E76A33',
    fontSize: 10,
    fontWeight: '900',
    fontFamily: 'monospace',
    textTransform: 'uppercase',
  },
  swappedBadge: {
    color: '#5BB389',
    fontSize: 10,
    fontWeight: '900',
    fontFamily: 'monospace',
    textTransform: 'uppercase',
  },
  meta: {
    color: 'rgba(255,255,255,0.56)',
    fontSize: 11,
    fontWeight: '700',
  },
  minuteControl: {
    gap: 7,
  },
  sliderTrack: {
    height: 28,
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: '#1D1D22',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  sliderFill: {
    position: 'absolute',
    left: 0,
    height: 8,
    borderRadius: 999,
    backgroundColor: '#E76A33',
  },
  sliderThumb: {
    position: 'absolute',
    width: 20,
    height: 20,
    marginLeft: -10,
    borderRadius: 10,
    backgroundColor: '#F5F5F7',
    borderWidth: 3,
    borderColor: '#E76A33',
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sliderLabel: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 11,
    fontWeight: '800',
    fontFamily: 'monospace',
  },
  sliderHint: {
    color: 'rgba(255,255,255,0.42)',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
});
