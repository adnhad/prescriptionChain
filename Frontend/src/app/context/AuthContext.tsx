import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { api } from "../lib/api";

type AppRole = "admin" | "doctor" | "pharmacist" | "patient";

interface AuthUser {
  role: AppRole;
  identityId: string;
  displayName?: string;
  professionalId?: string;
  licenseNumber?: string;
  status?: string;
  profile?: Record<string, unknown> | null;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  authenticate: (role: AppRole, identityId: string, secret: string) => Promise<AuthUser>;
  refreshUser: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const TOKEN_STORAGE_KEY = "prescriptionchain.token";
const USER_STORAGE_KEY = "prescriptionchain.user";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState<AuthUser | null>(() => {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function bootstrap() {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const refreshedUser = (await api.auth.me(token)) as AuthUser;
        setUser(refreshedUser);
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(refreshedUser));
      } catch {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        localStorage.removeItem(USER_STORAGE_KEY);
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    void bootstrap();
  }, [token]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      loading,
      async authenticate(role, identityId, secret) {
        const result = await api.auth.login(identityId, secret, role);
        const authenticatedUser = result.user as AuthUser;

        localStorage.setItem(TOKEN_STORAGE_KEY, result.token);
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(authenticatedUser));
        setToken(result.token);
        setUser(authenticatedUser);

        return authenticatedUser;
      },
      async refreshUser() {
        if (!token) {
          return;
        }

        const refreshedUser = (await api.auth.me(token)) as AuthUser;
        setUser(refreshedUser);
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(refreshedUser));
      },
      logout() {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        localStorage.removeItem(USER_STORAGE_KEY);
        setToken(null);
        setUser(null);
      },
    }),
    [loading, token, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
}
