import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const TOKEN_KEY = 'jwt_token';
const USER_KEY = 'user_data';

export interface StoredUser {
  id: string;
  userName: string;
  email?: string;
}

// ─── FALLBACK STORAGE (SecureStore hata verirse) ──────────────────────────
const memoryStorage: Record<string, string> = {};

const safeStore = {
  async set(key: string, value: string) {
    try {
      if (Platform.OS !== 'web') {
        await SecureStore.setItemAsync(key, value);
      } else {
        localStorage.setItem(key, value);
      }
    } catch (e) {
      console.warn(`SecureStore hatası, hafızaya kaydediliyor (${key}):`, e);
      memoryStorage[key] = value;
    }
  },
  async get(key: string) {
    try {
      if (Platform.OS !== 'web') {
        return await SecureStore.getItemAsync(key);
      } else {
        return localStorage.getItem(key);
      }
    } catch (e) {
      return memoryStorage[key] || null;
    }
  },
  async remove(key: string) {
    try {
      if (Platform.OS !== 'web') {
        await SecureStore.deleteItemAsync(key);
      } else {
        localStorage.removeItem(key);
      }
    } catch (e) {}
    delete memoryStorage[key];
  }
};

export const AuthStorage = {
  async saveToken(token: string): Promise<void> {
    await safeStore.set(TOKEN_KEY, token);
  },

  async getToken(): Promise<string | null> {
    return await safeStore.get(TOKEN_KEY);
  },

  async removeToken(): Promise<void> {
    await safeStore.remove(TOKEN_KEY);
  },

  async saveUser(user: StoredUser): Promise<void> {
    await safeStore.set(USER_KEY, JSON.stringify(user));
  },

  async getUser(): Promise<StoredUser | null> {
    const data = await safeStore.get(USER_KEY);
    return data ? JSON.parse(data) : null;
  },

  async removeUser(): Promise<void> {
    await safeStore.remove(USER_KEY);
  },

  async clearAll(): Promise<void> {
    await safeStore.remove(TOKEN_KEY);
    await safeStore.remove(USER_KEY);
  },
};

