import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  StatusBar,
  Modal,
  Dimensions,
  Animated,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av';
import { COLORS } from '@/constants/Colors';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

// ──────────────────────────────────────────────────────────────────────────────
// Video havuzu — assets/images/ içindeki videoları buraya ekleyin
// ──────────────────────────────────────────────────────────────────────────────
const VIDEO_POOL: any[] = [
  require('@/assets/images/785.mp4'),
  require('@/assets/images/106.mp4'),
  require('@/assets/images/516.mp4'),
  require('@/assets/images/785.mp4'),
];

function pickRandom(pool: any[]): any {
  return pool[Math.floor(Math.random() * pool.length)];
}

interface Camera {
  id: string;
  name: string;
  location: string;
  source: any;        // require(...) veya { uri: '...' }
  status: 'online' | 'offline';
  icon: string;
}

const CAMERAS: Camera[] = [
  {
    id: '1',
    name: 'Ahır 1 - Giriş',
    location: 'Kuzey Ahır',
    source: null, // başlangıçta boş, rastgele doldurulacak
    status: 'online',
    icon: 'camera',
  },
  {
    id: '2',
    name: 'Ahır 2 - İç Mekân',
    location: 'Güney Ahır',
    source: null,
    status: 'online',
    icon: 'camera',
  },
  {
    id: '3',
    name: 'Mera Alanı',
    location: 'Açık Alan',
    source: null,
    status: 'online',
    icon: 'videocam',
  },
  {
    id: '4',
    name: 'Sulama Noktası',
    location: 'Batı Köşe',
    source: null,
    status: 'online',
    icon: 'videocam',
  },
];

// ──────────────────────────────────────────────────────────────────────────────
// Animasyonlu CANLI nokta
// ──────────────────────────────────────────────────────────────────────────────
function LiveDot() {
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.25, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <View style={liveDotStyles.wrap}>
      <Animated.View style={[liveDotStyles.dot, { opacity: pulse }]} />
      <Text style={liveDotStyles.text}>CANLI</Text>
    </View>
  );
}

const liveDotStyles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#ff3b30' },
  text: { color: '#ff3b30', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
});

