import React, { ReactNode } from 'react';
import { Platform, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import BottomNav, { type BottomNavItem } from './BottomNav';
import ScreenWrapper from './ScreenWrapper';
import { C, FONT_MONO } from '../theme';

const R = { sm: 8, md: 12, lg: 18, xl: 24, pill: 999 };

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
  const inner = (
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
  );

  // On web, native-stack provides no transitions — wrap every screen in a JS entrance animation.
  // On native, the stack navigator handles transitions natively; no wrapper needed.
  if (Platform.OS === 'web') {
    return <ScreenWrapper>{inner}</ScreenWrapper>;
  }
  return inner;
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
    gap: 16,
  },
});