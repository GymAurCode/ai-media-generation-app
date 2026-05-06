import React from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { Colors, Radius, Shadows } from '../theme';

interface GlassCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  intensity?: number;
  glow?: boolean;
  glowColor?: string;
  padding?: number;
}

export function GlassCard({
  children,
  style,
  intensity = 20,
  glow = false,
  glowColor = Colors.glowPurple,
  padding = 16,
}: GlassCardProps) {
  return (
    <View
      style={[
        styles.wrapper,
        glow && { shadowColor: glowColor, shadowOpacity: 0.5, shadowRadius: 20, shadowOffset: { width: 0, height: 0 }, elevation: 12 },
        style,
      ]}
    >
      <BlurView intensity={intensity} tint="dark" style={[styles.blur, { padding }]}>
        <View style={styles.overlay} />
        {children}
      </BlurView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: Radius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  blur: {
    borderRadius: Radius.xl,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.xl,
  },
});
