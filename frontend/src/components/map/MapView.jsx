import React from 'react';
import { Linking, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';
import { isTilesError } from './messages';

// Gives the document an origin, which is sent as the Referer the OSM tile servers require.
const MAP_BASE_URL = 'https://localhost/';

export default function MapView({ html, onTilesError }) {
  return (
    <WebView
      source={{ html, baseUrl: MAP_BASE_URL }}
      originWhitelist={['*']}
      onMessage={({ nativeEvent }) => {
        if (isTilesError(nativeEvent.data)) onTilesError();
      }}
      // Links (the attribution) open in the browser instead of replacing the map.
      onShouldStartLoadWithRequest={({ url }) => {
        if (url === MAP_BASE_URL || !url.startsWith('http')) return true;
        Linking.openURL(url);
        return false;
      }}
      scrollEnabled={false}
      nestedScrollEnabled
      style={styles.map}
    />
  );
}

const styles = StyleSheet.create({ map: { flex: 1, backgroundColor: 'transparent' } });
