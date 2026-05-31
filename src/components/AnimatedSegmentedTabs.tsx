import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View, type LayoutChangeEvent, type ViewStyle } from 'react-native';

const C = { bg0: '#08080A', bg1: '#101013', line: 'rgba(255,255,255,0.08)', text1: 'rgba(245,245,247,0.66)', accent: '#E76A33' };

export interface AnimatedSegmentedTab<T extends string> {
  key: T;
  label: string;
}

interface AnimatedSegmentedTabsProps<T extends string> {
  tabs: ReadonlyArray<AnimatedSegmentedTab<T>>;
  activeKey: T;
  onChange: (key: T) => void;
  style?: ViewStyle;
}

const OUTER_PADDING = 4;

export default function AnimatedSegmentedTabs<T extends string>({
  tabs,
  activeKey,
  onChange,
  style,
}: AnimatedSegmentedTabsProps<T>) {
  const [width, setWidth] = useState(0);
  const progress = useRef(new Animated.Value(0)).current;
  const activeIndex = Math.max(0, tabs.findIndex((tab) => tab.key === activeKey));
  const segmentWidth = useMemo(() => {
    if (!tabs.length || !width) return 0;
    return Math.max(0, (width - OUTER_PADDING * 2) / tabs.length);
  }, [tabs.length, width]);

  useEffect(() => {
    Animated.timing(progress, {
      toValue: activeIndex,
      duration: 220,
      useNativeDriver: true,
    }).start();
  }, [activeIndex, progress]);

  function handleLayout(event: LayoutChangeEvent) {
    setWidth(event.nativeEvent.layout.width);
  }

  return (
    <View style={[styles.wrap, style]} onLayout={handleLayout}>
      {segmentWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.indicator,
            {
              width: segmentWidth,
              transform: [{ translateX: progress.interpolate({
                inputRange: tabs.map((_, index) => index),
                outputRange: tabs.map((_, index) => index * segmentWidth),
              }) }],
            },
          ]}
        />
      ) : null}
      {tabs.map((tab) => {
        const active = tab.key === activeKey;
        return (
          <Pressable
            key={tab.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(tab.key)}
            style={({ pressed }) => [styles.tab, pressed ? styles.pressed : null]}
          >
            <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.label, active ? styles.labelActive : styles.labelInactive]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.bg1,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 16,
    padding: OUTER_PADDING,
    overflow: 'hidden',
  },
  indicator: {
    position: 'absolute',
    top: OUTER_PADDING,
    bottom: OUTER_PADDING,
    left: OUTER_PADDING,
    borderRadius: 12,
    backgroundColor: C.accent,
  },
  tab: {
    flex: 1,
    minHeight: 38,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    zIndex: 1,
  },
  pressed: {
    opacity: 0.82,
  },
  label: {
    fontSize: 12,
    fontWeight: '900',
  },
  labelActive: {
    color: C.bg0,
  },
  labelInactive: {
    color: C.text1,
  },
});
