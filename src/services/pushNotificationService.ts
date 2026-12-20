import { Platform } from "react-native";
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { configureNotificationChannels } from "./localNotificationService";

export interface PushRegistrationResult {
  token: string;
  platform: "ios" | "android";
}

/** Register this installation with Expo Push Service. A physical device is required. */
export async function registerForPushNotificationsAsync(): Promise<PushRegistrationResult> {
  if (!Device.isDevice) {
    throw new Error("Push token registration requires a physical iPhone or Android device.");
  }
  if (Platform.OS !== "ios" && Platform.OS !== "android") {
    throw new Error("Push notifications are supported here only on iOS and Android.");
  }

  await configureNotificationChannels();
  const current = await Notifications.getPermissionsAsync();
  let granted = current.granted || current.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
  if (!granted) {
    const requested = await Notifications.requestPermissionsAsync();
    granted = requested.granted || requested.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
  }
  if (!granted) throw new Error("Notification permission was denied. Enable it in device Settings.");

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) {
    throw new Error("Expo projectId is missing. Run `eas init`, then add the generated projectId to app.json under expo.extra.eas.projectId.");
  }

  const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  return { token, platform: Platform.OS };
}

/** Sends a test push through Expo. In production, call this from a trusted backend, not a client app. */
export async function sendExpoPushTest(token: string): Promise<void> {
  if (!token.startsWith("ExponentPushToken[") && !token.startsWith("ExpoPushToken[")) {
    throw new Error("This does not look like a valid Expo push token.");
  }
  const response = await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Accept-encoding": "gzip, deflate",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      to: token,
      title: "🛰️ FocusOrbit connection test",
      body: "Your device is connected to the FocusOrbit push service.",
      sound: "default",
      priority: "high",
      data: { screen: "/", source: "push-test" },
    }),
  });
  if (!response.ok) throw new Error(`Expo Push Service returned HTTP ${response.status}.`);
  const result = await response.json();
  const ticket = Array.isArray(result.data) ? result.data[0] : result.data;
  if (ticket?.status === "error") {
    throw new Error(ticket.message ?? "Expo Push Service rejected the notification.");
  }
}
