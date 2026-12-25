# FocusOrbit Final Practicum Readiness

Audit date: 25 December 2026

## Mandatory module checklist

| Requirement | Status | Evidence / remaining action |
|---|---|---|
| Module 1: custom functions, loops, types/objects, inline and external styles | Implemented | `Planet[]` is typed; `findPlanetById` and `findPlanetByName` use explicit `for...of` loops and are called by Mission/Home; screens use shared styles and local inline styles. |
| Module 2: state, effects, navigation and stack layout | Implemented | `useState`/`useEffect`; Expo Router `push`, `back`, `replace`, and `dismissTo`; root and app `_layout.tsx` declare `Stack.Screen`. |
| Module 3: external API and async patterns | Implemented in source | `planetService.ts` fetches the Solar System endpoint, maps an interface, and includes custom Promise `resolve`/`reject`, `.then()`, and an `async` wrapper. The live endpoint response was not tested in this audit. |
| Module 4: persistent local/cloud data | Implemented in source | Auth is persisted with SecureStore; session history keeps a local cache and syncs to Supabase `study_sessions` under owner RLS. Verify the migration is applied and confirm a session remains after sign-out/in on another install. |
| Module 5: device access and logic-flow PDF | Implemented | Location, Camera, DocumentPicker (PDF/DOCX), and `expo-device` are used. The logic-flow PDF has 8 pages. The PDF still needs to be committed/pushed to GitHub. |
| Module 6: notifications | Implemented in source; remote receipt needs demo | Local reminders and session-completion notifications are integrated. Push screen registers an Expo Push Token and provides a copy button. Send a remote push to that token on the installed build to demonstrate receipt. |

## Application states and access

- Before login, the root route guard sends the user to Login/Register.
- After login, the restored Supabase session routes to Home.
- Learners can use published creator prompts and manage their own Study History.
- Creators can CRUD and publish/unpublish guided study prompts in Creator Studio. Supabase role lookup and RLS enforce access.

## Android build, app identity, and QR

- The user confirmed EAS finished Android build `866e3fda-df41-4a7f-a26c-f58e4d7056b2`; the EAS CLI printed an install link and QR.
- The preview profile creates an APK and uses the `preview` EAS environment. App display name is FocusOrbit and custom icon/adaptive icon assets are configured.
- That APK was built before `expo-clipboard` was added for the Copy push token feature. Rebuild the preview APK before presenting the latest code; create the final QR from the new EAS install URL. The old QR remains valid only for the older APK.
- The report and migration are present in the local project but have not been committed or pushed to GitHub.

## Verification performed

- `tsc --noEmit`: passed.
- `git diff --check`: no whitespace errors; Git reported normal LF-to-CRLF conversion notices on Windows.
- Runtime permission flows, actual remote push receipt, and the rebuilt APK/QR still need on-device verification.
