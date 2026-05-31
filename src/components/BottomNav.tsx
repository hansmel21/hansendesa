import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

const C = { bg0: '#08080A', bg1: '#101013', bg2: '#16161A', bg3: '#1D1D22', line: 'rgba(255,255,255,0.07)', text0: '#F5F5F7', text2: 'rgba(245,245,247,0.40)', accent: '#E76A33' };

export interface BottomNavItem {
  key: string;
  label: string;
}

interface BottomNavProps {
  items: BottomNavItem[];
  currentKey: string;
  onPress: (key: string) => void;
}

function NavIcon({ name, color }: { name: string; color: string }) {
  switch (name) {
    case 'dashboard':
      return (
        <View style={{ width: 22, height: 22, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 14, height: 10, borderWidth: 1.6, borderColor: color, borderTopWidth: 0, marginTop: 5, borderBottomLeftRadius: 2, borderBottomRightRadius: 2 }} />
          <View style={{ position: 'absolute', top: 3, width: 12, height: 12, borderTopWidth: 1.6, borderLeftWidth: 1.6, borderColor: color, transform: [{ rotate: '45deg' }] }} />
        </View>
      );
    case 'team':
      return (
        <View style={{ width: 22, height: 22, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ flexDirection: 'row', gap: 2, marginBottom: 1 }}>
            <View style={{ width: 6, height: 6, borderRadius: 999, borderWidth: 1.4, borderColor: color }} />
            <View style={{ width: 6, height: 6, borderRadius: 999, borderWidth: 1.4, borderColor: color }} />
          </View>
          <View style={{ width: 12, height: 5, borderWidth: 1.4, borderColor: color, borderTopWidth: 0, borderBottomLeftRadius: 3, borderBottomRightRadius: 3 }} />
          <View style={{ position: 'absolute', right: 1, top: 7, width: 5, height: 5, borderRadius: 999, borderWidth: 1.4, borderColor: color }} />
          <View style={{ position: 'absolute', right: 0, bottom: 4, width: 5, height: 4, borderWidth: 1.4, borderColor: color, borderTopWidth: 0, borderBottomLeftRadius: 2, borderBottomRightRadius: 2 }} />
        </View>
      );
    case 'week':
      return (
        <View style={{ width: 22, height: 22, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 16, height: 14, borderWidth: 1.6, borderColor: color, borderRadius: 4 }} />
          <View style={{ position: 'absolute', top: 8, width: 16, borderBottomWidth: 1.6, borderBottomColor: color }} />
          <View style={{ position: 'absolute', top: 4, left: 6, width: 1.6, height: 4, backgroundColor: color, borderRadius: 999 }} />
          <View style={{ position: 'absolute', top: 4, right: 6, width: 1.6, height: 4, backgroundColor: color, borderRadius: 999 }} />
        </View>
      );
    case 'recruiting':
      return (
        <View style={{ width: 22, height: 22, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 12, height: 12, borderRadius: 999, borderWidth: 1.6, borderColor: color }} />
          <View style={{ position: 'absolute', right: 2, bottom: 3, width: 6, height: 1.6, backgroundColor: color, borderRadius: 999, transform: [{ rotate: '45deg' }] }} />
        </View>
      );
    case 'league':
      return (
        <View style={{ width: 22, height: 22, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 12, height: 8, borderWidth: 1.6, borderColor: color, borderTopWidth: 0, borderBottomLeftRadius: 5, borderBottomRightRadius: 5 }} />
          <View style={{ width: 6, height: 1.6, backgroundColor: color, marginTop: 2, borderRadius: 999 }} />
          <View style={{ width: 12, height: 1.6, backgroundColor: color, marginTop: 1, borderRadius: 999 }} />
        </View>
      );
    default:
      return null;
  }
}

interface NavItemProps {
  item: BottomNavItem;
  active: boolean;
  onPress: () => void;
}

function NavItem({ item, active, onPress }: NavItemProps) {
  const dotScale = useRef(new Animated.Value(active ? 1 : 0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.spring(dotScale, {
      toValue: active ? 1 : 0,
      useNativeDriver: true,
      speed: 20,
      bounciness: 8,
    }).start();
  }, [active]);

  function handlePressIn() {
    Animated.spring(pressScale, {
      toValue: 0.88,
      useNativeDriver: true,
      speed: 40,
      bounciness: 4,
    }).start();
  }

  function handlePressOut() {
    Animated.spring(pressScale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 40,
      bounciness: 4,
    }).start();
  }

  const color = active ? C.text0 : C.text2;

  return (
    <Pressable
      key={item.key}
      accessibilityRole="button"
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.item}
    >
      <Animated.View style={[styles.dot, { transform: [{ scale: dotScale }] }]} />
      <Animated.View style={{ alignItems: 'center', gap: 3, transform: [{ scale: pressScale }] }}>
        <NavIcon name={item.key} color={color} />
        <Text style={[styles.label, active ? styles.labelActive : styles.labelInactive]}>
          {item.label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

export default function BottomNav({ items, currentKey, onPress }: BottomNavProps) {
  return (
    <View style={styles.outer}>
      <View style={styles.pill}>
        {items.map((item) => (
          <NavItem
            key={item.key}
            item={item}
            active={item.key === currentKey}
            onPress={() => onPress(item.key)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingBottom: 26,
    paddingTop: 8,
    paddingHorizontal: 12,
  },
  pill: {
    height: 64,
    backgroundColor: C.bg1,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: C.line,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  item: {
    flex: 1,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  dot: {
    position: 'absolute',
    top: 4,
    width: 4,
    height: 4,
    borderRadius: 999,
    backgroundColor: C.accent,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  labelActive: {
    color: C.text0,
  },
  labelInactive: {
    color: C.text2,
  },
});
