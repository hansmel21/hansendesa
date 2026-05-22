import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export interface BottomNavItem {
  key: string;
  label: string;
}

interface BottomNavProps {
  items: BottomNavItem[];
  currentKey: string;
  onPress: (key: string) => void;
}

export default function BottomNav({ items, currentKey, onPress }: BottomNavProps) {
  return (
    <View style={styles.wrap}>
      {items.map((item) => {
        const active = item.key === currentKey;
        return (
          <Pressable
            key={item.key}
            accessibilityRole="button"
            onPress={() => onPress(item.key)}
            style={({ pressed }) => [
              styles.item,
              active ? styles.itemActive : null,
              pressed ? styles.itemPressed : null,
            ]}
          >
            <Text style={[styles.label, active ? styles.labelActive : null]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 10,
    flexDirection: 'row',
    backgroundColor: 'rgba(10,14,22,0.96)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 6,
    gap: 4,
  },
  item: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 9,
    alignItems: 'center',
  },
  itemActive: {
    backgroundColor: 'rgba(245,166,35,0.14)',
  },
  itemPressed: {
    opacity: 0.86,
  },
  label: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 10,
    fontWeight: '800',
  },
  labelActive: {
    color: '#F5A623',
  },
});
