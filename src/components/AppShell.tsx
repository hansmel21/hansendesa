import React, { ReactNode } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import BottomNav, { type BottomNavItem } from './BottomNav';
import ScreenWrapper from './ScreenWrapper';

const C = { bg0: '#08080A', bg1: '#101013', bg2: '#16161A', bg3: '#1D1D22', line: 'rgba(255,255,255,0.07)', lineStrong: 'rgba(255,255,255,0.12)', text0: '#F5F5F7', text1: 'rgba(245,245,247,0.66)', text2: 'rgba(245,245,247,0.40)', text3: 'rgba(245,245,247,0.26)', accent: '#E76A33', accentSoft: 'rgba(231,106,51,0.14)', success: '#5BB389', successSoft: 'rgba(91,179,137,0.14)', warn: '#E8B14F', warnSoft: 'rgba(232,177,79,0.14)', danger: '#E26060', dangerSoft: 'rgba(226,96,96,0.14)' };
const R = { sm: 8, md: 12, lg: 18, xl: 24, pill: 999 };
const FONT_MONO = 'monospace';

interface AppShellProps {
  children: ReactNode;
  statusMessage?: string | null;
  bottomNavItems?: BottomNavItem[];
  currentBottomNavKey?: string;
  onBottomNavPress?: (key: string) => void;
}

export default function AppShell({
  children,
  statusMessage,
  bottomNavItems,
  currentBottomNavKey,
  onBottomNavPress,
}: AppShellProps) {
  return (
    <ScreenWrapper style={{ flex: 1 }}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.shell} showsVerticalScrollIndicator={false}>
          {children}
          {statusMessage ? (
            <View style={styles.notice}>
              <Text style={styles.noticeText}>{statusMessage}</Text>
            </View>
          ) : null}
        </ScrollView>

        {bottomNavItems?.length && currentBottomNavKey && onBottomNavPress ? (
          <BottomNav items={bottomNavItems} currentKey={currentBottomNavKey} onPress={onBottomNavPress} />
        ) : null}
      </SafeAreaView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: C.bg0,
  },
  shell: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 110,
    flexGrow: 1,
    gap: 12,
  },
  notice: {
    backgroundColor: C.accentSoft,
    borderWidth: 1,
    borderColor: 'rgba(231,106,51,0.28)',
    borderRadius: R.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  noticeText: {
    color: C.accent,
    fontSize: 13,
    fontWeight: '600',
    fontFamily: FONT_MONO,
    lineHeight: 18,
  },
});
