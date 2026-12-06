import * as Location from "expo-location";
import { useState } from "react";
import {
    ActivityIndicator,
    Button,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";

export default function LocationScreen() {
  const [location, setLocation] = useState<Location.LocationObject | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const getLocation = async () => {
    setLoading(true);
    setError("");
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        setError(
          "Location permission was not granted. Enable it in device settings and try again.",
        );
        return;
      }
      setLocation(
        await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        }),
      );
    } catch {
      setError(
        "Could not read your location. Check location services and try again.",
      );
    } finally {
      setLoading(false);
    }
  };
  return (
    <ScrollView contentContainerStyle={s.page}>
      <Text style={s.eyebrow}>NAVIGATION SYSTEM</Text>
      <Text style={s.title}>Your coordinates</Text>
      <Text style={s.copy}>
        Get your current position to mark your place in the FocusOrbit universe.
      </Text>
      <View style={s.button}>
        {loading ? (
          <ActivityIndicator color="#78DCE8" />
        ) : (
          <Button title="GET MY LOCATION" onPress={getLocation} />
        )}
      </View>
      {!!error && (
        <Text accessibilityRole="alert" style={s.error}>
          {error}
        </Text>
      )}
      {location ? (
        <View style={s.card}>
          <Text style={s.label}>LATITUDE</Text>
          <Text style={s.value}>{location.coords.latitude.toFixed(6)}°</Text>
          <Text style={s.label}>LONGITUDE</Text>
          <Text style={s.value}>{location.coords.longitude.toFixed(6)}°</Text>
          <Text style={s.label}>ACCURACY</Text>
          <Text style={s.value}>
            ±{Math.round(location.coords.accuracy ?? 0)} m
          </Text>
          <Text style={s.label}>UPDATED</Text>
          <Text style={s.value}>
            {new Date(location.timestamp).toLocaleTimeString()}
          </Text>
        </View>
      ) : (
        !error && (
          <Text style={s.hint}>
            Coordinates appear here after you grant access.
          </Text>
        )
      )}
    </ScrollView>
  );
}
const s = StyleSheet.create({
  page: { flexGrow: 1, padding: 24, backgroundColor: "#0B1026" },
  eyebrow: { color: "#78DCE8", letterSpacing: 2, fontSize: 12, marginTop: 20 },
  title: { color: "white", fontSize: 30, fontWeight: "700", marginTop: 12 },
  copy: { color: "#AAB5D1", fontSize: 16, lineHeight: 24, marginTop: 8 },
  button: {
    marginTop: 24,
    padding: 14,
    borderRadius: 14,
    backgroundColor: "#182447",
  },
  card: {
    marginTop: 24,
    padding: 20,
    borderRadius: 18,
    backgroundColor: "#151F3D",
  },
  label: { color: "#8291B8", fontSize: 11, letterSpacing: 1.5, marginTop: 12 },
  value: { color: "white", fontSize: 20, fontWeight: "600", marginTop: 4 },
  hint: { color: "#8291B8", marginTop: 24 },
  error: { color: "#FF8A8A", marginTop: 18 },
});
