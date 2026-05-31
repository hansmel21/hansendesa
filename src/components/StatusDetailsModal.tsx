import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import StatusPill from './StatusPill';

type StatusTone = 'accent' | 'success' | 'warning' | 'danger' | 'muted';

interface StatusDetailsModalProps {
  visible: boolean;
  title: string;
  statusLabel: string;
  tone?: StatusTone;
  summary: string;
  items?: string[];
  actionLabel?: string;
  onActionPress?: () => void;
  onClose: () => void;
}

const C = { bg0: '#08080A', bg1: '#101013', bg2: '#16161A', line: 'rgba(255,255,255,0.08)', text0: '#F5F5F7', text1: 'rgba(245,245,247,0.68)', text2: 'rgba(245,245,247,0.44)', accent: '#E76A33', success: '#5BB389', warn: '#E8B14F', danger: '#E26060' };

const toneAccent: Record<StatusTone, string> = {
  accent: C.accent,
  success: C.success,
  warning: C.warn,
  danger: C.danger,
  muted: C.text2,
};

export default function StatusDetailsModal({
  visible,
  title,
  statusLabel,
  tone = 'muted',
  summary,
  items = [],
  actionLabel,
  onActionPress,
  onClose,
}: StatusDetailsModalProps) {
  const accent = toneAccent[tone];
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.modal} onPress={(event) => event.stopPropagation()}>
          <View style={[styles.accentRail, { backgroundColor: accent }]} />
          <View style={styles.header}>
            <View style={styles.headerCopy}>
              <StatusPill label={statusLabel} tone={tone} />
              <Text style={styles.title}>{title}</Text>
            </View>
            <Pressable accessibilityRole="button" onPress={onClose} style={({ pressed }) => [styles.iconClose, pressed ? styles.pressed : null]}>
              <Text style={styles.iconCloseText}>×</Text>
            </Pressable>
          </View>

          <Text style={styles.summary}>{summary}</Text>

          {items.length ? (
            <View style={styles.itemList}>
              {items.map((item) => (
                <View key={item} style={styles.itemRow}>
                  <View style={[styles.itemDot, { backgroundColor: accent }]} />
                  <Text style={styles.itemText}>{item}</Text>
                </View>
              ))}
            </View>
          ) : null}

          <View style={styles.footer}>
            {actionLabel && onActionPress ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  onClose();
                  onActionPress();
                }}
                style={({ pressed }) => [styles.primaryAction, pressed ? styles.pressed : null]}
              >
                <Text style={styles.primaryActionText}>{actionLabel}</Text>
              </Pressable>
            ) : null}
            <Pressable accessibilityRole="button" onPress={onClose} style={({ pressed }) => [styles.secondaryAction, pressed ? styles.pressed : null]}>
              <Text style={styles.secondaryActionText}>Close</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.64)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modal: {
    width: '100%',
    maxWidth: 380,
    overflow: 'hidden',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.bg1,
    padding: 16,
    gap: 14,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  accentRail: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerCopy: {
    flex: 1,
    gap: 9,
  },
  title: {
    color: C.text0,
    fontSize: 20,
    fontWeight: '900',
  },
  iconClose: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: C.bg2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: C.line,
  },
  iconCloseText: {
    color: C.text1,
    fontSize: 22,
    fontWeight: '800',
    lineHeight: 24,
  },
  summary: {
    color: C.text1,
    fontSize: 14,
    lineHeight: 21,
  },
  itemList: {
    gap: 9,
    backgroundColor: C.bg2,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 14,
    padding: 12,
  },
  itemRow: {
    flexDirection: 'row',
    gap: 9,
    alignItems: 'flex-start',
  },
  itemDot: {
    width: 7,
    height: 7,
    borderRadius: 999,
    marginTop: 7,
  },
  itemText: {
    flex: 1,
    color: C.text0,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'flex-end',
  },
  primaryAction: {
    borderRadius: 12,
    backgroundColor: C.accent,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  primaryActionText: {
    color: C.bg0,
    fontSize: 14,
    fontWeight: '900',
  },
  secondaryAction: {
    borderRadius: 12,
    backgroundColor: C.bg2,
    borderWidth: 1,
    borderColor: C.line,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  secondaryActionText: {
    color: C.text0,
    fontSize: 14,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.98 }],
  },
});
