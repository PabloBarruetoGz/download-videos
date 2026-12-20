import { observeAppActivity } from '@/observability/activity';
import { useEffect } from 'react';
import { installGlobalReporting, reportError } from '@/observability/telemetry';
import { Tabs } from 'expo-router/tabs';
import { StatusBar } from 'expo-status-bar';
import { Platform, StyleSheet, Text, Pressable } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { BrandHeader } from '@/components/brand-header';
import { AppProvider } from '@/context/app-context';
import { useAppColors } from '@/hooks/use-app-colors';

function AppTabsNavigator() {
  const { colors, isDark } = useAppColors();
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, Platform.OS === 'ios' ? 10 : 8);

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Tabs
        screenOptions={{
          header: () => <BrandHeader />,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.tabInactive,
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.hairline,
            borderTopWidth: StyleSheet.hairlineWidth,
            height: 58 + bottomPad,
            paddingTop: 7,
            paddingBottom: bottomPad,
            elevation: 0,
          },
          tabBarLabelStyle: {
            fontSize: 11.5,
            fontWeight: '600',
            marginTop: 2,
          },
          sceneStyle: {
            backgroundColor: colors.canvas,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Descargar',
            tabBarIcon: ({ color, focused }) => (
              <AppIcon
                name="download-tab"
                size={23}
                color={color}
                weight={focused ? 'semibold' : 'regular'}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="videos"
          options={{
            title: 'Mis Videos',
            tabBarIcon: ({ color, focused }) => (
              <AppIcon
                name="videos-tab"
                size={23}
                color={color}
                weight={focused ? 'semibold' : 'regular'}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: 'Ajustes',
            tabBarIcon: ({ color, focused }) => (
              <AppIcon
                name="settings-tab"
                size={23}
                color={color}
                weight={focused ? 'semibold' : 'regular'}
              />
            ),
          }}
        />
      </Tabs>
    </>
  );
}

export function ErrorBoundary({ error, retry }: { error: Error; retry: () => void }) {
  useEffect(() => { reportError('render', error); }, [error]);
  return <><Text>Ocurrió un error inesperado.</Text><Pressable onPress={retry}><Text>Reintentar</Text></Pressable></>;
}

export default function RootLayout() {
  useEffect(() => installGlobalReporting(), []);
  useEffect(() => observeAppActivity(), []);
  return (
    <SafeAreaProvider>
      <AppProvider>
        <AppTabsNavigator />
      </AppProvider>
    </SafeAreaProvider>
  );
}
