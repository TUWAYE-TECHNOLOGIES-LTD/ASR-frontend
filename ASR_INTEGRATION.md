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

**Modal endpoint** (see `constants/config.ts` for current URLs):
```
POST {API_BASE_URL}
Fields:
  wav       — the .wav audio file
  language  — "en" | "lug"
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

- **Modal URLs** live in `constants/config.ts` (`API_BASE_URL`, `TTS_BASE_URL`, etc.). Redeploying `whisper_endpoint.py` may change URLs — update config after deploy.
- **Internet required** — the Modal endpoint is a cloud service. The app must have network access to transcribe.
- **First request may be slow** — Modal cold-starts the container if it hasn't been used recently. Subsequent requests are fast.
- **Audio format matters** — the recorder is configured specifically for WAV. Do not change it to m4a/aac without also updating `asr.service.ts`.
- **`getScore` in `asr.service.ts`** still points to the local backend (`api.baseURL`). This is for a future feature and is not used by the Let's Talk screen.

---

## ASR models (Modal)

| App language | Hugging Face model | Backend |
|---|---|---|
| `en` | `cdli/whisper-large-v3_finetuned_ugandan_english_nonstandard_speech_v1.0` | transformers |
| `lug` | `Acram-Kagimu/nonstandard-lug-v1` | transformers (auto-detect; Luganda fine-tune) |

Requires a Hugging Face token with access to the model (`HF_TOKEN` in Modal secret `huggingface-secret`).

---

## Text-to-Speech (Spark-TTS-SALT)

Play Audio and practice examples use **Sunbird Spark-TTS-SALT** (not Facebook MMS-TTS).

| App language | SALT speaker ID | Voice |
|---|---|---|
| `en` | 244 | Ugandan English |
| `lug` | 248 | Luganda (female) |

**Endpoint:** `GET {TTS_BASE_URL}?text=...&language=en|lug` → WAV (16 kHz)

**Files:** `services/tts.service.ts`, `constants/config.ts`, Modal class `TTS` in `whisper_endpoint.py`

**Deploy:** from repo root, `modal deploy whisper_endpoint.py`

**First request after deploy** can take several minutes (downloads `Sunbird/spark-tts-salt` + BiCodec weights to the Modal volume). Later requests are much faster.

**Hugging Face:** Accept the license for [Sunbird/spark-tts-salt](https://huggingface.co/Sunbird/spark-tts-salt) and ensure Modal secret `huggingface-secret` includes `HF_TOKEN`.

**Override English speaker:** set env `SALT_TTS_SPEAKER_EN` on the Modal `TTS` class if needed.
