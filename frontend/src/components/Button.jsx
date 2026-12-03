import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { theme } from '../styles/theme';
import { useStyles, useTheme } from '../styles/ThemeContext';

export default function Button({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  testID,
}) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const isPrimary = variant === 'primary';

  return (
    <TouchableOpacity
      testID={testID}
      activeOpacity={0.85}
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        styles.button,
        isPrimary ? styles.primaryButton : styles.secondaryButton,
        disabled && styles.disabledButton,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.primaryText} />
      ) : (
        <Text
          style={[
            styles.text,
            isPrimary ? styles.primaryText : styles.secondaryText,
            disabled && !isPrimary && styles.disabledText,
          ]}
        >
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
}

const makeStyles = (colors) =>
  StyleSheet.create({
    button: {
      width: '100%',
      height: 54,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.md,
    },
    primaryButton: {
      backgroundColor: colors.primary,
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.28,
      shadowRadius: 12,
      elevation: 6,
    },
    secondaryButton: {
      backgroundColor: 'transparent',
      borderWidth: 1.5,
      borderColor: colors.inputBorder,
    },
    disabledButton: {
      opacity: 0.5,
      shadowOpacity: 0,
      elevation: 0,
    },
    text: {
      ...theme.typography.button,
    },
    primaryText: {
      color: colors.primaryText,
    },
    secondaryText: {
      color: colors.textPrimary,
    },
    disabledText: {
      color: colors.textMuted,
    },
  });
