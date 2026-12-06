// MEMBER 3 — Result: tampil hasil, dismissTo("/") kembali ke Home
import { CameraType, CameraView, useCameraPermissions } from "expo-camera";
import { useRef, useState } from "react";
import { Alert, Button, Image, ScrollView, Text, View } from "react-native";

import { useLocalSearchParams, useRouter } from "expo-router";

import { styles } from "../../styles/styles";

export default function Result() {
  const router = useRouter();
  const {
    task,
    planetName,
    icon,
    duration,
    studyLocation,
    fileName,
    fileSize,
    fileType,
  } = useLocalSearchParams<{
    task: string;
    planetName: string;
    icon: string;
    duration: string;
    studyLocation?: string;
    fileName?: string;
    fileSize?: string;
    fileType?: string;
  }>();
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>("back");
  const [photo, setPhoto] = useState<string | null>(null);
  const camera = useRef<CameraView>(null);
  const captureProgress = async () => {
    try {
      const capture = await camera.current?.takePictureAsync();
      if (capture?.uri) setPhoto(capture.uri);
    } catch {
      Alert.alert(
        "Photo unavailable",
        "Could not capture your study progress. Try again.",
      );
    }
  };

  return (
    <ScrollView
      contentContainerStyle={{
        flexGrow: 1,
        padding: 20,
        backgroundColor: "#0B1026",
      }}
    >
      <Text style={styles.brandEyebrow}>SESSION COMPLETE</Text>
      <Text style={styles.planetEmoji}>{icon}</Text>
      <Text style={styles.title}>Landed on {planetName}! 🎉</Text>
      <Text style={styles.subtitle}>
        You focused for {duration} minutes on:
      </Text>
      <Text style={styles.resultTask}>{task}</Text>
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
      <Text style={styles.sectionTitle}>Save a study snapshot</Text>
      <Text style={styles.selectionHint}>
        Optionally photograph your finished notes or study result.
      </Text>
      {photo ? (
        <View style={{ alignItems: "center", marginBottom: 16 }}>
          <Image
            source={{ uri: photo }}
            style={{ width: 220, height: 150, borderRadius: 12 }}
          />
          <Button title="RETAKE SNAPSHOT" onPress={() => setPhoto(null)} />
        </View>
      ) : permission?.granted ? (
        <View
          style={{
            height: 150,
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
          <Button
            title="ENABLE CAMERA FOR SNAPSHOT"
            onPress={() => {
              void requestPermission();
            }}
          />
        </View>
      ) : !photo ? (
        <View style={styles.button}>
          <Button
            title="CAPTURE STUDY PROGRESS"
            onPress={() => {
              void captureProgress();
            }}
          />
        </View>
      ) : null}
      {permission?.granted && (
        <View style={styles.button}>
          <Button
            title={`SWITCH TO ${facing === "back" ? "FRONT" : "BACK"} CAMERA`}
            onPress={() =>
              setFacing((current) => (current === "back" ? "front" : "back"))
            }
          />
        </View>
      )}

      <View style={styles.button}>
        <Button
          title="LAUNCH NEW MISSION 🚀"
          onPress={() => router.dismissTo("/")}
        />
      </View>
    </ScrollView>
  );
}
