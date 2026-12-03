import React from 'react';
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Card from '../components/Card';
import { SparkIcon } from '../components/Icons';
import ScreenHeader from '../components/ScreenHeader';
import { INSIGHT_DAYS, MIN_INSIGHT_ENTRIES } from '../utils/insights';
import { filterByDays } from '../utils/stats';
import { pluralize } from '../utils/date';
import { useStyles, useTheme } from '../styles/ThemeContext';

const tones = (colors) => ({
  green: { dot: colors.green, chipBg: colors.greenBg, chipText: colors.greenText },
  orange: { dot: colors.orange, chipBg: colors.orangeBg, chipText: colors.orangeText },
  purple: { dot: colors.purple, chipBg: colors.purpleBg, chipText: colors.purpleText },
});

export default function InsightsScreen({
  checkins,
  insight,
  onGenerate,
  generating = false,
  now = new Date(),
}) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const total = filterByDays(checkins, INSIGHT_DAYS, now).length;
  const shownTotal = insight?.status === 'ready' ? insight.total : total;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ScreenHeader
          eyebrow={`na podstawie ${shownTotal} ${pluralize(shownTotal, ['wpisu', 'wpisów', 'wpisów'])}`}
          title="Insights"
        />

        <TouchableOpacity
          testID="generate-insights"
          activeOpacity={0.85}
          onPress={onGenerate}
          disabled={generating}
          style={[styles.generate, generating && styles.generateBusy]}
        >
          {generating ? (
            <View style={styles.busyRow}>
              <ActivityIndicator color={colors.onInk} />
              <Text style={styles.generateText}>Analizuję wpisy…</Text>
            </View>
          ) : (
            <Text style={styles.generateText}>Wyciągnij wnioski</Text>
          )}
        </TouchableOpacity>

        <Card testID="insight-card" style={styles.card}>
          {insight?.status === 'ready' ? (
            <>
              <View style={styles.tag}>
                <View style={styles.tagIcon}>
                  <SparkIcon size={16} color={colors.textLink} />
                </View>
                <Text style={styles.tagText}>Analiza · ostatnie {insight.days} dni</Text>
              </View>
              <Text style={styles.title}>{insight.title}</Text>
              {insight.bullets.map((bullet) => (
                <View key={bullet.text} style={styles.bullet}>
                  <View
                    style={[styles.bulletDot, { backgroundColor: tones(colors)[bullet.tone].dot }]}
                  />
                  <Text style={styles.bulletText}>{bullet.text}</Text>
                </View>
              ))}
              <View style={styles.chips}>
                {insight.chips.map((chip) => (
                  <View
                    key={chip.text}
                    style={[styles.chip, { backgroundColor: tones(colors)[chip.tone].chipBg }]}
                  >
                    <Text style={[styles.chipText, { color: tones(colors)[chip.tone].chipText }]}>
                      {chip.text}
                    </Text>
                  </View>
                ))}
              </View>
            </>
          ) : (
            <View testID="insights-empty" style={styles.empty}>
              <View style={styles.emptyIcon}>
                <SparkIcon size={22} color={colors.textLink} />
              </View>
              <Text style={styles.emptyTitle}>
                {insight?.status === 'insufficient' ? 'Za mało danych' : 'Brak wniosków'}
              </Text>
              <Text style={styles.emptyText}>
                {total < MIN_INSIGHT_ENTRIES
                  ? `Zapisz co najmniej ${MIN_INSIGHT_ENTRIES} check-iny z ostatnich ${INSIGHT_DAYS} dni (masz ${total}), aby wyciągnąć wnioski.`
                  : 'Kliknij „Wyciągnij wnioski”, aby przeanalizować swoje wpisy.'}
              </Text>
            </View>
          )}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (colors) =>
  StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.background },
    content: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 56 },
    generate: {
      height: 56,
      borderRadius: 18,
      backgroundColor: colors.ink,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 14,
    },
    generateText: { fontSize: 16, fontWeight: '700', color: colors.onInk },
    generateBusy: { opacity: 0.8 },
    busyRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    card: { paddingVertical: 18 },
    tag: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    tagIcon: {
      width: 30,
      height: 30,
      borderRadius: 9,
      backgroundColor: colors.lilac,
      alignItems: 'center',
      justifyContent: 'center',
    },
    tagText: { fontSize: 14, fontWeight: '700', color: colors.textLink },
    // Bielik's summary: one or two sentences, so a readable lead paragraph rather than a headline.
    title: {
      fontSize: 17,
      lineHeight: 25,
      fontWeight: '600',
      color: colors.textPrimary,
      marginTop: 16,
      marginBottom: 14,
    },
    bullet: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
    bulletDot: { width: 9, height: 9, borderRadius: 5, marginTop: 8, marginRight: 12 },
    bulletText: { flex: 1, fontSize: 15, lineHeight: 23, color: colors.textStrong },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
    chip: { maxWidth: '100%', borderRadius: 11, paddingHorizontal: 12, paddingVertical: 8 },
    chipText: { fontSize: 13, fontWeight: '700' },
    empty: { alignItems: 'center', paddingVertical: 18 },
    emptyIcon: {
      width: 48,
      height: 48,
      borderRadius: 16,
      backgroundColor: colors.lilac,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 12,
    },
    emptyTitle: { fontSize: 17, fontWeight: '700', color: colors.textPrimary },
    emptyText: {
      fontSize: 14,
      lineHeight: 20,
      textAlign: 'center',
      color: colors.textSecondary,
      marginTop: 6,
    },
  });
