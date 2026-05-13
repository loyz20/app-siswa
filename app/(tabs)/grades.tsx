import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity } from 'react-native';
import { api } from '@/lib/api';
import { Colors, Spacing, Typography, Shadows, BorderRadius } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { GlassCard } from '@/components/premium/GlassCard';
import { StatusBar } from 'expo-status-bar';
import { storage } from '@/lib/storage';
import { useRouter } from 'expo-router';

interface GradeItem {
  id: number;
  nama_mapel: string;
  nilai_tugas: number;
  nilai_uh: number;
  nilai_uts: number;
  nilai_uas: number;
  nilai_akhir: number;
  grade: string;
}

export default function GradesScreen() {
  const router = useRouter();
  const colorScheme = (useColorScheme() ?? 'light') as 'light' | 'dark';
  const colors = Colors[colorScheme];

  const [loading, setLoading] = useState(true);
  const [grades, setGrades] = useState<GradeItem[]>([]);

  useEffect(() => {
    loadGrades();
  }, []);

  const loadGrades = async () => {
    try {
      const token = await storage.getToken();
      if (!token) {
        router.replace('/(auth)/login');
        return;
      }
      const res = await api.get<any>('/siswa/grades');
      setGrades((res.data.data || []) as GradeItem[]);
    } catch (err) {
      console.error('Failed to load grades:', err);
    } finally {
      setLoading(false);
    }
  };

  const averageGPA = Array.isArray(grades) 
    ? grades.reduce((acc, curr) => acc + (curr.nilai_akhir || 0), 0) / (grades.length || 1)
    : 0;

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} showsVerticalScrollIndicator={false}>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />

      {/* GPA Summary Header */}
      <View style={[styles.header, { backgroundColor: colors.surface }]}>
        <Text style={[styles.headerLabel, { color: colors.textSecondary }]}>Rata-rata Nilai Akhir</Text>
        <Text style={[styles.gpaValue, { color: colors.primary }]}>{averageGPA.toFixed(1)}</Text>
        <View style={[styles.gpaBadge, { backgroundColor: colors.primary + '20' }]}>
          <Text style={[styles.gpaBadgeText, { color: colors.primary }]}>Sangat Baik</Text>
        </View>
      </View>

      <View style={styles.content}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Detail Nilai Mapel</Text>

        {grades.map((item) => (
          <GlassCard key={item.id} style={styles.gradeCard}>
            <View style={styles.cardHeader}>
              <Text style={[styles.mapelName, { color: colors.text }]}>{item.nama_mapel}</Text>
              <View style={[styles.gradeCircle, { backgroundColor: getGradeColor(item.grade) }]}>
                <Text style={styles.gradeText}>{item.grade}</Text>
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.divider }]} />

            <View style={styles.gradeGrid}>
              <GradeBox label="Tugas" value={item.nilai_tugas} />
              <GradeBox label="UH" value={item.nilai_uh} />
              <GradeBox label="UTS" value={item.nilai_uts} />
              <GradeBox label="UAS" value={item.nilai_uas} />
            </View>

            <View style={[styles.finalGradeContainer, { backgroundColor: colors.surfaceVariant }]}>
              <Text style={[styles.finalLabel, { color: colors.textSecondary }]}>Nilai Akhir</Text>
              <Text style={[styles.finalValue, { color: colors.primary }]}>{item.nilai_akhir}</Text>
            </View>
          </GlassCard>
        ))}

        <View style={{ height: 120 }} />
      </View>
    </ScrollView>
  );
}

function GradeBox({ label, value }: { label: string, value: number }) {
  const colorScheme = (useColorScheme() ?? 'light') as 'light' | 'dark';
  const colors = Colors[colorScheme];
  return (
    <View style={styles.gradeBox}>
      <Text style={[styles.gradeLabel, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.gradeVal, { color: colors.text }]}>{value}</Text>
    </View>
  );
}

function getGradeColor(grade: string) {
  switch (grade) {
    case 'A': return '#10B981';
    case 'B': return '#3B82F6';
    case 'C': return '#F59E0B';
    case 'D': return '#EF4444';
    default: return '#94A3B8';
  }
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
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    borderBottomLeftRadius: BorderRadius.xxl,
    borderBottomRightRadius: BorderRadius.xxl,
    ...Shadows.sm,
  },
  headerLabel: {
    ...Typography.caption,
    fontWeight: '700',
  },
  gpaValue: {
    fontSize: 64,
    fontWeight: '900',
    marginVertical: Spacing.xs,
  },
  gpaBadge: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
  },
  gpaBadgeText: {
    ...Typography.small,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  content: {
    padding: Spacing.lg,
  },
  sectionTitle: {
    ...Typography.h3,
    marginBottom: Spacing.md,
  },
  gradeCard: {
    padding: 0,
    marginBottom: Spacing.lg,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
  },
  mapelName: {
    ...Typography.bodyBold,
    fontSize: 18,
    flex: 1,
  },
  gradeCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gradeText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 18,
  },
  divider: {
    height: 1,
  },
  gradeGrid: {
    flexDirection: 'row',
    padding: Spacing.md,
  },
  gradeBox: {
    flex: 1,
    alignItems: 'center',
  },
  gradeLabel: {
    ...Typography.small,
    marginBottom: 4,
  },
  gradeVal: {
    ...Typography.bodyBold,
  },
  finalGradeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
  },
  finalLabel: {
    ...Typography.caption,
    fontWeight: '700',
  },
  finalValue: {
    ...Typography.h3,
  },
});
