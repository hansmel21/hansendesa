import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';

import appHtml from '../ligaEndesaHtml';

interface LegacyPrototypeScreenProps {
  onBack: () => void;
}

function LoadingView() {
  return (
    <View style={styles.loading}>
      <ActivityIndicator size="large" color="#F5A623" />
      <Text style={styles.loadingText}>Loading Liga Endesa Manager...</Text>
    </View>
  );
}

export default function LegacyPrototypeScreen({ onBack }: LegacyPrototypeScreenProps) {
  return (
    <View style={styles.container}>
      <WebView
        originWhitelist={['*']}
        source={{ html: appHtml, baseUrl: 'https://liga-endesa.local/' }}
        style={styles.webview}
        javaScriptEnabled
        domStorageEnabled
        bounces={false}
        setSupportMultipleWindows={false}
        startInLoadingState
        renderLoading={() => <LoadingView />}
      />

      <Pressable accessibilityRole="button" onPress={onBack} style={({ pressed }) => [styles.backButton, pressed && styles.backPressed]}>
        <Text style={styles.backLabel}>Back To Menu</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#07090F',
  },
  webview: {
    flex: 1,
    backgroundColor: '#07090F',
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#07090F',
    gap: 12,
  },
  loadingText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  backButton: {
    position: 'absolute',
    top: 54,
    left: 14,
    backgroundColor: 'rgba(7,9,15,0.84)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  backPressed: {
    opacity: 0.85,
  },
  backLabel: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});
