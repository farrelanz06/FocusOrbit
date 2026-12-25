import * as Clipboard from "expo-clipboard";
import * as Notifications from "expo-notifications";
import {
  IosAuthorizationStatus,
  type NotificationPermissionsStatus,
} from "expo-notifications";
import { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import ActionButton from "../../components/ActionButton";
import { useAuth } from "../../context/AuthContext";
import {
  cancelStudyReminder,
  getScheduledStudyReminder,
  scheduleStudyReminder,
  type StudyReminderSchedule,
} from "../../services/localNotificationService";
import { registerForPushNotificationsAsync } from "../../services/pushNotificationService";

function getPermissionLabel(settings: NotificationPermissionsStatus): string {
  if (settings.granted) return "Allowed";
  if (settings.ios?.status === IosAuthorizationStatus.PROVISIONAL)
    return "Provisional";
  if (settings.canAskAgain === false) return "Blocked in device settings";
  return "Not yet allowed";
}

function formatRemaining(scheduledFor: string, now: number): string {
  const seconds = Math.max(
    0,
    Math.ceil((new Date(scheduledFor).getTime() - now) / 1000),
  );
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  if (hours > 0) return `${hours}h ${minutes}m remaining`;
  if (minutes > 0) return `${minutes}m ${remainingSeconds}s remaining`;
  return `${remainingSeconds}s remaining`;
}

export default function PushSettingsScreen() {
  const { user } = useAuth();
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [permission, setPermission] = useState("Checking…");
  const [hours, setHours] = useState("0");
  const [minutes, setMinutes] = useState("30");
  const [reminder, setReminder] = useState<StudyReminderSchedule | null>(null);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    void getScheduledStudyReminder()
      .then((value) => {
        if (active) {
          setReminder(value);
          setNow(Date.now());
        }
      })
      .catch((error: unknown) =>
        console.warn("Could not read study reminder", error),
      );
    void Notifications.getPermissionsAsync().then((status) => {
      if (active) setPermission(getPermissionLabel(status));
    });
    const clock = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      active = false;
      clearInterval(clock);
    };
  }, []);

  const register = async () => {
    setBusy(true);
    try {
      const result = await registerForPushNotificationsAsync();
      setToken(result.token);
      setPermission(
        getPermissionLabel(await Notifications.getPermissionsAsync()),
      );
      Alert.alert(
        "Device connected",
        `Push registration is ready on ${result.platform}.`,
      );
    } catch (error) {
      Alert.alert(
        "Could not connect this device",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const copyPushToken = async () => {
    if (!token) return;
    try {
      const copied = await Clipboard.setStringAsync(token);
      if (!copied) throw new Error("Clipboard access was not available.");
      Alert.alert(
        "Token copied",
        "The Expo Push Token is now on your clipboard.",
      );
    } catch (error) {
      Alert.alert(
        "Could not copy token",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  };

  const scheduleReminder = async () => {
    const totalMinutes = Number(hours || 0) * 60 + Number(minutes || 0);
    if (
      !Number.isFinite(totalMinutes) ||
      totalMinutes < 1 ||
      totalMinutes > 7 * 24 * 60
    ) {
      Alert.alert(
        "Choose a valid time",
        "Set a reminder from 1 minute to 7 days from now.",
      );
      return;
    }
    setBusy(true);
    try {
      const next = await scheduleStudyReminder(totalMinutes);
      setReminder(next);
      setPermission(
        getPermissionLabel(await Notifications.getPermissionsAsync()),
      );
    } catch (error) {
      Alert.alert(
        "Reminder not scheduled",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const cancelReminder = async () => {
    setBusy(true);
    try {
      await cancelStudyReminder();
      setReminder(null);
    } catch (error) {
      Alert.alert(
        "Could not cancel reminder",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const activeReminder =
    reminder && now !== null && new Date(reminder.scheduledFor).getTime() > now
      ? reminder
      : null;

  return (
    <KeyboardAvoidingView
      style={s.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={s.page}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <Text style={s.eyebrow}>A GENTLE NUDGE, WHEN YOU NEED IT</Text>
        <Text style={s.title}>Study reminders</Text>
        <Text style={s.intro}>
          Choose when you would like FocusOrbit to invite you back to your next
          study session.
        </Text>

        <View style={s.timerCard}>
          <View style={s.cardHeader}>
            <View>
              <Text style={s.label}>YOUR NEXT STUDY SESSION</Text>
              <Text style={s.heading}>Set a return timer</Text>
            </View>
            <View style={s.clockBadge}>
              <Text style={s.clockMark}>◷</Text>
            </View>
          </View>
          <Text style={s.helper}>
            The reminder is scheduled by your phone and can arrive while
            FocusOrbit is in the background.
          </Text>
          <View style={s.timeRow}>
            <View style={s.timeField}>
              <TextInput
                style={s.timeInput}
                value={hours}
                onChangeText={(value) =>
                  setHours(value.replace(/\D/g, "").slice(0, 3))
                }
                keyboardType="number-pad"
                maxLength={3}
                selectTextOnFocus
              />
              <Text style={s.timeUnit}>hours</Text>
            </View>
            <Text style={s.timeColon}>:</Text>
            <View style={s.timeField}>
              <TextInput
                style={s.timeInput}
                value={minutes}
                onChangeText={(value) =>
                  setMinutes(value.replace(/\D/g, "").slice(0, 2))
                }
                keyboardType="number-pad"
                maxLength={2}
                selectTextOnFocus
              />
              <Text style={s.timeUnit}>minutes</Text>
            </View>
          </View>
          <Text style={s.rangeHint}>From 1 minute up to 7 days</Text>
          <View style={s.button}>
            <ActionButton
              title={
                busy
                  ? "Scheduling…"
                  : activeReminder
                    ? "Change reminder time"
                    : "Remind me to study"
              }
              onPress={scheduleReminder}
              disabled={busy}
              symbol={{
                ios: "bell.badge",
                android: "notifications_active",
                web: "notifications_active",
              }}
            />
          </View>
          {activeReminder && (
            <View style={s.activeReminder}>
              <Text style={s.activeTitle}>A study reminder is set</Text>
              <Text style={s.activeText}>
                Scheduled for{" "}
                {new Date(activeReminder.scheduledFor).toLocaleString()}
              </Text>
              <Text style={s.countdown}>
                {formatRemaining(activeReminder.scheduledFor, now ?? 0)}
              </Text>
              <ActionButton
                title="Cancel this reminder"
                onPress={cancelReminder}
                disabled={busy}
                variant="secondary"
              />
            </View>
          )}
        </View>

        <View style={s.card}>
          <Text style={s.heading}>Device notifications</Text>
          <Text style={s.body}>Permission: {permission}</Text>
          <Text style={s.body}>
            Signed in as {user?.email ?? "FocusOrbit learner"}
          </Text>
          <View style={s.button}>
            <ActionButton
              title={
                busy
                  ? "Please wait…"
                  : token
                    ? "Device connected"
                    : "Connect for remote updates"
              }
              onPress={register}
              disabled={busy}
              variant="secondary"
              symbol={{
                ios: "iphone.radiowaves.left.and.right",
                android: "smartphone",
                web: "smartphone",
              }}
            />
          </View>
          {token ? (
            <View style={s.tokenPanel}>
              <Text style={s.tokenLabel}>EXPO PUSH TOKEN</Text>
              <Text
                selectable
                accessibilityLabel="Expo Push Token"
                style={s.tokenValue}
              >
                {token}
              </Text>
              <ActionButton
                title="Copy push token"
                onPress={() => {
                  void copyPushToken();
                }}
                disabled={busy}
                variant="secondary"
                symbol={{
                  ios: "doc.on.doc",
                  android: "content_copy",
                  web: "content_copy",
                }}
              />
              <Text style={s.tokenHint}>
                Keep this device token out of public posts. Use it with your
                push sender.
              </Text>
            </View>
          ) : null}
        </View>
        <Text style={s.finePrint}>
          Scheduled local reminders work without remote push credentials. Remote
          push on Android requires an installed development or production build
          and valid EAS/FCM setup.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#091326" },
  page: {
    flexGrow: 1,
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 40,
  },
  eyebrow: {
    color: "#7BCFD0",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.7,
  },
  title: { color: "#F3F5FA", fontSize: 31, fontWeight: "800", marginTop: 8 },
  intro: {
    color: "#AAB9CC",
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    marginBottom: 12,
  },
  timerCard: {
    borderRadius: 23,
    padding: 18,
    marginTop: 8,
    backgroundColor: "#122039",
    borderWidth: 1,
    borderColor: "#2B405B",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  label: {
    color: "#78C9CE",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.4,
  },
  heading: { color: "#F3F5FA", fontSize: 19, fontWeight: "700", marginTop: 5 },
  clockBadge: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1B344B",
  },
  clockMark: { color: "#91DEDA", fontSize: 29 },
  helper: { color: "#99A9BE", fontSize: 12, lineHeight: 19, marginTop: 13 },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 19,
  },
  timeField: {
    width: 105,
    minHeight: 93,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0A172A",
    borderWidth: 1,
    borderColor: "#314962",
  },
  timeInput: {
    minWidth: 66,
    color: "#F4F7FA",
    textAlign: "center",
    fontSize: 34,
    fontWeight: "700",
    padding: 0,
  },
  timeUnit: { color: "#8FA3B8", fontSize: 11, marginTop: 5 },
  timeColon: {
    color: "#7CCFD0",
    fontSize: 26,
    paddingHorizontal: 12,
    paddingBottom: 18,
  },
  rangeHint: {
    color: "#8293A9",
    fontSize: 11,
    textAlign: "center",
    marginTop: 10,
  },
  button: { marginTop: 16 },
  activeReminder: {
    borderTopWidth: 1,
    borderTopColor: "#2A3E57",
    marginTop: 18,
    paddingTop: 16,
    gap: 8,
  },
  activeTitle: { color: "#9AE0D8", fontSize: 14, fontWeight: "700" },
  activeText: { color: "#B6C2D2", fontSize: 12 },
  countdown: {
    color: "#F2F5FA",
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 5,
  },
  card: {
    borderRadius: 20,
    padding: 17,
    marginTop: 16,
    backgroundColor: "#101D32",
    borderWidth: 1,
    borderColor: "#22364F",
  },
  body: { color: "#AAB9CC", fontSize: 13, marginTop: 9 },
  tokenPanel: {
    marginTop: 14,
    padding: 13,
    borderRadius: 14,
    backgroundColor: "#0A1728",
    borderWidth: 1,
    borderColor: "#30445B",
    gap: 10,
  },
  tokenLabel: {
    color: "#7BCFD0",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  tokenValue: {
    color: "#D8E5EF",
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 0.15,
  },
  tokenHint: { color: "#8191A8", fontSize: 10, lineHeight: 15 },
  finePrint: { color: "#8191A8", fontSize: 11, lineHeight: 17, marginTop: 16 },
});
