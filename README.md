<p align="center">
  <img src="./assets/images/tuwayelogo.png" alt="Tuwaye AI logo" width="96">
</p>

# Tuwaye AI

**Speech practice and everyday communication, built in Uganda.**

Tuwaye AI is a mobile app for adults and children who want structured speech practice and support with everyday communication. Learners can follow guided activities, record their speech, and track their practice over time. A basic communication board gives them quick access to common phrases.

[Project website](https://tuwayeai.org/) · [Architecture](#architecture) · [Local development](#local-development)

## What learners can do

- **Practice speech.** Work through guided sound, word, and sentence exercises with spoken examples and recording tools.
- **Follow a daily plan.** Set practice goals in an adult or child experience, with caregiver controls for managed use.
- **Communicate everyday needs.** Use a fixed-phrase board with an audio pack that can be downloaded for offline use.
- **Continue across devices.** Save guided activity locally and sync it to the learner’s account. Learners can opt in to share guided activity with an assigned therapist for exercises and feedback.

The interface supports English, Luganda, and Kiswahili. Speech model selection is handled for each supported language and speech feature.

## Architecture

| Layer | Implementation |
| --- | --- |
| Mobile client | Expo SDK 54, React Native 0.81, React 19, and strict TypeScript. Expo Router handles navigation, Expo Audio handles recording and playback, and i18next handles interface localization. |
| Application services | Supabase provides authentication, PostgreSQL, storage, and Edge Functions. Account-scoped repositories handle recordings, sessions, and practice history. |
| Speech inference | Python services on Modal provide transcription, speech synthesis, and scoring. The client routes requests through a language-aware speech policy and supports WebSocket streaming for real-time transcription. |

### Engineering decisions

- **Keep practice responsive on unreliable connections.** Guided activity saves locally first. Synchronization retries with backoff, and conflicting changes to a learning plan require an explicit choice.
- **Scope data and asynchronous work to the active account.** Session coordination and account-aware storage keep pending speech and learning operations tied to the learner who started them.
- **Require consent for guided-care sharing.** Database policies restrict therapist access to the currently assigned therapist when the learner has enabled sharing.

Start with [route entry points](./app), the [learning feature](./src/features/learning), or the [speech policy](./services/speech-policy.ts). The [regression tests](./tests) cover account isolation, speech lifecycle, authentication and setup, and learning continuity.

## Local development

Use **Node.js 22 or newer** and npm. Run these commands from the root of the mobile repository.

```sh
npm ci
```

Copy [`.env.example`](./.env.example) to `.env` if you are setting up a fresh checkout. Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` for your development project. Use a Supabase publishable or anon key. Store service-role and provider credentials on the server.

```sh
npm run validate:config
npm start
```

| Command | Purpose |
| --- | --- |
| `npm run android` | Build and run the Android development app with the Android SDK. |
| `npm run ios` | Build and run the iOS development app on macOS with Xcode. |
| `npm run web` | Start the browser development server. |
| `npm run check` | Run the module inventory, TypeScript, ESLint, and offline regression suites. |
| `npm run smoke:web` | Compile a web build with synthetic configuration for local verification. |
| `npm run validate:release` | Check explicit staging or production configuration. |

End-to-end testing requires a configured Supabase project and deployed Modal endpoints. The [environment template](./.env.example) lists speech endpoint overrides. Cloud learning and guided care require backend migration `032_learning_continuity.sql` after 031. Use a native development build to verify microphone permissions, background and resume behavior, and auth deep links. Speech regressions mock inference, so model quality requires separate evaluation.
