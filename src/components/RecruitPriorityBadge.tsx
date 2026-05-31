import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { RecruitBoardPriority } from '../models/Recruiting';

interface RecruitPriorityBadgeProps {
  priority: RecruitBoardPriority;
}

function getTone(priority: RecruitBoardPriority) {
  if (priority === 'High') {
    return { backgroundColor: 'rgba(239,68,68,0.14)', borderColor: 'rgba(239,68,68,0.28)', color: '#FCA5A5' };
  }
  if (priority === 'Medium') {
    return { backgroundColor: 'rgba(231,106,51,0.14)', borderColor: 'rgba(231,106,51,0.28)', color: '#E76A33' };
  }
  return { backgroundColor: 'rgba(59,130,246,0.14)', borderColor: 'rgba(59,130,246,0.28)', color: '#E76A33' };
}

export default function RecruitPriorityBadge({ priority }: RecruitPriorityBadgeProps) {
  const tone = getTone(priority);
  return (
    <View style={[styles.badge, { backgroundColor: tone.backgroundColor, borderColor: tone.borderColor }]}>
      <Text style={[styles.text, { color: tone.color }]}>{priority} Priority</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  text: {
    fontSize: 11,
    fontWeight: '800',
  },
});
