import * as Location from 'expo-location';

// The only module that talks to expo-location. Foreground ("while using") permission only.

const toPermission = ({ status, canAskAgain }) => {
  if (status === 'granted') return 'granted';
  return canAskAgain === false ? 'blocked' : 'denied';
};

export async function requestLocationPermission() {
  try {
    return toPermission(await Location.requestForegroundPermissionsAsync());
  } catch (error) {
    console.warn('Location permission request failed:', error);
    return 'denied';
  }
}

const within = (promise, ms) => {
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve(null), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
};

/** Current coordinates, or null when unavailable. Never throws, so saving is never blocked. */
export async function getCurrentCoords({ timeoutMs = 5000 } = {}) {
  try {
    let { status } = await Location.getForegroundPermissionsAsync();
    // GPS is enabled on the account, but this device has not been asked yet (e.g. a new phone).
    if (status === 'undetermined') {
      ({ status } = await Location.requestForegroundPermissionsAsync());
    }
    if (status !== 'granted') return null;

    const position = await within(
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      timeoutMs
    );
    if (!position) return null;
    const { latitude, longitude } = position.coords;
    return { latitude, longitude };
  } catch (error) {
    console.warn('Could not read the location:', error);
    return null;
  }
}
