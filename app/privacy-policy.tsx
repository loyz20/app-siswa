import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Spacing, Typography, BorderRadius } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { GlassCard } from '@/components/premium/GlassCard';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';

export default function PrivacyPolicyScreen() {
  const router = useRouter();
  const colorScheme = (useColorScheme() ?? 'light') as 'light' | 'dark';
  const colors = Colors[colorScheme];

  const styles = React.useMemo(() => createStyles(colors), [colors]);

  // Helper Components
  const Section = ({ title, children }: { title: string, children: React.ReactNode }) => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>{title}</Text>
      {children}
    </View>
  );

  const BulletPoint = ({ text }: { text: string }) => (
    <View style={styles.bulletRow}>
      <View style={[styles.bullet, { backgroundColor: colors.primary }]} />
      <Text style={[styles.bulletText, { color: colors.textSecondary }]}>{text}</Text>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Kebijakan Privasi</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.cardContainer}>
          <GlassCard style={styles.policyCard}>
            <Text style={[styles.lastUpdated, { color: colors.textSecondary }]}>Terakhir diperbarui: 13 Mei 2026</Text>
            
            <Section title="1. Pendahuluan">
              <Text style={[styles.text, { color: colors.textSecondary }]}>
                SekolahKu berkomitmen untuk melindungi privasi Anda. Kebijakan Privasi ini menjelaskan bagaimana kami mengumpulkan, menggunakan, dan melindungi informasi pribadi Anda saat menggunakan aplikasi SekolahKu Siswa.
              </Text>
            </Section>

            <Section title="2. Informasi yang Kami Kumpulkan">
              <BulletPoint text="Data Identitas: Nama lengkap, NISN, dan foto profil." />
              <BulletPoint text="Data Akademik: Nilai, jadwal pelajaran, dan riwayat kehadiran." />
              <BulletPoint text="Data Kedisiplinan: Catatan pelanggaran dan prestasi siswa." />
              <BulletPoint text="Data Perangkat: Informasi teknis tentang perangkat yang Anda gunakan untuk mengakses aplikasi." />
            </Section>

            <Section title="3. Penggunaan Informasi">
              <Text style={[styles.text, { color: colors.textSecondary }]}>
                Kami menggunakan informasi yang dikumpulkan untuk:
              </Text>
              <BulletPoint text="Menampilkan informasi akademik secara personal." />
              <BulletPoint text="Mengirimkan notifikasi terkait kegiatan sekolah." />
              <BulletPoint text="Meningkatkan fungsionalitas dan pengalaman pengguna aplikasi." />
              <BulletPoint text="Memastikan keamanan akun Anda." />
            </Section>

            <Section title="4. Keamanan Data">
              <Text style={[styles.text, { color: colors.textSecondary }]}>
                Kami menerapkan langkah-langkah keamanan teknis dan organisasional yang ketat untuk melindungi data Anda dari akses, pengungkapan, atau modifikasi yang tidak sah. Data Anda disimpan dalam server yang aman dengan enkripsi standar industri.
              </Text>
            </Section>

            <Section title="5. Hak Anda">
              <Text style={[styles.text, { color: colors.textSecondary }]}>
                Anda memiliki hak untuk mengakses data Anda, meminta perbaikan jika ada kesalahan, dan menghubungi administrator sekolah terkait penggunaan data pribadi Anda.
              </Text>
            </Section>

            <Section title="6. Perubahan Kebijakan">
              <Text style={[styles.text, { color: colors.textSecondary }]}>
                Kami dapat memperbarui Kebijakan Privasi ini sewaktu-waktu. Perubahan akan diberitahukan melalui aplikasi atau pengumuman resmi sekolah.
              </Text>
            </Section>

            <View style={styles.footerSpace} />
          </GlassCard>
        </View>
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
  },
  cardContainer: {
    padding: Spacing.lg,
  },
  policyCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.xl,
  },
  lastUpdated: {
    fontSize: 12,
    fontStyle: 'italic',
    marginBottom: Spacing.xl,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: Spacing.sm,
  },
  text: {
    fontSize: 14,
    lineHeight: 22,
  },
  bulletRow: {
    flexDirection: 'row',
    marginTop: 8,
    paddingRight: 10,
  },
  bullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 8,
    marginRight: 10,
  },
  bulletText: {
    fontSize: 14,
    lineHeight: 22,
    flex: 1,
  },
  footerSpace: {
    height: 20,
  },
});
