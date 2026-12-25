import * as Notifications from "expo-notifications";
import { Stack, useRouter, useSegments } from "expo-router";
import { useEffect, useRef } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { AuthProvider, useAuth } from "../context/AuthContext";
import { configureNotificationChannels } from "../services/localNotificationService";
import { routeFromNotification } from "../services/notificationRouting";

// One global foreground handler for the entire application (do not duplicate in screens).
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

function RootNavigator() {
  const { session, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const pendingNotification = useRef<Notifications.Notification | null>(null);
  const hasCheckedInitialResponse = useRef(false);
  const sessionRef = useRef(session);
  const loadingRef = useRef(isLoading);

  useEffect(() => {
    sessionRef.current = session;
    loadingRef.current = isLoading;
  }, [session, isLoading]);

  useEffect(() => {
    void configureNotificationChannels().catch((error) => {
      console.warn("Notification channel setup failed", error);
    });
  }, []);

  useEffect(() => {
    const receiveSubscription = Notifications.addNotificationReceivedListener(
      (notification) => {
        // Foreground receipt is intentionally observed here; the global handler displays the banner.
        console.log(
          "FocusOrbit notification received",
          notification.request.identifier,
        );
      },
    );

    const responseSubscription =
      Notifications.addNotificationResponseReceivedListener((response) => {
        pendingNotification.current = response.notification;
        if (!isLoading && session) {
          routeFromNotification(router, response.notification);
          pendingNotification.current = null;
          Notifications.clearLastNotificationResponse();
        } else if (!isLoading && !session) {
          router.replace("/(auth)/login");
        }
      });

    if (!hasCheckedInitialResponse.current) {
      hasCheckedInitialResponse.current = true;
      void Notifications.getLastNotificationResponseAsync()
        .then((response) => {
          if (!response?.notification) return;
          pendingNotification.current = response.notification;
          if (!loadingRef.current && sessionRef.current) {
            const notification = pendingNotification.current;
            pendingNotification.current = null;
            routeFromNotification(router, notification);
            Notifications.clearLastNotificationResponse();
          } else if (!loadingRef.current && !sessionRef.current) {
            router.replace("/(auth)/login");
          }
        })
        .catch((error) =>
          console.warn("Could not read initial notification response", error),
        );
    }

    return () => {
      receiveSubscription.remove();
      responseSubscription.remove();
    };
  }, [router, session, isLoading]);

  // Preserve a tapped destination until the user is authenticated.
  useEffect(() => {
    if (isLoading || !session || !pendingNotification.current) return;
    const notification = pendingNotification.current;
    pendingNotification.current = null;
    const timeout = setTimeout(() => {
      routeFromNotification(router, notification);
      Notifications.clearLastNotificationResponse();
    }, 250);
    return () => clearTimeout(timeout);
  }, [session, isLoading, router]);

  useEffect(() => {
    if (isLoading) return;
    const inAuthGroup = (segments as string[])[0] === "(auth)";
    if (!session && !inAuthGroup) {
      router.replace("/(auth)/login");
    } else if (session && inAuthGroup) {
      router.replace("/(app)");
    }
  }, [session, isLoading, segments, router]);

  return (
    <View style={styles.root}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(app)" />
      </Stack>
      {isLoading && (
        <View style={styles.shield}>
          <ActivityIndicator size="large" color="#38BDF8" />
        </View>
      )}
    </View>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0B1026" },
  shield: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#0B1026",
    justifyContent: "center",
    alignItems: "center",
  },
});
