# ASR Frontend — Folder Structure

## Framework
React Native + Expo (file-based routing via `expo-router`)

---

## Project Root

```
ASR-frontend/
├── app/                    # All screens (expo-router file-based routing)
│   ├── _layout.tsx         # Root layout (auth guard, providers)
│   ├── (auth)/             # Unauthenticated screens
│   │   ├── _layout.tsx
│   │   ├── index.tsx       # Splash / landing
│   │   ├── login.tsx
│   │   └── signup.tsx
│   └── (app)/              # Authenticated screens (tab navigator)
│       ├── _layout.tsx     # Tab bar: Home, Let's Talk, Therapy, Settings, Logout
│       ├── home.tsx
│       ├── logout.tsx
│       ├── settings.tsx    # (hidden from nav — legacy)
│       ├── talk.tsx        # (hidden from nav — legacy)
│       ├── communication/
│       │   └── index.tsx   # ★ Let's Talk — mic, ASR, TTS, Quick Phrases
│       ├── exercise/
│       │   ├── _layout.tsx
│       │   └── index.tsx   # Exercise category picker
│       ├── practice/
│       │   ├── _layout.tsx
│       │   ├── index.tsx   # Practice home
│       │   ├── mouth.tsx
│       │   ├── sound.tsx
│       │   ├── word.tsx
│       │   ├── sentence.tsx
│       │   ├── breathing.tsx
│       │   └── voice.tsx
│       ├── therapy/
│       │   ├── index.tsx
│       │   ├── guardian.tsx
│       │   └── session-review.tsx
│       ├── profile/
│       │   ├── index.tsx       # Settings page
│       │   └── edit-details.tsx
│       ├── feedback/
│       │   └── index.tsx
│       └── community/
│           └── index.tsx
│
├── components/
│   ├── audio/              # Audio playback / waveform UI
│   ├── layout/             # Shared layout wrappers
│   ├── practice/           # Practice exercise components
│   ├── therapy/            # Therapy session components
│   └── ui/                 # Generic UI (buttons, cards, etc.)
│
├── hooks/
│   ├── useASR.ts           # Wraps transcribeAudio — exposes processAudio, result, isProcessing
│   ├── useAudioRecorder.ts # expo-av recording — startRecording, stopRecording, audioUri
│   ├── useAuth.ts          # Auth state from store
│   ├── useBreathing.ts     # Breathing exercise timer logic
│   └── usePracticeSession.ts
│
├── services/
│   ├── api.ts              # Axios/fetch base client
│   ├── asr.service.ts      # Calls Modal Whisper endpoint (120s timeout, MIME detection)
│   ├── auth.service.ts     # Login / signup API calls
│   └── session.service.ts  # Therapy session CRUD
│
├── store/
│   ├── auth.store.ts       # Zustand auth state
│   └── session.store.ts    # Zustand session state
│
├── types/
│   ├── asr.types.ts        # TranscriptionResult, RecordingStatus
│   ├── images.d.ts         # PNG/JPG module declarations
│   ├── session.types.ts
│   └── user.types.ts
│
├── constants/
│   ├── colors.ts
│   ├── config.ts           # ENDPOINTS (Modal ASR URL, API base)
│   ├── spacing.ts
│   └── typography.ts
│
├── utils/
│   ├── audio.utils.ts
│   ├── format.utils.ts
│   └── score.utils.ts
│
├── contexts/               # (empty — LanguageContext removed)
├── assets/                 # Images, fonts, icons
└── android/                # Native Android project (Expo bare/managed)
```

---

## Navigation Flow

```
Splash (auth/index)
  ├── Login  → /(app)/home
  └── Signup → /(app)/home

Tab Bar (app/_layout.tsx)
  ├── Home          → home.tsx
  ├── Let's Talk    → communication/index.tsx  ★ ASR mic screen
  ├── Therapy       → therapy/index.tsx
  ├── Settings      → profile/index.tsx
  └── Logout        → logout.tsx
```

---

## ASR Pipeline

```
User taps mic
  → useAudioRecorder.startRecording()   (expo-av, HIGH_QUALITY preset)
  → useAudioRecorder.stopRecording()    (returns URI, 300ms delay)
  → useASR.processAudio(uri)
  → asr.service.transcribeAudio(uri)    (FormData POST, 120s timeout)
  → Modal Whisper endpoint              (FasterWhisper large-v3, Ugandan English)
  → result displayed in text card
  → user confirms → expo-speech TTS plays it back
```

---

## Backend (whisper_endpoint.py)

- Deployed on Modal as `acam-kagimu-whisper-endpoint`
- Model: `cdli/whisper-large-v3_finetuned_ugandan_english_nonstandard_speech_v1.0`
- GPU: L4, `min_containers=1` (always warm)
- Feature extractor patched to 128 mel bins (large-v3 requirement)
- ffmpeg installed for Android audio decoding (m4a/aac)
- Endpoint: `https://chirumatic--acam-kagimu-whisper-endpoint-transcriber-transcribe.modal.run`
