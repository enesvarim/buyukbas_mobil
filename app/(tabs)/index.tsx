import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/constants/Colors';
import { useAuth } from '@/context/AuthContext';
import { hayvansApi, healthAlertsApi, sensorReadingsApi, sensorsApi } from '@/services/api';
import { useRouter } from 'expo-router';

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  const day = String(d.getDate()).padStart(2, '0');
  const mon = String(d.getMonth() + 1).padStart(2, '0');
  const hr = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${day}/${mon} ${hr}:${min}`;
}

const SEVERITY_CONFIG: Record<string, { color: string; bg: string; label: string; icon: string }> = {
  high: { color: COLORS.danger, bg: COLORS.dangerBg, label: 'Ciddi', icon: 'alert-circle' },
  medium: { color: COLORS.warning, bg: COLORS.warningBg, label: 'Orta', icon: 'warning' },
  low: { color: COLORS.primary, bg: COLORS.primaryBg, label: 'Düşük', icon: 'information-circle' },
};

interface StatCardProps {
  label: string;
  value: string | number;
  icon: string;
  iconBg: string;
  iconColor: string;
  onPress?: () => void;
}

function StatCard({ label, value, icon, iconBg, iconColor, onPress }: StatCardProps) {
  return (
    <TouchableOpacity
      style={styles.statCard}
      activeOpacity={onPress ? 0.7 : 1}
      onPress={onPress}
    >
      <View style={[styles.statIcon, { backgroundColor: iconBg }]}>
        <Ionicons name={icon as any} size={22} color={iconColor} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function DashboardScreen() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [totalAnimals, setTotalAnimals] = useState(0);
  const [unresolvedAlerts, setUnresolvedAlerts] = useState<any[]>([]);
  const [activeSensors, setActiveSensors] = useState(0);
  const [latestReadings, setLatestReadings] = useState<{ temp: number | null; hum: number | null }>({
    temp: null,
    hum: null,
  });

  const loadData = useCallback(async () => {
    try {
      const [hayvansRes, alertsRes, sensorsRes] = await Promise.allSettled([
        hayvansApi.getAll(),
        healthAlertsApi.getUnresolved(),
        sensorsApi.getAll(),
      ]);

      if (hayvansRes.status === 'fulfilled') {
        setTotalAnimals((hayvansRes.value.data || []).length);
      }
      if (alertsRes.status === 'fulfilled') {
        setUnresolvedAlerts(alertsRes.value.data || []);
      }
      if (sensorsRes.status === 'fulfilled') {
        const sensors = sensorsRes.value.data || [];
        const active = sensors.filter((s: any) => s.isActive).length;
        setActiveSensors(active);

        // Fetch today's readings for latest values
        if (sensors.length > 0) {
          const today = new Date().toISOString().split('T')[0];
          try {
            const readRes = await sensorReadingsApi.getByDateRange(today, today);
            const readings: any[] = readRes.data || [];
            const tempReads = readings.filter((r: any) =>
              r.readingType?.toLowerCase().includes('sıcaklık') ||
              r.readingType?.toLowerCase().includes('sicaklik') ||
              r.readingType?.toLowerCase().includes('temperature')
            );
            const humReads = readings.filter((r: any) =>
              r.readingType?.toLowerCase().includes('nem') ||
              r.readingType?.toLowerCase().includes('humidity')
            );

            setLatestReadings({
              temp: tempReads.length > 0 ? parseFloat(tempReads[tempReads.length - 1].value) : null,
              hum: humReads.length > 0 ? parseFloat(humReads[humReads.length - 1].value) : null,
            });
          } catch {}
        }
      }
    } catch {}
  }, []);

  const initialize = useCallback(async () => {
    setLoading(true);
    await loadData();
    setLoading(false);
  }, [loadData]);

  useEffect(() => {
    initialize();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  const handleLogout = async () => {
    await logout();
  };

  const recentAlerts = unresolvedAlerts.slice(0, 3);

  const getSeverity = (s: string) => SEVERITY_CONFIG[s?.toLowerCase()] || SEVERITY_CONFIG.low;

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Yükleniyor...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={COLORS.primary}
          colors={[COLORS.primary]}
        />
      }
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>
            Merhaba, {user?.userName || 'Kullanıcı'} 👋
          </Text>
          <Text style={styles.headerSub}>Çiftlik durumunuza genel bakış</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color={COLORS.textMuted} />
        </TouchableOpacity>
      </View>

      {/* Stat Cards */}
      <View style={styles.statsRow}>
        <StatCard
          label="Hayvan"
          value={totalAnimals}
          icon="paw"
          iconBg={COLORS.primaryBg}
          iconColor={COLORS.primary}
          onPress={() => router.push('/(tabs)/hayvans')}
        />
        <StatCard
          label="Uyarı"
          value={unresolvedAlerts.length}
          icon="notifications"
          iconBg={unresolvedAlerts.length > 0 ? COLORS.dangerBg : COLORS.primaryBg}
          iconColor={unresolvedAlerts.length > 0 ? COLORS.danger : COLORS.primary}
          onPress={() => router.push('/(tabs)/alerts')}
        />
        <StatCard
          label="Sensör"
          value={activeSensors}
          icon="pulse"
          iconBg={COLORS.infoBg}
          iconColor={COLORS.info}
          onPress={() => router.push('/(tabs)/sensors')}
        />
      </View>

      {/* Sensor Live Values */}
      {(latestReadings.temp !== null || latestReadings.hum !== null) && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="thermometer-outline" size={16} color={COLORS.textMuted} /> Ortam Koşulları
          </Text>
          <View style={styles.sensorRow}>
            {latestReadings.temp !== null && (
              <View style={[styles.sensorCard, { borderLeftColor: COLORS.danger }]}>
                <Ionicons name="thermometer" size={24} color={COLORS.danger} />
                <Text style={styles.sensorValue}>{latestReadings.temp.toFixed(1)}°C</Text>
                <Text style={styles.sensorLabel}>Sıcaklık</Text>
              </View>
            )}
            {latestReadings.hum !== null && (
              <View style={[styles.sensorCard, { borderLeftColor: COLORS.info }]}>
                <Ionicons name="water" size={24} color={COLORS.info} />
                <Text style={styles.sensorValue}>{latestReadings.hum.toFixed(1)}%</Text>
                <Text style={styles.sensorLabel}>Nem</Text>
              </View>
            )}
          </View>
        </View>
      )}

      {/* Recent Alerts */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="alert-circle-outline" size={16} color={COLORS.textMuted} /> Son Uyarılar
          </Text>
          {unresolvedAlerts.length > 3 && (
            <TouchableOpacity onPress={() => router.push('/(tabs)/alerts')}>
              <Text style={styles.seeAll}>Tümünü Gör</Text>
            </TouchableOpacity>
          )}
        </View>

        {recentAlerts.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="checkmark-circle" size={40} color={COLORS.primary} />
            <Text style={styles.emptyText}>Aktif uyarı yok</Text>
            <Text style={styles.emptySubText}>Tüm hayvanlar normal görünüyor</Text>
          </View>
        ) : (
          recentAlerts.map((alert: any) => {
            const sev = getSeverity(alert.severity);
            return (
              <View key={alert.id} style={[styles.alertItem, { backgroundColor: sev.bg, borderLeftColor: sev.color }]}>
                <View style={styles.alertItemLeft}>
                  <Ionicons name={sev.icon as any} size={18} color={sev.color} />
                  <View style={styles.alertItemText}>
                    <Text style={[styles.alertSeverity, { color: sev.color }]}>{sev.label}</Text>
                    <Text style={styles.alertDesc} numberOfLines={2}>{alert.description}</Text>
                    <Text style={styles.alertDate}>
                      {alert.hayvan?.name && `${alert.hayvan.name} • `}
                      {formatDate(alert.createdAt)}
                    </Text>
                  </View>
                </View>
              </View>
            );
          })
        )}
      </View>

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Hızlı Erişim</Text>
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={styles.quickAction}
            onPress={() => router.push('/(tabs)/hayvans')}
          >
            <View style={[styles.quickIcon, { backgroundColor: COLORS.primaryBg }]}>
              <Ionicons name="paw" size={22} color={COLORS.primary} />
            </View>
            <Text style={styles.quickLabel}>Hayvanlar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.quickAction}
            onPress={() => router.push('/(tabs)/alerts')}
          >
            <View style={[styles.quickIcon, { backgroundColor: COLORS.dangerBg }]}>
              <Ionicons name="notifications" size={22} color={COLORS.danger} />
            </View>
            <Text style={styles.quickLabel}>Uyarılar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.quickAction}
            onPress={() => router.push('/(tabs)/sensors')}
          >
            <View style={[styles.quickIcon, { backgroundColor: COLORS.infoBg }]}>
              <Ionicons name="pulse" size={22} color={COLORS.info} />
            </View>
            <Text style={styles.quickLabel}>Sensörler</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 20, paddingBottom: 40 },
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: { color: COLORS.textMuted, fontSize: 14 },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
    paddingTop: 56,
  },
  greeting: { fontSize: 22, fontWeight: '700', color: COLORS.text },
  headerSub: { fontSize: 13, color: COLORS.textMuted, marginTop: 2 },
  logoutBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  // Stats
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statValue: { fontSize: 24, fontWeight: '800', color: COLORS.text },
  statLabel: { fontSize: 11, color: COLORS.textMuted, fontWeight: '600' },

  // Sensor
  sensorRow: { flexDirection: 'row', gap: 12 },
  sensorCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderLeftWidth: 3,
  },
  sensorValue: { fontSize: 26, fontWeight: '800', color: COLORS.text },
  sensorLabel: { fontSize: 12, color: COLORS.textMuted, fontWeight: '600' },

  // Section
  section: { marginBottom: 24 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textMuted,
    marginBottom: 12,
    letterSpacing: 0.3,
  },
  seeAll: { fontSize: 13, color: COLORS.primary, fontWeight: '600' },

  // Alerts
  alertItem: {
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    borderLeftWidth: 3,
  },
  alertItemLeft: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  alertItemText: { flex: 1 },
  alertSeverity: { fontSize: 11, fontWeight: '700', marginBottom: 2 },
  alertDesc: { fontSize: 13, color: COLORS.text, marginBottom: 4 },
  alertDate: { fontSize: 11, color: COLORS.textMuted },

  // Empty
  emptyBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  emptySubText: { fontSize: 13, color: COLORS.textMuted },

  // Quick Actions
  quickActions: { flexDirection: 'row', gap: 12 },
  quickAction: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  quickIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickLabel: { fontSize: 12, color: COLORS.textMuted, fontWeight: '600' },
});
