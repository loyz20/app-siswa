import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity, SafeAreaView, Alert, Platform, Modal, Dimensions, Image } from 'react-native';
import { api } from '@/lib/api';
import { storage } from '@/lib/storage';
import { useRouter } from 'expo-router';
import { Colors, Spacing, Typography, BorderRadius, Shadows } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { GlassCard } from '@/components/premium/GlassCard';
import { PrimaryButton } from '@/components/premium/PrimaryButton';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import * as Device from 'expo-device';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImageManipulator from 'expo-image-manipulator';

interface AttendanceItem {
  id: string;
  mata_pelajaran: string;
  tanggal: string;
  status: 'Hadir' | 'Izin' | 'Sakit' | 'Alpa';
  catatan: string;
  jam_masuk?: string;
  jam_keluar?: string;
  status_masuk?: string;
  distance_masuk?: number;
}

interface AttendanceSummary {
  hadir: number;
  izin: number;
  sakit: number;
  alpa: number;
  total: number;
}

interface SchoolInfo {
  id: string;
  nama: string;
  lintang: number;
  bujur: number;
  radius_presensi: number;
}

export default function AttendanceScreen() {
  const router = useRouter();
  const colorScheme = (useColorScheme() ?? 'light') as 'light' | 'dark';
  const colors = Colors[colorScheme];

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [data, setData] = useState<{
    history: AttendanceItem[];
    summary: AttendanceSummary;
    today?: any;
    school?: SchoolInfo;
    settings?: {
      jam_masuk_mulai: string;
      jam_masuk_akhir: string;
      jam_pulang_mulai: string;
      jam_pulang_akhir: string;
      hari_kerja: string[];
    };
    isLibur?: boolean;
  } | null>(null);

  const [location, setLocation] = useState<(Location.LocationObject & { mocked?: boolean }) | null>(null);
  const [distance, setDistance] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isBlocked, setIsBlocked] = useState(false);

  const [permission, requestPermission] = useCameraPermissions();
  const [showCamera, setShowCamera] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [absensiType, setAbsensiType] = useState<'masuk' | 'keluar' | null>(null);
  const cameraRef = useRef<CameraView>(null);

  const styles = React.useMemo(() => createStyles(colors, colorScheme), [colors, colorScheme]);

  useEffect(() => {
    loadData();
    requestLocationPermission();
  }, []);

  const requestLocationPermission = async () => {
    let { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      setErrorMsg('Izin lokasi diperlukan untuk presensi GPS');
      return;
    }

    try {
      let loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      }) as any;
      setLocation(loc);

      if (loc.mocked) {
        setIsBlocked(true);
      }
    } catch (err) {
      setErrorMsg('Gagal mendapatkan lokasi');
    }
  };

  const loadData = async () => {
    try {
      const res = await api.get<any>('/siswa/attendance');
      setData(res.data.data);

      // If we have school data and location, calculate distance
      if (res.data.data.school && location) {
        calculateClientDistance(location.coords.latitude, location.coords.longitude, res.data.data.school);
      }
    } catch (err) {
      console.error('Failed to load attendance:', err);
    } finally {
      setLoading(false);
    }
  };

  const calculateClientDistance = (lat: number, lon: number, school: SchoolInfo) => {
    const R = 6371e3; // meters
    const phi1 = (lat * Math.PI) / 180;
    const phi2 = (school.lintang * Math.PI) / 180;
    const deltaPhi = ((school.lintang - lat) * Math.PI) / 180;
    const deltaLambda = ((school.bujur - lon) * Math.PI) / 180;

    const a = Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
      Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const d = R * c;
    setDistance(Math.round(d));
  };

  useEffect(() => {
    if (location && data?.school) {
      calculateClientDistance(location.coords.latitude, location.coords.longitude, data.school);
    }
  }, [location, data?.school]);

  const handleCheckIn = async () => {
    if (!permission?.granted) {
      const { granted } = await requestPermission();
      if (!granted) {
        Alert.alert('Izin Ditolak', 'Izin kamera diperlukan untuk presensi selfie.');
        return;
      }
    }
    setAbsensiType('masuk');
    setShowCamera(true);
  };

  const processCheckIn = async (photoBase64: string) => {
    if (!photoBase64) {
      Alert.alert('Error', 'Foto selfie tidak ditemukan. Silakan ambil foto ulang.');
      return;
    }
    if (!location) {
      Alert.alert('Error', 'Lokasi belum didapatkan. Pastikan GPS aktif.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await storage.getUser();
      const photoData = (photoBase64 || '').trim();
      
      // DEBUG: Cek panjang data sebelum dikirim
      console.log('Sending photo to server, length:', photoData.length);
      if (photoData.length < 100) {
        Alert.alert('Debug', 'Karakter foto terlalu pendek: ' + photoData.length);
      }

      const res = await api.post('/absensi/masuk', {
        peserta_didik_id: user.ref_id,
        sekolah_id: user.sekolah_id,
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        is_mock_location: location.mocked,
        foto: photoData,
      });

      Alert.alert('Sukses', 'Presensi masuk berhasil dicatat.');
      setCapturedImage(null);
      setShowCamera(false);
      loadData();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Gagal mencatat presensi';
      Alert.alert('Gagal', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckOut = async () => {
    if (!permission?.granted) {
      const { granted } = await requestPermission();
      if (!granted) {
        Alert.alert('Izin Ditolak', 'Izin kamera diperlukan untuk presensi selfie.');
        return;
      }
    }
    setAbsensiType('keluar');
    setShowCamera(true);
  };

  const processCheckOut = async (photoBase64: string) => {
    if (!photoBase64) {
      Alert.alert('Error', 'Foto selfie tidak ditemukan. Silakan ambil foto ulang.');
      return;
    }
    if (!location) {
      Alert.alert('Error', 'Lokasi belum didapatkan. Pastikan GPS aktif.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await storage.getUser();
      const photoData = (photoBase64 || '').trim();

      // DEBUG: Cek panjang data sebelum dikirim
      console.log('Sending photo to server, length:', photoData.length);
      if (photoData.length < 100) {
        Alert.alert('Debug', 'Karakter foto terlalu pendek: ' + photoData.length);
      }

      await api.post('/absensi/keluar', {
        peserta_didik_id: user.ref_id,
        sekolah_id: user.sekolah_id,
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        is_mock_location: location.mocked,
        foto: photoData,
      });

      Alert.alert('Sukses', 'Presensi keluar berhasil dicatat.');
      setCapturedImage(null);
      setShowCamera(false);
      loadData();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Gagal mencatat presensi';
      Alert.alert('Gagal', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const takePicture = async () => {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.5,
          base64: true,
        });

        if (!photo) return;
        console.log('Photo captured at URI:', photo.uri);

        try {
          // Manipulate image (resize & compress) - also guarantees base64 output
          const manipulated = await ImageManipulator.manipulateAsync(
            photo.uri,
            [{ resize: { width: 600 } }],
            { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG, base64: true }
          );
          
          if (manipulated.base64) {
            console.log('Photo successfully converted to base64, length:', manipulated.base64.length);
            setCapturedImage(`data:image/jpeg;base64,${manipulated.base64}`);
          } else {
            throw new Error('ImageManipulator failed to return base64');
          }
        } catch (manipError) {
          console.error('Image processing failed:', manipError);
          // Last resort fallback using raw photo if available
          if (photo.base64) {
            setCapturedImage(`data:image/jpeg;base64,${photo.base64}`);
          } else {
            Alert.alert('Error', 'Gagal memproses foto selfie. Silakan coba lagi.');
          }
        }
      } catch (e) {
        console.error('Failed to take picture:', e);
        Alert.alert('Error', 'Gagal mengambil foto');
      }
    }
  };

  const summary = data?.summary;
  const history = data?.history || [];
  const today = data?.today;
  const school = data?.school;
  const isWithinRadius = distance !== null && school && distance <= school.radius_presensi;

  const canCheckOut = React.useMemo(() => {
    if (!data?.settings?.jam_pulang_mulai) return false;
    
    const now = new Date();
    const [h, m] = data.settings.jam_pulang_mulai.split(':').map(Number);
    const checkoutTime = new Date();
    checkoutTime.setHours(h, m, 0, 0);
    
    return now >= checkoutTime;
  }, [data?.settings]);

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (isBlocked) {
    return (
      <View style={[styles.blockedContainer, { backgroundColor: colors.background }]}>
        <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
        <View style={styles.blockedIconCircle}>
          <Ionicons name="shield-checkmark" size={80} color="#EF4444" />
        </View>
        <Text style={[styles.blockedTitle, { color: colors.text }]}>Keamanan Terdeteksi</Text>
        <Text style={[styles.blockedSubtitle, { color: colors.textSecondary }]}>
          Aplikasi mendeteksi penggunaan <Text style={{ fontWeight: 'bold', color: '#EF4444' }}>Mock Location</Text> atau <Text style={{ fontWeight: 'bold', color: '#EF4444' }}>Opsi Pengembang</Text> yang aktif.
        </Text>
        <View style={styles.instructionBox}>
          <Text style={[styles.instructionText, { color: colors.text }]}>
            1. Buka Pengaturan HP{"\n"}
            2. Cari "Opsi Pengembang"{"\n"}
            3. Matikan "Pilih Aplikasi Lokasi Palsu"{"\n"}
            4. Atau matikan "Opsi Pengembang" sepenuhnya
          </Text>
        </View>
        <PrimaryButton
          title="Coba Lagi"
          onPress={() => {
            setIsBlocked(false);
            requestLocationPermission();
          }}
          style={styles.retryButton}
        />
        <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 20 }}>
          <Text style={{ color: colors.primary, fontWeight: '700' }}>Kembali</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (data?.isLibur) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="chevron-back" size={28} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Presensi GPS</Text>
          <View style={{ width: 44 }} />
        </View>

        <View style={[styles.centerContent, { flex: 1, paddingHorizontal: 30 }]}>
          <View style={[styles.blockedIconBox, { backgroundColor: 'rgba(59, 130, 246, 0.1)', marginBottom: 25 }]}>
            <Ionicons name="calendar" size={80} color="#3B82F6" />
          </View>
          <Text style={[styles.blockedTitle, { color: colors.text, textAlign: 'center' }]}>Hari Libur</Text>
          <Text style={[styles.blockedText, { color: colors.textSecondary, textAlign: 'center', marginTop: 10, lineHeight: 22 }]}>
            Hari ini adalah hari libur atau bukan hari kerja sekolah. Anda tidak perlu melakukan presensi GPS hari ini. Selamat beristirahat!
          </Text>
          <PrimaryButton 
            title="Kembali ke Beranda" 
            onPress={() => router.back()} 
            style={{ width: '100%', marginTop: 40 }}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Kehadiran</Text>
        <TouchableOpacity onPress={loadData} style={styles.backButton}>
          <Ionicons name="refresh-outline" size={24} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* GPS Presensi Card */}
        <View style={styles.presensiContainer}>
          <GlassCard style={styles.gpsCard}>
            <View style={styles.gpsHeader}>
              <View style={[styles.gpsIconBox, { backgroundColor: isWithinRadius ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)' }]}>
                <Ionicons
                  name={isWithinRadius ? "location" : "location-outline"}
                  size={24}
                  color={isWithinRadius ? "#10B981" : "#EF4444"}
                />
              </View>
              <View style={styles.gpsInfoBox}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={[styles.gpsTitle, { color: colors.text }]}>Presensi GPS</Text>
                  {today?.status_masuk === 'Terlambat' && (
                    <View style={[styles.statusBadgeSmall, { backgroundColor: 'rgba(245, 158, 11, 0.1)', borderColor: '#F59E0B', borderWidth: 1, marginLeft: 0 }]}>
                      <Text style={[styles.statusTextSmall, { color: '#F59E0B', fontSize: 10 }]}>TERLAMBAT</Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.gpsStatus, { color: isWithinRadius ? "#10B981" : "#EF4444" }]}>
                  {distance !== null ? `${distance}m dari sekolah` : 'Mencari lokasi...'}
                </Text>
              </View>
            </View>

            <View style={styles.radiusValidation}>
              <View style={[styles.radiusBar, { backgroundColor: colors.divider }]}>
                <View style={[
                  styles.radiusProgress,
                  {
                    width: distance !== null && school ? `${Math.min((distance / (school.radius_presensi * 2)) * 100, 100)}%` : '0%',
                    backgroundColor: isWithinRadius ? "#10B981" : "#EF4444"
                  }
                ]} />
              </View>
              <Text style={[styles.radiusText, { color: colors.textSecondary }]}>
                Radius aman: {school?.radius_presensi || 100}m
              </Text>
            </View>

            {location?.mocked && (
              <View style={styles.warningBox}>
                <Ionicons name="warning" size={16} color="#EF4444" />
                <Text style={styles.warningText}>Fake GPS Terdeteksi! Presensi akan ditolak.</Text>
              </View>
            )}

            <View style={styles.actionGrid}>
              <TouchableOpacity
                style={[
                  styles.actionButton,
                  { backgroundColor: colors.primary, opacity: (!isWithinRadius || !!today?.jam_masuk || submitting) ? 0.5 : 1 }
                ]}
                disabled={!isWithinRadius || !!today?.jam_masuk || submitting}
                onPress={handleCheckIn}
              >
                {submitting ? <ActivityIndicator color="#FFF" /> : (
                  <>
                    <Ionicons name="log-in-outline" size={20} color="#FFF" />
                    <Text style={styles.actionButtonText}>{today?.jam_masuk ? 'Sudah Masuk' : 'Masuk'}</Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.actionButton,
                  { backgroundColor: "#F59E0B", opacity: (!isWithinRadius || !today?.jam_masuk || !!today?.jam_keluar || !canCheckOut || submitting) ? 0.5 : 1 }
                ]}
                //disabled={!isWithinRadius || !today?.jam_masuk || !!today?.jam_keluar || !canCheckOut || submitting}
                onPress={handleCheckOut}
              >
                {submitting ? <ActivityIndicator color="#FFF" /> : (
                  <>
                    <Ionicons name="log-out-outline" size={20} color="#FFF" />
                    <Text style={styles.actionButtonText}>{today?.jam_keluar ? 'Sudah Pulang' : 'Pulang'}</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            {!canCheckOut && today?.jam_masuk && !today?.jam_keluar && (
              <View style={styles.infoBox}>
                <Ionicons name="time-outline" size={14} color={colors.primary} />
                <Text style={[styles.infoText, { color: colors.textSecondary }]}>
                  Presensi pulang hanya tersedia setelah pukul {data?.settings?.jam_pulang_mulai.substring(0, 5) || '14:30'}.
                </Text>
              </View>
            )}

            {!today?.jam_masuk && data?.settings?.jam_masuk_akhir && (
              <View style={[styles.infoBox, { backgroundColor: 'rgba(245, 158, 11, 0.05)' }]}>
                <Ionicons name="alert-circle-outline" size={14} color="#F59E0B" />
                <Text style={[styles.infoText, { color: colors.textSecondary }]}>
                  Batas jam masuk sekolah adalah pukul <Text style={{ fontWeight: 'bold', color: '#F59E0B' }}>{data.settings.jam_masuk_akhir.substring(0, 5)}</Text>.
                </Text>
              </View>
            )}
          </GlassCard>
        </View>

        {/* Summary Card */}
        <View style={styles.mainScoreContainer}>
          <GlassCard style={styles.summaryCard}>
            <View style={styles.summaryTop}>
              <View>
                <Text style={styles.summaryLabel}>Persentase Kehadiran</Text>
                <Text style={styles.poinValue}>
                  {summary?.total ? Math.round((summary.hadir / summary.total) * 100) : 0}%
                </Text>
              </View>
              <View style={[styles.statusBadge, {
                backgroundColor: 'rgba(16, 185, 129, 0.2)',
                borderColor: '#10B981',
                borderWidth: 1
              }]}>
                <Text style={[styles.statusText, { color: '#10B981' }]}>Aktif</Text>
              </View>
            </View>

            <View style={styles.statsGrid}>
              <View style={styles.statMiniBox}>
                <Text style={[styles.statMiniNumber, { color: '#10B981' }]}>{summary?.hadir || 0}</Text>
                <Text style={styles.statMiniLabel}>Hadir</Text>
              </View>
              <View style={styles.statMiniDivider} />
              <View style={styles.statMiniBox}>
                <Text style={[styles.statMiniNumber, { color: '#F59E0B' }]}>{summary?.izin || 0}</Text>
                <Text style={styles.statMiniLabel}>Izin</Text>
              </View>
              <View style={styles.statMiniDivider} />
              <View style={styles.statMiniBox}>
                <Text style={[styles.statMiniNumber, { color: '#3B82F6' }]}>{summary?.sakit || 0}</Text>
                <Text style={styles.statMiniLabel}>Sakit</Text>
              </View>
              <View style={styles.statMiniDivider} />
              <View style={styles.statMiniBox}>
                <Text style={[styles.statMiniNumber, { color: '#EF4444' }]}>{summary?.alpa || 0}</Text>
                <Text style={styles.statMiniLabel}>Alpa</Text>
              </View>
            </View>
          </GlassCard>
        </View>

        {/* History List */}
        <View style={styles.listContainer}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Riwayat Kehadiran</Text>
          {history.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="calendar-clear-outline" size={64} color={colors.textSecondary} style={{ marginBottom: 20 }} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>Belum Ada Riwayat</Text>
              <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>Riwayat kehadiran Anda akan muncul di sini setelah guru melakukan absensi.</Text>
            </View>
          ) : (
            history.map((item) => (
              <View key={item.id} style={[styles.cardWrapper, { borderLeftColor: getStatusColor(item.status || item.status_masuk) }]}>
                <GlassCard style={styles.itemCard}>
                  <View style={styles.itemHeader}>
                    <View style={styles.itemTitleGroup}>
                      <Text style={styles.itemTitle}>{item.mata_pelajaran || 'Presensi Harian'}</Text>
                      <View style={styles.footerInfo}>
                        <Ionicons name="calendar-outline" size={14} color={colors.textSecondary} />
                        <Text style={styles.footerText}>{new Date(item.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</Text>
                      </View>
                    </View>
                    <View style={[styles.statusBadgeSmall, { backgroundColor: getStatusBg(item.status || item.status_masuk), borderColor: getStatusColor(item.status || item.status_masuk), borderWidth: 1 }]}>
                      <Text style={[styles.statusTextSmall, { color: getStatusColor(item.status || item.status_masuk) }]}>{item.status || item.status_masuk}</Text>
                    </View>
                  </View>

                  {/* Daily times if available */}
                  {(item.jam_masuk || item.jam_keluar) && (
                    <View style={styles.timeInfoRow}>
                      <View style={styles.timeBox}>
                        <Text style={styles.timeLabel}>Masuk</Text>
                        <Text style={[styles.timeValue, { color: colors.text }]}>
                          {item.jam_masuk ? new Date(item.jam_masuk).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '--:--'}
                        </Text>
                      </View>
                      <View style={styles.timeDivider} />
                      <View style={styles.timeBox}>
                        <Text style={styles.timeLabel}>Keluar</Text>
                        <Text style={[styles.timeValue, { color: colors.text }]}>
                          {item.jam_keluar ? new Date(item.jam_keluar).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '--:--'}
                        </Text>
                      </View>
                    </View>
                  )}

                  {item.catatan ? (
                    <View style={styles.noteContainer}>
                      <Text style={styles.noteText}>"{item.catatan}"</Text>
                    </View>
                  ) : null}
                </GlassCard>
              </View>
            ))
          )}
        </View>
        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Camera Modal */}
      <Modal visible={showCamera} animationType="slide">
        <View style={styles.cameraContainer}>
          {!capturedImage ? (
            <CameraView
              style={styles.camera}
              facing="front"
              ref={cameraRef}
            >
              <View style={styles.cameraOverlay}>
                <View style={styles.faceGuide} />
                <Text style={styles.cameraGuideText}>Posisikan wajah Anda di dalam kotak</Text>

                <View style={styles.cameraControls}>
                  <TouchableOpacity
                    style={styles.closeCameraButton}
                    onPress={() => setShowCamera(false)}
                  >
                    <Ionicons name="close" size={30} color="#FFF" />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.captureButton}
                    onPress={takePicture}
                  >
                    <View style={styles.captureButtonInner} />
                  </TouchableOpacity>

                  <View style={{ width: 40 }} />
                </View>
              </View>
            </CameraView>
          ) : (
            <View style={styles.previewContainer}>
              <Image source={{ uri: capturedImage }} style={styles.previewImage} />
              <View style={styles.previewControls}>
                <TouchableOpacity
                  style={[styles.previewButton, { backgroundColor: 'rgba(255,255,255,0.2)' }]}
                  onPress={() => setCapturedImage(null)}
                >
                  <Text style={styles.previewButtonText}>Ulangi</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.previewButton, { backgroundColor: colors.primary }]}
                  onPress={() => {
                    if (absensiType === 'masuk') processCheckIn(capturedImage);
                    else if (absensiType === 'keluar') processCheckOut(capturedImage);
                  }}
                  disabled={submitting}
                >
                  {submitting ? (
                    <ActivityIndicator color="#FFF" />
                  ) : (
                    <Text style={styles.previewButtonText}>Kirim Presensi</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const getStatusColor = (status: string) => {
  switch (status) {
    case 'Hadir': return '#10B981';
    case 'Terlambat': return '#F59E0B';
    case 'Izin': return '#F59E0B';
    case 'Sakit': return '#3B82F6';
    case 'Alpa': return '#EF4444';
    default: return '#6B7280';
  }
};

const getStatusBg = (status: string) => {
  switch (status) {
    case 'Hadir': return 'rgba(16, 185, 129, 0.1)';
    case 'Terlambat': return 'rgba(245, 158, 11, 0.1)';
    case 'Izin': return 'rgba(245, 158, 11, 0.1)';
    case 'Sakit': return 'rgba(59, 130, 246, 0.1)';
    case 'Alpa': return 'rgba(239, 68, 68, 0.1)';
    default: return 'rgba(107, 114, 128, 0.1)';
  }
};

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
  presensiContainer: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  gpsCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.xl,
  },
  gpsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  gpsIconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  gpsInfoBox: {
    flex: 1,
  },
  gpsTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  gpsStatus: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  radiusValidation: {
    marginBottom: Spacing.md,
  },
  radiusBar: {
    height: 6,
    borderRadius: 3,
    width: '100%',
    overflow: 'hidden',
    marginBottom: 6,
  },
  radiusProgress: {
    height: '100%',
  },
  radiusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    padding: 8,
    borderRadius: 8,
    marginBottom: Spacing.md,
    gap: 8,
  },
  warningText: {
    fontSize: 11,
    color: '#EF4444',
    fontWeight: '700',
  },
  actionGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    ...Shadows.sm,
  },
  actionButtonText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
  },
  mainScoreContainer: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(59, 130, 246, 0.05)',
    padding: 10,
    borderRadius: 12,
    marginTop: Spacing.md,
    gap: 8,
  },
  infoText: {
    fontSize: 12,
    fontWeight: '500',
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
  listContainer: {
    paddingHorizontal: Spacing.lg,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: Spacing.md,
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
    alignItems: 'center',
  },
  itemTitleGroup: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  statusBadgeSmall: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginLeft: 10,
  },
  statusTextSmall: {
    fontWeight: '800',
    fontSize: 12,
  },
  footerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
  blockedContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  blockedIconCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  blockedTitle: {
    fontSize: 24,
    fontWeight: '900',
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  blockedSubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: Spacing.xl,
    paddingHorizontal: 20,
  },
  instructionBox: {
    width: '100%',
    backgroundColor: colorScheme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.03)',
    padding: Spacing.lg,
    borderRadius: BorderRadius.xl,
    marginBottom: Spacing.xl,
  },
  instructionText: {
    fontSize: 13,
    lineHeight: 24,
    fontWeight: '500',
  },
  retryButton: {
    width: '100%',
  },
  cameraContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 50,
  },
  faceGuide: {
    width: 250,
    height: 320,
    borderWidth: 2,
    borderColor: '#FFF',
    borderRadius: 125,
    borderStyle: 'dashed',
    marginTop: 50,
  },
  cameraGuideText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  cameraControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 40,
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButtonInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFF',
  },
  closeCameraButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  previewImage: {
    flex: 1,
    resizeMode: 'cover',
  },
  previewControls: {
    position: 'absolute',
    bottom: 40,
    flexDirection: 'row',
    width: '100%',
    paddingHorizontal: 20,
    justifyContent: 'space-between',
    gap: 15,
  },
  previewButton: {
    flex: 1,
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  },
  timeInfoRow: {
    flexDirection: 'row',
    marginTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: colorScheme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)',
    paddingTop: Spacing.md,
  },
  timeBox: {
    flex: 1,
    alignItems: 'center',
  },
  timeLabel: {
    fontSize: 10,
    color: colors.textSecondary,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  timeValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  timeDivider: {
    width: 1,
    height: 20,
    backgroundColor: colorScheme === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)',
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
