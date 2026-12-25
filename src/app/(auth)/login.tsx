// MEMBER 2 — Login & Register dengan Supabase Auth
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { isSupabaseConfigured, supabase } from "../../lib/supabase";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [callsign, setCallsign] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleAuth = async () => {
    if (loading) return; // cegah submit ganda

    if (!isSupabaseConfigured) {
      Alert.alert(
        "Supabase setup needed",
        "Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to the project-root .env file, then restart Expo with: npx expo start --clear",
      );
      return;
    }

    const cleanEmail = email.trim(); // buang spasi tak terlihat dari keyboard
    const cleanCallsign = callsign.trim();

    if (cleanEmail === "" || password === "") {
      Alert.alert("Focus Orbit", "Please fill in your email and password.");
      return;
    }
    if (isRegistering && cleanCallsign === "") {
      Alert.alert("Focus Orbit", "Please choose a callsign.");
      return;
    }
    if (isRegistering && password.length < 6) {
      Alert.alert("Focus Orbit", "Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      if (isRegistering) {
        // Sign Up: callsign dikirim sebagai metadata
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { data: { callsign: cleanCallsign } },
        });
        if (error) throw error;

        Alert.alert(
          "Welcome aboard!",
          data.session
            ? `Callsign ${cleanCallsign} is registered.`
            : "Registration successful. Confirm your email, then sign in.",
        );
      } else {
        // Sign In: kalau berhasil, AuthContext menangkap session
        // dan route guard di _layout memindahkan ke Home
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) throw error;
        if (!data.session)
          throw new Error(
            "Login succeeded, but Supabase returned no active session.",
          );
        router.replace("/(app)");
      }
    } catch (error) {
      Alert.alert(
        "Access Denied",
        error instanceof Error ? error.message : "Something went wrong.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={s.safeArea} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        style={s.screen}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 12 : 0}
      >
        <ScrollView
          contentContainerStyle={s.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={s.content}>
            <View style={s.brandMark}>
              <Text style={s.brandGlyph}>◎</Text>
            </View>
            <Text style={s.kicker}>FOCUSORBIT STUDY CLUB</Text>
            <Text style={s.title}>Focus Orbit</Text>
            <Text style={s.subtitle}>
              {isRegistering
                ? "Make a little space for your goals."
                : "Come back to your next small win."}
            </Text>

            {!isSupabaseConfigured && (
              <Text accessibilityRole="alert" style={s.configNotice}>
                Login needs Supabase settings. Add the two EXPO_PUBLIC values to
                the project-root .env file, then restart Expo.
              </Text>
            )}

            <TextInput
              style={s.input}
              placeholder="Email"
              placeholderTextColor="#7F8BB5"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />

            {isRegistering && (
              <TextInput
                style={s.input}
                placeholder="Callsign (example: ShadowRunner)"
                placeholderTextColor="#7F8BB5"
                value={callsign}
                onChangeText={setCallsign}
                autoCapitalize="none"
              />
            )}

            <TextInput
              style={s.input}
              placeholder="Password"
              placeholderTextColor="#7F8BB5"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
            />

            {loading ? (
              <ActivityIndicator
                size="large"
                color="#38BDF8"
                style={s.loader}
              />
            ) : (
              <Pressable
                style={[s.button, !isSupabaseConfigured && s.disabledButton]}
                onPress={handleAuth}
                disabled={loading}
              >
                <Text style={s.buttonText}>
                  {isRegistering
                    ? "ENLIST AS ASTRONAUT"
                    : "AUTHENTICATE & LAUNCH"}
                </Text>
              </Pressable>
            )}

            <Pressable
              onPress={() => setIsRegistering(!isRegistering)}
              disabled={loading}
            >
              <Text style={s.toggle}>
                {isRegistering
                  ? "Already enlisted? Sign in here"
                  : "New here? Register here"}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#091326" },
  screen: { flex: 1, backgroundColor: "#091326" },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 22,
    paddingVertical: 28,
  },
  content: {
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
    padding: 23,
    borderRadius: 27,
    backgroundColor: "#111F35",
    borderWidth: 1,
    borderColor: "#263A54",
  },
  brandMark: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#19364A",
    borderWidth: 1,
    borderColor: "#477D85",
    marginBottom: 15,
  },
  brandGlyph: { color: "#9DE2DE", fontSize: 38, lineHeight: 44 },
  kicker: {
    color: "#7BCFD0",
    textAlign: "center",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 2,
  },
  title: {
    fontSize: 30,
    fontWeight: "800",
    color: "#F3F5FA",
    textAlign: "center",
  },
  subtitle: {
    color: "#AAB9CC",
    textAlign: "center",
    marginTop: 8,
    marginBottom: 28,
  },
  input: {
    backgroundColor: "#0B172A",
    color: "#F4F6FB",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#293D57",
    padding: 15,
    minHeight: 52,
    marginBottom: 14,
  },
  button: {
    backgroundColor: "#83D3D0",
    borderRadius: 15,
    padding: 16,
    alignItems: "center",
    marginTop: 6,
  },
  buttonText: { color: "#0B1724", fontWeight: "800", letterSpacing: 0.4 },
  disabledButton: { opacity: 0.65 },
  configNotice: {
    color: "#FBBF24",
    textAlign: "center",
    lineHeight: 21,
    marginBottom: 18,
  },
  loader: { marginTop: 10 },
  toggle: { color: "#79D7D2", textAlign: "center", marginTop: 20 },
});
