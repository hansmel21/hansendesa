import React, { useRef } from 'react';
import { Animated, Pressable, PressableProps } from 'react-native';

interface AnimatedPressableProps extends PressableProps {
  scaleDown?: number;
}

export default function AnimatedPressable({
  scaleDown = 0.95,
  onPressIn,
  onPressOut,
  children,
  style,
  ...rest
}: AnimatedPressableProps) {
  const scale = useRef(new Animated.Value(1)).current;

  function handlePressIn(e: any) {
    Animated.spring(scale, {
      toValue: scaleDown,
      useNativeDriver: true,
      speed: 40,
      bounciness: 4,
    }).start();
    onPressIn?.(e);
  }

  function handlePressOut(e: any) {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 40,
      bounciness: 4,
    }).start();
    onPressOut?.(e);
  }

  return (
    <Pressable onPressIn={handlePressIn} onPressOut={handlePressOut} {...rest}>
      {(state) => (
        <Animated.View style={[{ transform: [{ scale }] }, typeof style === 'function' ? style(state) : style]}>
          {typeof children === 'function' ? children(state) : children}
        </Animated.View>
      )}
    </Pressable>
  );
}
