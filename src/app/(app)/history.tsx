import * as DocumentPicker from "expo-document-picker";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import ActionButton from "../../components/ActionButton";
import { CelestialBody } from "../../components/OrbitJourney";
import { useAuth } from "../../context/AuthContext";
import { planets } from "../../data/planets";
import {
  deleteStudySession,
  getStudyHistory,
  persistStudyMaterial,
  StudyHistoryEntry,
  updateStudySession,
} from "../../services/studyHistoryService";

type MaterialDraft = {
  name: string;
  size?: number;
  type?: string;
  uri: string;
};

function readableDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

export default function StudyHistory() {
  const router = useRouter();
  const { user } = useAuth();
  const userId = user?.id;
  const [entries, setEntries] = useState<StudyHistoryEntry[]>([]);
  const [selected, setSelected] = useState<StudyHistoryEntry | null>(null);
  const [editing, setEditing] = useState(false);
  const [draftTask, setDraftTask] = useState("");
  const [draftLocation, setDraftLocation] = useState("");
  const [draftMaterial, setDraftMaterial] = useState<MaterialDraft | null>(
    null,
  );
  const [busy, setBusy] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      if (userId) {
        void getStudyHistory(userId)
          .then((items) => {
            if (active) setEntries(items);
          })
          .catch((error: unknown) =>
            console.warn("Could not load study history", error),
          );
      }
      return () => {
        active = false;
      };
    }, [userId]),
  );

  const repeatSession = (entry: StudyHistoryEntry) => {
    const planet = planets.find((item) => item.name === entry.planetName);
    if (!planet) return;
    router.push({
      pathname: "/mission",
      params: {
        task: entry.task,
        planetId: String(planet.id),
        studyLocation: entry.studyLocation ?? "",
        fileName: entry.fileName ?? "",
        fileSize: entry.fileSize == null ? "" : String(entry.fileSize),
        fileType: entry.fileType ?? "",
        fileUri: entry.fileUri ?? "",
      },
    });
  };

  const beginEditing = (entry: StudyHistoryEntry) => {
    setDraftTask(entry.task);
    setDraftLocation(entry.studyLocation ?? "");
    setDraftMaterial(
      entry.fileName
        ? {
            name: entry.fileName,
            size: entry.fileSize,
            type: entry.fileType,
            uri: entry.fileUri ?? "",
          }
        : null,
    );
    setEditing(true);
  };

  const chooseReplacementMaterial = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          "application/pdf",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        ],
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      const extension = asset.name.split(".").pop()?.toLowerCase();
      if (extension !== "pdf" && extension !== "docx") {
        Alert.alert(
          "File type not supported",
          "Choose a PDF or Word (.docx) study file.",
        );
        return;
      }
      const uri = await persistStudyMaterial(
        `${selected.id}-${Date.now()}`,
        asset.uri,
        asset.name,
      );
      setDraftMaterial({
        name: asset.name,
        size: asset.size,
        type:
          asset.mimeType ??
          (extension === "pdf"
            ? "application/pdf"
            : "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
        uri,
      });
    } catch (error) {
      console.warn("Could not replace study material", error);
      Alert.alert(
        "Material unavailable",
        "The selected file could not be saved. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const saveChanges = async () => {
    if (!userId || !selected || !draftTask.trim()) {
      Alert.alert("Add a study goal", "The task name cannot be empty.");
      return;
    }
    setBusy(true);
    try {
      const updated: StudyHistoryEntry = {
        ...selected,
        task: draftTask.trim(),
        studyLocation: draftLocation.trim() || undefined,
        fileName: draftMaterial?.name,
        fileSize: draftMaterial?.size,
        fileType: draftMaterial?.type,
        fileUri: draftMaterial?.uri || undefined,
      };
      const next = await updateStudySession(userId, updated);
      setEntries(next);
      setSelected(updated);
      setEditing(false);
    } catch (error) {
      console.warn("Could not update study history", error);
      Alert.alert("Could not save changes", "Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = () => {
    if (!userId || !selected) return;
    Alert.alert(
      "Delete this study record?",
      "This removes the session from your Study History.",
      [
        { text: "Keep record", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            void deleteStudySession(userId, selected.id)
              .then((next) => {
                setEntries(next);
                setSelected(null);
                setEditing(false);
              })
              .catch((error: unknown) => {
                console.warn("Could not delete study history", error);
                Alert.alert("Could not delete record", "Please try again.");
              });
          },
        },
      ],
    );
  };

  return (
    <ScrollView contentContainerStyle={s.page}>
      <Text style={s.eyebrow}>YOUR LEARNING JOURNAL</Text>
      <Text style={s.title}>Study history</Text>
      <Text style={s.subtitle}>
        Revisit the work you have completed, where you studied, and the notes
        you captured.
      </Text>

      {entries.length === 0 ? (
        <View style={s.empty}>
          <Text style={s.emptyIcon}>✦</Text>
          <Text style={s.cardTitle}>Your journal starts here</Text>
          <Text style={s.subtitle}>
            Complete a focus session to save its task, planet, study spot,
            material, and snapshot.
          </Text>
          <ActionButton
            title="Plan a study session"
            onPress={() => router.replace("/")}
          />
        </View>
      ) : (
        entries.map((entry) => (
          <Pressable
            key={entry.id}
            style={s.card}
            onPress={() => setSelected(entry)}
          >
            <View style={s.cardTop}>
              <View style={s.planetBadge}>
                <CelestialBody name={entry.planetName} size={28} />
              </View>
              <View style={s.cardCopy}>
                <Text style={s.cardTitle}>{entry.task}</Text>
                <Text style={s.meta}>
                  {entry.planetName} · {entry.duration} min
                </Text>
              </View>
              <Text style={s.chevron}>›</Text>
            </View>
            <Text style={s.date}>{readableDate(entry.completedAt)}</Text>
            {!!entry.studyLocation && (
              <Text style={s.detailLine}>
                Study spot: {entry.studyLocation}
              </Text>
            )}
            {!!entry.fileName && (
              <Text style={s.detailLine}>Material: {entry.fileName}</Text>
            )}
            {entry.photoUri ? (
              <Image source={{ uri: entry.photoUri }} style={s.thumbnail} />
            ) : null}
          </Pressable>
        ))
      )}

      {selected && (
        <KeyboardAvoidingView
          style={s.overlay}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            style={s.detailCard}
            contentContainerStyle={s.detailContent}
            keyboardShouldPersistTaps="handled"
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close study details"
              onPress={() => {
                setSelected(null);
                setEditing(false);
              }}
              style={s.close}
            >
              <Text style={s.closeText}>×</Text>
            </Pressable>
            <Text style={s.eyebrow}>
              {editing ? "EDIT STUDY RECORD" : "SESSION REVIEW"}
            </Text>

            {editing ? (
              <>
                <Text style={s.fieldLabel}>Study goal</Text>
                <TextInput
                  value={draftTask}
                  onChangeText={setDraftTask}
                  style={s.input}
                  placeholder="What did you study?"
                  placeholderTextColor="#8290A8"
                />
                <Text style={s.fieldLabel}>Study spot</Text>
                <TextInput
                  value={draftLocation}
                  onChangeText={setDraftLocation}
                  style={s.input}
                  placeholder="Optional location"
                  placeholderTextColor="#8290A8"
                />
                <Text style={s.fieldLabel}>Study material</Text>
                <Text style={s.detailLine}>
                  {draftMaterial?.name ?? "No material attached"}
                </Text>
                <ActionButton
                  title={busy ? "Saving material…" : "Change study material"}
                  variant="secondary"
                  disabled={busy}
                  onPress={() => void chooseReplacementMaterial()}
                  symbol={{
                    ios: "doc.badge.arrow.up",
                    android: "upload_file",
                    web: "upload_file",
                  }}
                />
                {draftMaterial && (
                  <ActionButton
                    title="Remove study material"
                    variant="secondary"
                    disabled={busy}
                    onPress={() => setDraftMaterial(null)}
                  />
                )}
                <ActionButton
                  title={busy ? "Saving…" : "Save changes"}
                  disabled={busy}
                  onPress={() => void saveChanges()}
                />
                <ActionButton
                  title="Cancel editing"
                  variant="secondary"
                  disabled={busy}
                  onPress={() => setEditing(false)}
                />
              </>
            ) : (
              <>
                <Text style={s.detailTitle}>{selected.task}</Text>
                <Text style={s.meta}>
                  {selected.planetName} · {selected.duration} minutes
                </Text>
                <Text style={s.date}>{readableDate(selected.completedAt)}</Text>
                {!!selected.userName && (
                  <Text style={s.detailLine}>Learner: {selected.userName}</Text>
                )}
                {!!selected.studyLocation && (
                  <Text style={s.detailLine}>
                    Study spot: {selected.studyLocation}
                  </Text>
                )}
                {!!selected.fileName && (
                  <Text style={s.detailLine}>
                    Material: {selected.fileName}
                    {selected.fileType ? ` (${selected.fileType})` : ""}
                  </Text>
                )}
                {!!selected.fileSize && (
                  <Text style={s.detailLine}>
                    File size: {(selected.fileSize / 1024).toFixed(0)} KB
                  </Text>
                )}
                {selected.photoUri ? (
                  <Image
                    source={{ uri: selected.photoUri }}
                    style={s.reviewPhoto}
                    resizeMode="cover"
                  />
                ) : (
                  <Text style={s.noPhoto}>
                    No study snapshot was saved for this session.
                  </Text>
                )}
                <ActionButton
                  title="Repeat this study session"
                  onPress={() => repeatSession(selected)}
                />
                <ActionButton
                  title="Edit study record"
                  variant="secondary"
                  onPress={() => beginEditing(selected)}
                  symbol={{ ios: "pencil", android: "edit", web: "edit" }}
                />
                <ActionButton
                  title="Delete study record"
                  variant="danger"
                  onPress={confirmDelete}
                  symbol={{ ios: "trash", android: "delete", web: "delete" }}
                />
              </>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: {
    flexGrow: 1,
    backgroundColor: "#091326",
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 40,
  },
  eyebrow: {
    color: "#74D6DB",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 2,
  },
  title: { color: "#F5F7FF", fontSize: 32, fontWeight: "800", marginTop: 8 },
  subtitle: {
    color: "#A9B6CB",
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    marginBottom: 14,
  },
  empty: {
    marginTop: 32,
    padding: 22,
    borderRadius: 22,
    backgroundColor: "#111E35",
    borderWidth: 1,
    borderColor: "#233653",
    alignItems: "center",
    gap: 10,
  },
  emptyIcon: { color: "#F0B878", fontSize: 40, marginBottom: 4 },
  card: {
    padding: 16,
    marginTop: 12,
    borderRadius: 20,
    backgroundColor: "#111E35",
    borderWidth: 1,
    borderColor: "#243753",
  },
  cardTop: { flexDirection: "row", alignItems: "center" },
  planetBadge: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#1D3150",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  cardCopy: { flex: 1 },
  cardTitle: {
    color: "#F5F7FF",
    fontSize: 16,
    lineHeight: 21,
    fontWeight: "700",
  },
  meta: { color: "#78DCE8", fontSize: 13, marginTop: 5 },
  chevron: { color: "#91A0B9", fontSize: 28, paddingLeft: 10 },
  date: { color: "#8F9DB4", fontSize: 12, marginTop: 12 },
  detailLine: { color: "#D3D9E8", fontSize: 13, lineHeight: 19, marginTop: 8 },
  thumbnail: {
    width: "100%",
    height: 118,
    borderRadius: 12,
    marginTop: 12,
    backgroundColor: "#1A2943",
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(3,8,18,0.88)",
    justifyContent: "center",
    padding: 12,
  },
  detailCard: {
    maxHeight: "95%",
    borderRadius: 24,
    backgroundColor: "#14223B",
    borderColor: "#344767",
    borderWidth: 1,
  },
  detailContent: { padding: 20, paddingTop: 54, gap: 10 },
  close: {
    position: "absolute",
    right: 12,
    top: 8,
    zIndex: 1,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#233653",
    alignItems: "center",
    justifyContent: "center",
  },
  closeText: { color: "#F5F7FF", fontSize: 24 },
  detailTitle: {
    color: "#F5F7FF",
    fontSize: 22,
    fontWeight: "800",
    marginTop: 8,
  },
  fieldLabel: {
    color: "#D8E1EF",
    fontSize: 13,
    fontWeight: "700",
    marginTop: 8,
  },
  input: {
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#344767",
    backgroundColor: "#0D192D",
    paddingHorizontal: 14,
    color: "#F5F7FF",
    fontSize: 15,
  },
  reviewPhoto: {
    width: "100%",
    height: 200,
    borderRadius: 16,
    marginVertical: 8,
    backgroundColor: "#1A2943",
  },
  noPhoto: { color: "#8F9DB4", fontSize: 13, marginVertical: 12 },
});
