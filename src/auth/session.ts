import { create } from "zustand";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";

interface SessionState {
  session: Session | null;
  user: User | null;
  loading: boolean;
  setSession: (s: Session | null) => void;
  signOut: () => Promise<void>;
}

export const useSessionStore = create<SessionState>((set) => ({
  session: null,
  user: null,
  loading: true,
  setSession: (s) => set({ session: s, user: s?.user ?? null, loading: false }),
  signOut: async () => {
    await supabase.auth.signOut();
    set({ session: null, user: null });
  },
}));

// Initialise once at module load — resolves against cached localStorage session
// then opens an auth state subscription so sign-in/out across tabs stays in sync.
let initialized = false;
export const initAuth = () => {
  if (initialized) return;
  initialized = true;
  supabase.auth.getSession().then(({ data }) => useSessionStore.getState().setSession(data.session));
  supabase.auth.onAuthStateChange((_event, session) =>
    useSessionStore.getState().setSession(session),
  );
};

export const signInWithGoogle = async () => {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${window.location.origin}/dashboard`,
      queryParams: { access_type: "offline", prompt: "consent" },
    },
  });
  if (error) throw error;
};
