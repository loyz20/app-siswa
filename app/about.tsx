import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, Image, Linking } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Spacing, Typography, BorderRadius, Shadows } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { GlassCard } from '@/components/premium/GlassCard';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';

export default function AboutScreen() {
  const router = useRouter();
  const colorScheme = (useColorScheme() ?? 'light') as 'light' | 'dark';
  const colors = Colors[colorScheme];

  const styles = React.useMemo(() => createStyles(colors), [colors]);

  // Helper Components
  const DevRow = ({ label, value, isLink }: { label: string, value: string, isLink?: boolean }) => (
    <TouchableOpacity 
      style={styles.devRow} 
      disabled={!isLink}
      onPress={() => isLink && Linking.openURL(value.includes('@') ? `mailto:${value}` : `https://${value}`)}
    >
      <Text style={[styles.devLabel, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.devValue, { color: isLink ? colors.primary : colors.text }]}>{value}</Text>
    </TouchableOpacity>
  );

  const TechBadge = ({ label }: { label: string }) => (
    <View style={[styles.techBadge, { backgroundColor: colors.surfaceVariant }]}>
      <Text style={[styles.techText, { color: colors.textSecondary }]}>{label}</Text>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Tentang Aplikasi</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.logoSection}>
          <View style={[styles.logoContainer, { backgroundColor: colors.primary }]}>
            <Ionicons name="school" size={60} color="#FFFFFF" />
          </View>
          <Text style={[styles.appName, { color: colors.text }]}>SekolahKu</Text>
          <Text style={[styles.appVersion, { color: colors.textSecondary }]}>Versi 1.0.0 (Stable)</Text>
        </View>

        <GlassCard style={styles.infoCard}>
          <Text style={[styles.description, { color: colors.textSecondary }]}>
            SekolahKu adalah platform manajemen sekolah digital yang dirancang untuk memudahkan interaksi antara sekolah, guru, siswa, dan orang tua. 
            Aplikasi ini membantu siswa untuk memantau perkembangan akademik, jadwal, dan kedisiplinan secara real-time.
          </Text>
        </GlassCard>

        <View style={styles.menuSection}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Informasi Pengembang</Text>
          <GlassCard style={styles.devCard}>
            <DevRow label="Pengembang" value="Tim IT SekolahKu" />
            <View style={[styles.divider, { backgroundColor: colors.divider }]} />
            <DevRow label="Website" value="www.sekolahku.id" isLink />
            <View style={[styles.divider, { backgroundColor: colors.divider }]} />
            <DevRow label="Email Support" value="support@sekolahku.id" isLink />
          </GlassCard>
        </View>

        <View style={styles.menuSection}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Teknologi</Text>
          <View style={styles.techGrid}>
            <TechBadge label="React Native" />
            <TechBadge label="Expo" />
            <TechBadge label="TypeScript" />
            <TechBadge label="Node.js" />
          </View>
        </View>

        <Text style={[styles.copyright, { color: colors.textMuted }]}>
          © 2026 SekolahKu Indonesia.{"\n"}Hak Cipta Dilindungi Undang-Undang.
        </Text>
        
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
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
    paddingHorizontal: Spacing.lg,
  },
  logoSection: {
    alignItems: 'center',
    marginVertical: 40,
  },
  logoContainer: {
    width: 120,
    height: 120,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.md,
  },
  appName: {
    fontSize: 28,
    fontWeight: '900',
    marginTop: Spacing.md,
    letterSpacing: 0.5,
  },
  appVersion: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  infoCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.xl,
  },
  description: {
    fontSize: 15,
    lineHeight: 24,
    textAlign: 'center',
  },
  menuSection: {
    marginTop: Spacing.xl,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: Spacing.sm,
    marginLeft: 4,
  },
  devCard: {
    padding: 0,
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
  },
  devRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
  },
  devLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  devValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  divider: {
    height: 1,
  },
  techGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  techBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  techText: {
    fontSize: 12,
    fontWeight: '700',
  },
  copyright: {
    textAlign: 'center',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 40,
  },
});
