import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  Platform,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/constants/Colors';
import { sensorReadingsApi } from '@/services/api';

interface SensorReading {
  id: number;
  sensorId: number;
  readingType: string;
  value: number;
  unit: string;
  createdAt: string;
}

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatHHMM(dateStr: string): string {
  const d = new Date(dateStr);
  d.setHours(d.getHours() + 3); // UTC → TR
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function formatDateTime(dateStr: string): string {
  const d = new Date(dateStr);
  d.setHours(d.getHours() + 3);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function isOfType(type: string, keywords: string[]): boolean {
  return keywords.some((k) => type.toLowerCase().includes(k));
}

// ── Simple Bar Chart using Views ─────────────────────────────────────────────
function MiniBarChart({
  readings,
  color,
  unit,
}: {
  readings: SensorReading[];
  color: string;
  unit: string;
}) {
  if (readings.length === 0) return null;

  const values = readings.map((r) => parseFloat(String(r.value)));
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const range = maxVal - minVal || 1;

  // Sample max 24 points
  const maxPoints = 24;
  const step = Math.max(1, Math.floor(readings.length / maxPoints));
  const sampled = readings.filter((_, i) => i % step === 0);

  return (
    <View style={chartStyles.wrapper}>
      <View style={chartStyles.yAxis}>
        <Text style={chartStyles.axisLabel}>{maxVal.toFixed(0)}{unit}</Text>
        <Text style={chartStyles.axisLabel}>{minVal.toFixed(0)}{unit}</Text>
      </View>
      <View style={chartStyles.bars}>
        {sampled.map((r, idx) => {
          const v = parseFloat(String(r.value));
          const heightPct = ((v - minVal) / range) * 100;
          return (
            <View key={idx} style={chartStyles.barSlot}>
              <View style={chartStyles.barTrack}>
                <View
                  style={[
                    chartStyles.bar,
                    { height: `${Math.max(heightPct, 8)}%`, backgroundColor: color },
                  ]}
                />
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const chartStyles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    height: 100,
    marginTop: 8,
    marginBottom: 4,
    gap: 4,
  },
  yAxis: {
    width: 36,
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingRight: 4,
  },
  axisLabel: {
    fontSize: 10,
    color: COLORS.textDim,
  },
  bars: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
  },
  barSlot: {
    flex: 1,
    alignItems: 'center',
  },
  barTrack: {
    width: '100%',
    height: 80,
    backgroundColor: COLORS.surface2,
    borderRadius: 3,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  bar: {
    width: '100%',
    borderRadius: 3,
  },
});

// ── Current value card ────────────────────────────────────────────────────────
function CurrentCard({
  label,
  value,
  unit,
  icon,
  color,
  trend,
}: {
  label: string;
  value: number | null;
  unit: string;
  icon: string;
  color: string;
  trend?: 'up' | 'down' | 'stable';
}) {
  return (
    <View style={[cvStyles.card, { borderTopColor: color }]}>
      <View style={[cvStyles.iconCircle, { backgroundColor: `${color}22` }]}>
        <Ionicons name={icon as any} size={24} color={color} />
      </View>
      <Text style={cvStyles.label}>{label}</Text>
      <View style={cvStyles.valueRow}>
        <Text style={[cvStyles.value, { color }]}>
          {value !== null ? value.toFixed(1) : '—'}
        </Text>
        <Text style={cvStyles.unit}>{unit}</Text>
        {trend && (
          <Ionicons
            name={trend === 'up' ? 'trending-up' : trend === 'down' ? 'trending-down' : 'remove'}
            size={16}
            color={trend === 'up' ? COLORS.danger : trend === 'down' ? COLORS.info : COLORS.textMuted}
            style={cvStyles.trend}
          />
        )}
      </View>
    </View>
  );
}

const cvStyles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    gap: 6,
    borderTopWidth: 3,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  label: { fontSize: 12, color: COLORS.textMuted, fontWeight: '600' },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 2 },
  value: { fontSize: 30, fontWeight: '800' },
  unit: { fontSize: 15, color: COLORS.textMuted, fontWeight: '600', marginBottom: 2 },
  trend: { marginLeft: 4 },
});

// ── Date Selector ─────────────────────────────────────────────────────────────
function DateSelector({
  date,
  onChange,
}: {
  date: string;
  onChange: (d: string) => void;
}) {
  const prev = () => {
    const d = new Date(date);
    d.setDate(d.getDate() - 1);
    onChange(d.toISOString().split('T')[0]);
  };
  const next = () => {
    const d = new Date(date);
    d.setDate(d.getDate() + 1);
    const _today = todayStr();
    if (d.toISOString().split('T')[0] <= _today) {
      onChange(d.toISOString().split('T')[0]);
    }
  };
  const isToday = date === todayStr();

  const parts = date.split('-');
  const label = `${parts[2]}/${parts[1]}/${parts[0]}`;

  return (
    <View style={dsStyles.row}>
      <TouchableOpacity style={dsStyles.btn} onPress={prev}>
        <Ionicons name="chevron-back" size={20} color={COLORS.text} />
      </TouchableOpacity>
      <View style={dsStyles.center}>
        <Text style={dsStyles.label}>{isToday ? 'Bugün' : label}</Text>
        {!isToday && <Text style={dsStyles.sub}>{label}</Text>}
      </View>
      <TouchableOpacity style={[dsStyles.btn, isToday && dsStyles.btnDisabled]} onPress={next} disabled={isToday}>
        <Ionicons name="chevron-forward" size={20} color={isToday ? COLORS.textDim : COLORS.text} />
      </TouchableOpacity>
    </View>
  );
}

const dsStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  btn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surface2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnDisabled: { opacity: 0.4 },
  center: { flex: 1, alignItems: 'center' },
  label: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  sub: { fontSize: 11, color: COLORS.textMuted },
});

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function SensorsScreen() {
  const [date, setDate] = useState(todayStr());
  const [readings, setReadings] = useState<SensorReading[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadReadings = useCallback(async () => {
    try {
      const res = await sensorReadingsApi.getByDateRange(date, date);
      setReadings(res.data || []);
    } catch {
      Alert.alert('Hata', 'Sensör verileri yüklenemedi');
    }
  }, [date]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await loadReadings();
      setLoading(false);
    })();
  }, [date]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadReadings();
    setRefreshing(false);
  }, [loadReadings]);

  const tempReadings = useMemo(
    () => readings.filter((r) => isOfType(r.readingType, ['sıcaklık', 'sicaklik', 'temperature', 'temp'])),
    [readings]
  );
  const humReadings = useMemo(
    () => readings.filter((r) => isOfType(r.readingType, ['nem', 'humidity', 'hum'])),
    [readings]
  );

  const latestTemp = tempReadings.length > 0 ? parseFloat(String(tempReadings[tempReadings.length - 1].value)) : null;
  const latestHum = humReadings.length > 0 ? parseFloat(String(humReadings[humReadings.length - 1].value)) : null;

  // Simple trend: compare last 2
  const getTrend = (arr: SensorReading[]): 'up' | 'down' | 'stable' | undefined => {
    if (arr.length < 2) return undefined;
    const last = parseFloat(String(arr[arr.length - 1].value));
    const prev = parseFloat(String(arr[arr.length - 2].value));
    if (last > prev + 0.5) return 'up';
    if (last < prev - 0.5) return 'down';
    return 'stable';
  };

  const recentReadings = useMemo(
    () => [...readings].reverse().slice(0, 20),
    [readings]
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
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
          <Text style={styles.title}>Sensörler</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countText}>{readings.length} okuma</Text>
          </View>
        </View>

        {/* Date Selector */}
        <DateSelector date={date} onChange={setDate} />

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Yükleniyor...</Text>
          </View>
        ) : readings.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="pulse-outline" size={52} color={COLORS.textDim} />
            <Text style={styles.emptyTitle}>Veri Bulunamadı</Text>
            <Text style={styles.emptySubText}>Seçilen tarihte sensör okuması yok</Text>
          </View>
        ) : (
          <>
            {/* Current Values */}
            <View style={styles.currentRow}>
              <CurrentCard
                label="Sıcaklık"
                value={latestTemp}
                unit="°C"
                icon="thermometer"
                color={COLORS.danger}
                trend={getTrend(tempReadings)}
              />
              <CurrentCard
                label="Nem"
                value={latestHum}
                unit="%"
                icon="water"
                color={COLORS.info}
                trend={getTrend(humReadings)}
              />
            </View>

            {/* Temp Chart */}
            {tempReadings.length > 0 && (
              <View style={styles.chartCard}>
                <View style={styles.chartHeader}>
                  <View style={[styles.chartDot, { backgroundColor: COLORS.danger }]} />
                  <Text style={styles.chartTitle}>Sıcaklık Grafik</Text>
                  <Text style={styles.chartSub}>{tempReadings.length} ölçüm</Text>
                </View>
                <MiniBarChart readings={tempReadings} color={COLORS.danger} unit="°C" />
              </View>
            )}

            {/* Humidity Chart */}
            {humReadings.length > 0 && (
              <View style={styles.chartCard}>
                <View style={styles.chartHeader}>
                  <View style={[styles.chartDot, { backgroundColor: COLORS.info }]} />
                  <Text style={styles.chartTitle}>Nem Grafik</Text>
                  <Text style={styles.chartSub}>{humReadings.length} ölçüm</Text>
                </View>
                <MiniBarChart readings={humReadings} color={COLORS.info} unit="%" />
              </View>
            )}

            {/* Recent Readings Table */}
            <View style={styles.tableCard}>
              <Text style={styles.tableTitle}>Son Okumalar</Text>
              <View style={styles.tableHeader}>
                <Text style={[styles.thCell, { flex: 2 }]}>Zaman</Text>
                <Text style={[styles.thCell, { flex: 2 }]}>Tür</Text>
                <Text style={[styles.thCell, { flex: 1, textAlign: 'right' }]}>Değer</Text>
              </View>
              {recentReadings.map((r, idx) => (
                <View
                  key={r.id}
                  style={[
                    styles.tableRow,
                    idx % 2 === 0 ? styles.tableRowEven : null,
                  ]}
                >
                  <Text style={[styles.tdCell, { flex: 2 }]}>{formatDateTime(r.createdAt)}</Text>
                  <View style={[{ flex: 2 }]}>
                    <Text
                      style={[
                        styles.typeBadge,
                        isOfType(r.readingType, ['sıcaklık', 'sicaklik', 'temperature', 'temp'])
                          ? { color: COLORS.danger, backgroundColor: COLORS.dangerBg }
                          : { color: COLORS.info, backgroundColor: COLORS.infoBg },
                      ]}
                    >
                      {r.readingType}
                    </Text>
                  </View>
                  <Text style={[styles.tdValue, { flex: 1 }]}>
                    {parseFloat(String(r.value)).toFixed(1)}{r.unit}
                  </Text>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 20, paddingBottom: 40 },
  center: { alignItems: 'center', paddingVertical: 60, gap: 12 },
  loadingText: { color: COLORS.textMuted, fontSize: 14 },
  empty: { alignItems: 'center', paddingVertical: 60, gap: 10 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: COLORS.text },
  emptySubText: { fontSize: 13, color: COLORS.textMuted },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 40,
    paddingBottom: 20,
  },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.text },
  countBadge: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  countText: { fontSize: 12, fontWeight: '600', color: COLORS.textMuted },

  currentRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },

  chartCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  chartDot: { width: 10, height: 10, borderRadius: 5 },
  chartTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text, flex: 1 },
  chartSub: { fontSize: 11, color: COLORS.textMuted },

  tableCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tableTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textMuted,
    marginBottom: 12,
    letterSpacing: 0.3,
  },
  tableHeader: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: 8,
    marginBottom: 4,
  },
  thCell: {
    fontSize: 11,
    color: COLORS.textDim,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    gap: 4,
  },
  tableRowEven: { backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: 6 },
  tdCell: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  typeBadge: {
    fontSize: 11,
    fontWeight: '600',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    overflow: 'hidden',
    alignSelf: 'flex-start',
  },
  tdValue: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'right',
  },
});
