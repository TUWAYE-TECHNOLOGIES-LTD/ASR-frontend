# ASR Integration — Let's Talk Feature

## Overview

This document explains how the **Automatic Speech Recognition (ASR)** integration works in the Tuwaye AI therapy app. The feature allows users to speak into their device microphone, have the audio transcribed by a Whisper-based ASR model hosted on Modal, and see the transcribed text on screen.

The integration covers the **Let's Talk** screen (`communication/index.tsx`) and is built in three layers: recording → sending → displaying.

---

## How It Works (End-to-End Flow)

```
User taps mic
    ↓
useAudioRecorder — records audio as WAV (16kHz, mono, 16-bit PCM)
    ↓
User taps stop
    ↓
audioUri is set (local file path on device)
    ↓
useASR.processAudio(audioUri) is called
    ↓
asrService.uploadAudio(audioUri) — sends WAV to Modal endpoint
    ↓
Modal Whisper model transcribes the audio
    ↓
JSON response: { "transcription": "..." } or { "text": "..." }
    ↓
Result displayed in the Speech Output card
```

---

## Files Involved

### 1. `hooks/useAudioRecorder.ts`
**Purpose:** Manages microphone recording using `expo-av`.

**What it does:**
- Requests microphone permission from the device
- Configures audio mode (silent mode iOS, interruption handling)
- Records audio in **WAV format at 16kHz mono** — this matches what the Whisper model expects
- Returns `audioUri` (local file path) after recording stops
- Cleans up the recording object automatically on unmount

**Exports:**
```ts
{ isRecording, audioUri, startRecording, stopRecording }
```

**Why WAV at 16kHz?**  
The Modal endpoint accepts a `wav` file. Whisper internally resamples to 16kHz mono, so recording at that rate avoids any server-side conversion and reduces upload size.

---

### 2. `hooks/useASR.ts`
**Purpose:** Manages the state of the ASR request (processing, result, error).

**What it does:**
- Calls `asrService.uploadAudio(audioUri)` when given an audio file URI
- Tracks loading state (`isProcessing`) while waiting for the response
- Stores the transcribed text in `result`
- Captures any errors in `error`

**Exports:**
```ts
{ isProcessing, result, error, processAudio }
```

**Why a separate hook?**  
Separating concerns: recording logic stays in `useAudioRecorder`, network/state logic stays in `useASR`. This makes both reusable — practice screens (word, sentence) can use `useASR` too when we add scoring.

---

### 3. `services/asr.service.ts`
**Purpose:** Handles the actual HTTP request to the ASR model.

**What it does:**
- Sends a `multipart/form-data` POST request to the Modal endpoint
- Attaches the audio file as field `wav` (required by the endpoint)
- Attaches `language=en` as a second form field
- Parses the JSON response and normalises both `{ text }` and `{ transcription }` shapes into `{ transcription }`
- Throws a descriptive error if the request fails

**Modal endpoint:**
```
POST https://acram123-arch--custom-whisper-asr-whispertranscriber-transcribe.modal.run/
Fields:
  wav       — the .wav audio file
  language  — "en"
```

**Why no `Content-Type` header?**  
When using `FormData` with `fetch`, the browser/React Native runtime automatically sets the correct `Content-Type: multipart/form-data; boundary=...` header including the boundary string. Setting it manually would break the request.

**Also contains:** `getScore(transcription, expected)` — used by practice screens to compare a user's speech against an expected phrase (wired to backend, not Modal).

---

### 4. `app/(app)/communication/index.tsx`
**Purpose:** The "Let's Talk" screen — the main UI for ASR.

**What it does:**
- Uses `useAudioRecorder` and `useASR` together
- Animated mic button: blue when idle, red + pulsing when recording
- When `audioUri` is set (recording stopped), automatically triggers `processAudio()`
- Shows **"Transcribing..."** badge with spinner while waiting for the model
- Shows the transcribed text in the Speech Output card
- Shows error message in red if transcription fails
- **Clear** button resets the displayed text
- **Send Message** button is disabled until there is text

**State flow inside the component:**
```
isRecording (from useAudioRecorder) → controls mic button colour + pulse animation
audioUri    (from useAudioRecorder) → triggers processAudio() via useEffect
isProcessing (from useASR)          → shows "Transcribing..." badge
result      (from useASR)           → copied into displayText state
error       (from useASR)           → shown as red text below mic card
displayText (local state)           → shown in output card, can be cleared
```

---

## Dependencies

| Package | Purpose |
|---|---|
| `expo-av` | Audio recording on iOS and Android |
| `@expo/vector-icons` (Ionicons) | Icons in the UI |
| `react-native-safe-area-context` | Safe area padding |

No additional packages needed — `fetch` is built into React Native.

---

## Things to Know / Gotchas

- **No `.env` file needed** for the Modal URL — it is hardcoded in `asr.service.ts` since it is a public endpoint. If the URL changes, update `MODAL_ASR_URL` in that file.
- **Internet required** — the Modal endpoint is a cloud service. The app must have network access to transcribe.
- **First request may be slow** — Modal cold-starts the container if it hasn't been used recently. Subsequent requests are fast.
- **Audio format matters** — the recorder is configured specifically for WAV. Do not change it to m4a/aac without also updating `asr.service.ts`.
- **`getScore` in `asr.service.ts`** still points to the local backend (`api.baseURL`). This is for a future feature and is not used by the Let's Talk screen.
