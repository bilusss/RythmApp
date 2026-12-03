/* global jest */
// Native safe-area insets do not exist under Jest: use the library's mock (zero insets, children render).
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default
);
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
// No GPS under Jest: permission granted, one fixed position. Tests override per case.
jest.mock('expo-location', () => {
  const granted = async () => ({ status: 'granted', granted: true, canAskAgain: true });
  return {
    Accuracy: { Balanced: 3 },
    getForegroundPermissionsAsync: jest.fn(granted),
    requestForegroundPermissionsAsync: jest.fn(granted),
    getCurrentPositionAsync: jest.fn(async () => ({
      coords: { latitude: 50.0647, longitude: 19.945, accuracy: 10 },
    })),
  };
});
// The map is a WebView; under Jest it is a plain View that keeps its props.
jest.mock('react-native-webview', () => {
  const React = require('react');
  const { View } = require('react-native');
  return { WebView: (props) => React.createElement(View, { testID: 'map-view', ...props }) };
});
