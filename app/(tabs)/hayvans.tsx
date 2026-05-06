import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  TextInput,
  RefreshControl,
  ScrollView,
  SafeAreaView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, ACTIVITY_COLORS } from '@/constants/Colors';
import { hayvansApi, detectedFramesApi, healthAlertsApi } from '@/services/api';

interface Hayvan {
  id: number;
  name: string;
  earTag?: string;
  species?: string;
  breed: string;
  gender?: string;
  birthDate: string;
  weight?: number;
  farmId: number;
}

interface ActivityData {
  standing: number;
  lyingDown: number;
  feeding: number;
  drinking: number;
  rumination: number;
  total: number;
}

function formatBirthDate(dateStr: string): string {
  const d = new Date(dateStr);
  return `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`;
}

function getAge(dateStr: string): string {
  const birth = new Date(dateStr);
  const now = new Date();
  const months =
    (now.getFullYear() - birth.getFullYear()) * 12 +
    (now.getMonth() - birth.getMonth());
  if (months < 12) return `${months} ay`;
  const years = Math.floor(months / 12);
  return `${years} yıl`;
}

function getSpeciesIcon(species?: string): string {
  if (!species) return '🐄';
  const s = species.toLowerCase();
  if (s.includes('inek') || s.includes('dana') || s.includes('cow')) return '🐄';
  if (s.includes('koyun') || s.includes('sheep')) return '🐑';
  if (s.includes('keçi') || s.includes('goat')) return '🐐';
  return '🐄';
}

function ActivityBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={barStyles.row}>
      <Text style={barStyles.label}>{label}</Text>
      <View style={barStyles.trackBg}>
        <View style={[barStyles.fill, { width: `${Math.min(value, 100)}%`, backgroundColor: color }]} />
      </View>
      <Text style={[barStyles.pct, { color }]}>{value.toFixed(1)}%</Text>
    </View>
  );
}

const barStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 8,
  },
  label: { fontSize: 12, color: COLORS.textMuted, width: 68, fontWeight: '500' },
  trackBg: {
    flex: 1,
    height: 8,
    backgroundColor: COLORS.surface2,
    borderRadius: 4,
    overflow: 'hidden',
  },
  fill: { height: 8, borderRadius: 4 },
  pct: { fontSize: 12, fontWeight: '700', width: 44, textAlign: 'right' },
});

function HayvanCard({ item, onPress }: { item: Hayvan; onPress: () => void }) {
  const icon = getSpeciesIcon(item.species);
  const genderIcon = item.gender?.toLowerCase().includes('erkek') ? '♂' : item.gender?.toLowerCase().includes('dişi') ? '♀' : '—';

  return (
    <TouchableOpacity style={cardStyles.card} onPress={onPress} activeOpacity={0.7}>
      <View style={cardStyles.iconWrap}>
        <Text style={cardStyles.icon}>{icon}</Text>
      </View>
      <View style={cardStyles.info}>
        <View style={cardStyles.topRow}>
          <Text style={cardStyles.name}>{item.name}</Text>
          <Text style={cardStyles.gender}>{genderIcon}</Text>
        </View>
        {item.earTag && (
          <View style={cardStyles.tagRow}>
            <Ionicons name="pricetag-outline" size={11} color={COLORS.primary} />
            <Text style={cardStyles.earTag}>{item.earTag}</Text>
          </View>
        )}
        <View style={cardStyles.metaRow}>
          <Text style={cardStyles.meta}>{item.breed}</Text>
          <Text style={cardStyles.metaDot}>•</Text>
          <Text style={cardStyles.meta}>{getAge(item.birthDate)}</Text>
          {item.weight && (
            <>
              <Text style={cardStyles.metaDot}>•</Text>
              <Text style={cardStyles.meta}>{item.weight} kg</Text>
            </>
          )}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={18} color={COLORS.textDim} />
    </TouchableOpacity>
  );
}

const cardStyles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.surface2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: { fontSize: 26 },
  info: { flex: 1 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 },
  name: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  gender: { fontSize: 14, color: COLORS.textMuted },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  earTag: { fontSize: 12, color: COLORS.primary, fontWeight: '600' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  meta: { fontSize: 12, color: COLORS.textMuted },
  metaDot: { fontSize: 10, color: COLORS.textDim },
});

