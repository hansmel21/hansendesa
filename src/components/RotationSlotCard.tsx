import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Player } from '../models/Player';
import type { RotationSlot } from '../models/Rotation';

interface RotationSlotCardProps {
  title: string;
  player: Player;
  slot: RotationSlot;
  isSelected?: boolean;
  onPress?: () => void;
  onDecreaseMinutes?: () => void;
  onIncreaseMinutes?: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}

export default function RotationSlotCard({
  title,
  player,
  slot,
  isSelected = false,
  onPress,
  onDecreaseMinutes,
  onIncreaseMinutes,
  onMoveUp,
  onMoveDown,
}: RotationSlotCardProps) {
  return (
    <View style={[styles.row, isSelected ? styles.rowSelected : null]}>
      <Pressable
        accessibilityRole={onPress ? 'button' : undefined}
        onPress={onPress}
        style={({ pressed }) => [styles.main, pressed && onPress ? styles.pressed : null]}
      >
        <Text style={styles.slotLabel}>{title.replace(' Starter', '').replace('Bench ', 'B').replace('Reserve ', 'R')}</Text>
        <View style={styles.playerCopy}>
          <Text style={styles.name}>{player.name}</Text>
          <Text style={styles.meta}>{player.overallRating} OVR · {slot.minutes} MIN</Text>
        </View>
      </Pressable>

      <View style={styles.actions}>
        <Pressable accessibilityRole="button" onPress={onDecreaseMinutes} style={styles.action}>
          <Text style={styles.actionText}>-5</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={onIncreaseMinutes} style={styles.action}>
          <Text style={styles.actionText}>+5</Text>
        </Pressable>
        {onMoveUp ? (
          <Pressable accessibilityRole="button" onPress={onMoveUp} style={styles.action}>
            <Text style={styles.actionText}>Up</Text>
          </Pressable>
        ) : null}
        {onMoveDown ? (
          <Pressable accessibilityRole="button" onPress={onMoveDown} style={styles.action}>
            <Text style={styles.actionText}>Dn</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#0F1622',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  rowSelected: {
    borderColor: '#F5A623',
    backgroundColor: 'rgba(245,166,35,0.08)',
  },
  main: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pressed: {
    opacity: 0.9,
  },
  slotLabel: {
    width: 34,
    color: '#F5A623',
    fontSize: 12,
    fontWeight: '900',
  },
  playerCopy: {
    flex: 1,
    gap: 1,
  },
  name: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  meta: {
    color: 'rgba(255,255,255,0.56)',
    fontSize: 10,
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    gap: 4,
  },
  action: {
    minWidth: 34,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: '#141C2B',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  actionText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
});
