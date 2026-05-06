import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, Radius, Typography } from '../theme';

type Status = 'pending' | 'processing' | 'completed' | 'failed' | string;

const STATUS_CONFIG: Record<string, { color: string; bg: string; label: string }> = {
  pending: { color: Colors.warning, bg: 'rgba(245,158,11,0.15)', label: 'Pending' },
  processing: { color: Colors.processing, bg: 'rgba(96,165,250,0.15)', label: 'Processing' },
  completed: { color: Colors.success, bg: 'rgba(16,185,129,0.15)', label: 'Completed' },
  failed: { color: Colors.error, bg: 'rgba(239,68,68,0.15)', label: 'Failed' },
};

export function StatusBadge({ status }: { status: Status }) {
  const cfg = STATUS_CONFIG[status] ?? { color: Colors.textMuted, bg: Colors.bgCard, label: status };
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
      <View style={[styles.dot, { backgroundColor: cfg.color }]} />
      <Text style={[Typography.caption, { color: cfg.color }]}>{cfg.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
