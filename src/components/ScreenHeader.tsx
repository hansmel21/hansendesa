import React, { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { C, FONT_MONO } from '../theme';


interface ScreenHeaderProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  rightContent?: ReactNode;
}

export default function ScreenHeader({
  eyebrow,
  title,
  subtitle,
  rightContent,
}: ScreenHeaderProps) {
  return (
    <View style={styles.wrap}>
      <View style={styles.copy}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {rightContent ? <View style={styles.right}>{rightContent}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    paddingTop: 4,
    paddingBottom: 4,
  },
  copy: {
    flex: 1,
    gap: 3,
  },
  eyebrow: {
    color: C.text2,
    fontSize: 11,
    fontWeight: '500',
    fontFamily: FONT_MONO,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  title: {
    color: C.text0,
    fontSize: 22,
    fontWeight: '600',
    letterSpacing: 0,
  },
  subtitle: {
    color: C.text1,
    fontSize: 13,
    lineHeight: 19,
  },
  right: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
});
