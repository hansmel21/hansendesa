import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';

export const C = {
  bg0: '#08080A',
  bg1: '#101013',
  bg2: '#16161A',
  bg3: '#1D1D22',
  line: 'rgba(255,255,255,0.07)',
  lineStrong: 'rgba(255,255,255,0.12)',
  text0: '#F5F5F7',
  text1: 'rgba(245,245,247,0.66)',
  text2: 'rgba(245,245,247,0.40)',
  text3: 'rgba(245,245,247,0.26)',
  accent: '#E76A33',
  accentSoft: 'rgba(231,106,51,0.14)',
  success: '#5BB389',
  successSoft: 'rgba(91,179,137,0.14)',
  warn: '#E8B14F',
  warnSoft: 'rgba(232,177,79,0.14)',
  danger: '#E26060',
  dangerSoft: 'rgba(226,96,96,0.14)',
};

const FONT_MONO = 'monospace';

interface ReferenceTopBarProps {
  title: string;
  eyebrow?: string;
  onBack?: () => void;
}

export function ReferenceTopBar({ title, eyebrow, onBack }: ReferenceTopBarProps) {
  return (
    <View style={styles.topBar}>
      {onBack ? (
        <Pressable onPress={onBack} style={({ pressed }) => [styles.backBtn, pressed ? styles.pressed : null]}>
          <View style={styles.backArrow} />
        </Pressable>
      ) : null}
      <View style={styles.topBarCopy}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.topBarTitle}>{title}</Text>
      </View>
    </View>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

interface ReferenceCardProps {
  children: React.ReactNode;
  onPress?: () => void;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function ReferenceCard({ children, onPress, padded = true, style }: ReferenceCardProps) {
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.card,
          padded ? styles.cardPadded : null,
          style,
          pressed ? styles.pressed : null,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={[styles.card, padded ? styles.cardPadded : null, style]}>{children}</View>;
}

export function MetricTile({
  value,
  sub,
  label,
  accent = false,
}: {
  value: string | number;
  sub?: string;
  label: string;
  accent?: boolean;
}) {
  return (
    <View style={styles.metricTile}>
      <View style={styles.metricValueRow}>
        <Text style={[styles.metricValue, accent ? styles.metricValueAccent : null]}>{value}</Text>
        {sub ? <Text style={styles.metricSub}>{sub}</Text> : null}
      </View>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

export function Pill({
  label,
  tone = 'muted',
}: {
  label: string;
  tone?: 'muted' | 'accent' | 'success' | 'warn' | 'danger';
}) {
  const toneStyle =
    tone === 'accent'
      ? styles.pillAccent
      : tone === 'success'
        ? styles.pillSuccess
        : tone === 'warn'
          ? styles.pillWarn
          : tone === 'danger'
            ? styles.pillDanger
            : styles.pillMuted;
  return (
    <View style={[styles.pill, toneStyle]}>
      <Text style={[styles.pillText, tone === 'muted' ? styles.pillTextMuted : null]}>{label}</Text>
    </View>
  );
}

export function Bar({
  value,
  color,
}: {
  value: number;
  color?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <View style={styles.barTrack}>
      <View style={[styles.barFill, { width: `${clamped}%`, backgroundColor: color || C.accent }]} />
    </View>
  );
}

interface NavRowProps {
  title: string;
  sub: string;
  status?: string;
  statusTone?: 'muted' | 'accent' | 'success' | 'warn' | 'danger';
  onPress?: () => void;
  last?: boolean;
}

export function NavRow({
  title,
  sub,
  status,
  statusTone = 'muted',
  onPress,
  last = false,
}: NavRowProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.navRow,
        !last ? styles.navRowBorder : null,
        pressed ? styles.pressed : null,
      ]}
    >
      <View style={styles.navRowCopy}>
        <Text style={styles.navRowTitle}>{title}</Text>
        <Text style={styles.navRowSub}>{sub}</Text>
      </View>
      {status ? <Pill label={status} tone={statusTone} /> : null}
    </Pressable>
  );
}

export function MicroLabel({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string | number;
  accent?: boolean;
}) {
  return (
    <View style={styles.microLabel}>
      <Text style={styles.microLabelText}>{label}</Text>
      <Text style={[styles.microValue, accent ? styles.metricValueAccent : null]}>{value}</Text>
    </View>
  );
}

export function BigStat({
  value,
  label,
  accent = false,
}: {
  value: string | number;
  label: string;
  accent?: boolean;
}) {
  return (
    <View style={styles.bigStat}>
      <Text style={[styles.bigStatValue, accent ? styles.metricValueAccent : null]}>{value}</Text>
      <Text style={styles.bigStatLabel}>{label}</Text>
    </View>
  );
}

export function BulletLine({
  text,
  tone = 'success',
}: {
  text: string;
  tone?: 'success' | 'danger' | 'accent';
}) {
  const dotColor = tone === 'danger' ? C.danger : tone === 'accent' ? C.accent : C.success;
  return (
    <View style={styles.bulletRow}>
      <View style={[styles.bulletDot, { backgroundColor: dotColor }]} />
      <Text style={styles.bulletText}>{text}</Text>
    </View>
  );
}

interface ChoiceChipsProps {
  options: string[];
  value: string;
  onChange: (nextValue: string) => void;
}

export function ChoiceChips({ options, value, onChange }: ChoiceChipsProps) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipScroll}>
      {options.map((option) => {
        const active = option === value;
        return (
          <Pressable
            key={option}
            onPress={() => onChange(option)}
            style={({ pressed }) => [
              styles.choiceChip,
              active ? styles.choiceChipActive : null,
              pressed ? styles.pressed : null,
            ]}
          >
            <Text style={[styles.choiceChipText, active ? styles.choiceChipTextActive : null]}>{option}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function PrimaryButton({
  label,
  sub,
  onPress,
  disabled = false,
}: {
  label: string;
  sub?: string;
  onPress?: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.primaryButton,
        disabled ? styles.primaryButtonDisabled : null,
        pressed && !disabled ? styles.pressed : null,
      ]}
    >
      <View style={styles.primaryCopy}>
        <Text style={[styles.primaryLabel, disabled ? styles.primaryLabelDisabled : null]}>{label}</Text>
        {sub ? <Text style={[styles.primarySub, disabled ? styles.primaryLabelDisabled : null]}>{sub}</Text> : null}
      </View>
      <Text style={[styles.primaryArrow, disabled ? styles.primaryLabelDisabled : null]}>›</Text>
    </Pressable>
  );
}

export function GhostButton({
  label,
  onPress,
  disabled = false,
}: {
  label: string;
  onPress?: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.ghostButton,
        disabled ? styles.ghostButtonDisabled : null,
        pressed && !disabled ? styles.pressed : null,
      ]}
    >
      <Text style={[styles.ghostLabel, disabled ? styles.ghostLabelDisabled : null]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 4,
    paddingBottom: 6,
  },
  topBarCopy: {
    flex: 1,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.bg1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrow: {
    width: 0,
    height: 0,
    borderTopWidth: 5,
    borderBottomWidth: 5,
    borderRightWidth: 8,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    borderRightColor: C.text0,
  },
  eyebrow: {
    color: C.text2,
    fontSize: 10,
    fontFamily: FONT_MONO,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  topBarTitle: {
    color: C.text0,
    fontSize: 20,
    fontWeight: '600',
    letterSpacing: -0.3,
  },
  sectionTitle: {
    color: C.text2,
    fontSize: 11,
    fontFamily: FONT_MONO,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 10,
    marginTop: 6,
  },
  card: {
    backgroundColor: C.bg1,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.line,
  },
  cardPadded: {
    padding: 16,
  },
  pressed: {
    opacity: 0.88,
  },
  metricTile: {
    flex: 1,
    backgroundColor: C.bg1,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.line,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  metricValueRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  metricValue: {
    color: C.text0,
    fontSize: 22,
    fontWeight: '500',
    fontFamily: FONT_MONO,
    letterSpacing: -0.5,
  },
  metricValueAccent: {
    color: C.accent,
  },
  metricSub: {
    color: C.text2,
    fontSize: 11,
    fontFamily: FONT_MONO,
  },
  metricLabel: {
    color: C.text2,
    fontSize: 10,
    fontFamily: FONT_MONO,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 4,
  },
  pill: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  pillMuted: {
    backgroundColor: C.bg2,
    borderColor: C.line,
  },
  pillAccent: {
    backgroundColor: C.accentSoft,
    borderColor: 'rgba(231,106,51,0.28)',
  },
  pillSuccess: {
    backgroundColor: C.successSoft,
    borderColor: 'rgba(91,179,137,0.28)',
  },
  pillWarn: {
    backgroundColor: C.warnSoft,
    borderColor: 'rgba(232,177,79,0.28)',
  },
  pillDanger: {
    backgroundColor: C.dangerSoft,
    borderColor: 'rgba(226,96,96,0.28)',
  },
  pillText: {
    color: C.accent,
    fontSize: 10,
    fontWeight: '700',
    fontFamily: FONT_MONO,
  },
  pillTextMuted: {
    color: C.text1,
  },
  barTrack: {
    width: '100%',
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: C.bg3,
  },
  barFill: {
    height: '100%',
    borderRadius: 999,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  navRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  navRowCopy: {
    flex: 1,
    gap: 2,
  },
  navRowTitle: {
    color: C.text0,
    fontSize: 15,
    fontWeight: '600',
  },
  navRowSub: {
    color: C.text2,
    fontSize: 11,
    fontFamily: FONT_MONO,
  },
  microLabel: {
    flex: 1,
  },
  microLabelText: {
    color: C.text2,
    fontSize: 9,
    fontFamily: FONT_MONO,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  microValue: {
    color: C.text0,
    fontSize: 12,
    fontFamily: FONT_MONO,
    fontWeight: '500',
    marginTop: 4,
  },
  bigStat: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  bigStatValue: {
    color: C.text0,
    fontSize: 19,
    fontWeight: '600',
    fontFamily: FONT_MONO,
    letterSpacing: -0.3,
  },
  bigStatLabel: {
    color: C.text2,
    fontSize: 10,
    fontFamily: FONT_MONO,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingVertical: 4,
  },
  bulletDot: {
    width: 4,
    height: 4,
    borderRadius: 999,
    marginTop: 7,
  },
  bulletText: {
    flex: 1,
    color: C.text0,
    fontSize: 13,
    lineHeight: 18,
  },
  chipScroll: {
    gap: 6,
    paddingRight: 8,
  },
  choiceChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: 'transparent',
  },
  choiceChipActive: {
    backgroundColor: C.text0,
    borderColor: C.text0,
  },
  choiceChipText: {
    color: C.text1,
    fontSize: 12,
    fontWeight: '500',
  },
  choiceChipTextActive: {
    color: C.bg0,
  },
  primaryButton: {
    minHeight: 56,
    borderRadius: 16,
    backgroundColor: C.accent,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  primaryButtonDisabled: {
    backgroundColor: C.bg3,
  },
  primaryCopy: {
    flex: 1,
    gap: 2,
  },
  primaryLabel: {
    color: C.bg0,
    fontSize: 15,
    fontWeight: '700',
  },
  primarySub: {
    color: 'rgba(8,8,10,0.72)',
    fontSize: 11,
    fontFamily: FONT_MONO,
  },
  primaryArrow: {
    color: C.bg0,
    fontSize: 20,
    lineHeight: 20,
  },
  primaryLabelDisabled: {
    color: C.text3,
  },
  ghostButton: {
    minHeight: 42,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.lineStrong,
    backgroundColor: C.bg2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  ghostButtonDisabled: {
    borderColor: C.line,
    backgroundColor: C.bg1,
  },
  ghostLabel: {
    color: C.text0,
    fontSize: 12,
    fontWeight: '600',
  },
  ghostLabelDisabled: {
    color: C.text3,
  },
});
