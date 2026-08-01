import { createContext, useContext } from 'react';
import type { User } from '../api/client';

export interface RegisterPayload {
  phone: string;
  code: string;
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  referral_code: string;
  personal_data_consent: boolean;
  bonus_program_consent: boolean;
  personal_data_consent_version: string;
  bonus_program_consent_version: string;
}

export interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  login: (phone: string, code: string, password: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  updateProfile: (payload: {
    first_name: string;
    last_name: string;
    patronymic?: string;
    email: string;
  }) => Promise<void>;
  confirmPhoneChange: (code: string) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthState | null>(null);

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