// ──────────────────────────────────────────────────────────────────────────────
// Kamera kartı
// ──────────────────────────────────────────────────────────────────────────────
function CameraCard({ cam, onPress }: { cam: Camera; onPress: () => void }) {
  const isOnline = cam.status === 'online';
  return (
    <TouchableOpacity
      style={[cardStyles.card, !isOnline && cardStyles.cardOffline]}
      activeOpacity={0.75}
      onPress={onPress}
      disabled={!isOnline}
    >
      {/* Thumbnail */}
      <View style={cardStyles.thumb}>
        {isOnline ? (
          <>
            <Ionicons name={cam.icon as any} size={40} color={COLORS.primary} />
            <View style={cardStyles.liveBadge}>
              <LiveDot />
            </View>
          </>
        ) : (
          <>
            <Ionicons name="videocam-off" size={36} color={COLORS.textDim} />
            <Text style={cardStyles.offlineText}>Çevrimdışı</Text>
          </>
        )}
      </View>

      {/* Info */}
      <View style={cardStyles.info}>
        <View style={{ flex: 1 }}>
          <Text style={cardStyles.camName}>{cam.name}</Text>
          <View style={cardStyles.locRow}>
            <Ionicons name="location-outline" size={12} color={COLORS.textMuted} />
            <Text style={cardStyles.location}>{cam.location}</Text>
          </View>
        </View>
        {isOnline && (
          <View style={cardStyles.playBtn}>
            <Ionicons name="play" size={16} color={COLORS.white} />
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const cardStyles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  cardOffline: { opacity: 0.5 },
  thumb: {
    height: 160,
    backgroundColor: '#0d1117',
    justifyContent: 'center',
    alignItems: 'center',
  },
  liveBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  offlineText: { color: COLORS.textDim, fontSize: 13, marginTop: 8 },
  info: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  camName: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: 3 },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  location: { fontSize: 12, color: COLORS.textMuted },
  playBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

// ──────────────────────────────────────────────────────────────────────────────
// Tam ekran video modal
// ──────────────────────────────────────────────────────────────────────────────
function StreamModal({
  cam,
  visible,
  onClose,
}: {
  cam: Camera | null;
  visible: boolean;
  onClose: () => void;
}) {
  const videoRef = useRef<Video>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [status, setStatus] = useState<AVPlaybackStatus | null>(null);

  // Her modal açıldığında baştan oynat
  useEffect(() => {
    if (visible) {
      videoRef.current?.playFromPositionAsync(0);
      setPaused(false);
    } else {
      videoRef.current?.pauseAsync();
    }
  }, [visible]);

  const toggleMute = useCallback(async () => {
    await videoRef.current?.setIsMutedAsync(!isMuted);
    setIsMuted((m) => !m);
  }, [isMuted]);

  const togglePause = useCallback(async () => {
    if (paused) {
      await videoRef.current?.playAsync();
    } else {
      await videoRef.current?.pauseAsync();
    }
    setPaused((p) => !p);
  }, [paused]);

  if (!cam) return null;

  return (
    <Modal visible={visible} animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <View style={modalStyles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#000" />

        {/* Header */}
        <SafeAreaView style={modalStyles.header}>
          <TouchableOpacity style={modalStyles.closeBtn} onPress={onClose}>
            <Ionicons name="chevron-down" size={24} color={COLORS.white} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={modalStyles.camTitle}>{cam.name}</Text>
            <Text style={modalStyles.camLoc}>{cam.location}</Text>
          </View>
          <LiveDot />
        </SafeAreaView>

        {/* Video */}
        <View style={modalStyles.videoWrap}>
          <Video
            ref={videoRef}
            source={cam.source}
            style={modalStyles.video}
            resizeMode={ResizeMode.CONTAIN}
            shouldPlay
            isLooping
            isMuted={isMuted}
            onPlaybackStatusUpdate={(s) => setStatus(s)}
          />
        </View>

        {/* Kontroller */}
        <View style={modalStyles.controls}>
          <TouchableOpacity style={modalStyles.ctrlBtn} onPress={toggleMute}>
            <Ionicons
              name={isMuted ? 'volume-mute' : 'volume-high'}
              size={20}
              color={COLORS.white}
            />
          </TouchableOpacity>

          <TouchableOpacity style={[modalStyles.ctrlBtn, modalStyles.ctrlBtnLarge]} onPress={togglePause}>
            <Ionicons
              name={paused ? 'play' : 'pause'}
              size={26}
              color={COLORS.white}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={modalStyles.ctrlBtn}
            onPress={() => videoRef.current?.playFromPositionAsync(0)}
          >
            <Ionicons name="refresh" size={20} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const modalStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    paddingTop: Platform.OS === 'android' ? 40 : 16,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  closeBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center', alignItems: 'center',
  },
  camTitle: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  camLoc: { color: 'rgba(255,255,255,0.5)', fontSize: 12 },
  videoWrap: { flex: 1, backgroundColor: '#000' },
  video: { flex: 1 },
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 28,
    padding: 24,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  ctrlBtn: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center', alignItems: 'center',
  },
  ctrlBtnLarge: {
    width: 62, height: 62, borderRadius: 31,
    backgroundColor: COLORS.primary,
  },
});

// ──────────────────────────────────────────────────────────────────────────────
// Ana Ekran
// ──────────────────────────────────────────────────────────────────────────────
export default function LiveScreen() {
  const [selectedCam, setSelectedCam] = useState<Camera | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  // Her kameraya rastgele bir video ata (ekran mount olunca bir kez)
  const cameras = React.useMemo<Camera[]>(
    () => CAMERAS.map((cam) => ({ ...cam, source: pickRandom(VIDEO_POOL) })),
    []
  );

  const onlineCount = cameras.filter((c) => c.status === 'online').length;

  const handleOpen = (cam: Camera) => {
    setSelectedCam(cam);
    setModalVisible(true);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Canlı İzleme</Text>
          <Text style={styles.subtitle}>{onlineCount}/{CAMERAS.length} kamera aktif</Text>
        </View>
        <View style={styles.livePill}>
          <LiveDot />
        </View>
      </View>

      {/* Özet */}
      <View style={styles.summaryRow}>
        <View style={styles.summaryItem}>
          <Ionicons name="camera" size={18} color={COLORS.primary} />
          <Text style={styles.summaryVal}>{CAMERAS.length}</Text>
          <Text style={styles.summaryLbl}>Toplam</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Ionicons name="checkmark-circle" size={18} color={COLORS.primary} />
          <Text style={styles.summaryVal}>{onlineCount}</Text>
          <Text style={styles.summaryLbl}>Çevrimiçi</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Ionicons name="close-circle" size={18} color={COLORS.danger} />
          <Text style={styles.summaryVal}>{cameras.length - onlineCount}</Text>
          <Text style={styles.summaryLbl}>Çevrimdışı</Text>
        </View>
      </View>

      {/* Kamera listesi */}
      <ScrollView
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      >
        {cameras.map((cam) => (
          <CameraCard key={cam.id} cam={cam} onPress={() => handleOpen(cam)} />
        ))}
        <View style={{ height: 20 }} />
      </ScrollView>

      <StreamModal
        cam={selectedCam}
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  title: { fontSize: 26, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 13, color: COLORS.textMuted, marginTop: 2 },
  livePill: {
    backgroundColor: 'rgba(255,59,48,0.12)',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,59,48,0.25)',
  },
  summaryRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    marginHorizontal: 20,
    marginVertical: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  summaryItem: { flex: 1, alignItems: 'center', gap: 4 },
  summaryDivider: { width: 1, height: 36, backgroundColor: COLORS.border },
  summaryVal: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  summaryLbl: { fontSize: 11, color: COLORS.textMuted, fontWeight: '600' },
  list: { paddingHorizontal: 20, paddingTop: 4 },
});
