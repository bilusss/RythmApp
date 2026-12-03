import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useStyles, useTheme } from '../styles/ThemeContext';

const GAP = 3;

/** Ring chart. Segments are `{ value, color }`; with no data a neutral ring is drawn. */
export default function DonutChart({ segments, size = 124, strokeWidth = 17, children }) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  const visible = segments.filter((segment) => segment.value > 0);

  const arcs = visible.map((segment, index) => ({
    ...segment,
    length: (segment.value / total) * circumference,
    offset: visible
      .slice(0, index)
      .reduce((sum, item) => sum + (item.value / total) * circumference, 0),
  }));

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={styles.svg}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={total === 0 ? colors.ringEmpty : 'transparent'}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {arcs.map((arc) => {
          const gap = arcs.length > 1 ? Math.min(GAP, arc.length / 2) : 0;
          const dash = Math.max(arc.length - gap, 0.01);
          return (
            <Circle
              key={arc.key}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={arc.color}
              strokeWidth={strokeWidth}
              strokeDasharray={`${dash} ${circumference - dash}`}
              strokeDashoffset={-(arc.offset + gap / 2)}
              fill="none"
              rotation={-90}
              origin={`${size / 2}, ${size / 2}`}
            />
          );
        })}
      </Svg>
      {/* Children stay inside the hole of the ring. */}
      <View style={[styles.center, { paddingHorizontal: strokeWidth + 6 }]} pointerEvents="none">
        {children}
      </View>
    </View>
  );
}

export function DonutCenter({ value, caption }) {
  const styles = useStyles(makeStyles);
  return (
    <>
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={styles.value}>
        {value}
      </Text>
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.caption}>
        {caption}
      </Text>
    </>
  );
}

const makeStyles = (colors) =>
  StyleSheet.create({
    svg: { position: 'absolute' },
    center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
    value: { fontSize: 24, fontWeight: '800', color: colors.textPrimary },
    caption: { fontSize: 12, color: colors.textSecondary, marginTop: 1 },
  });
