import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { categoryColors } from '../models/categories';
import { useTheme } from '../styles/ThemeContext';

export default function CategoryPill({ category }) {
  const { scheme } = useTheme();
  const chip = categoryColors(category, scheme);
  return (
    <View style={[styles.pill, { backgroundColor: chip.background }]}>
      <View style={[styles.dot, { backgroundColor: category.color }]} />
      <Text numberOfLines={3} style={[styles.text, { color: chip.text }]}>
        {category.name}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    maxWidth: '100%',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 7 },
  text: { flexShrink: 1, fontSize: 14, fontWeight: '600' },
});
