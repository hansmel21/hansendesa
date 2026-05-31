import React, { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

interface ActionGridProps {
  children: ReactNode;
}

export default function ActionGrid({ children }: ActionGridProps) {
  return <View style={styles.grid}>{children}</View>;
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
