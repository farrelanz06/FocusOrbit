# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.

## Test notifications

The notification screen is available from the Home screen using **NOTIFICATION TESTS**. Sign in first; the app needs valid `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` values in your local `.env`.

### Local and scheduled notifications

1. Open **NOTIFICATION TESTS** and grant notification permission when prompted.
2. Tap **SEND LOCAL TEST NOTIFICATION** to test an immediate on-device notification.
3. Tap **SCHEDULE TEST IN 5 SECONDS** to verify scheduled delivery without waiting for a reminder. Try it once with the app open and again with the app backgrounded. Tap the notification to verify it routes to Home.
4. Tap **ENABLE DAILY REMINDER**, background the app, and verify delivery after 24 hours. Use **TURN REMINDER OFF** to cancel it.
5. To test the mission-completion alert, start the shortest focus mission, background the app, and let its timer finish. Pause and resume a mission to verify its scheduled alert is cancelled and recreated for the remaining time. Tapping the completion notification should open the result screen.

### Push token registration and remote push

Remote push requires an Expo/EAS project ID and platform push credentials; these cannot be supplied by the app. Create or link your EAS project with `npx eas-cli@latest init`, then confirm the generated `projectId` is present at `expo.extra.eas.projectId` in `app.json`. Configure Android FCM v1 credentials and/or iOS APNs credentials in EAS, then create and install a development build:

```bash
npx eas-cli@latest build --profile development --platform android
# or
npx eas-cli@latest build --profile development --platform ios
```

Start Metro for the installed development build with `npx expo start --dev-client`. In the app, open **NOTIFICATION TESTS**, tap **REGISTER THIS DEVICE**, and then **SEND TEST PUSH**. Try with the app foregrounded and backgrounded, and tap the notification to verify Home routing. A physical device is recommended; Android emulators need Google Play services. Remote push is not available in Expo Go on Android. The token is held on the notification screen for this test session; this project does not currently store it in a backend for later or server-triggered notifications.

See the [Expo Notifications SDK reference](https://docs.expo.dev/versions/v57.0.0/sdk/notifications/) and [push notification setup guide](https://docs.expo.dev/push-notifications/push-notifications-setup/) for platform credential details.
