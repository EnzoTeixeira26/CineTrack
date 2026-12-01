import React, { createContext, useContext, useEffect, useState } from 'react';
import api, { TOKEN_KEY, USER_KEY } from '../services/api';
import * as storage from '../services/storage';
import { cache } from '../services/cache';
import type { AuthResponse, LoginRequest, RegisterRequest, Usuario } from '../types';

interface AuthContextData {
  user: Usuario | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (payload: LoginRequest) => Promise<void>;
  register: (payload: RegisterRequest) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<Usuario | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const restore = async () => {
      try {
        if (!storage.isHydrated()) await storage.hydrate();

        const storedToken = storage.getItem(TOKEN_KEY);
        const storedUser = storage.getItem(USER_KEY);

        if (storedToken && storedUser) {
          setToken(storedToken);
          try {
            setUser(JSON.parse(storedUser) as Usuario);
          } catch {
            await storage.removeItem(USER_KEY);
          }
        }
      } finally {
        setLoading(false);
      }
    };
    restore();
  }, []);


  const persist = (data: AuthResponse) => {
    storage.setItem(TOKEN_KEY, data.token);
    storage.setItem(USER_KEY, JSON.stringify(data.usuario));
    setToken(data.token);
    setUser(data.usuario);
  };

  const login = async (payload: LoginRequest) => {
    const { data } = await api.post<AuthResponse>('/auth/login', payload);
    persist(data);
  };

  const register = async (payload: RegisterRequest) => {
    const { data } = await api.post<AuthResponse>('/auth/register', payload);
    persist(data);
  };

  const logout = async () => {
  storage.removeItem(TOKEN_KEY);
  storage.removeItem(USER_KEY);
  await cache.clear();           // limpa o @ionic/storage
  setToken(null);
  setUser(null);
};

  return (
    <AuthContext.Provider
      value={{ user, token, isAuthenticated: !!token, loading, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de <AuthProvider>');
  }
  return context;
};