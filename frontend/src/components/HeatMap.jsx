import React, { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { getCurrentCoords } from '../api/location';
import { useStyles, useTheme } from '../styles/ThemeContext';
import { LocationIcon } from './Icons';
import { buildMapHtml } from './map/buildMapHtml';
import MapView from './map/MapView';

/** Map of the places visited in the last 7 days, with a heat layer weighted by visit count. */
export default function HeatMap({ clusters, gpsEnabled }) {
  const { colors, scheme } = useTheme();
  const styles = useStyles(makeStyles);
  const [userPosition, setUserPosition] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locateFailed, setLocateFailed] = useState(false);
  const [tilesFailed, setTilesFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const hasMap = clusters.length > 0 || userPosition !== null;
  const html = useMemo(
    () => (hasMap ? buildMapHtml({ clusters, userPosition, dark: scheme === 'dark' }) : ''),
    [hasMap, clusters, userPosition, scheme]
  );
  const onTilesError = useCallback(() => setTilesFailed(true), []);

  const locate = async () => {
    setLocating(true);
    setLocateFailed(false);
    const coords = await getCurrentCoords();
    setLocating(false);
    if (!coords) {
      setLocateFailed(true);
      return;
    }
    setTilesFailed(false);
    setUserPosition(coords);
  };

  const renderMap = () => {
    if (!hasMap) {
      return (
        <View style={styles.message}>
          <Text testID="heatmap-empty" style={styles.messageText}>
            {gpsEnabled
              ? 'Brak danych o lokalizacji z ostatnich 7 dni'
              : 'Włącz lokalizację GPS w\u00A0ustawieniach, aby zobaczyć mapę miejsc'}
          </Text>
        </View>
      );
    }
    if (tilesFailed) {
      return (
        <View testID="map-error" style={styles.message}>
          <Text style={styles.messageText}>Nie udało się wczytać mapy. Sprawdź połączenie.</Text>
          <TouchableOpacity
            testID="map-retry"
            onPress={() => {
              setTilesFailed(false);
              setAttempt((value) => value + 1);
            }}
          >
            <Text style={styles.link}>Spróbuj ponownie</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return <MapView key={attempt} html={html} onTilesError={onTilesError} />;
  };

  return (
    <View>
      <View testID="heatmap" style={styles.map}>
        {renderMap()}
      </View>

      <View style={styles.legend}>
        <Text style={styles.legendText}>rzadko</Text>
        <Svg height={8} style={styles.legendBar}>
          <Defs>
            <LinearGradient id="scale" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={colors.heatLow} />
              <Stop offset="0.5" stopColor={colors.heatMid} />
              <Stop offset="1" stopColor={colors.heatHigh} />
            </LinearGradient>
          </Defs>
          <Rect x={0} y={0} width="100%" height={8} rx={4} fill="url(#scale)" />
        </Svg>
        <Text style={styles.legendText}>często</Text>
      </View>

      {gpsEnabled ? (
        <TouchableOpacity
          testID="map-locate"
          accessibilityRole="button"
          disabled={locating}
          onPress={locate}
          style={styles.locate}
        >
          <LocationIcon size={18} />
          <Text style={styles.link}>{locating ? 'Ustalam pozycję…' : 'Moja lokalizacja'}</Text>
        </TouchableOpacity>
      ) : null}
      {locateFailed ? <Text style={styles.error}>Nie udało się ustalić lokalizacji.</Text> : null}
    </View>
  );
}

const makeStyles = (colors) =>
  StyleSheet.create({
    map: { height: 240, borderRadius: 18, overflow: 'hidden', backgroundColor: colors.background },
    message: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 20 },
    messageText: {
      maxWidth: 260,
      textAlign: 'center',
      fontSize: 13,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    legend: { flexDirection: 'row', alignItems: 'center', marginTop: 12, gap: 10 },
    legendBar: { flex: 1 },
    legendText: { fontSize: 14, color: colors.textSecondary },
    locate: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingTop: 14,
    },
    link: { fontSize: 14, fontWeight: '700', color: colors.textLink },
    error: { fontSize: 13, textAlign: 'center', color: colors.error, marginTop: 8 },
  });
