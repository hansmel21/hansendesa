import React, { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { C, FONT_MONO } from '../theme';

const R = { sm: 8, md: 12, lg: 18, xl: 24, pill: 999 };
const S: Record<number, number> = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 7: 32, 8: 40, 9: 48 };

interface SectionCardProps {
  title?: string;
  subtitle?: string;
  rightContent?: ReactNode;
  children?: ReactNode;
}

export default function SectionCard({
  title,
  subtitle,
  rightContent,
  children,
}: SectionCardProps) {
  return (
    <View style={styles.card}>
      {(title || rightContent) ? (
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            {title ? <Text style={styles.title}>{title}</Text> : null}
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
          {rightContent ? <View style={styles.right}>{rightContent}</View> : null}
        </View>
      ) : null}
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
    padding: 18,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: 12,
    marginBottom: 2,
  },
  headerCopy: {
    flex: 1,
    gap: 2,
  },
  title: {
    color: C.text2,
    fontSize: 12,
    fontWeight: '500',
    fontFamily: FONT_MONO,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  subtitle: {
    color: C.text3,
    fontSize: 12,
    lineHeight: 17,
  },
  right: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
});
