import React, { useEffect, useRef } from 'react';
import { Animated, Easing, ViewStyle } from 'react-native';

interface ScreenWrapperProps {
  children: React.ReactNode;
  style?: ViewStyle;
}

export default function ScreenWrapper({ children, style }: ScreenWrapperProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateX = useRef(new Animated.Value(24)).current;

  useEffect(() => {
    const config = {
      duration: 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    };

    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, ...config }),
      Animated.timing(translateX, { toValue: 0, ...config }),
    ]).start();
  }, []);

  return (
    <Animated.View style={[{ flex: 1 }, style, { opacity, transform: [{ translateX }] }]}>
      {children}
    </Animated.View>
  );
}
