import { create } from "zustand";
import { getApiErrorMessage, isUnauthorizedError } from "../../lib/api";
import * as authApi from "./auth.api";
import type { AuthUser } from "./auth.api";
import type { LoginInput, SignupInput } from "./auth.schema";

interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitialized: boolean;
  initializationError: string | null;
  login: (input: LoginInput) => Promise<void>;
  signup: (input: SignupInput) => Promise<void>;
  updateUser: (user: AuthUser) => void;
  logout: () => Promise<void>;
  clearSession: () => void;
  initializeAuth: () => Promise<void>;
  retryAuthInitialization: () => Promise<void>;
}

let initializationPromise: Promise<void> | null = null;

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: false,
  isInitialized: false,
  initializationError: null,

  login: async (input) => {
    set({ isLoading: true, initializationError: null });
    try {
      const user = await authApi.login(input);
      set({ user, isAuthenticated: true, isInitialized: true });
    } finally {
      set({ isLoading: false });
    }
  },

  signup: async (input) => {
    set({ isLoading: true, initializationError: null });
    try {
      const user = await authApi.signup(input);
      set({ user, isAuthenticated: true, isInitialized: true });
    } finally {
      set({ isLoading: false });
    }
  },

  updateUser: (user) => set({ user, isAuthenticated: true }),

  logout: async () => {
    set({ isLoading: true });
    try {
      await authApi.logout();
      set({ user: null, isAuthenticated: false });
    } finally {
      set({ isLoading: false });
    }
  },

  clearSession: () => {
    set({
      user: null,
      isAuthenticated: false,
      initializationError: null,
      isInitialized: true,
    });
  },

  initializeAuth: () => {
    if (initializationPromise) {
      return initializationPromise;
    }
    if (get().isInitialized) {
      return Promise.resolve();
    }

    initializationPromise = (async () => {
      set({ isLoading: true, initializationError: null });
      try {
        const user = await authApi.getCurrentUser();
        set({ user, isAuthenticated: true });
      } catch (error) {
        if (isUnauthorizedError(error)) {
          set({ user: null, isAuthenticated: false });
        } else {
          set({
            user: null,
            isAuthenticated: false,
            initializationError: getApiErrorMessage(
              error,
              "Unable to verify your session. Please try again later.",
            ),
          });
        }
      } finally {
        set({ isLoading: false, isInitialized: true });
        initializationPromise = null;
      }
    })();

    return initializationPromise;
  },

  retryAuthInitialization: () => {
    if (initializationPromise) {
      return initializationPromise;
    }

    set({ isInitialized: false, initializationError: null });
    return get().initializeAuth();
  },
}));
