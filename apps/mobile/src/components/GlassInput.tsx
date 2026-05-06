import React, { useCallback, useRef, useState } from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { Colors, Radius, Typography } from '../theme';

interface GlassInputProps extends TextInputProps {
  label: string;
  containerStyle?: ViewStyle;
  error?: string;
  rightIcon?: React.ReactNode;
  multiline?: boolean;
}

export function GlassInput({
  label,
  containerStyle,
  error,
  rightIcon,
  multiline,
  value,
  onFocus,
  onBlur,
  ...rest
}: GlassInputProps) {
  const [focused, setFocused] = useState(false);
  const labelAnim = useRef(new Animated.Value(value ? 1 : 0)).current;
  const borderAnim = useRef(new Animated.Value(0)).current;
  const inputRef = useRef<TextInput>(null);

  const handleFocus = useCallback(
    (e: any) => {
      setFocused(true);
      Animated.parallel([
        Animated.spring(labelAnim, { toValue: 1, useNativeDriver: false, speed: 20 }),
        Animated.timing(borderAnim, { toValue: 1, duration: 200, useNativeDriver: false }),
      ]).start();
      onFocus?.(e);
    },
    [labelAnim, borderAnim, onFocus]
  );

  const handleBlur = useCallback(
    (e: any) => {
      setFocused(false);
      if (!value) {
        Animated.spring(labelAnim, { toValue: 0, useNativeDriver: false, speed: 20 }).start();
      }
      Animated.timing(borderAnim, { toValue: 0, duration: 200, useNativeDriver: false }).start();
      onBlur?.(e);
    },
    [labelAnim, borderAnim, value, onBlur]
  );

  const labelTop = labelAnim.interpolate({ inputRange: [0, 1], outputRange: [multiline ? 18 : 16, 6] });
  const labelSize = labelAnim.interpolate({ inputRange: [0, 1], outputRange: [15, 11] });
  const labelColor = labelAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [Colors.textMuted, focused ? Colors.purpleLight : Colors.textSecondary],
  });
  const borderColor = borderAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [Colors.border, Colors.borderAccent],
  });

  return (
    <View style={containerStyle}>
      <TouchableWithoutFeedback onPress={() => inputRef.current?.focus()}>
        <Animated.View style={[styles.container, { borderColor }, error ? styles.errorBorder : null]}>
          <Animated.Text style={[styles.label, { top: labelTop, fontSize: labelSize, color: labelColor }]}>
            {label}
          </Animated.Text>
          <TextInput
            ref={inputRef}
            value={value}
            onFocus={handleFocus}
            onBlur={handleBlur}
            multiline={multiline}
            style={[
              styles.input,
              multiline && styles.multilineInput,
              { paddingTop: multiline ? 28 : 22 },
            ]}
            placeholderTextColor={Colors.textMuted}
            selectionColor={Colors.purpleLight}
            {...rest}
          />
          {rightIcon && <View style={styles.rightIcon}>{rightIcon}</View>}
        </Animated.View>
      </TouchableWithoutFeedback>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.bgInput,
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingBottom: 12,
    position: 'relative',
  },
  label: {
    position: 'absolute',
    left: 16,
    fontWeight: '500',
    zIndex: 1,
  },
  input: {
    ...Typography.body,
    color: Colors.textPrimary,
    paddingTop: 22,
    paddingBottom: 0,
    paddingHorizontal: 0,
    minHeight: 48,
  },
  multilineInput: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  rightIcon: {
    position: 'absolute',
    right: 14,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  errorBorder: {
    borderColor: Colors.error,
  },
  errorText: {
    ...Typography.caption,
    color: Colors.error,
    marginTop: 4,
    marginLeft: 4,
  },
});
