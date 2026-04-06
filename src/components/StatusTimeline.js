import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, SIZES } from '../lib/theme';

const STATUSES = [
  { key: 'en_attente', label: 'En attente', icon: '⏳' },
  { key: 'planifie', label: 'Planifié', icon: '📋' },
  { key: 'en_cours', label: 'En route', icon: '🚛' },
  { key: 'livre', label: 'Livré', icon: '✅' },
];

export default function StatusTimeline({ currentStatus }) {
  const currentIdx = STATUSES.findIndex((s) => s.key === currentStatus);

  return (
    <View style={styles.container}>
      {STATUSES.map((status, i) => {
        const isActive = i <= currentIdx;
        const isCurrent = i === currentIdx;
        return (
          <View key={status.key} style={styles.step}>
            <View style={styles.row}>
              <View
                style={[
                  styles.dot,
                  isActive && styles.dotActive,
                  isCurrent && styles.dotCurrent,
                ]}
              >
                <Text style={styles.dotIcon}>{status.icon}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.label,
                    isActive && styles.labelActive,
                    isCurrent && styles.labelCurrent,
                  ]}
                >
                  {status.label}
                </Text>
              </View>
            </View>
            {i < STATUSES.length - 1 && (
              <View
                style={[styles.line, isActive && i < currentIdx && styles.lineActive]}
              />
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingVertical: 8 },
  step: {},
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.bg,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotActive: {
    borderColor: COLORS.accent,
    backgroundColor: COLORS.accentLight,
  },
  dotCurrent: {
    borderColor: COLORS.accent,
    backgroundColor: COLORS.accent,
  },
  dotIcon: { fontSize: 14 },
  label: {
    fontSize: SIZES.sm,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  labelActive: { color: COLORS.textSecondary },
  labelCurrent: { color: COLORS.accent, fontWeight: '700' },
  line: {
    width: 2,
    height: 20,
    backgroundColor: COLORS.border,
    marginLeft: 17,
  },
  lineActive: { backgroundColor: COLORS.accent },
});
