import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity, SafeAreaView, Platform } from 'react-native';
import { api } from '@/lib/api';
import { storage } from '@/lib/storage';
import { useRouter } from 'expo-router';
import { Colors, Spacing, Typography, Shadows, BorderRadius } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { GlassCard } from '@/components/premium/GlassCard';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';

interface ViolationItem {
  id: string;
  pelanggaran_nama: string;
  kategori: string;
  tanggal: string;
  catatan: string;
  poin_snapshot: number;
  reporter: string;
}

interface RewardItem {
  id: string;
  nama: string;
  poin: number;
  tanggal: string;
}

interface BKSummary {
  violations: number;
  rewards: number;
  total_poin: number;
  total_kasus: number;
  total_prestasi: number;
  status: string;
}

export default function ViolationsScreen() {
  const router = useRouter();
  const colorScheme = (useColorScheme() ?? 'light') as 'light' | 'dark';
  const colors = Colors[colorScheme];

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'violations' | 'rewards'>('violations');
  const [data, setData] = useState<{
    violations: ViolationItem[];
    rewards: RewardItem[];
    summary: BKSummary;
  } | null>(null);

  const styles = React.useMemo(() => createStyles(colors, colorScheme), [colors, colorScheme]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const token = await storage.getToken();
      if (!token || token === 'undefined') {
        router.replace('/(auth)/login');
        return;
      }

      const res = await api.get<any>('/siswa/violations');
      setData(res.data.data);
    } catch (err) {
      console.error('Failed to load violations:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const summary = data?.summary;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Kedisiplinan</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.mainScoreContainer}>
          <GlassCard style={styles.summaryCard}>
            <View style={styles.summaryTop}>
              <View>
                <Text style={styles.summaryLabel}>Total Poin Pelanggaran</Text>
                <Text style={styles.poinValue}>{summary?.total_poin || 0}</Text>
              </View>
              <View style={[styles.statusBadge, { 
                backgroundColor: summary?.status === 'Aman' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)', 
                borderColor: summary?.status === 'Aman' ? '#10B981' : '#EF4444', 
                borderWidth: 1 
              }]}>
                <Text style={[styles.statusText, { color: summary?.status === 'Aman' ? '#10B981' : '#EF4444' }]}>{summary?.status || 'Aman'}</Text>
              </View>
            </View>
            
            <View style={styles.statsGrid}>
              <View style={styles.statMiniBox}>
                <Text style={styles.statMiniNumber}>{summary?.total_kasus || 0}</Text>
                <Text style={styles.statMiniLabel}>Kasus</Text>
              </View>
              <View style={styles.statMiniDivider} />
              <View style={styles.statMiniBox}>
                <Text style={styles.statMiniNumber}>{summary?.total_prestasi || 0}</Text>
                <Text style={styles.statMiniLabel}>Prestasi</Text>
              </View>
              <View style={styles.statMiniDivider} />
              <View style={styles.statMiniBox}>
                <Text style={[styles.statMiniNumber, { color: '#10B981' }]}>{summary?.rewards || 0}</Text>
                <Text style={styles.statMiniLabel}>Bonus</Text>
              </View>
            </View>
          </GlassCard>
        </View>

        <View style={styles.tabContainer}>
          <TouchableOpacity 
            style={[styles.tab, activeTab === 'violations' && { backgroundColor: colors.primary }]}
            onPress={() => setActiveTab('violations')}
          >
            <Text style={[styles.tabText, activeTab === 'violations' ? { color: '#FFF' } : { color: colors.textSecondary }]}>Pelanggaran</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tab, activeTab === 'rewards' && { backgroundColor: '#10B981' }]}
            onPress={() => setActiveTab('rewards')}
          >
            <Text style={[styles.tabText, activeTab === 'rewards' ? { color: '#FFF' } : { color: colors.textSecondary }]}>Prestasi</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.listContainer}>
          {activeTab === 'violations' ? (
            (!data?.violations || data.violations.length === 0) ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="shield-checkmark-outline" size={64} color="#10B981" style={{ marginBottom: 20 }} />
                <Text style={[styles.emptyTitle, { color: colors.text }]}>Belum Ada Pelanggaran</Text>
                <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>Pertahankan perilaku baikmu dan patuhi selalu aturan sekolah.</Text>
              </View>
            ) : (
              data.violations.map((item) => (
                <View key={item.id} style={[styles.cardWrapper, { borderLeftColor: item.poin_snapshot > 20 ? '#EF4444' : '#F59E0B' }]}>
                  <GlassCard style={styles.itemCard}>
                    <View style={styles.itemHeader}>
                      <View style={styles.itemTitleGroup}>
                        <Text style={styles.itemTitle}>{item.pelanggaran_nama}</Text>
                        <Text style={styles.itemCategory}>{item.kategori}</Text>
                      </View>
                      <View style={[styles.poinBadge, { 
                        backgroundColor: item.poin_snapshot > 20 ? 'rgba(239, 68, 68, 0.1)' : 'rgba(245, 158, 11, 0.1)', 
                        borderColor: item.poin_snapshot > 20 ? '#EF4444' : '#F59E0B', 
                        borderWidth: 1 
                      }]}>
                        <Text style={[styles.poinText, { color: item.poin_snapshot > 20 ? '#EF4444' : '#F59E0B' }]}>+{item.poin_snapshot}</Text>
                      </View>
                    </View>
                    
                    <View style={styles.itemDivider} />
                    
                    <View style={styles.itemFooter}>
                      <View style={styles.footerInfo}>
                        <Ionicons name="calendar-outline" size={14} color="rgba(255, 255, 255, 0.5)" />
                        <Text style={styles.footerText}>{new Date(item.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</Text>
                      </View>
                      <View style={styles.footerInfo}>
                        <Ionicons name="person-outline" size={14} color="rgba(255, 255, 255, 0.5)" />
                        <Text style={styles.footerText}>{item.reporter || 'Guru BK'}</Text>
                      </View>
                    </View>

                    {item.catatan && (
                      <View style={styles.noteContainer}>
                        <Text style={styles.noteText}>"{item.catatan}"</Text>
                      </View>
                    )}
                  </GlassCard>
                </View>
              ))
            )
          ) : (
            (!data?.rewards || data.rewards.length === 0) ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="trophy-outline" size={64} color="#F59E0B" style={{ marginBottom: 20 }} />
                <Text style={[styles.emptyTitle, { color: colors.text }]}>Belum Ada Prestasi</Text>
                <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>Ayo semangat raih prestasi dan dapatkan poin bonus untuk mengurangi poin pelanggaran.</Text>
              </View>
            ) : (
              data.rewards.map((item) => (
                <View key={item.id} style={[styles.cardWrapper, { borderLeftColor: '#10B981' }]}>
                  <GlassCard style={styles.itemCard}>
                    <View style={styles.itemHeader}>
                      <View style={styles.itemTitleGroup}>
                        <Text style={styles.itemTitle}>{item.nama}</Text>
                        <Text style={styles.itemCategory}>Penghargaan / Reward</Text>
                      </View>
                      <View style={[styles.poinBadge, { 
                        backgroundColor: 'rgba(16, 185, 129, 0.1)', 
                        borderColor: '#10B981', 
                        borderWidth: 1 
                      }]}>
                        <Text style={[styles.poinText, { color: '#10B981' }]}>-{item.poin}</Text>
                      </View>
                    </View>
                    <View style={styles.itemDivider} />
                    <View style={styles.itemFooter}>
                      <View style={styles.footerInfo}>
                        <Ionicons name="calendar-outline" size={14} color="rgba(255, 255, 255, 0.5)" />
                        <Text style={styles.footerText}>{new Date(item.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</Text>
                      </View>
                    </View>
                  </GlassCard>
                </View>
              ))
            )
          )}
        </View>
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: any, colorScheme: 'light' | 'dark') => StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  content: {
    flex: 1,
  },
  mainScoreContainer: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  summaryCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.xxl,
  },
  summaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.xl,
  },
  summaryLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  poinValue: {
    fontSize: 48,
    fontWeight: '900',
    color: colors.text,
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    fontWeight: '800',
    fontSize: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    backgroundColor: colorScheme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.03)',
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statMiniBox: {
    flex: 1,
    alignItems: 'center',
  },
  statMiniNumber: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  statMiniLabel: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 2,
    fontWeight: '600',
  },
  statMiniDivider: {
    width: 1,
    height: 20,
    backgroundColor: colorScheme === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)',
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    gap: 12,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  tabText: {
    fontWeight: '700',
    fontSize: 14,
  },
  listContainer: {
    paddingHorizontal: Spacing.lg,
  },
  cardWrapper: {
    borderLeftWidth: 4,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
    overflow: 'hidden',
  },
  itemCard: {
    padding: Spacing.lg,
    borderRadius: 0,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  itemTitleGroup: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  itemCategory: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  poinBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  poinText: {
    fontWeight: '800',
    fontSize: 14,
  },
  itemDivider: {
    height: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    marginVertical: Spacing.md,
  },
  itemFooter: {
    flexDirection: 'row',
    gap: 16,
  },
  footerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  footerText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  noteContainer: {
    marginTop: Spacing.md,
    padding: Spacing.sm,
    backgroundColor: 'rgba(0, 0, 0, 0.03)',
    borderRadius: 8,
    borderLeftWidth: 2,
    borderLeftColor: 'rgba(0, 0, 0, 0.1)',
  },
  noteText: {
    fontSize: 13,
    color: colors.textSecondary,
    fontStyle: 'italic',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 20,
  },
});
