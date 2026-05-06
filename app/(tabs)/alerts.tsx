import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/constants/Colors';
import { healthAlertsApi } from '@/services/api';

interface HealthAlert {
  id: number;
  hayvanId: number;
  alertType: string;
  severity: string;
  description?: string;
  isResolved: boolean;
  createdAt: string;
  hayvan?: { name: string; earTag?: string };
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  const day = String(d.getDate()).padStart(2, '0');
  const mon = String(d.getMonth() + 1).padStart(2, '0');
  const yr = d.getFullYear();
  const hr = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${day}/${mon}/${yr}  ${hr}:${min}`;
}

const SEVERITY: Record<string, { color: string; bg: string; label: string; icon: string; borderColor: string }> = {
  high: {
    color: COLORS.danger,
    bg: COLORS.dangerBg,
    borderColor: COLORS.danger,
    label: 'Ciddi',
    icon: 'alert-circle',
  },
  medium: {
    color: COLORS.warning,
    bg: COLORS.warningBg,
    borderColor: COLORS.warning,
    label: 'Orta',
    icon: 'warning',
  },
  low: {
    color: COLORS.primary,
    bg: COLORS.primaryBg,
    borderColor: COLORS.primary,
    label: 'Düşük',
    icon: 'information-circle',
  },
};

function getSeverity(s: string) {
  return SEVERITY[s?.toLowerCase()] || SEVERITY.low;
}

function AlertCard({
  alert,
  onToggle,
}: {
  alert: HealthAlert;
  onToggle: (id: number, current: boolean) => void;
}) {
  const sev = getSeverity(alert.severity);

  return (
    <View style={[cardStyles.card, { borderLeftColor: sev.borderColor, backgroundColor: sev.bg }]}>
      <View style={cardStyles.topRow}>
        <View style={cardStyles.sevRow}>
          <Ionicons name={sev.icon as any} size={16} color={sev.color} />
          <Text style={[cardStyles.sevLabel, { color: sev.color }]}>{sev.label}</Text>
        </View>
        <Text style={cardStyles.alertType}>{alert.alertType}</Text>
      </View>

      {alert.hayvan && (
        <View style={cardStyles.animalRow}>
          <Ionicons name="paw-outline" size={13} color={COLORS.textMuted} />
          <Text style={cardStyles.animalName}>
            {alert.hayvan.name}
            {alert.hayvan.earTag ? ` (${alert.hayvan.earTag})` : ''}
          </Text>
        </View>
      )}

      {alert.description && (
        <Text style={cardStyles.desc}>{alert.description}</Text>
      )}

      <View style={cardStyles.footer}>
        <Text style={cardStyles.date}>{formatDate(alert.createdAt)}</Text>
        <TouchableOpacity
          style={[
            cardStyles.resolveBtn,
            alert.isResolved ? cardStyles.resolveBtnDone : { borderColor: sev.color },
          ]}
          onPress={() => onToggle(alert.id, alert.isResolved)}
          activeOpacity={0.7}
        >
          <Ionicons
            name={alert.isResolved ? 'checkmark-circle' : 'checkmark-circle-outline'}
            size={14}
            color={alert.isResolved ? COLORS.primary : sev.color}
          />
          <Text
            style={[
              cardStyles.resolveBtnText,
              { color: alert.isResolved ? COLORS.primary : sev.color },
            ]}
          >
            {alert.isResolved ? 'Çözüldü' : 'Çöz'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const cardStyles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    borderLeftWidth: 4,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sevRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  sevLabel: { fontSize: 12, fontWeight: '700' },
  alertType: {
    fontSize: 11,
    color: COLORS.textMuted,
    backgroundColor: COLORS.surface2,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    fontWeight: '600',
  },
  animalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 6,
  },
  animalName: { fontSize: 13, color: COLORS.text, fontWeight: '600' },
  desc: { fontSize: 13, color: COLORS.text, lineHeight: 18, marginBottom: 10 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  date: { fontSize: 11, color: COLORS.textMuted },
  resolveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  resolveBtnDone: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryBg,
  },
  resolveBtnText: { fontSize: 12, fontWeight: '600' },
});

type Tab = 'active' | 'all';

export default function AlertsScreen() {
  const [tab, setTab] = useState<Tab>('active');
  const [alerts, setAlerts] = useState<HealthAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadAlerts = useCallback(async () => {
    try {
      const res = await healthAlertsApi.getAll();
      setAlerts(res.data || []);
    } catch {
      Alert.alert('Hata', 'Uyarılar yüklenemedi');
    }
  }, []);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await loadAlerts();
      setLoading(false);
    })();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadAlerts();
    setRefreshing(false);
  }, [loadAlerts]);

  const handleToggle = useCallback(
    async (id: number, current: boolean) => {
      try {
        await healthAlertsApi.update(id, { isResolved: !current });
        setAlerts((prev) =>
          prev.map((a) => (a.id === id ? { ...a, isResolved: !current } : a))
        );
      } catch {
        Alert.alert('Hata', 'Güncelleme başarısız');
      }
    },
    []
  );

  const displayed = tab === 'active'
    ? alerts.filter((a) => !a.isResolved)
    : alerts;

  const activeCount = alerts.filter((a) => !a.isResolved).length;

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Sağlık Uyarıları</Text>
        {activeCount > 0 && (
          <View style={styles.activeBadge}>
            <Text style={styles.activeBadgeText}>{activeCount} aktif</Text>
          </View>
        )}
      </View>

      {/* Segment */}
      <View style={styles.segmentWrap}>
        <TouchableOpacity
          style={[styles.segment, tab === 'active' && styles.segmentActive]}
          onPress={() => setTab('active')}
        >
          <Text style={[styles.segmentText, tab === 'active' && styles.segmentTextActive]}>
            Aktif ({activeCount})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.segment, tab === 'all' && styles.segmentActive]}
          onPress={() => setTab('all')}
        >
          <Text style={[styles.segmentText, tab === 'all' && styles.segmentTextActive]}>
            Tümü ({alerts.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* List */}
      <FlatList
        data={displayed}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <AlertCard alert={item} onToggle={handleToggle} />
        )}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="checkmark-circle" size={56} color={COLORS.primary} />
            <Text style={styles.emptyTitle}>
              {tab === 'active' ? 'Aktif uyarı yok' : 'Kayıtlı uyarı yok'}
            </Text>
            <Text style={styles.emptySubText}>
              {tab === 'active'
                ? 'Tüm hayvanlar normal görünüyor 🎉'
                : 'Henüz hiç uyarı oluşmadı'}
            </Text>
          </View>
        }
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
  },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.text },
  activeBadge: {
    backgroundColor: COLORS.dangerBg,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: COLORS.danger,
  },
  activeBadgeText: { fontSize: 12, fontWeight: '700', color: COLORS.danger },
  segmentWrap: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 14,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  segment: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
  },
  segmentActive: { backgroundColor: COLORS.surface2 },
  segmentText: { fontSize: 13, color: COLORS.textMuted, fontWeight: '600' },
  segmentTextActive: { color: COLORS.text },
  list: { paddingHorizontal: 20, paddingBottom: 24 },
  empty: { alignItems: 'center', paddingTop: 60, gap: 12 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: COLORS.text },
  emptySubText: { fontSize: 13, color: COLORS.textMuted, textAlign: 'center' },
});
