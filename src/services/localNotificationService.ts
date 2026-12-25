import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import {
  AndroidAudioContentType,
  AndroidAudioUsage,
  AndroidImportance,
  IosAuthorizationStatus,
} from "expo-notifications";
import { Platform } from "react-native";

// Use fresh Android channel ids because Android freezes many channel settings.
export const MISSION_CHANNEL_ID = "mission-alerts-v2";
export const REMINDER_CHANNEL_ID = "study-reminders-v2";
const isAndroidExpoGo =
  Platform.OS === "android" && Boolean(Constants.expoGoConfig);

const notificationAudioAttributes = {
  usage: AndroidAudioUsage.NOTIFICATION,
  contentType: AndroidAudioContentType.SONIFICATION,
  flags: {
    enforceAudibility: false,
    requestHardwareAudioVideoSynchronization: false,
  },
};

/** Create Android channels before requesting permissions or scheduling alerts. */
export async function configureNotificationChannels(): Promise<void> {
  // Expo Go's Android notification module does not reliably support custom
  // channels. Its default channel still supports local scheduled alerts.
  if (Platform.OS !== "android" || isAndroidExpoGo) return;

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
    description: "Scheduled reminders to return to a focused study session",
    importance: AndroidImportance.DEFAULT,
    sound: "default",
    audioAttributes: notificationAudioAttributes,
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

export async function scheduleMissionCompletionNotification(
  task: string,
  secondsRemaining: number,
  mission: { planetName: string; duration: number },
): Promise<string | null> {
  if (secondsRemaining <= 0) return null;
  const permitted = await requestNotificationPermission();
  if (!permitted) return null;

  return Notifications.scheduleNotificationAsync({
    content: getMissionCompletionContent(task, mission),
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: Math.max(1, Math.ceil(secondsRemaining)),
      ...(!isAndroidExpoGo && Platform.OS === "android"
        ? { channelId: MISSION_CHANNEL_ID }
        : {}),
    },
  });
}

export async function showMissionCompletionNotification(
  task: string,
  mission: { planetName: string; duration: number },
): Promise<void> {
  const permitted = await requestNotificationPermission();
  if (!permitted) throw new Error("Notification permission was not granted.");
  await Notifications.scheduleNotificationAsync({
    content: getMissionCompletionContent(task, mission),
    trigger: isAndroidExpoGo ? null : { channelId: MISSION_CHANNEL_ID },
  });
}

function getMissionCompletionContent(
  task: string,
  mission: { planetName: string; duration: number },
): Notifications.NotificationContentInput {
  return {
    title: "Focus session complete",
    body: `Your learning task “${task}” is finished. Great work, astronaut!`,
    sound: "default",
    data: {
      screen: "/result",
      source: "local-mission",
      task,
      planetName: mission.planetName,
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

export interface StudyReminderSchedule {
  identifier: string;
  scheduledFor: string;
}

const STUDY_REMINDER_SOURCE = "study-reminder";

export async function getScheduledStudyReminder(): Promise<StudyReminderSchedule | null> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const reminder = scheduled.find(
    (item) => item.content.data?.source === STUDY_REMINDER_SOURCE,
  );
  const scheduledFor = reminder?.content.data?.scheduledFor;
  if (!reminder || typeof scheduledFor !== "string") return null;
  return { identifier: reminder.identifier, scheduledFor };
}

export async function scheduleStudyReminder(
  minutes: number,
): Promise<StudyReminderSchedule> {
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > 7 * 24 * 60) {
    throw new Error("Choose a reminder time from 1 minute to 7 days.");
  }
  const permitted = await requestNotificationPermission();
  if (!permitted) throw new Error("Notification permission was not granted.");
  await cancelStudyReminder();
  const scheduledFor = new Date(Date.now() + minutes * 60 * 1000).toISOString();
  const identifier = await Notifications.scheduleNotificationAsync({
    content: {
      title: "It's time to study",
      body: "Your planned break is over. Open FocusOrbit when you're ready to begin.",
      data: { screen: "/", source: STUDY_REMINDER_SOURCE, scheduledFor },
      sound: "default",
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: Math.max(60, Math.round(minutes * 60)),
      ...(!isAndroidExpoGo && Platform.OS === "android"
        ? { channelId: REMINDER_CHANNEL_ID }
        : {}),
    },
  });
  return { identifier, scheduledFor };
}

export async function cancelStudyReminder(): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const reminderIds = scheduled
    .filter((item) => item.content.data?.source === STUDY_REMINDER_SOURCE)
    .map((item) => item.identifier);
  await Promise.all(
    reminderIds.map((id) => Notifications.cancelScheduledNotificationAsync(id)),
  );
}
