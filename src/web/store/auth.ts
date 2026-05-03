import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CurrentUser {
  id: string;
  email: string;
  name: string;
  image: string | null;
  role: "teacher" | "student";
}

interface AuthState {
  user: CurrentUser | null;
  initialized: boolean;
  setUser: (user: CurrentUser | null) => void;
  setInitialized: (v: boolean) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      initialized: false,
      setUser: (user) => set({ user }),
      setInitialized: (initialized) => set({ initialized }),
      logout: () => set({ user: null }),
    }),
    {
      name: "tas-auth",
      partialize: (state) => ({ user: state.user }),
    }
  )
);
