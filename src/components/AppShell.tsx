import React, { ReactNode } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import BottomNav, { type BottomNavItem } from './BottomNav';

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
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#07090F',
  },
  shell: {
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 96,
    flexGrow: 1,
    gap: 12,
  },
  notice: {
    backgroundColor: 'rgba(245,166,35,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(245,166,35,0.24)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  noticeText: {
    color: '#F5A623',
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
});
