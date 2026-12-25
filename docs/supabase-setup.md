# Supabase setup and the demo creator account

## Supabase environment

The project reads `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, and `EXPO_PUBLIC_PLANET_API_KEY` from the root `.env`. Keep the anon/publishable key there and in EAS Preview environment settings. Never put a Supabase `service_role` key in a mobile app or GitHub.

## Create the creator and mission tables

1. Open the FocusOrbit project in Supabase Dashboard.
2. Choose **SQL Editor → New query**.
3. Copy all of `supabase/migrations/202612240001_focusorbit_roles_and_creator_missions.sql` into the editor and choose **Run**.
4. Confirm the `profiles` and `creator_missions` tables appear in Table Editor. The migration enables RLS. New accounts are always created with the `learner` role.

## Create the demo Creator account

1. Register through FocusOrbit with email `creator@focusorbit.demo` and callsign `FocusOrbit Creator`. Choose a demo password for your presentation; it is not stored in source code.
2. If email confirmation is enabled, confirm the account from the inbox or adjust the project’s Auth email-confirmation setting for the classroom demo.
3. In **SQL Editor**, run:

```sql
update public.profiles p
set role = 'creator'
from auth.users u
where p.id = u.id
  and lower(u.email) = 'creator@focusorbit.demo';
```

4. Sign out and sign back in. The app reads the role from `profiles`; Creator Studio should then appear.
5. Creator can create, edit, publish/unpublish, and delete guided study prompts linked to a planet. Learners can read published prompts and tap one to prefill their study goal and destination.

The role is assigned in Supabase, not through an app setting. RLS policies also protect the database, so hiding the Creator Studio button is not the only access control.

## Study history and Module 4

Study history persists locally through Expo SecureStore and synchronizes session details to the `study_sessions` table when signed in. RLS scopes every row to its owner. Study material and photo files remain in the app’s private document directory; the database stores their metadata, not local `file://` URIs. This keeps a local history available offline while allowing session records to return after signing in on another device. The migration adds the required table and owner-only policies.

## Android APK later

The existing EAS preview profile is configured to produce an APK. First add the Supabase URL and anon key to EAS environment `preview`, then run `eas build -p android --profile preview`. When EAS returns the APK download URL, create the QR code from that URL and test it on another device. Generate the QR only after the final APK is ready.
