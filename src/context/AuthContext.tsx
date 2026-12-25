// MEMBER 3 — AuthContext: session global + langganan perubahan real-time
import { Session, User } from "@supabase/supabase-js";
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AppState } from "react-native";

import { isSupabaseConfigured, supabase } from "../lib/supabase";

interface AuthContextType {
  session: Session | null;
  user: User | null;
  role: "learner" | "creator";
  isRoleLoading: boolean;
  refreshRole: () => Promise<void>;
  isLoading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  session: null,
  user: null,
  role: "learner",
  isRoleLoading: false,
  refreshRole: async () => {},
  isLoading: true,
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<"learner" | "creator">("learner");
  const [isRoleLoading, setIsRoleLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured);
  const roleRequestId = useRef(0);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    // 1. Rehydration: saat app dibuka, baca session dari SecureStore
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .catch((error: unknown) => {
        console.warn("Could not restore the saved session", error);
        setSession(null);
      })
      .finally(() => setIsLoading(false));

    // 2. Subscription: login, logout, dan refresh token langsung memperbarui session
    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession);
        setIsLoading(false);
      },
    );

    // Cleanup: berhenti berlangganan saat provider dilepas
    return () => listener.subscription.unsubscribe();
  }, []);

  const refreshRole = useCallback(async () => {
    const requestId = ++roleRequestId.current;
    const userId = session?.user.id;
    if (!userId || !isSupabaseConfigured) {
      setRole("learner");
      setIsRoleLoading(false);
      return;
    }
    setIsRoleLoading(true);
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .maybeSingle();
      if (error) throw error;
      if (requestId === roleRequestId.current) {
        setRole(data?.role === "creator" ? "creator" : "learner");
      }
    } catch (error) {
      console.warn("Could not load account role; using learner access", error);
    } finally {
      if (requestId === roleRequestId.current) setIsRoleLoading(false);
    }
  }, [session?.user.id]);

  useEffect(() => {
    void refreshRole();
  }, [refreshRole]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void refreshRole();
    });
    return () => subscription.remove();
  }, [refreshRole]);

  const signOut = async () => {
    if (!isSupabaseConfigured) return;
    await supabase.auth.signOut(); // session terhapus, listener di atas ikut terpanggil
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        role,
        isRoleLoading,
        refreshRole,
        isLoading,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
