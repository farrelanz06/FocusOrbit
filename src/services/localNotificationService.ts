import * as Notifications from "expo-notifications";
import {
  AndroidAudioContentType,
  AndroidAudioUsage,
  AndroidImportance,
  IosAuthorizationStatus,
} from "expo-notifications";
import { Platform } from "react-native";

export const MISSION_CHANNEL_ID = "mission-alerts";
export const REMINDER_CHANNEL_ID = "study-reminders";
export const GENERAL_CHANNEL_ID = "general-updates";

const notificationAudioAttributes = {
  usage: AndroidAudioUsage.NOTIFICATION,
  contentType: AndroidAudioContentType.SONIFICATION,
};

/** Create Android channels before requesting permissions or scheduling alerts. */
export async function configureNotificationChannels(): Promise<void> {
  if (Platform.OS !== "android") return;

  await Notifications.setNotificationChannelAsync(MISSION_CHANNEL_ID, {
    name: "Mission alerts",
    description: "Study mission completion and progress alerts",
    importance: AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 150, 250],
    lightColor: "#8B9CFF",
    sound: "default",
    audioAttributes: notificationAudioAttributes,
  });

  await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
    name: "Study reminders",
    description: "Daily reminders to start a focused study session",
    importance: AndroidImportance.DEFAULT,
    sound: "default",
    audioAttributes: notificationAudioAttributes,
  });

  await Notifications.setNotificationChannelAsync(GENERAL_CHANNEL_ID, {
    name: "General updates",
    description: "General FocusOrbit updates",
    importance: AndroidImportance.DEFAULT,
  });
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS !== "ios" && Platform.OS !== "android") return false;
  await configureNotificationChannels();
  const current = await Notifications.getPermissionsAsync();
  if (
    current.granted ||
    current.ios?.status === IosAuthorizationStatus.PROVISIONAL
  ) {
    return true;
  }
  const requested = await Notifications.requestPermissionsAsync();
  return (
    requested.granted ||
    requested.ios?.status === IosAuthorizationStatus.PROVISIONAL
  );
}

export async function showImmediateStudyNotification(): Promise<void> {
  const permitted = await requestNotificationPermission();
  if (!permitted) throw new Error("Notification permission was not granted.");
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "🛰️ FocusOrbit test notification",
      body: "Local notifications are working on this device.",
      data: { screen: "/", source: "local-test" },
      sound: "default",
    },
    trigger: null,
  });
}

export async function scheduleNotificationTest(): Promise<void> {
  const permitted = await requestNotificationPermission();
  if (!permitted) throw new Error("Notification permission was not granted.");
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "🛰️ FocusOrbit scheduled test",
      body: "Your scheduled local notification is working.",
      data: { screen: "/", source: "scheduled-test" },
      sound: "default",
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 5,
      ...(Platform.OS === "android" ? { channelId: GENERAL_CHANNEL_ID } : {}),
    },
  });
}

export async function scheduleMissionCompletionNotification(
  task: string,
  secondsRemaining: number,
  mission: { planetName: string; icon: string; duration: number },
): Promise<string | null> {
  if (secondsRemaining <= 0) return null;
  const permitted = await requestNotificationPermission();
  if (!permitted) return null;

  return Notifications.scheduleNotificationAsync({
    content: getMissionCompletionContent(task, mission),
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: Math.max(1, Math.ceil(secondsRemaining)),
      ...(Platform.OS === "android" ? { channelId: MISSION_CHANNEL_ID } : {}),
    },
  });
}

export async function showMissionCompletionNotification(
  task: string,
  mission: { planetName: string; icon: string; duration: number },
): Promise<void> {
  const permitted = await requestNotificationPermission();
  if (!permitted) throw new Error("Notification permission was not granted.");
  await Notifications.scheduleNotificationAsync({
    content: getMissionCompletionContent(task, mission),
    trigger: null,
  });
}

function getMissionCompletionContent(
  task: string,
  mission: { planetName: string; icon: string; duration: number },
): Notifications.NotificationContentInput {
  return {
    title: "🚀 Timer finished!",
    body: `Your learning task “${task}” is finished. Great work, astronaut!`,
    sound: "default",
    data: {
      screen: "/result",
      source: "local-mission",
      task,
      planetName: mission.planetName,
      icon: mission.icon,
      duration: String(mission.duration),
    },
  };
}

export async function cancelScheduledNotification(
  id: string | null,
): Promise<void> {
  if (!id) return;
  await Notifications.cancelScheduledNotificationAsync(id);
}

export async function scheduleDailyStudyReminder(): Promise<string> {
  const permitted = await requestNotificationPermission();
  if (!permitted) throw new Error("Notification permission was not granted.");
  await cancelDailyStudyReminder();
  return Notifications.scheduleNotificationAsync({
    content: {
      title: "🌙 Your orbit is waiting",
      body: "Take a moment to plan today's focused study session.",
      data: { screen: "/", source: "daily-reminder" },
      sound: "default",
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 24 * 60 * 60,
      repeats: true,
      ...(Platform.OS === "android" ? { channelId: REMINDER_CHANNEL_ID } : {}),
    },
  });
}

export async function cancelDailyStudyReminder(): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const reminderIds = scheduled
    .filter((item) => item.content.data?.source === "daily-reminder")
    .map((item) => item.identifier);
  await Promise.all(
    reminderIds.map((id) => Notifications.cancelScheduledNotificationAsync(id)),
  );
}
