# Supabase auth setup (Tuwaye)

## Disable email confirmation (recommended for now)

The confirmation link uses your project **Site URL**. If that is `http://localhost:3000`, the link opens in a browser and fails on a phone.

1. Open [Supabase Dashboard](https://supabase.com/dashboard) → your project.
2. **Authentication** → **Providers** → **Email**.
3. Turn **OFF** → **Confirm email**.
4. Click **Save**.

New sign-ups get a session immediately and can use the app without clicking an email link.

## Fix redirect URL (when you turn confirmation back on)

1. **Authentication** → **URL Configuration**
2. **Site URL**: use your app scheme, not localhost, e.g. `asrfrontend://`
3. **Redirect URLs** — add:
   - `asrfrontend://**`
   - `exp://**` (Expo Go dev)
4. Optional in `.env`:
   ```env
   EXPO_PUBLIC_SUPABASE_AUTH_REDIRECT=asrfrontend://auth/callback
   ```

## After changing settings

- Existing users created with confirmation required may still be unconfirmed. In **Authentication** → **Users**, confirm manually or delete and re-register.
- Restart Expo: `npx expo start -c`
