import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useStyles } from '../styles/ThemeContext';

export default function Card({ children, style, testID }) {
  const styles = useStyles(makeStyles);
  return (
    <View testID={testID} style={[styles.card, style]}>
      {children}
    </View>
  );
}

const makeStyles = (colors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderRadius: 22,
      padding: 20,
      marginBottom: 14,
    },
  });
