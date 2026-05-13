import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform
} from 'react-native';
import { storage } from '@/lib/storage';
import { useRouter } from 'expo-router';
import { Colors, Spacing, Typography, BorderRadius, Shadows } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { GlassCard } from '@/components/premium/GlassCard';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { PrimaryButton } from '@/components/premium/PrimaryButton';
import { api } from '@/lib/api';

export default function ProfileScreen() {
  const router = useRouter();
  const colorScheme = (useColorScheme() ?? 'light') as 'light' | 'dark';
  const colors = Colors[colorScheme];

  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUserProfile();
  }, []);

  const loadUserProfile = async () => {
    try {
      const userData = await storage.getUser();
      setUser(userData);
    } catch (err) {
      console.error('Failed to load user profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    const logoutAction = async () => {
      try {
        const refreshToken = await storage.getRefreshToken();
        if (refreshToken) {
          await api.post('/auth/logout', { refresh_token: refreshToken });
        }
      } catch (err) {
        console.error('Logout API failed:', err);
      } finally {
        await storage.clear();
        router.replace('/(auth)/login');
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm('Apakah Anda yakin ingin keluar dari aplikasi?')) {
        logoutAction();
      }
    } else {
      Alert.alert(
        'Konfirmasi Keluar',
        'Apakah Anda yakin ingin keluar dari aplikasi?',
        [
          { text: 'Batal', style: 'cancel' },
          { text: 'Keluar', style: 'destructive', onPress: logoutAction }
        ]
      );
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      showsVerticalScrollIndicator={false}
    >
      <StatusBar style="light" />

      {/* Profile Header Background */}
      <View style={[styles.profileBg, { backgroundColor: colors.primary }]} />

      <View style={styles.profileHeader}>
        <View style={styles.avatarContainer}>
          <View style={[styles.avatar, { borderColor: colors.surface }]}>
            <Text style={[styles.avatarText, { color: colors.primary }]}>
              {user?.nama?.charAt(0) || 'S'}
            </Text>
          </View>
          <TouchableOpacity style={[styles.editIcon, { backgroundColor: colors.surface }]}>
            <Ionicons name="camera-outline" size={16} color={colors.primary} />
          </TouchableOpacity>
        </View>
        <Text style={[styles.profileName, { color: '#FFFFFF' }]}>{user?.nama || 'Nama Siswa'}</Text>
        <Text style={[styles.profileEmail, { color: 'rgba(255, 255, 255, 0.8)' }]}>
          {user?.email || 'email@sekolah.sch.id'}
        </Text>
        <View style={styles.badgeContainer}>
          <View style={[styles.badge, { backgroundColor: 'rgba(255, 255, 255, 0.2)' }]}>
            <Text style={styles.badgeText}>Siswa Aktif</Text>
          </View>
        </View>
      </View>

      <View style={styles.content}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Informasi Akademik</Text>
        <GlassCard style={styles.infoCard}>
          <InfoRow label="NISN" value={user?.nisn || '-'} />
          <View style={[styles.divider, { backgroundColor: colors.divider }]} />
          <InfoRow label="Kelas" value={user?.rombel_nama || '-'} />
          <View style={[styles.divider, { backgroundColor: colors.divider }]} />
          <InfoRow label="Angkatan" value="2024" />
        </GlassCard>

        <Text style={[styles.sectionTitle, { color: colors.text, marginTop: Spacing.xl }]}>Pengaturan</Text>
        <GlassCard style={styles.menuCard}>
          <MenuRow icon="notifications-outline" title="Notifikasi" onPress={() => router.push('/notifications')} />
          <View style={[styles.divider, { backgroundColor: colors.divider }]} />
          <MenuRow icon="lock-closed-outline" title="Ubah Password" onPress={() => router.push('/change-password')} />
          <View style={[styles.divider, { backgroundColor: colors.divider }]} />
          <MenuRow icon="shield-checkmark-outline" title="Kebijakan Privasi" onPress={() => router.push('/privacy-policy')} />
          <View style={[styles.divider, { backgroundColor: colors.divider }]} />
          <MenuRow icon="information-circle-outline" title="Tentang Aplikasi" onPress={() => router.push('/about')} />
        </GlassCard>

        <PrimaryButton
          title="Keluar dari Aplikasi"
          variant="outline"
          onPress={handleLogout}
          style={styles.logoutButton}
        />

        <Text style={[styles.version, { color: colors.textMuted }]}>
          SekolahKu Siswa v1.0.0
        </Text>
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

function InfoRow({ label, value }: { label: string, value: string }) {
  const colorScheme = (useColorScheme() ?? 'light') as 'light' | 'dark';
  const colors = Colors[colorScheme];
  return (
    <View style={styles.infoRow}>
      <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.infoValue, { color: colors.text }]}>{value}</Text>
    </View>
  );
}

function MenuRow({ icon, title, onPress }: { icon: any, title: string, onPress: () => void }) {
  const colorScheme = (useColorScheme() ?? 'light') as 'light' | 'dark';
  const colors = Colors[colorScheme];
  return (
    <TouchableOpacity style={styles.menuRow} onPress={onPress}>
      <View style={styles.menuRowLeft}>
        <View style={[styles.menuIconCircle, { backgroundColor: colors.primary + '10' }]}>
          <Ionicons name={icon} size={20} color={colors.primary} />
        </View>
        <Text style={[styles.menuRowText, { color: colors.text }]}>{title}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileBg: {
    height: 300,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    borderBottomLeftRadius: BorderRadius.xxl,
    borderBottomRightRadius: BorderRadius.xxl,
  },
  profileHeader: {
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: Spacing.lg,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: Spacing.md,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
  },
  avatarText: {
    fontSize: 40,
    fontWeight: '800',
  },
  editIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.sm,
  },
  profileName: {
    ...Typography.h3,
    marginBottom: 4,
  },
  profileEmail: {
    ...Typography.caption,
  },
  badgeContainer: {
    marginTop: Spacing.sm,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  badgeText: {
    color: '#FFFFFF',
    ...Typography.small,
    fontWeight: '700',
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xl,
  },
  sectionTitle: {
    ...Typography.bodyBold,
    marginBottom: Spacing.md,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  infoCard: {
    padding: 0,
    overflow: 'hidden',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: Spacing.md,
  },
  infoLabel: {
    ...Typography.body,
  },
  infoValue: {
    ...Typography.bodyBold,
  },
  divider: {
    height: 1,
    marginHorizontal: Spacing.md,
  },
  menuCard: {
    padding: 0,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
  },
  menuRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  menuRowText: {
    ...Typography.body,
    fontWeight: '600',
  },
  logoutButton: {
    marginTop: Spacing.xxl,
    borderColor: '#EF4444',
    zIndex: 10,
    elevation: 5,
  },
  version: {
    textAlign: 'center',
    marginTop: Spacing.xl,
    ...Typography.small,
  },
});
