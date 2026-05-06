import axios from 'axios';
import { Platform } from 'react-native';
import { AuthStorage } from './auth';

// ─────────────────────────────────────────────────────────────────────────────
// 🔧 BAĞLANTI AYARLARI
//
// Hangi ortamda çalıştığını seç:
//   'emulator'  → Android Emülatör (10.0.2.2 otomatik kullanılır)
//   'device'    → Fiziksel cihaz (DEVICE_IP'yi kendi IP'nle değiştir)
//   'localhost' → iOS Simulator veya web
//
const MODE: 'emulator' | 'device' | 'localhost' = 'emulator';

// Fiziksel cihaz kullanıyorsan bilgisayarının IP'sini buraya yaz:
// (CMD açıp "ipconfig" yaz → IPv4 Address satırı)
const DEVICE_IP = '192.168.1.100';
const PORT = '5068';

function getBaseUrl(): string {
  if (MODE === 'emulator') {
    return Platform.OS === 'android'
      ? `http://10.0.2.2:${PORT}`
      : `http://localhost:${PORT}`;
  }
  if (MODE === 'device') {
    return `http://${DEVICE_IP}:${PORT}`;
  }
  return `http://localhost:${PORT}`;
}

export const API_BASE_URL = getBaseUrl();


const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor — JWT token ekle
apiClient.interceptors.request.use(
  async (config) => {
    const token = await AuthStorage.getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor — 401 gelirse token sil
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      await AuthStorage.clearAll();
    }
    return Promise.reject(error);
  }
);

export default apiClient;
