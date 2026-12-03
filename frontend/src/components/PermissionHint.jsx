import React from 'react';
import { Linking, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useStyles } from '../styles/ThemeContext';

/** Explains a refused permission; offers the system settings when asking again is impossible. */
export default function PermissionHint({ refusal, text, testID, settingsTestID }) {
  const styles = useStyles(makeStyles);
  if (!refusal) return null;
  return (
    <View testID={testID} style={styles.box}>
      <Text style={styles.text}>{text}</Text>
      {refusal === 'blocked' && Platform.OS !== 'web' ? (
        <TouchableOpacity testID={settingsTestID} onPress={() => Linking.openSettings()}>
          <Text style={styles.link}>Otwórz ustawienia</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const makeStyles = (colors) =>
  StyleSheet.create({
    box: { gap: 8, paddingVertical: 10 },
    text: { fontSize: 13, lineHeight: 19, color: colors.error },
    link: { fontSize: 14, fontWeight: '700', color: colors.textLink },
  });
