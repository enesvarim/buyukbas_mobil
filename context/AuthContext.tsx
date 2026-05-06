import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { AuthStorage, StoredUser } from '@/lib/auth';
import { authApi } from '@/services/api';

interface AuthContextType {
  user: StoredUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, userName: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<StoredUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Startup — restore session from SecureStore
  useEffect(() => {
    (async () => {
      try {
        const token = await AuthStorage.getToken();
        const storedUser = await AuthStorage.getUser();
        if (token && storedUser) {
          setUser(storedUser);
        }
      } catch {
        // Ignore storage errors
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const login = async (email: string, password: string) => {
    // ─── DEMO MODU KONTROLÜ ──────────────────────────────────────────────
    if (email === 'demo@example.com' && password === 'demo123') {
      const demoUser: StoredUser = {
        id: 'demo-user-id',
        userName: 'Demo Kullanıcı',
        email,
      };
      await AuthStorage.saveToken('demo-token-xyz');
      await AuthStorage.saveUser(demoUser);
      setUser(demoUser);
      return;
    }

    const response = await authApi.login(email, password);
    const data = response.data;


    if (!data.success || !data.token) {
      throw new Error(data.message || 'Giriş başarısız');
    }

    const storedUser: StoredUser = {
      id: data.userId,
      userName: data.userName,
      email,
    };

    await AuthStorage.saveToken(data.token);
    await AuthStorage.saveUser(storedUser);
    setUser(storedUser);
  };

  const register = async (email: string, userName: string, password: string) => {
    const response = await authApi.register(email, userName, password);
    const data = response.data;

    if (!data.success) {
      throw new Error(data.message || 'Kayıt başarısız');
    }
    // After registration, auto-login
    await login(email, password);
  };

  const logout = async () => {
    await AuthStorage.clearAll();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
