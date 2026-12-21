// MEMBER 2 — Mission: timer (useState + useEffect), back(), canGoBack(), replace()
import { Alert, Button, Text, View } from "react-native";

import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";

import { planets } from "../../data/planets";
import {
  cancelScheduledNotification,
  scheduleMissionCompletionNotification,
  showMissionCompletionNotification,
} from "../../services/localNotificationService";
import { styles } from "../../styles/styles";

const formatTime = (totalSeconds: number) => {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

export default function Mission() {
  const router = useRouter();
  const { task, planetId, studyLocation, fileName, fileSize, fileType } =
    useLocalSearchParams<{
      task: string;
      planetId: string;
      studyLocation?: string;
      fileName?: string;
      fileSize?: string;
      fileType?: string;
    }>();

  const planet = planets.find((p) => p.id === Number(planetId));

  const [secondsLeft, setSecondsLeft] = useState((planet?.duration ?? 0) * 60);
  const [isRunning, setIsRunning] = useState(true);
  const [completionNotificationId, setCompletionNotificationId] = useState<string | null>(null);
  const isDemoSkip = useRef(false);
  const isCompleting = useRef(false);

  // useEffect #1: hitung mundur tiap 1 detik selama isRunning true
  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(interval); // cleanup
  }, [isRunning]);

  // Keep the OS notification aligned with the remaining mission time.
  // Pause cancels the old alert; resume schedules a new alert for the remaining time.
  useEffect(() => {
    let active = true;
    const updateMissionAlert = async () => {
      await cancelScheduledNotification(completionNotificationId);
      if (!active) return;
      setCompletionNotificationId(null);
      if (isRunning && secondsLeft > 0) {
        try {
          const id = await scheduleMissionCompletionNotification(task ?? "your study task", secondsLeft, {
            planetName: planet?.name ?? "Unknown planet",
            icon: planet?.icon ?? "🪐",
            duration: planet?.duration ?? 0,
          });
          if (active) setCompletionNotificationId(id);
          else await cancelScheduledNotification(id);
        } catch (error) {
          console.warn("Could not schedule mission notification", error);
        }
      }
    };
    void updateMissionAlert();
    return () => { active = false; };
    // Deliberately schedule only when run/pause state changes, not every timer tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning]);

  // useEffect #2: ketika waktu habis -> replace ke Result
  useEffect(() => {
    if (!planet || secondsLeft > 0 || isCompleting.current) return;
    isCompleting.current = true;

    const finishMission = async () => {
      try {
        if (isDemoSkip.current) {
          await cancelScheduledNotification(completionNotificationId);
          await showMissionCompletionNotification(task ?? "your study task", {
            planetName: planet.name,
            icon: planet.icon,
            duration: planet.duration,
          });
        } else if (!completionNotificationId) {
          await showMissionCompletionNotification(task ?? "your study task", {
            planetName: planet.name,
            icon: planet.icon,
            duration: planet.duration,
          });
        }
      } catch (error) {
        console.warn("Could not display mission completion notification", error);
        Alert.alert(
          "Mission complete",
          "Your timer has finished, but the notification could not be displayed. Check notification permission in device Settings.",
        );
      } finally {
        router.replace({
          pathname: "/result",
          params: {
            task,
            planetName: planet.name,
            icon: planet.icon,
            duration: String(planet.duration),
            studyLocation: studyLocation ?? "",
            fileName: fileName ?? "",
            fileSize: fileSize ?? "",
            fileType: fileType ?? "",
          },
        });
      }
    };

    void finishMission();
  }, [
    secondsLeft,
    planet,
    router,
    task,
    studyLocation,
    fileName,
    fileSize,
    fileType,
    completionNotificationId,
  ]);

  const abortMission = () => {
    Alert.alert("Abort Mission?", "Your progress will be lost.", [
      { text: "Stay", style: "cancel" },
      {
        text: "Abort",
        style: "destructive",
        onPress: () => {
          void cancelScheduledNotification(completionNotificationId);
          // canGoBack: aman kalau halaman ini dibuka tanpa history
          if (router.canGoBack()) {
            router.back();
          } else {
            router.replace("/");
          }
        },
      },
    ]);
  };

  if (!planet) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.title}>Planet not found 🛸</Text>
        <Button title="Back to Earth" onPress={() => router.replace("/")} />
      </View>
    );
  }

  return (
    <View style={styles.centerContainer}>
      <Text style={styles.planetEmoji}>{planet.icon}</Text>
      <Text style={styles.brandEyebrow}>FOCUS SESSION IN PROGRESS</Text>
      <Text style={styles.title}>Journey to {planet.name}</Text>
      <Text style={styles.subtitle}>Current task: {task}</Text>
      {!!studyLocation && (
        <Text style={styles.subtitle}>Study spot: {studyLocation}</Text>
      )}
      {!!fileName && (
        <Text style={styles.subtitle}>
          Study material: {fileName}
          {fileSize ? ` · ${(Number(fileSize) / 1024).toFixed(0)} KB` : ""}
          {fileType ? ` · ${fileType}` : ""}
        </Text>
      )}

      <View
        style={{
          alignSelf: "center",
          minWidth: 220,
          paddingVertical: 18,
          paddingHorizontal: 24,
          borderRadius: 18,
          borderWidth: 1,
          borderColor: "#263254",
          backgroundColor: "#141C36",
          marginBottom: 14,
        }}
      >
        <Text style={styles.timerText}>{formatTime(secondsLeft)}</Text>
        <Text style={styles.deviceText}>
          {isRunning ? "Stay with one task" : "Session paused"}
        </Text>
      </View>

      <View style={styles.button}>
        <Button
          title={isRunning ? "PAUSE ⏸" : "RESUME ▶"}
          onPress={() => setIsRunning(!isRunning)}
        />
      </View>

      <View style={styles.button}>
        <Button title="ABORT MISSION" color="#D64545" onPress={abortMission} />
      </View>

      {/* Tombol demo supaya mudah dites saat asistensi, hapus kalau tidak perlu */}
      <View style={styles.button}>
        <Button
          title="Skip to finish (demo)"
          color="#687493"
          onPress={() => {
            isDemoSkip.current = true;
            setSecondsLeft(0);
          }}
        />
      </View>
    </View>
  );
}
