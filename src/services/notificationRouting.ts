import type { Notification } from "expo-notifications";
import type { Href } from "expo-router";

/** Keep this allow-list narrow: never navigate directly to arbitrary payload URLs. */
export function getNotificationDestination(notification: Notification): Href {
  const data = notification.request.content.data ?? {};
  const screen = typeof data.screen === "string" ? data.screen : "/";

  if (screen === "/mission") {
    const task = typeof data.task === "string" ? data.task : "";
    const planetId = typeof data.planetId === "string" ? data.planetId : "";
    if (!task.trim() || !planetId.trim()) return "/";
    return {
      pathname: "/mission",
      params: {
        task,
        planetId,
        studyLocation:
          typeof data.studyLocation === "string" ? data.studyLocation : "",
        fileName: typeof data.fileName === "string" ? data.fileName : "",
        fileSize: typeof data.fileSize === "string" ? data.fileSize : "",
        fileType: typeof data.fileType === "string" ? data.fileType : "",
      },
    };
  }

  if (screen === "/result") {
    const task = typeof data.task === "string" ? data.task : "";
    const planetName =
      typeof data.planetName === "string" ? data.planetName : "";
    const icon = typeof data.icon === "string" ? data.icon : "🪐";
    const duration = typeof data.duration === "string" ? data.duration : "";
    if (!task || !planetName || !duration) return "/";
    return {
      pathname: "/result",
      params: { task, planetName, icon, duration },
    };
  }
  if (screen === "/push" || screen === "/") return screen as Href;
  return "/";
}

export function routeFromNotification(
  router: { push: (href: Href) => void },
  notification: Notification,
): void {
  router.push(getNotificationDestination(notification));
}
