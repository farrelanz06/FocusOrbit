import { CameraType, CameraView, useCameraPermissions } from "expo-camera";
import { useRef, useState } from "react";
import {
    ActivityIndicator,
    Button,
    Image,
    StyleSheet,
    Text,
    View,
} from "react-native";

export default function CameraScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>("back");
  const [photo, setPhoto] = useState<string | null>(null);
  const [error, setError] = useState("");
  const camera = useRef<CameraView>(null);
  if (!permission)
    return (
      <View style={s.center}>
        <ActivityIndicator color="#78DCE8" />
        <Text style={s.copy}>Checking camera access…</Text>
      </View>
    );
  if (!permission.granted)
    return (
      <View style={s.center}>
        <Text style={s.title}>Camera access</Text>
        <Text style={s.copy}>
          Allow camera access to view the stars and take a mission photo.
        </Text>
        <Button
          title="GRANT CAMERA ACCESS"
          onPress={() => {
            void requestPermission();
          }}
        />
      </View>
    );
  const takePhoto = async () => {
    setError("");
    try {
      const result = await camera.current?.takePictureAsync();
      if (result?.uri) setPhoto(result.uri);
    } catch {
      setError("Could not take the photo. Please try again.");
    }
  };
  return (
    <View style={s.page}>
      <Text style={s.eyebrow}>OBSERVATION DECK</Text>
      <Text style={s.title}>Mission camera</Text>
      <View style={s.preview}>
        <CameraView
          ref={camera}
          style={StyleSheet.absoluteFill}
          facing={facing}
        />
      </View>
      <View style={s.actions}>
        <Button
          title="TAKE PHOTO"
          onPress={() => {
            void takePhoto();
          }}
        />
        <Button
          title={`SWITCH TO ${facing === "back" ? "FRONT" : "BACK"}`}
          onPress={() => {
            setFacing((current) => (current === "back" ? "front" : "back"));
            setPhoto(null);
          }}
        />
      </View>
      {!!error && (
        <Text accessibilityRole="alert" style={s.error}>
          {error}
        </Text>
      )}
      {photo && (
        <View style={s.photoCard}>
          <Text style={s.label}>LATEST CAPTURE</Text>
          <Image source={{ uri: photo }} style={s.photo} />
          <Button title="DISMISS PHOTO" onPress={() => setPhoto(null)} />
        </View>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  page: { flex: 1, padding: 20, backgroundColor: "#0B1026" },
  center: {
    flex: 1,
    padding: 24,
    justifyContent: "center",
    gap: 18,
    backgroundColor: "#0B1026",
  },
  eyebrow: { color: "#78DCE8", letterSpacing: 2, fontSize: 12, marginTop: 12 },
  title: {
    color: "white",
    fontSize: 28,
    fontWeight: "700",
    marginTop: 10,
    marginBottom: 16,
  },
  copy: { color: "#AAB5D1", fontSize: 16, lineHeight: 24 },
  preview: {
    height: 320,
    overflow: "hidden",
    borderRadius: 18,
    backgroundColor: "#151F3D",
  },
  actions: { gap: 10, marginTop: 16 },
  photoCard: {
    marginTop: 20,
    padding: 14,
    gap: 10,
    backgroundColor: "#151F3D",
    borderRadius: 16,
  },
  photo: { width: "100%", height: 180, borderRadius: 10 },
  label: { color: "#8291B8", fontSize: 11, letterSpacing: 1.5 },
  error: { color: "#FF8A8A", marginTop: 12 },
});