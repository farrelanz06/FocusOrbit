import { useEffect, useState } from "react";
import { Alert, Button, Platform, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import * as Notifications from "expo-notifications";
import { useAuth } from "../../context/AuthContext";
import { registerForPushNotificationsAsync, sendExpoPushTest } from "../../services/pushNotificationService";
import { cancelDailyStudyReminder, scheduleDailyStudyReminder, showImmediateStudyNotification } from "../../services/localNotificationService";

export default function PushSettingsScreen() {
  const { user } = useAuth();
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [permission, setPermission] = useState("Not checked");
  const [reminderEnabled, setReminderEnabled] = useState(false);

  useEffect(() => {
    let mounted = true;
    void Notifications.getAllScheduledNotificationsAsync().then((items) => {
      if (mounted) setReminderEnabled(items.some((item) => item.content.data?.source === "daily-reminder"));
    }).catch(() => undefined);
    void Notifications.getPermissionsAsync().then((status) => {
      if (mounted) setPermission(status.granted ? "Granted" : "Not granted");
    }).catch(() => undefined);
    return () => { mounted = false; };
  }, []);

  const register = async () => {
    setBusy(true);
    try {
      const result = await registerForPushNotificationsAsync();
      setToken(result.token);
      const status = await Notifications.getPermissionsAsync();
      setPermission(status.granted ? "Granted" : "Provisional");
      Alert.alert("Device registered", `Push token generated for ${result.platform}.`);
    } catch (error) {
      Alert.alert("Registration failed", error instanceof Error ? error.message : "Unknown error.");
    } finally {
      setBusy(false);
    }
  };

  const sendTest = async () => {
    if (!token) return;
    setBusy(true);
    try {
      await sendExpoPushTest(token);
      Alert.alert("Test submitted", "Expo accepted the test notification. Delivery may take a few moments.");
    } catch (error) {
      Alert.alert("Test failed", error instanceof Error ? error.message : "Unknown error.");
    } finally {
      setBusy(false);
    }
  };

  const sendLocalTest = async () => {
    try {
      await showImmediateStudyNotification();
    } catch (error) {
      Alert.alert("Local notification failed", error instanceof Error ? error.message : "Unknown error.");
    }
  };

  const toggleReminder = async () => {
    setBusy(true);
    try {
      if (reminderEnabled) {
        await cancelDailyStudyReminder();
        setReminderEnabled(false);
      } else {
        await scheduleDailyStudyReminder();
        setReminderEnabled(true);
      }
    } catch (error) {
      Alert.alert("Reminder unavailable", error instanceof Error ? error.message : "Unknown error.");
    } finally {
      setBusy(false);
    }
  };

  const shareToken = async () => {
    if (token) await Share.share({ message: token });
  };

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={styles.eyebrow}>MISSION CONTROL / COMMUNICATIONS</Text>
      <Text style={styles.title}>Notification settings</Text>
      <Text style={styles.subtitle}>Manage reminders and connect this device to FocusOrbit push notifications.</Text>

      <View style={styles.card}>
        <Text style={styles.heading}>Device registration</Text>
        <Text style={styles.label}>Account</Text>
        <Text style={styles.value}>{user?.email ?? "Signed-in user"}</Text>
        <Text style={styles.label}>Platform</Text>
        <Text style={styles.value}>{Platform.OS === "ios" ? "iPhone / iOS" : "Android"}</Text>
        <Text style={styles.label}>Permission</Text>
        <Text style={styles.value}>{permission}</Text>
        <View style={styles.button}>
          <Button title={busy ? "PLEASE WAIT…" : "REGISTER THIS DEVICE"} onPress={register} disabled={busy} />
        </View>
        {!!token && <>
          <Text style={styles.label}>Expo Push Token</Text>
          <Text selectable style={styles.token}>{token}</Text>
          <View style={styles.button}><Button title="SHARE TOKEN" onPress={shareToken} /></View>
          <View style={styles.button}><Button title="SEND TEST PUSH" onPress={sendTest} disabled={busy} /></View>
        </>}
      </View>

      <View style={styles.card}>
        <Text style={styles.heading}>Local notification test</Text>
        <Text style={styles.subtitle}>Send an immediate on-device notification without using the remote push service.</Text>
        <View style={styles.button}><Button title="SEND LOCAL TEST NOTIFICATION" onPress={sendLocalTest} /></View>
      </View>

      <View style={styles.card}>
        <Text style={styles.heading}>Daily study reminder</Text>
        <Text style={styles.subtitle}>Repeat a reminder every 24 hours from the time it is enabled.</Text>
        <Text style={styles.value}>Status: {reminderEnabled ? "Enabled" : "Disabled"}</Text>
        <View style={styles.button}>
          <Button title={reminderEnabled ? "TURN REMINDER OFF" : "ENABLE DAILY REMINDER"} onPress={toggleReminder} disabled={busy} color={reminderEnabled ? "#B94A55" : undefined} />
        </View>
      </View>

      <Text style={styles.note}>Remote push delivery requires an Expo development or production build and valid APNs (iOS) / FCM v1 (Android) credentials. Never put Firebase service-account credentials in this app.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, padding: 20, paddingBottom: 36, backgroundColor: "#0B1026" },
  eyebrow: { color: "#8B9CFF", fontSize: 11, letterSpacing: 2, marginBottom: 10 },
  title: { color: "#F4F6FF", fontSize: 28, fontWeight: "800", marginBottom: 8 },
  subtitle: { color: "#AAB5D1", fontSize: 14, lineHeight: 21, marginBottom: 12 },
  card: { backgroundColor: "#141C36", borderColor: "#263254", borderWidth: 1, borderRadius: 18, padding: 18, marginTop: 16 },
  heading: { color: "#F4F6FF", fontSize: 18, fontWeight: "700", marginBottom: 14 },
  label: { color: "#8290B1", fontSize: 12, marginTop: 10, marginBottom: 4 },
  value: { color: "#E8ECFA", fontSize: 14 },
  token: { color: "#A8C7FF", fontSize: 12, lineHeight: 18, marginTop: 4 },
  button: { marginTop: 14 },
  note: { color: "#8290B1", fontSize: 12, lineHeight: 18, marginTop: 20 },
});
