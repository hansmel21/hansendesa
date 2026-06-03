import React, { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { C, FONT_MONO } from '../theme';

const R = { sm: 8, md: 12, lg: 18, xl: 24, pill: 999 };
const S: Record<number, number> = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 7: 32, 8: 40, 9: 48 };

interface CardProps {
  title?: string;
  subtitle?: string;
  children?: ReactNode;
}

export default function Card({ title, subtitle, children }: CardProps) {
  return (
    <View style={styles.card}>
      {title ? <Text style={styles.title}>{title}</Text> : null}
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: C.bg1,
    borderRadius: R.lg,
    borderWidth: 1,
    borderColor: C.line,
    padding: S[4],
    gap: 14,
  },
  title: {
    color: C.text0,
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: -0.3,
  },
  subtitle: {
    color: C.text1,
    fontSize: 13,
    lineHeight: 19,
  },
});
