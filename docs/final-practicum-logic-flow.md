# FocusOrbit — Final Practicum Code Logic Flow

This six-page source document explains the app architecture and the Module 1–6 evidence. Each numbered section is one PDF page in the companion document.

## Page 1 — Product and architecture

FocusOrbit turns a study task into a timed journey from Earth to a selected planet. The user signs in, chooses a task and optional study tools, starts a focus timer, and receives a completion notification before viewing a result and persistent history.

```text
Expo Router
  ├─ Root layout: AuthProvider, notification handler, route guard
  ├─ (auth): login and account registration
  └─ (app): Home → Mission → Result
                    └→ Notification settings
```

Key boundaries:
- `src/app` contains route screens and navigation transitions.
- `src/context/AuthContext.tsx` owns the Supabase session state.
- `src/services` holds API, notification, persistence, and routing logic.
- `src/data/planets.ts` holds typed planet records.
- `src/styles/styles.ts` supplies shared styles; screens use inline styles for local layout.

## Page 2 — Modules 1 and 2: syntax, UI, state, navigation

`Planet` in `src/data/planets.ts` defines the record shape. `planets` is an array of these objects and Home renders it with `map`. Helper declarations such as `formatTime` and `getPermissionLabel` encapsulate logic. Reusable `ActionButton` centralizes press states and variants. Shared external styles live in `src/styles/styles.ts`; screens also use inline styles for one-off layout and animation.

React state tracks selected planet, task, camera permission, timer state, notification settings, and history. Effects load persistent data, observe OS permission/scheduled notification state, and run/update the mission timer. The root `_layout.tsx` registers `<Stack.Screen>` groups and protects routes based on the Supabase session. `router.push` opens a mission/settings route, `router.back` returns from an aborted mission, and `router.replace` moves between auth/home/result without stale back history. Result uses `router.dismissTo` to return to Home.

```text
Home selects a planet and task → router.push("/mission", params)
Mission runs timer and animated journey → router.replace("/result", completed session)
Result saves history → router.dismissTo("/") for the next mission
```

## Page 3 — Module 3: asynchronous API

`src/services/planetService.ts` calls the Solar System OpenData endpoint and maps raw response fields into the `PlanetInfo` interface. `fetchPlanetInfo` is a custom Promise API: it validates configuration, calls `fetch`, parses JSON, then calls `resolve` with a typed `ApiResponse`; network/server failures call `reject`. The response chain uses `.then()` and `.catch()`. `getPlanetInfo` is a pre-built `async` function that awaits the custom function and a small delay. UI code should handle both response and error states.

```text
planet id → getPlanetInfo (async/await) → fetchPlanetInfo (new Promise)
fetch endpoint → .then(parse) → map interface → resolve
failure → .catch → reject
```

The API key comes from `EXPO_PUBLIC_PLANET_API_KEY`; the app does not embed a source-controlled key. Configure a rotated key in a local `.env` and in the EAS build environment before live API verification.

## Page 4 — Module 4: cloud auth and durable study history

Supabase Auth provides account creation and login. `AuthContext` restores and observes the session. On Android/iOS, the Supabase storage adapter saves auth state with Expo SecureStore; the root layout routes signed-out users to Login and signed-in users to Home.

Completed sessions are stored locally by `src/services/studyHistoryService.ts`. The result screen passes user, task, planet, duration, completion time, study location, and PDF/DOCX metadata to `saveStudySession`; SecureStore keeps the most recent records. Camera snapshots are copied into the app document directory so they remain available from Study History. A user can open a session detail and repeat its task. History is device-local and scoped by the authenticated user id; it does not require a Supabase table.

```text
Register/login → Supabase session → SecureStore adapter
Timer complete → Result → saveStudySession → SecureStore
Restart → AuthContext restores session; Home reloads history
```

## Page 5 — Module 5: device access

Home uses `expo-location` to request foreground permission and show the current study location. It uses `expo-document-picker` with PDF and DOCX MIME filters and validates the extension before passing metadata to the mission/result. Result uses `expo-camera` to take an optional study snapshot after permission is granted and saves it in app storage. `expo-device` adds an additional device-access library: Home displays the device manufacturer/model as the mission computer identity.

```text
Home → location permission → location label (optional)
Home → choose study document → filename/type/size (optional)
Home → choose planet/task → Mission
Result → camera permission → CameraView → optional snapshot
Home → expo-device manufacturer/model
```

Permissions are requested at the moment the feature is used. Denied optional permissions should leave the timer and other study features usable.

## Page 6 — Module 6, build, and verification

The root layout configures notification channels, displays foreground notifications, listens for notification taps, and routes to the destination. Mission schedules a completion alert while the timer is running and cancels/reschedules it on pause/resume. Study Reminders lets a learner set a one-off return timer from one minute to seven days; the OS sends the local notification when it expires. Settings can also register the physical device for remote push. Remote receipt requires valid EAS/APNs/FCM credentials and a compatible development/production build.

```text
Mission starts → schedule local completion notification
Pause → cancel; resume → schedule for remaining time
Timer ends → result route + completion notification
Settings → custom return timer → one-off study notification
Settings → OS permission → remote device push token
Notification tap → notificationRouting → intended app route
```

The Android preview profile must produce an installable APK (`android.buildType: apk`). EAS Build returns a downloadable build URL; a QR code must point to that URL and be tested on a second device/network before presentation. The repository’s `app.json` sets the FocusOrbit label, package identifier, and custom launcher/adaptive icons.

## Demonstration checklist
1. Register and sign in, then show the Home screen.
2. Start the one-minute Moon session and show the animated travel progress.
3. Pause and resume once; allow the timer to finish.
4. Show the result snapshot option and recent session history.
5. Test location/document/camera permissions on an Android device.
6. Enable a reminder and receive/tap a notification; test remote push after EAS credentials are configured.
7. Install the preview APK from the QR on another device.

Keep the companion PDF in `docs/` in the GitHub repository with the same source revision used for the APK.
