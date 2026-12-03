import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useReducer, useState } from 'react';
import { ActivityIndicator, AppState, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { api as realApi } from './src/api';
import * as realNotifications from './src/api/notifications';
import BottomNav from './src/components/BottomNav';
import { useLocationCapture } from './src/hooks/useLocationCapture';
import AuthScreen from './src/screens/AuthScreen';
import CheckInScreen from './src/screens/CheckInScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import InsightsScreen from './src/screens/InsightsScreen';
import OnboardingScreen from './src/screens/OnboardingScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import { appReducer, initialState } from './src/state/appReducer';
import { INSIGHT_DAYS, MIN_INSIGHT_ENTRIES } from './src/utils/insights';
import { filterByDays } from './src/utils/stats';
import { notify } from './src/utils/notify';
import { ThemeProvider, useStyles, useTheme } from './src/styles/ThemeContext';

export default function App(props) {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppContent {...props} />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function AppContent({ api = realApi, notifications = realNotifications }) {
  const { colors, scheme } = useTheme();
  const styles = useStyles(makeStyles);
  // Android draws edge-to-edge, so keep content clear of the status bar and system navigation bar.
  const insets = useSafeAreaInsets();
  const [{ user, checkins, insight }, dispatch] = useReducer(appReducer, initialState);
  const [tab, setTab] = useState('dashboard');
  const [overlay, setOverlay] = useState(null); // 'checkin' | 'settings' | null
  const [booting, setBooting] = useState(true);
  const [generating, setGenerating] = useState(false);

  const [checkinAt, setCheckinAt] = useState(null); // set when opened from a notification
  const [tappedAt, setTappedAt] = useState(null); // a tap waiting for the account to load

  useEffect(() => notifications.subscribeToTaps(setTappedAt), [notifications]);

  // Adjusting state during render (not in an effect) once the account is known.
  if (tappedAt && !booting) {
    setTappedAt(null);
    // Without a signed-in, configured account there is nothing to fill in: drop the tap.
    if (user?.isOnboarded) {
      setCheckinAt(tappedAt);
      setOverlay('checkin');
    }
  }

  // Plan on load and after every settings change, and top the plan up when the app is reopened.
  useEffect(() => {
    if (!user?.isOnboarded) return undefined;
    const plan = () =>
      notifications
        .syncSchedule(user.settings, { seed: user.email })
        .catch((error) => console.warn('Could not plan notifications:', error));
    plan();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') plan();
    });
    return () => subscription.remove();
  }, [notifications, user?.isOnboarded, user?.email, user?.settings]);

  const cancelNotifications = () =>
    notifications
      .cancelSchedule()
      .catch((error) => console.warn('Could not cancel notifications:', error));

  const openCheckin = (at = null) => {
    setCheckinAt(at);
    setOverlay('checkin');
  };

  const loadAccount = async () => {
    const { user: loaded, checkins: loadedCheckins, insight: lastInsight } = await api.load();
    dispatch({ type: 'load', user: loaded, checkins: loadedCheckins, insight: lastInsight });
  };

  // Restore a saved session on start.
  useEffect(() => {
    (async () => {
      try {
        if (await api.hasSession()) await loadAccount();
        // Signed out elsewhere or expired: reminders for that account must stop.
        else await cancelNotifications();
      } catch {
        // No usable session or server down: fall through to the login screen.
      } finally {
        setBooting(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAuth = async ({ mode, email, password }) => {
    if (mode === 'register') await api.signUp(email, password);
    else await api.signIn(email, password);
    await loadAccount();
  };

  const handleForgotPassword = async (email) => {
    if (!email) {
      notify('Reset hasła', 'Wprowadź adres e-mail, aby zresetować hasło.');
      return;
    }
    try {
      await api.resetPassword(email);
      notify('Reset hasła', `Wysłano link do zresetowania hasła na adres: ${email}`);
    } catch (error) {
      notify('Reset hasła', error.message);
    }
  };

  const handleSaveSettings = async (settings) => {
    try {
      const saved = await api.saveSettings(settings);
      dispatch({ type: 'complete-onboarding', settings: saved });
      setOverlay(null);
    } catch (error) {
      notify('Nie udało się zapisać ustawień', error.message);
    }
  };

  const handleSaveCheckin = async (entry, coords) => {
    const serverId = user.settings.categories.find(({ id }) => id === entry.categoryId)?.serverId;
    try {
      const saved = await api.createCheckin(entry, serverId, coords);
      dispatch({ type: 'add-checkin', checkin: { ...saved, categoryId: entry.categoryId } });
      setOverlay(null);
    } catch (error) {
      notify('Nie udało się zapisać check-inu', error.message);
    }
  };

  // "Wyciągnij wnioski": the backend sends the anonymised entries to Bielik and stores the answer.
  const handleGenerateInsight = async () => {
    const total = filterByDays(checkins, INSIGHT_DAYS).length;
    if (total < MIN_INSIGHT_ENTRIES) {
      dispatch({
        type: 'set-insight',
        insight: { status: 'insufficient', total, days: INSIGHT_DAYS },
      });
      return;
    }
    setGenerating(true);
    try {
      dispatch({ type: 'set-insight', insight: await api.generateInsight(INSIGHT_DAYS, total) });
    } catch (error) {
      notify('Nie udało się wyciągnąć wniosków', error.message);
    } finally {
      setGenerating(false);
    }
  };

  const signOut = async () => {
    await api.signOut().catch(() => {});
    await cancelNotifications();
    dispatch({ type: 'sign-out' });
    setTab('dashboard');
    setOverlay(null);
  };

  const renderContent = () => {
    if (booting) {
      return (
        <View style={styles.boot}>
          <ActivityIndicator color={colors.textLink} />
        </View>
      );
    }

    if (!user) {
      return <AuthScreen onAuthSuccess={handleAuth} onForgotPassword={handleForgotPassword} />;
    }

    if (!user.isOnboarded) {
      return <OnboardingScreen onComplete={handleSaveSettings} />;
    }

    if (overlay === 'settings') {
      return (
        <OnboardingScreen
          initialSettings={user.settings}
          onCancel={() => setOverlay(null)}
          onComplete={handleSaveSettings}
        />
      );
    }

    if (overlay === 'checkin') {
      return (
        <CheckInFlow
          key={checkinAt?.getTime() ?? 'manual'}
          scheduledAt={checkinAt ?? undefined}
          categories={user.settings.categories}
          gpsEnabled={user.settings.gpsEnabled}
          onSave={handleSaveCheckin}
          onSkip={() => setOverlay(null)}
        />
      );
    }

    const { categories } = user.settings;
    return (
      <>
        <View style={styles.screen}>
          {tab === 'dashboard' ? (
            <DashboardScreen
              checkins={checkins}
              categories={categories}
              settings={user.settings}
              onOpenSettings={() => setOverlay('settings')}
            />
          ) : null}
          {tab === 'history' ? <HistoryScreen checkins={checkins} categories={categories} /> : null}
          {tab === 'insights' ? (
            <InsightsScreen
              checkins={checkins}
              insight={insight}
              generating={generating}
              onGenerate={handleGenerateInsight}
            />
          ) : null}
          {tab === 'profile' ? (
            <ProfileScreen
              user={user}
              checkins={checkins}
              onEditSettings={() => setOverlay('settings')}
              onLogout={signOut}
              onTestNotification={notifications.sendTestNotification}
              hasNotificationPermission={notifications.hasPermission}
            />
          ) : null}
        </View>
        <BottomNav
          active={tab}
          onChange={setTab}
          onAdd={() => openCheckin()}
          bottomInset={insets.bottom}
        />
      </>
    );
  };

  const showsNav = !booting && user?.isOnboarded && !overlay;

  return (
    <View
      style={[
        styles.container,
        // The bottom nav pads itself; other screens need the bottom inset here.
        { paddingTop: insets.top, paddingBottom: showsNav ? 0 : insets.bottom },
      ]}
    >
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      {renderContent()}
    </View>
  );
}

// Owns the GPS fix for as long as the check-in form is open.
function CheckInFlow({ gpsEnabled, onSave, ...props }) {
  const location = useLocationCapture(gpsEnabled);
  return (
    <CheckInScreen
      {...props}
      locationStatus={location.status}
      onSave={async (entry) => onSave(entry, await location.resolve())}
    />
  );
}

const makeStyles = (colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    screen: {
      flex: 1,
    },
    boot: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
