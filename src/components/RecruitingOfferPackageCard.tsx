import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

interface RecruitingOfferPackageCardProps {
  title: string;
  subtitle: string;
  options: string[];
  selected: string;
  onSelect: (value: string) => void;
}

export default function RecruitingOfferPackageCard({
  title,
  subtitle,
  options,
  selected,
  onSelect,
}: RecruitingOfferPackageCardProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
      <View style={styles.row}>
        {options.map((option) => (
          <Pressable
            key={option}
            accessibilityRole="button"
            onPress={() => onSelect(option)}
            style={[styles.chip, selected === option ? styles.chipActive : null]}
          >
            <Text style={[styles.chipText, selected === option ? styles.chipTextActive : null]}>{option}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: '#101722',
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 10,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  subtitle: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 12,
    lineHeight: 18,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#141B27',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  chipActive: {
    backgroundColor: 'rgba(245,166,35,0.14)',
    borderColor: 'rgba(245,166,35,0.28)',
  },
  chipText: {
    color: '#CBD5E1',
    fontSize: 11,
    fontWeight: '700',
  },
  chipTextActive: {
    color: '#F5A623',
  },
});
