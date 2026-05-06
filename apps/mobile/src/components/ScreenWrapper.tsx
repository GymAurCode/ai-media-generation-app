import React from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../theme';

interface ScreenWrapperProps {
  children: React.ReactNode;
  style?: ViewStyle;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
  gradient?: boolean;
}

export function ScreenWrapper({
  children,
  style,
  edges = ['top', 'left', 'right'],
  gradient = false,
}: ScreenWrapperProps) {
  return (
    <View style={styles.root}>
      {gradient ? (
        <LinearGradient
          colors={['#0F1628', '#0B0F1A', '#0B0F1A']}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: Colors.bg }]} />
      )}
      <SafeAreaView style={[styles.safe, style as any]} edges={edges}>
        {children}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  safe: {
    flex: 1,
  },
});
