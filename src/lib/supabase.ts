// MEMBER 1 — Supabase client tunggal (singleton) + penyimpanan token aman
import { createClient } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

// Adapter: session Supabase disimpan di iOS Keychain / Android Keystore
const ExpoSecureStoreAdapter = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
};

// SecureStore tidak tersedia di web, jadi web memakai localStorage (hanya untuk testing)
const WebStorageAdapter = {
  getItem: (key: string) =>
    Promise.resolve(globalThis.localStorage?.getItem(key) ?? null),
  setItem: (key: string, value: string) => {
    globalThis.localStorage?.setItem(key, value);
    return Promise.resolve();
  },
  removeItem: (key: string) => {
    globalThis.localStorage?.removeItem(key);
    return Promise.resolve();
  },
};

// Keep the app renderable if local Supabase config is missing. AuthContext and
// the login page check isSupabaseConfigured before making any requests.
export const supabase = createClient(
  supabaseUrl || "https://configuration-missing.supabase.co",
  supabaseAnonKey || "configuration-missing-anon-key",
  {
    auth: {
      storage:
        Platform.OS === "web" ? WebStorageAdapter : ExpoSecureStoreAdapter,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  },
);
