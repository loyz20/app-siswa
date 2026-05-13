import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Image
} from 'react-native';
import { api } from '@/lib/api';
import { storage } from '@/lib/storage';
import { useRouter } from 'expo-router';
import { Colors, Spacing, Typography, Shadows, BorderRadius } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { GlassCard } from '@/components/premium/GlassCard';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';

export default function HomeScreen() {
  const router = useRouter();
  const colorScheme = (useColorScheme() ?? 'light') as 'light' | 'dark';
  const colors = Colors[colorScheme];

  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const userData = await storage.getUser();
      const token = await storage.getToken();
      
      if (!userData || !token || token === 'undefined' || token === 'null') {
        setLoading(false);
        router.replace('/(auth)/login');
        return;
      }

      setUser(userData);
      const res = await api.get<any>('/siswa/dashboard');
      setStats(res.data.data);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  if (loading && !refreshing) {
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
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
      }
    >
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />

      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.surface }]}>
        <View>
          <Text style={[styles.greeting, { color: colors.textSecondary }]}>Selamat Pagi,</Text>
          <Text style={[styles.name, { color: colors.text }]}>{user?.nama?.split(' ')[0] || 'Siswa'}</Text>
        </View>
        <TouchableOpacity
          style={[styles.profileButton, { borderColor: colors.border }]}
          onPress={() => router.push('/(tabs)/profile')}
        >
          <View style={[styles.avatarCircle, { backgroundColor: colors.primary }]}>
            <Text style={styles.avatarText}>{user?.nama?.charAt(0) || 'S'}</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Main Stats Card */}
      <View style={styles.mainCardContainer}>
        <View style={[styles.mainCard, { backgroundColor: colors.primary }]}>
          <View style={styles.mainCardHeader}>
            <View>
              <Text style={styles.mainCardTitle}>Status Akademik</Text>
              <Text style={styles.mainCardSubtitle}>{user?.rombel_nama || 'Kelas -'}</Text>
            </View>
            <View style={styles.mainCardIcon}>
              <Text style={{ fontSize: 24 }}>✨</Text>
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats?.total_pelanggaran || 0}</Text>
              <Text style={styles.statLabel}>Pelanggaran</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats?.absent_count || 0}</Text>
              <Text style={styles.statLabel}>Absen</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats?.task_count || 0}</Text>
              <Text style={styles.statLabel}>Tugas</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Quick Menu */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Menu Utama</Text>
        <View style={styles.menuGrid}>
          <MenuButton
            title="Jadwal"
            icon="calendar"
            color="#6366F1"
            onPress={() => router.push('/(tabs)/schedule')}
          />
          <MenuButton
            title="Nilai"
            icon="stats-chart"
            color="#0EA5E9"
            onPress={() => router.push('/(tabs)/grades')}
          />
          <MenuButton
            title="Absensi"
            icon="reader"
            color="#10B981"
            onPress={() => router.push('/attendance')}
          />
          <MenuButton
            title="Pelanggaran"
            icon="warning"
            color="#EF4444"
            onPress={() => router.push('/violations')}
          />
        </View>
      </View>

      {/* Recent Activity / Announcements */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Pengumuman</Text>
          <TouchableOpacity>
            <Text style={{ color: colors.primary, fontWeight: '700' }}>Lihat Semua</Text>
          </TouchableOpacity>
        </View>

        {(!stats?.announcements || stats.announcements.length === 0) ? (
          <GlassCard style={styles.infoCard}>
            <View style={[styles.infoIcon, { backgroundColor: colors.primary + '20' }]}>
              <Ionicons name="megaphone" size={24} color={colors.primary} />
            </View>
            <View style={styles.infoContent}>
              <Text style={[styles.infoTitle, { color: colors.text }]}>Tidak ada pengumuman</Text>
              <Text style={[styles.infoDesc, { color: colors.textSecondary }]}>
                Sekolah belum merilis pengumuman baru untuk saat ini.
              </Text>
            </View>
          </GlassCard>
        ) : (
          stats.announcements.map((item: any) => (
            <GlassCard key={item.id} style={[styles.infoCard, { marginBottom: Spacing.md }]}>
              <View style={[styles.infoIcon, { backgroundColor: getAnnTypeColor(item.type) + '20' }]}>
                <Ionicons name={getAnnTypeIcon(item.type)} size={24} color={getAnnTypeColor(item.type)} />
              </View>
              <View style={styles.infoContent}>
                <Text style={[styles.infoTitle, { color: colors.text }]}>{item.title}</Text>
                <Text style={[styles.infoDate, { color: colors.textSecondary }]}>
                  {new Date(item.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                </Text>
                <Text style={[styles.infoDesc, { color: colors.textSecondary }]} numberOfLines={2}>
                  {item.content}
                </Text>
              </View>
            </GlassCard>
          ))
        )}
      </View>

      <View style={{ height: 100 }} />
    </ScrollView>
  );
}

function getAnnTypeIcon(type: string): any {
  switch (type) {
    case 'event': return 'calendar';
    case 'warning': return 'warning';
    case 'info': return 'megaphone';
    default: return 'notifications';
  }
}

function getAnnTypeColor(type: string) {
  switch (type) {
    case 'event': return '#6366F1';
    case 'warning': return '#EF4444';
    case 'info': return '#0EA5E9';
    default: return '#6B7280';
  }
}

function MenuButton({ title, icon, color, onPress }: { title: string, icon: any, color: string, onPress: () => void }) {
  const colorScheme = (useColorScheme() ?? 'light') as 'light' | 'dark';
  const colors = Colors[colorScheme];

  return (
    <TouchableOpacity style={styles.menuItem} onPress={onPress}>
      <View style={[styles.menuIconCircle, { backgroundColor: color + '15' }]}>
        <Ionicons name={icon} size={26} color={color} />
      </View>
      <Text style={[styles.menuText, { color: colors.text }]}>{title}</Text>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: 60,
    paddingBottom: Spacing.lg,
    borderBottomLeftRadius: BorderRadius.xxl,
    borderBottomRightRadius: BorderRadius.xxl,
    ...Shadows.sm,
  },
  greeting: {
    ...Typography.caption,
    fontWeight: '600',
  },
  name: {
    ...Typography.h2,
  },
  profileButton: {
    borderWidth: 1,
    padding: 4,
    borderRadius: 30,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 18,
  },
  mainCardContainer: {
    paddingHorizontal: Spacing.lg,
    marginTop: -20,
    zIndex: 10,
  },
  mainCard: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    ...Shadows.lg,
  },
  mainCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.xl,
  },
  mainCardTitle: {
    color: 'rgba(255, 255, 255, 0.8)',
    ...Typography.caption,
    fontWeight: '700',
  },
  mainCardSubtitle: {
    color: '#FFFFFF',
    ...Typography.h3,
    marginTop: 2,
  },
  mainCardIcon: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: 8,
    borderRadius: 12,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    color: '#FFFFFF',
    ...Typography.h3,
  },
  statLabel: {
    color: 'rgba(255, 255, 255, 0.7)',
    ...Typography.small,
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  section: {
    marginTop: Spacing.xl,
    paddingHorizontal: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    ...Typography.h3,
    marginBottom: Spacing.md,
  },
  menuGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  menuItem: {
    width: '23%',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  menuIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  menuText: {
    ...Typography.small,
    fontWeight: '700',
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: Spacing.md,
  },
  infoIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    ...Typography.bodyBold,
  },
  infoDate: {
    ...Typography.small,
    marginTop: 2,
  },
  infoDesc: {
    ...Typography.caption,
    marginTop: 6,
    lineHeight: 18,
  },
});
