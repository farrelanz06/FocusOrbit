import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { IosAuthorizationStatus } from "expo-notifications";
import { Platform } from "react-native";
import { configureNotificationChannels } from "./localNotificationService";

export interface PushRegistrationResult {
  token: string;
  platform: "ios" | "android";
}

/** Register this installation with Expo Push Service on a supported native target. */
export async function registerForPushNotificationsAsync(): Promise<PushRegistrationResult> {
  if (Platform.OS !== "ios" && Platform.OS !== "android") {
    throw new Error(
      "Push token registration is supported only on iOS and Android.",
    );
  }

  if (Platform.OS === "android" && Constants.expoGoConfig) {
    throw new Error(
      "Android remote push notifications require a FocusOrbit development build. Expo Go can still receive local study reminders.",
    );
  }

  await configureNotificationChannels();
  const current = await Notifications.getPermissionsAsync();
  let granted =
    current.granted ||
    current.ios?.status === IosAuthorizationStatus.PROVISIONAL;
  if (!granted) {
    const requested = await Notifications.requestPermissionsAsync();
    granted =
      requested.granted ||
      requested.ios?.status === IosAuthorizationStatus.PROVISIONAL;
  }
  if (!granted)
    throw new Error(
      "Notification permission was denied. Enable it in device Settings.",
    );

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId;
  if (!projectId) {
    throw new Error(
      "Expo projectId is missing. Run `eas init`, then add the generated projectId to app.json under expo.extra.eas.projectId.",
    );
  }

  const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  return { token, platform: Platform.OS };
}
