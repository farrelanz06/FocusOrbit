import * as DocumentPicker from "expo-document-picker";
import { useState } from "react";
import {
    ActivityIndicator,
    Button,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
type PickedFile = {
  name: string;
  size: number | null;
  mimeType: string | null;
  uri: string;
};
export default function DocumentsScreen() {
  const [file, setFile] = useState<PickedFile | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const chooseFile = async () => {
    setLoading(true);
    setMessage("");
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "*/*",
        copyToCacheDirectory: true,
      });
      if (result.canceled) {
        setMessage("Selection canceled. Your current file is unchanged.");
        return;
      }
      const asset = result.assets[0];
      setFile({
        name: asset.name,
        size: asset.size ?? null,
        mimeType: asset.mimeType ?? null,
        uri: asset.uri,
      });
    } catch {
      setMessage("The file could not be opened. Please try again.");
    } finally {
      setLoading(false);
    }
  };
  return (
    <ScrollView contentContainerStyle={s.page}>
      <Text style={s.eyebrow}>SHIP CARGO</Text>
      <Text style={s.title}>Mission files</Text>
      <Text style={s.copy}>
        Attach a study document from your device. FocusOrbit displays its
        details; it does not upload the file.
      </Text>
      <View style={s.button}>
        {loading ? (
          <ActivityIndicator color="#78DCE8" />
        ) : (
          <Button title="CHOOSE A FILE" onPress={chooseFile} />
        )}
      </View>
      {!!message && (
        <Text accessibilityRole="status" style={s.hint}>
          {message}
        </Text>
      )}
      {file ? (
        <View style={s.card}>
          <Text style={s.label}>SELECTED FILE</Text>
          <Text selectable style={s.value}>
            {file.name}
          </Text>
          <Text style={s.label}>SIZE</Text>
          <Text style={s.copy}>
            {file.size == null
              ? "Not provided"
              : `${(file.size / 1024).toFixed(1)} KB`}
          </Text>
          <Text style={s.label}>TYPE</Text>
          <Text style={s.copy}>{file.mimeType ?? "Unknown"}</Text>
          <Text style={s.label}>DEVICE URI</Text>
          <Text selectable numberOfLines={3} style={s.copy}>
            {file.uri}
          </Text>
        </View>
      ) : (
        !message && <Text style={s.hint}>No file selected yet.</Text>
      )}
    </ScrollView>
  );
}
const s = StyleSheet.create({
  page: { flexGrow: 1, padding: 24, backgroundColor: "#0B1026" },
  eyebrow: { color: "#78DCE8", letterSpacing: 2, fontSize: 12, marginTop: 20 },
  title: { color: "white", fontSize: 30, fontWeight: "700", marginTop: 12 },
  copy: { color: "#AAB5D1", fontSize: 15, lineHeight: 23, marginTop: 8 },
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
  label: { color: "#8291B8", fontSize: 11, letterSpacing: 1.5, marginTop: 14 },
  value: { color: "white", fontSize: 17, fontWeight: "600", marginTop: 4 },
  hint: { color: "#8291B8", marginTop: 24 },
});
