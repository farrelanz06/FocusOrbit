// MEMBER 3 — Result: tampil hasil, dismissTo("/") kembali ke Home
import { CameraType, CameraView, useCameraPermissions } from "expo-camera";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

import { useLocalSearchParams, useRouter } from "expo-router";

import ActionButton from "../../components/ActionButton";
import { CelestialBody } from "../../components/OrbitJourney";
import { useAuth } from "../../context/AuthContext";
import {
  persistStudyPhoto,
  saveStudySession,
} from "../../services/studyHistoryService";
import { styles } from "../../styles/styles";

export default function Result() {
  const router = useRouter();
  const { user } = useAuth();
  const userId = user?.id;
  const userName = user?.user_metadata?.callsign ?? user?.email ?? "Learner";
  const {
    task,
    planetName,
    duration,
    studyLocation,
    fileName,
    fileSize,
    fileType,
    fileUri,
    completedAt,
  } = useLocalSearchParams<{
    task: string;
    planetName: string;
    duration: string;
    studyLocation?: string;
    fileName?: string;
    fileSize?: string;
    fileType?: string;
    fileUri?: string;
    completedAt?: string;
  }>();
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>("back");
  const [photo, setPhoto] = useState<string | null>(null);
  const camera = useRef<CameraView>(null);
  const savedHistory = useRef(false);
  const width = useWindowDimensions().width;
  const sessionId = completedAt || `${planetName}-${task}`;

  const saveSession = useCallback(
    (photoUri?: string) => {
      if (!userId || !task || !planetName || !duration) return;
      void saveStudySession(userId, {
        id: sessionId,
        task,
        planetName,
        duration: Number(duration),
        completedAt: completedAt || new Date().toISOString(),
        userName,
        studyLocation,
        fileName,
        fileSize: fileSize ? Number(fileSize) : undefined,
        fileType,
        fileUri,
        photoUri,
      }).catch((error: unknown) =>
        console.warn("Could not save study history", error),
      );
    },
    [
      completedAt,
      duration,
      fileName,
      fileSize,
      fileType,
      fileUri,
      planetName,
      sessionId,
      studyLocation,
      task,
      userId,
      userName,
    ],
  );

  useEffect(() => {
    if (!userId || !task || !planetName || !duration || savedHistory.current)
      return;
    savedHistory.current = true;
    saveSession();
  }, [duration, planetName, saveSession, task, userId]);
  const captureProgress = async () => {
    try {
      const capture = await camera.current?.takePictureAsync();
      if (capture?.uri) {
        const savedUri = await persistStudyPhoto(sessionId, capture.uri);
        setPhoto(savedUri);
        saveSession(savedUri);
      }
    } catch {
      Alert.alert(
        "Photo unavailable",
        "Could not capture your study progress. Try again.",
      );
    }
  };

  return (
    <ScrollView
      contentContainerStyle={[
        s.page,
        { maxWidth: 760, width: "100%", alignSelf: "center" },
      ]}
    >
      <View style={s.successOrb}>
        <CelestialBody name={planetName} size={72} />
      </View>
      <Text style={styles.brandEyebrow}>A MOMENT WORTH KEEPING</Text>
      <Text style={[styles.title, { fontSize: width < 380 ? 25 : 30 }]}>
        You made it to {planetName}.
      </Text>
      <Text style={s.subtitle}>
        You gave {duration} minutes to this intention
      </Text>
      <View style={s.taskCard}>
        <Text style={s.taskLabel}>YOUR STUDY FOCUS</Text>
        <Text style={styles.resultTask}>{task}</Text>
      </View>
      {!!studyLocation && (
        <Text style={styles.selectedText}>Study spot: {studyLocation}</Text>
      )}
      {!!fileName && (
        <Text style={styles.selectedText}>
          Reviewed: {fileName}
          {fileSize ? ` · ${(Number(fileSize) / 1024).toFixed(0)} KB` : ""}
          {fileType ? ` · ${fileType}` : ""}
        </Text>
      )}
      <View style={s.snapshotHeader}>
        <Text style={styles.sectionTitle}>Add a memory to your journal</Text>
        <Text style={s.optional}>OPTIONAL</Text>
      </View>
      <Text style={styles.selectionHint}>
        Optionally photograph your finished notes or study result.
      </Text>
      {photo ? (
        <View style={{ alignItems: "center", marginBottom: 16 }}>
          <Image source={{ uri: photo }} style={s.photoPreview} />
          <ActionButton
            title="RETAKE SNAPSHOT"
            variant="secondary"
            onPress={() => setPhoto(null)}
          />
        </View>
      ) : permission?.granted ? (
        <View
          style={{
            height: width > 650 ? 230 : 190,
            overflow: "hidden",
            borderRadius: 12,
            marginBottom: 12,
          }}
        >
          <CameraView ref={camera} style={{ flex: 1 }} facing={facing} />
        </View>
      ) : null}
      {!permission?.granted ? (
        <View style={styles.button}>
          <ActionButton
            title="ENABLE CAMERA FOR SNAPSHOT"
            onPress={() => {
              void requestPermission();
            }}
          />
        </View>
      ) : !photo ? (
        <View style={styles.button}>
          <ActionButton
            title="CAPTURE STUDY PROGRESS"
            onPress={() => void captureProgress()}
          />
        </View>
      ) : null}
      {permission?.granted && (
        <View style={styles.button}>
          <ActionButton
            title={`SWITCH TO ${facing === "back" ? "FRONT" : "BACK"} CAMERA`}
            variant="secondary"
            onPress={() =>
              setFacing((current) => (current === "back" ? "front" : "back"))
            }
          />
        </View>
      )}

      <View style={styles.button}>
        <ActionButton
          title="Plan another study session"
          onPress={() => router.dismissTo("/")}
        />
      </View>

      <Text style={s.journalNote}>
        Your completed session is saved in Study History. You can return to its
        details and repeat the same focus task later.
      </Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 40,
    backgroundColor: "#091326",
  },
  successOrb: {
    width: 94,
    height: 94,
    borderRadius: 47,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
    backgroundColor: "#172D43",
    borderWidth: 1,
    borderColor: "#4C8793",
    shadowColor: "#75D4D6",
    shadowOpacity: 0.28,
    shadowRadius: 18,
    elevation: 5,
  },
  successIcon: { fontSize: 46 },
  subtitle: {
    color: "#A6B4C8",
    textAlign: "center",
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    marginBottom: 16,
  },
  taskCard: {
    backgroundColor: "#122039",
    borderColor: "#253A55",
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    marginVertical: 8,
  },
  taskLabel: {
    color: "#78C9CE",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.6,
    marginBottom: 8,
  },
  snapshotHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
  },
  optional: { color: "#8999AE", fontSize: 9, letterSpacing: 1 },
  photoPreview: {
    width: "100%",
    maxWidth: 380,
    height: 230,
    borderRadius: 16,
    marginBottom: 14,
    backgroundColor: "#16243B",
  },
  journalNote: {
    color: "#8494AA",
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
    marginTop: 20,
  },
});
