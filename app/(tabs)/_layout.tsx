import { Tabs } from 'expo-router';
import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { HapticTab } from '@/components/haptic-tab';
import { Colors, Spacing, Shadows, BorderRadius } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';

import { storage } from '@/lib/storage';
import { useRouter } from 'expo-router';

export default function TabLayout() {
  const router = useRouter();
  const colorScheme = (useColorScheme() ?? 'light') as 'light' | 'dark';
  const colors = Colors[colorScheme];

  React.useEffect(() => {
    const checkAuth = async () => {
      const token = await storage.getToken();
      if (!token) {
        router.replace('/(auth)/login');
      }
    };
    checkAuth();
  }, []);

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.tabIconDefault,
        headerShown: true,
        tabBarButton: HapticTab,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
          marginTop: -4,
        },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopWidth: 0,
          height: Platform.OS === 'ios' ? 84 : 64,
          position: 'absolute',
          bottom: Spacing.sm,
          left: Spacing.lg,
          right: Spacing.lg,
          borderRadius: BorderRadius.xl,
          ...Shadows.lg,
          paddingBottom: Platform.OS === 'ios' ? 24 : 8,
          paddingTop: 8,
        },
        headerStyle: {
          backgroundColor: colors.surface,
          elevation: 0,
          shadowOpacity: 0,
          borderBottomWidth: 0,
        },
        headerTitleStyle: {
          fontWeight: '800',
          fontSize: 20,
          color: colors.text,
        },
        headerTintColor: colors.text,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          headerShown: false,
          tabBarIcon: ({ color, focused }) => (
            <TabIcon icon={focused ? "home" : "home-outline"} color={color} focused={focused} />
          ),
          tabBarLabel: 'Beranda'
        }}
      />
      <Tabs.Screen
        name="schedule"
        options={{
          title: 'Jadwal Pelajaran',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon icon={focused ? "calendar" : "calendar-outline"} color={color} focused={focused} />
          ),
          tabBarLabel: 'Jadwal'
        }}
      />
      <Tabs.Screen
        name="grades"
        options={{
          title: 'Hasil Studi',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon icon={focused ? "stats-chart" : "stats-chart-outline"} color={color} focused={focused} />
          ),
          tabBarLabel: 'Nilai'
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil Saya',
          headerShown: false,
          tabBarIcon: ({ color, focused }) => (
            <TabIcon icon={focused ? "person" : "person-outline"} color={color} focused={focused} />
          ),
          tabBarLabel: 'Profil'
        }}
      />
    </Tabs>
  );
}

function TabIcon({ icon, color, focused }: { icon: any, color: string, focused: boolean }) {
  return (
    <View style={[styles.iconContainer, focused && styles.activeIconContainer]}>
      <Ionicons size={22} name={icon} color={color} />
    </View>
  );
}

const styles = StyleSheet.create({
  iconContainer: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
  },
  activeIconContainer: {
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
  },
});
