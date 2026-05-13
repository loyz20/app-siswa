import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity } from 'react-native';
import { api } from '@/lib/api';
import { Colors, Spacing, Typography, Shadows, BorderRadius } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { GlassCard } from '@/components/premium/GlassCard';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';

import { storage } from '@/lib/storage';
import { useRouter } from 'expo-router';

interface ScheduleItem {
  id: number;
  nama_mapel: string;
  nama_guru: string;
  jam_mulai: string;
  jam_selesai: string;
  ruangan: string;
  hari: string;
}

export default function ScheduleScreen() {
  const router = useRouter();
  const colorScheme = (useColorScheme() ?? 'light') as 'light' | 'dark';
  const colors = Colors[colorScheme];

  const [loading, setLoading] = useState(true);
  const [schedule, setSchedule] = useState<ScheduleItem[]>([]);
  const [activeDay, setActiveDay] = useState(new Date().toLocaleDateString('id-ID', { weekday: 'long' }));

  const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

  useEffect(() => {
    loadSchedule();
  }, []);

  const loadSchedule = async () => {
    try {
      const token = await storage.getToken();
      if (!token) {
        router.replace('/(auth)/login');
        return;
      }
      const res = await api.get<any>('/siswa/schedule');
      setSchedule((res.data.data || []) as ScheduleItem[]);
    } catch (err) {
      console.error('Failed to load schedule:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredSchedule = Array.isArray(schedule) 
    ? schedule.filter(item => item.hari.toLowerCase() === activeDay.toLowerCase())
    : [];

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />

      {/* Day Selector */}
      <View style={[styles.daySelector, { backgroundColor: colors.surface }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayScroll}>
          {days.map((day) => (
            <TouchableOpacity
              key={day}
              style={[
                styles.dayButton,
                activeDay === day && { backgroundColor: colors.primary }
              ]}
              onPress={() => setActiveDay(day)}
            >
              <Text style={[
                styles.dayText,
                { color: activeDay === day ? '#FFFFFF' : colors.textSecondary }
              ]}>
                {day}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {filteredSchedule.length > 0 ? (
          filteredSchedule.map((item, index) => (
            <View key={item.id} style={styles.timelineItem}>
              <View style={styles.timeContainer}>
                <Text style={[styles.timeText, { color: colors.text }]}>{item.jam_mulai.substring(0, 5)}</Text>
                <View style={[styles.timeDivider, { backgroundColor: colors.border }]} />
                <Text style={[styles.timeText, { color: colors.textMuted }]}>{item.jam_selesai.substring(0, 5)}</Text>
              </View>

              <GlassCard style={styles.scheduleCard}>
                <View style={[styles.indicator, { backgroundColor: getIndicatorColor(index) }]} />
                <View style={styles.cardContent}>
                  <Text style={[styles.mapelText, { color: colors.text }]}>{item.nama_mapel}</Text>
                  <View style={styles.infoRow}>
                    <Ionicons name="person-outline" size={14} color={colors.textSecondary} />
                    <Text style={[styles.guruText, { color: colors.textSecondary }]}> {item.nama_guru}</Text>
                  </View>
                  <View style={styles.roomBadge}>
                    <Ionicons name="location-outline" size={14} color={colors.primary} />
                    <Text style={[styles.roomText, { color: colors.primary }]}> Ruang {item.ruangan}</Text>
                  </View>
                </View>
              </GlassCard>
            </View>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="moon-outline" size={64} color={colors.textSecondary} style={{ marginBottom: 20 }} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>Tidak ada jadwal hari ini</Text>
          </View>
        )}
        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

function getIndicatorColor(index: number) {
  const colors = ['#6366F1', '#10B981', '#F59E0B', '#0EA5E9', '#F43F5E', '#8B5CF6'];
  return colors[index % colors.length];
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  daySelector: {
    paddingVertical: Spacing.md,
    ...Shadows.sm,
  },
  dayScroll: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
  },
  dayButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: 'transparent',
  },
  dayText: {
    ...Typography.bodyBold,
  },
  content: {
    padding: Spacing.lg,
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: Spacing.lg,
  },
  timeContainer: {
    width: 60,
    alignItems: 'center',
    paddingTop: 10,
  },
  timeText: {
    ...Typography.small,
    fontWeight: '700',
  },
  timeDivider: {
    width: 2,
    height: 20,
    marginVertical: 4,
  },
  scheduleCard: {
    flex: 1,
    flexDirection: 'row',
    padding: 0,
    overflow: 'hidden',
  },
  indicator: {
    width: 6,
    height: '100%',
  },
  cardContent: {
    padding: Spacing.md,
    flex: 1,
  },
  mapelText: {
    ...Typography.bodyBold,
    fontSize: 18,
  },
  guruText: {
    ...Typography.caption,
    marginTop: 4,
  },
  roomBadge: {
    alignSelf: 'flex-start',
    marginTop: 10,
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  roomText: {
    ...Typography.small,
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    marginTop: 100,
  },
  emptyText: {
    ...Typography.body,
    marginTop: Spacing.md,
  },
});
