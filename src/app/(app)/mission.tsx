// MEMBER 2 — Mission: timer (useState + useEffect), back(), canGoBack(), replace()
import {
  Alert,
  Animated,
  Easing,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import ActionButton from "../../components/ActionButton";
import OrbitJourney from "../../components/OrbitJourney";
import { findPlanetById } from "../../data/planets";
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
  const {
    task,
    planetId,
    studyLocation,
    fileName,
    fileSize,
    fileType,
    fileUri,
  } = useLocalSearchParams<{
    task: string;
    planetId: string;
    studyLocation?: string;
    fileName?: string;
    fileSize?: string;
    fileType?: string;
    fileUri?: string;
  }>();

  const planet = findPlanetById(Number(planetId));

  const [secondsLeft, setSecondsLeft] = useState((planet?.duration ?? 0) * 60);
  const [isRunning, setIsRunning] = useState(true);
  const [completionNotificationId, setCompletionNotificationId] = useState<
    string | null
  >(null);
  const [missionAlertReady, setMissionAlertReady] = useState(false);
  const isCompleting = useRef(false);
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isLandscape = windowWidth > windowHeight;
  const [journeyProgress] = useState(() => new Animated.Value(0));
  const totalSeconds = Math.max(1, (planet?.duration ?? 1) * 60);
  const timerEndsAt = useRef<number | null>(null);

  useEffect(() => {
    const target = Math.min(1, Math.max(0, 1 - secondsLeft / totalSeconds));
    Animated.timing(journeyProgress, {
      toValue: target,
      duration: 850,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [journeyProgress, secondsLeft, totalSeconds]);

  // useEffect #1: hitung mundur tiap 1 detik selama isRunning true
  useEffect(() => {
    if (!isRunning) return;
    timerEndsAt.current = Date.now() + secondsLeft * 1000;
    const interval = setInterval(() => {
      if (timerEndsAt.current === null) return;
      setSecondsLeft(
        Math.max(0, Math.ceil((timerEndsAt.current - Date.now()) / 1000)),
      );
    }, 250);
    return () => clearInterval(interval); // cleanup
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
          const id = await scheduleMissionCompletionNotification(
            task ?? "your study task",
            secondsLeft,
            {
              planetName: planet?.name ?? "Unknown planet",
              duration: planet?.duration ?? 0,
            },
          );
          if (active) setCompletionNotificationId(id);
          else await cancelScheduledNotification(id);
        } catch (error) {
          console.warn("Could not schedule mission notification", error);
        } finally {
          if (active) setMissionAlertReady(true);
        }
      } else {
        setMissionAlertReady(true);
      }
    };
    void updateMissionAlert();
    return () => {
      active = false;
    };
    // Deliberately schedule only when run/pause state changes, not every timer tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning]);

  // useEffect #2: ketika waktu habis -> replace ke Result
  useEffect(() => {
    if (
      !planet ||
      secondsLeft > 0 ||
      !missionAlertReady ||
      isCompleting.current
    )
      return;
    isCompleting.current = true;

    const finishMission = async () => {
      try {
        if (!completionNotificationId) {
          await showMissionCompletionNotification(task ?? "your study task", {
            planetName: planet.name,
            duration: planet.duration,
          });
        }
      } catch (error) {
        console.warn(
          "Could not display mission completion notification",
          error,
        );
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
            duration: String(planet.duration),
            studyLocation: studyLocation ?? "",
            fileName: fileName ?? "",
            fileSize: fileSize ?? "",
            fileType: fileType ?? "",
            fileUri: fileUri ?? "",
            completedAt: new Date().toISOString(),
          },
        });
      }
    };

    void finishMission();
  }, [
    secondsLeft,
    missionAlertReady,
    planet,
    router,
    task,
    studyLocation,
    fileName,
    fileSize,
    fileType,
    fileUri,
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
        <Text style={styles.title}>Planet not found</Text>
        <ActionButton
          title="BACK TO HOME"
          onPress={() => router.replace("/(app)")}
        />
      </View>
    );
  }

  return (
    <View style={s.screen}>
      <StatusBar hidden />
      <OrbitJourney
        planetName={planet.name}
        progress={journeyProgress}
        isRunning={isRunning}
        fullScreen
      />

      <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
        <View
          style={[
            s.topHud,
            {
              top: Math.max(insets.top, 14) + 10,
              left: Math.max(insets.left, 18) + 4,
              right: Math.max(insets.right, 18) + 4,
            },
            isLandscape && s.landscapeHud,
          ]}
        >
          <View style={s.brandMark}>
            <Text style={s.brandMarkText}>FO</Text>
          </View>
          <View style={s.topCopy}>
            <Text style={s.brandEyebrow}>FOCUS ORBIT · FLIGHT DECK</Text>
            <Text style={s.destinationTitle}>
              BOUND FOR {planet.name.toUpperCase()}
            </Text>
          </View>
          <View style={s.transitBadge}>
            <View style={[s.statusLight, !isRunning && s.statusPaused]} />
            <Text style={s.transitText}>
              {isRunning ? "IN FLIGHT" : "PAUSED"}
            </Text>
          </View>
        </View>

        <View
          style={[
            s.missionHolo,
            {
              top: Math.max(insets.top, 14) + 60,
              left: Math.max(insets.left, 18) + 4,
              right: Math.max(insets.right, 18) + 4,
            },
            isLandscape && s.landscapeHolo,
          ]}
        >
          <Text style={s.holoEyebrow}>ACTIVE STUDY GOAL</Text>
          <Text numberOfLines={2} style={s.holoTask}>
            {task}
          </Text>
          {studyLocation || fileName ? (
            <View style={s.holoMetaRow}>
              {!!studyLocation && (
                <Text numberOfLines={1} style={s.holoMeta}>
                  SPOT · {studyLocation}
                </Text>
              )}
              {!!fileName && (
                <Text numberOfLines={1} style={s.holoMeta}>
                  FILE · {fileName}
                </Text>
              )}
            </View>
          ) : (
            <Text style={s.holoMeta}>ONE TASK · ONE FOCUS SESSION</Text>
          )}
        </View>

        <View
          style={[
            s.timerHolo,
            {
              top: isLandscape
                ? Math.max(insets.top, 14) + 170
                : Math.max(windowHeight * 0.47, Math.max(insets.top, 14) + 190),
              left: Math.max(insets.left, 18) + 4,
              right: Math.max(insets.right, 18) + 4,
            },
            isLandscape && s.landscapeTimer,
          ]}
        >
          <Text style={s.timerEyebrow}>
            {secondsLeft > 0 ? "FOCUS WINDOW" : "ARRIVAL CONFIRMED"}
          </Text>
          <Text style={[s.timerValue, { fontSize: isLandscape ? 46 : 56 }]}>
            {formatTime(secondsLeft)}
          </Text>
          <Text style={s.timerCaption}>
            {isRunning
              ? "Stay with this one thing"
              : "Engines held · take a breath"}
          </Text>
        </View>

        <View
          style={[
            s.dashboard,
            {
              left: Math.max(insets.left, 18) + 4,
              right: Math.max(insets.right, 18) + 4,
              bottom: Math.max(insets.bottom, 14) + 12,
            },
            isLandscape && s.landscapeDashboard,
          ]}
        >
          <View style={s.dashboardHeader}>
            <Text style={s.dashboardLabel}>COCKPIT CONTROLS</Text>
            <Text style={s.dashboardTelemetry}>
              {Math.round((1 - secondsLeft / totalSeconds) * 100)}% COMPLETE
            </Text>
          </View>
          <View style={s.dashboardActions}>
            <ActionButton
              title={isRunning ? "Pause focus" : "Resume focus"}
              onPress={() => setIsRunning(!isRunning)}
              symbol={
                isRunning
                  ? { ios: "pause.fill", android: "pause", web: "pause" }
                  : {
                      ios: "play.fill",
                      android: "play_arrow",
                      web: "play_arrow",
                    }
              }
              style={s.pauseButton}
            />
            <ActionButton
              title="End session"
              variant="danger"
              onPress={abortMission}
              symbol={{ ios: "xmark", android: "close", web: "close" }}
              style={s.endButton}
            />
          </View>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#050D19", overflow: "hidden" },
  topHud: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  landscapeHud: { right: "54%" },
  brandMark: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(29,70,86,0.88)",
    borderWidth: 1,
    borderColor: "rgba(134,231,226,0.55)",
  },
  brandMarkText: {
    color: "#B6F3EB",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1,
  },
  topCopy: { flex: 1 },
  brandEyebrow: {
    color: "#A4D6D8",
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 1.4,
  },
  destinationTitle: {
    color: "#F1FAFB",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.8,
    marginTop: 3,
  },
  transitBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 6,
    backgroundColor: "rgba(5,17,30,0.72)",
    borderWidth: 1,
    borderColor: "rgba(111,194,196,0.32)",
  },
  statusLight: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#71E2D1",
  },
  statusPaused: { backgroundColor: "#E9B870" },
  transitText: {
    color: "#C9E4E4",
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  missionHolo: {
    position: "absolute",
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderRadius: 16,
    backgroundColor: "rgba(7,22,39,0.72)",
    borderWidth: 1,
    borderColor: "rgba(98,205,214,0.48)",
    shadowColor: "#5DD6E0",
    shadowOpacity: 0.18,
    shadowRadius: 14,
    elevation: 3,
  },
  landscapeHolo: { right: "54%" },
  holoEyebrow: {
    color: "#75D6D7",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  holoTask: {
    color: "#F2FAFF",
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "700",
    marginTop: 4,
  },
  holoMetaRow: { flexDirection: "row", gap: 10, marginTop: 5 },
  holoMeta: {
    color: "#A4BACB",
    fontSize: 8,
    letterSpacing: 0.4,
    marginTop: 5,
    flexShrink: 1,
  },
  timerHolo: {
    position: "absolute",
    alignItems: "center",
    paddingVertical: 11,
    paddingHorizontal: 18,
    borderRadius: 19,
    backgroundColor: "rgba(5,16,31,0.62)",
    borderWidth: 1,
    borderColor: "rgba(157,229,236,0.38)",
  },
  landscapeTimer: {
    right: "54%",
    alignItems: "flex-start",
    paddingHorizontal: 15,
  },
  timerEyebrow: {
    color: "#8ACFD4",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1.7,
  },
  timerValue: {
    color: "#F5FCFF",
    fontWeight: "300",
    letterSpacing: 2,
    fontVariant: ["tabular-nums"],
    textShadowColor: "rgba(100,224,231,0.52)",
    textShadowRadius: 14,
  },
  timerCaption: { color: "#A9C3D0", fontSize: 10, marginTop: 1 },
  dashboard: {
    position: "absolute",
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 12,
    borderRadius: 20,
    backgroundColor: "rgba(8,18,31,0.91)",
    borderWidth: 1,
    borderColor: "rgba(92,153,169,0.48)",
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 8,
  },
  landscapeDashboard: { right: "54%" },
  dashboardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  dashboardLabel: {
    color: "#83C9CB",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  dashboardTelemetry: {
    color: "#8096A8",
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 0.7,
  },
  dashboardActions: { flexDirection: "row", gap: 8 },
  pauseButton: { flex: 1.3, minHeight: 46 },
  endButton: { flex: 0.9, minHeight: 46 },
});