export default function HayvansScreen() {
  const [hayvans, setHayvans] = useState<Hayvan[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Hayvan | null>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [activity, setActivity] = useState<ActivityData | null>(null);
  const [animalAlerts, setAnimalAlerts] = useState<any[]>([]);

  const loadHayvans = useCallback(async () => {
    try {
      const res = await hayvansApi.getAll();
      setHayvans(res.data || []);
    } catch {
      Alert.alert('Hata', 'Hayvanlar yüklenemedi');
    }
  }, []);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await loadHayvans();
      setLoading(false);
    })();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadHayvans();
    setRefreshing(false);
  }, [loadHayvans]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return hayvans;
    return hayvans.filter(
      (h) =>
        h.name.toLowerCase().includes(q) ||
        h.earTag?.toLowerCase().includes(q) ||
        h.breed?.toLowerCase().includes(q) ||
        h.species?.toLowerCase().includes(q)
    );
  }, [hayvans, search]);

  const openDetail = useCallback(async (hayvan: Hayvan) => {
    setSelected(hayvan);
    setActivity(null);
    setAnimalAlerts([]);
    setModalLoading(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const [framesRes, alertsRes] = await Promise.allSettled([
        detectedFramesApi.getByHayvanAndDateRange(hayvan.id, today, today),
        healthAlertsApi.getByHayvan(hayvan.id),
      ]);

      if (framesRes.status === 'fulfilled') {
        const frames: any[] = framesRes.value.data || [];
        const total = frames.length || 1;
        const cnt = [0, 0, 0, 0, 0];
        frames.forEach((f: any) => {
          if (cnt[f.activityType] !== undefined) cnt[f.activityType]++;
        });
        setActivity({
          standing: (cnt[0] / total) * 100,
          lyingDown: (cnt[1] / total) * 100,
          feeding: (cnt[2] / total) * 100,
          drinking: (cnt[3] / total) * 100,
          rumination: (cnt[4] / total) * 100,
          total: frames.length,
        });
      }
      if (alertsRes.status === 'fulfilled') {
        setAnimalAlerts((alertsRes.value.data || []).filter((a: any) => !a.isResolved).slice(0, 5));
      }
    } catch {}
    setModalLoading(false);
  }, []);

  const closeModal = () => setSelected(null);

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
        <Text style={styles.title}>Hayvanlar</Text>
        <View style={styles.countBadge}>
          <Text style={styles.countText}>{hayvans.length}</Text>
        </View>
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="İsim, küpe no, ırk..."
          placeholderTextColor={COLORS.textDim}
          value={search}
          onChangeText={setSearch}
        />
        {search ? (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* List */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <HayvanCard item={item} onPress={() => openDetail(item)} />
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
            <Text style={styles.emptyIcon}>🐄</Text>
            <Text style={styles.emptyText}>
              {search ? 'Arama sonucu bulunamadı' : 'Henüz hayvan yok'}
            </Text>
          </View>
        }
        showsVerticalScrollIndicator={false}
      />

      {/* Detail Modal */}
      <Modal visible={!!selected} animationType="slide" transparent presentationStyle="overFullScreen">
        <View style={modalStyles.overlay}>
          <View style={modalStyles.sheet}>
            {/* Handle */}
            <View style={modalStyles.handle} />

            <ScrollView showsVerticalScrollIndicator={false}>
              {selected && (
                <>
                  {/* Animal Header */}
                  <View style={modalStyles.animalHeader}>
                    <Text style={modalStyles.animalEmoji}>{getSpeciesIcon(selected.species)}</Text>
                    <View style={modalStyles.animalHeaderInfo}>
                      <Text style={modalStyles.animalName}>{selected.name}</Text>
                      {selected.earTag && (
                        <View style={modalStyles.earTagRow}>
                          <Ionicons name="pricetag" size={12} color={COLORS.primary} />
                          <Text style={modalStyles.earTagText}>{selected.earTag}</Text>
                        </View>
                      )}
                    </View>
                    <TouchableOpacity onPress={closeModal} style={modalStyles.closeBtn}>
                      <Ionicons name="close" size={22} color={COLORS.textMuted} />
                    </TouchableOpacity>
                  </View>

                  {/* Info Grid */}
                  <View style={modalStyles.infoGrid}>
                    <View style={modalStyles.infoItem}>
                      <Text style={modalStyles.infoLabel}>Tür</Text>
                      <Text style={modalStyles.infoValue}>{selected.species || '—'}</Text>
                    </View>
                    <View style={modalStyles.infoItem}>
                      <Text style={modalStyles.infoLabel}>Irk</Text>
                      <Text style={modalStyles.infoValue}>{selected.breed || '—'}</Text>
                    </View>
                    <View style={modalStyles.infoItem}>
                      <Text style={modalStyles.infoLabel}>Cinsiyet</Text>
                      <Text style={modalStyles.infoValue}>{selected.gender || '—'}</Text>
                    </View>
                    <View style={modalStyles.infoItem}>
                      <Text style={modalStyles.infoLabel}>Yaş</Text>
                      <Text style={modalStyles.infoValue}>{getAge(selected.birthDate)}</Text>
                    </View>
                    <View style={modalStyles.infoItem}>
                      <Text style={modalStyles.infoLabel}>Ağırlık</Text>
                      <Text style={modalStyles.infoValue}>
                        {selected.weight ? `${selected.weight} kg` : '—'}
                      </Text>
                    </View>
                    <View style={modalStyles.infoItem}>
                      <Text style={modalStyles.infoLabel}>Doğum</Text>
                      <Text style={modalStyles.infoValue}>{formatBirthDate(selected.birthDate)}</Text>
                    </View>
                  </View>

                  {/* Today's Activity */}
                  <View style={modalStyles.section}>
                    <Text style={modalStyles.sectionTitle}>Bugünkü Aktivite</Text>
                    {modalLoading ? (
                      <ActivityIndicator size="small" color={COLORS.primary} style={{ marginTop: 12 }} />
                    ) : activity && activity.total > 0 ? (
                      <View style={modalStyles.activityCard}>
                        <Text style={modalStyles.activityTotal}>{activity.total} tespit kaydı</Text>
                        <ActivityBar label="Duruş" value={activity.standing} color={ACTIVITY_COLORS.standing} />
                        <ActivityBar label="Yatış" value={activity.lyingDown} color={ACTIVITY_COLORS.lyingDown} />
                        <ActivityBar label="Beslenme" value={activity.feeding} color={ACTIVITY_COLORS.feeding} />
                        <ActivityBar label="Su İçme" value={activity.drinking} color={ACTIVITY_COLORS.drinking} />
                        <ActivityBar label="Geviş" value={activity.rumination} color={ACTIVITY_COLORS.rumination} />
                      </View>
                    ) : (
                      <View style={modalStyles.noData}>
                        <Text style={modalStyles.noDataText}>Bugün için aktivite verisi yok</Text>
                      </View>
                    )}
                  </View>

                  {/* Active Alerts */}
                  {animalAlerts.length > 0 && (
                    <View style={modalStyles.section}>
                      <Text style={modalStyles.sectionTitle}>Aktif Uyarılar</Text>
                      {animalAlerts.map((alert: any) => (
                        <View
                          key={alert.id}
                          style={[
                            modalStyles.alertBadge,
                            alert.severity?.toLowerCase() === 'high'
                              ? { backgroundColor: COLORS.dangerBg, borderColor: COLORS.danger }
                              : alert.severity?.toLowerCase() === 'medium'
                              ? { backgroundColor: COLORS.warningBg, borderColor: COLORS.warning }
                              : { backgroundColor: COLORS.primaryBg, borderColor: COLORS.primary },
                          ]}
                        >
                          <Text style={modalStyles.alertBadgeText}>{alert.description}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, backgroundColor: COLORS.background, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
  },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.text },
  countBadge: {
    backgroundColor: COLORS.primaryBg,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  countText: { fontSize: 14, fontWeight: '700', color: COLORS.primary },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    marginHorizontal: 20,
    marginBottom: 12,
    paddingHorizontal: 14,
    height: 46,
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchInput: { flex: 1, color: COLORS.text, fontSize: 14 },
  list: { paddingHorizontal: 20, paddingBottom: 24 },
  empty: { alignItems: 'center', paddingTop: 60, gap: 12 },
  emptyIcon: { fontSize: 48 },
  emptyText: { fontSize: 15, color: COLORS.textMuted },
});

const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    padding: 20,
    paddingBottom: 36,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: COLORS.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  animalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 20,
  },
  animalEmoji: { fontSize: 44 },
  animalHeaderInfo: { flex: 1 },
  animalName: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  earTagRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  earTagText: { fontSize: 13, color: COLORS.primary, fontWeight: '600' },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surface2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  infoItem: {
    backgroundColor: COLORS.surface2,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    minWidth: '30%',
    flex: 1,
  },
  infoLabel: { fontSize: 10, color: COLORS.textMuted, fontWeight: '600', marginBottom: 2 },
  infoValue: { fontSize: 14, color: COLORS.text, fontWeight: '600' },
  section: { marginBottom: 20 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: COLORS.textMuted, marginBottom: 10, letterSpacing: 0.5 },
  activityCard: {
    backgroundColor: COLORS.surface2,
    borderRadius: 14,
    padding: 16,
  },
  activityTotal: { fontSize: 12, color: COLORS.textMuted, marginBottom: 14, textAlign: 'right' },
  noData: {
    backgroundColor: COLORS.surface2,
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
  },
  noDataText: { color: COLORS.textMuted, fontSize: 13 },
  alertBadge: {
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
  },
  alertBadgeText: { fontSize: 13, color: COLORS.text },
});
