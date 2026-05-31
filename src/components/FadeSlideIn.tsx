import React, { useEffect, useRef } from 'react';
import { Animated, Easing, ViewStyle } from 'react-native';

interface FadeSlideInProps {
  children: React.ReactNode;
  delay?: number;
  style?: ViewStyle;
}

export default function FadeSlideIn({ children, delay = 0, style }: FadeSlideInProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(18)).current;

  useEffect(() => {
    const config = {
      duration: 320,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    };

    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, delay, ...config }),
      Animated.timing(translateY, { toValue: 0, delay, ...config }),
    ]).start();
  }, []);

  return (
    <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
}
