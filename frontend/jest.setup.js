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
// No notification centre under Jest: permission granted, nothing is ever delivered.
jest.mock('expo-notifications', () => {
  const granted = async () => ({ granted: true, status: 'granted', canAskAgain: true });
  return {
    AndroidImportance: { DEFAULT: 3 },
    IosAuthorizationStatus: { PROVISIONAL: 3 },
    SchedulableTriggerInputTypes: { DATE: 'date', TIME_INTERVAL: 'timeInterval' },
    setNotificationHandler: jest.fn(),
    setNotificationChannelAsync: jest.fn(async () => null),
    getPermissionsAsync: jest.fn(granted),
    requestPermissionsAsync: jest.fn(granted),
    scheduleNotificationAsync: jest.fn(async () => 'id'),
    cancelAllScheduledNotificationsAsync: jest.fn(async () => {}),
    addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
    getLastNotificationResponse: jest.fn(() => null),
    clearLastNotificationResponse: jest.fn(),
  };
});
