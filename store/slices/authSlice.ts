import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface User {
  id: number;
  user_code?: string;
  mobile: string | null;
  username: string | null;
  name: string | null;
  avatar: string | null;
  role: 'fan' | 'creator' | 'admin';
  has_completed_onboarding: boolean;
  onboarding_step?: number;
  email?: string | null;
  city?: string | null;
  date_of_birth?: string | null;
  gender?: string | null;
}

interface AuthState {
  user: User | null;
  isLoading: boolean;
}

const initialState: AuthState = { user: null, isLoading: true };

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setAuth: (_state, action: PayloadAction<User>) => ({ user: action.payload, isLoading: false }),
    clearAuth: () => ({ user: null, isLoading: false }),
  },
});

export const { setAuth, clearAuth } = authSlice.actions;
export default authSlice.reducer;
