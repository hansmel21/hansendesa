import React, { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

const C = { bg0: '#08080A', bg1: '#101013', bg2: '#16161A', bg3: '#1D1D22', line: 'rgba(255,255,255,0.07)', lineStrong: 'rgba(255,255,255,0.12)', text0: '#F5F5F7', text1: 'rgba(245,245,247,0.66)', text2: 'rgba(245,245,247,0.40)', text3: 'rgba(245,245,247,0.26)', accent: '#E76A33', accentSoft: 'rgba(231,106,51,0.14)', success: '#5BB389', successSoft: 'rgba(91,179,137,0.14)', warn: '#E8B14F', warnSoft: 'rgba(232,177,79,0.14)', danger: '#E26060', dangerSoft: 'rgba(226,96,96,0.14)' };
const FONT_MONO = 'monospace';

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
