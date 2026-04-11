# ASR Multi-Language Troubleshooting & Resolution Guide

This document catalogs all major issues encountered during multi-language ASR implementation (English + Luganda) and their solutions.

---

## 1. Base64 Encoding Import Error

### Issue

```
Error: Cannot read property 'Base64' of undefined
```

### Root Cause

Incorrect FileSystem import syntax in `services/asr.service.ts`:

```typescript
const * as FileSystem = require("expo-file-system");  // WRONG
```

The CommonJS `require()` with ES6 destructuring doesn't work correctly in React Native/Expo.

### Solution

Changed to proper ES6 import in `services/asr.service.ts`:

```typescript
import * as FileSystem from "expo-file-system";
```

### Files Modified

- `services/asr.service.ts` (line 4)

### Status

✅ Resolved

---

## 2. Audio File Deletion / File Not Found Error

### Issue

```
Error: Audio file does not exist at path /data/user/0/host.exp.exponent/cache/Audio/recording-xxxx.m4a
```

### Root Cause

Expo's Audio Recorder returns **temporary file URIs** that become invalid/deleted immediately after `recorder.stop()`:

- Audio is stored in app cache directory (`/data/user/0/host.exp.exponent/cache/Audio/`)
- These temporary files are garbage-collected or become inaccessible after the recorder is unloaded
- Any async operations after stopping the recorder cause the file to disappear

### Solution

Implemented **persistent file storage** in `hooks/useAudioRecorder.ts`:

1. Record audio to temporary location (Expo default behavior)
2. **Immediately after recording stops**, copy file to `documentDirectory` (persistent storage)
3. Use the persistent path for subsequent operations (Base64 encoding, upload)

```typescript
// In stopRecording():
const persistentUri = `${FileSystem.documentDirectory}recording-${timestamp}.m4a`;
await FileSystem.copyAsync({
  from: temporaryUri,
  to: persistentUri,
});
```

### Files Modified

- `hooks/useAudioRecorder.ts` (lines 153-187)
- `hooks/useAudioRecorder_new.ts` (same pattern)

### Key Insight

The copy must happen **synchronously within the stop callback**, before any Promise chains or async operations that might trigger garbage collection.

### Status

✅ Resolved

---

## 3. Keep-Awake Permission Error

### Issue

```
Error: Unable to activate keep awake
```

### Root Cause

Two-part issue:

1. Android requires `WAKE_LOCK` permission to keep device awake during audio processing
2. `expo-keep-awake` dependency was missing or incorrectly versioned

### Solution

**Part A: Add Android Permission**
In `app.json`:

```json
{
  "android": {
    "permissions": ["android.permission.WAKE_LOCK"]
  }
}
```

**Part B: Install Correct Dependency Version**

- Expo 54 requires `expo-keep-awake ~13.0.2` (NOT `^14.4.1`)
- Added to `package.json`:

```json
"expo-keep-awake": "~13.0.2"
```

Then run:

```bash
npm install
```

### Files Modified

- `app.json` (line 30 - added permission)
- `package.json` (added dependency with correct version)

### Important Note

`expo-keep-awake` is a **utility library**, NOT a config plugin. Do NOT add it to the `plugins` array in `app.json`.

### Status

✅ Resolved

---

## 4. Config Plugin Configuration Error

### Issue

```
PluginError: Unable to resolve a valid config plugin for expo-keep-awake.
No "app.plugin.js" file found in expo-keep-awake
```

### Root Cause

`expo-keep-awake` is a **utility library**, not a Babel config plugin. It should not be in the `plugins` array in `app.json`.

### Solution

Removed from `plugins` array in `app.json`, kept only as a runtime dependency:

```json
// WRONG:
"plugins": ["expo-keep-awake"]

// CORRECT:
"plugins": ["expo-audio"],  // only actual config plugins
// expo-keep-awake is imported at runtime as needed
```

### Files Modified

- `app.json` (lines 39-54)

### Status

✅ Resolved

---

## 5. Deprecated FileSystem API Warnings

### Issue

```
WARN: Method makeDirectoryAsync imported from "expo-file-system" is deprecated.
You can migrate to the new filesystem API using "File" and "Directory" classes
or import the legacy API from "expo-file-system/legacy".
```

### Root Cause

Expo 54 completely rewrote the FileSystem API:

- **New API**: `File` and `Directory` classes (recommended for new code)
- **Old API**: `makeDirectoryAsync()`, `copyAsync()`, `readAsStringAsync()` (deprecated but still available)

Old methods were being imported directly from `expo-file-system`, triggering deprecation warnings.

### Solution

Changed all imports from `expo-file-system` to `expo-file-system/legacy`:

```typescript
// BEFORE:
import * as FileSystem from "expo-file-system";
FileSystem.makeDirectoryAsync(...)  // ⚠️ deprecated

// AFTER:
import * as FileSystem from "expo-file-system/legacy";
FileSystem.makeDirectoryAsync(...)  // ✅ no warning
```

### Files Modified

- `services/asr.service.ts` (line 4)
- `hooks/useAudioRecorder.ts` (import section)
- `hooks/useAudioRecorder_new.ts` (import section)

### Why Not Use New API?

The new `File` and `Directory` API has different semantics and is less stable in current Expo versions. Legacy API is more proven for React Native.

### Status

✅ Resolved

---

## 6. Android FileNotFoundException - Missing file:// Protocol

### Issue

```
ERROR: Call to function 'ExponentFileSystem.copyAsync' has been rejected.
→ Caused by: java.io.FileNotFoundException:
  No resource found with the name '/data/user/0/host.exp.exponent/cache/Audio/recording-xxxx.m4a'
```

### Root Cause

Android's FileSystem APIs require the **`file://` protocol prefix** on URIs:

- JavaScript passes raw paths like `/data/user/...`
- Android native layer expects `file:///data/user/...`
- Without the prefix, the native API cannot locate the file

### Solution

Added logic to prepend `file://` to URIs before FileSystem operations:

```typescript
const addFileProtocol = (uri: string): string => {
  if (!uri.startsWith("file://")) {
    return `file://${uri}`;
  }
  return uri;
};

// In stopRecording():
const sourceUri = addFileProtocol(recorder.uri);
const targetUri = addFileProtocol(persistentPath);

await FileSystem.copyAsync({
  from: sourceUri,
  to: targetUri,
});
```

### Files Modified

- `hooks/useAudioRecorder.ts` (lines 160-187)

### Note

This is **Android-specific**. iOS handles file URIs differently and may not require the protocol prefix, but including it is harmless and safer.

### Status

✅ Resolved

---

## 7. Luganda Language Code Validation Error (CRITICAL)

### Issue

```
ValueError: 'lug' is not a valid language code (accepted language codes: af, am, ar, as, az, ...)
```

Occurred during Luganda ASR transcription with error at:

```
File "/usr/local/lib/python3.11/site-packages/faster_whisper/tokenizer.py", line 29, in __init__
```

### Root Cause

**Multi-layered problem:**

1. **Whisper's Tokenizer has a hardcoded list** of ~100 valid ISO 639-1 language codes
2. **Luganda ('lug') is NOT in this list** — Whisper doesn't officially support it
3. **The fine-tuned Luganda model** (`Acram-Kagimu/asr-luganda-whisper-small-v2`) expects to work with Luganda, but FasterWhisper's Tokenizer validates the language code **before the model even loads**
4. **Our app uses 'lug' as the language code**, which gets rejected immediately

### Solution - 3-Part Approach

#### Part 1: Map Unsupported Language Codes to None

In `whisper_endpoint.py`, added language code mapping (lines 56-59):

```python
APP_TO_WHISPER_LANGUAGE_MAP = {
    "en": "en",  # Valid Whisper code
    "lug": None,  # Luganda → auto-detect (bypasses validation)
}

def get_whisper_language(app_language: str):
    return APP_TO_WHISPER_LANGUAGE_MAP.get(app_language, None)
```

When `language=None` is passed to FasterWhisper, it enables **auto-detection mode**, which doesn't validate language codes.

#### Part 2: Global Tokenizer Patch (THE KEY FIX)

Added a monkey-patch at module import time in `whisper_endpoint.py` (lines 275-306):

```python
from faster_whisper import tokenizer as tokenizer_mod

_original_tokenizer_init = tokenizer_mod.Tokenizer.__init__

def _patched_tokenizer_init(self, *args, **kwargs):
    """Intercept Tokenizer init to allow None and unsupported language codes."""
    language = kwargs.get('language')
    if language is None:
        # Auto-detect: use 'en' as the default tokenizer language
        kwargs['language'] = 'en'
        print(f"[Tokenizer patch] Auto-detect mode: using 'en' for tokenizer")
    elif isinstance(language, str) and language not in VALID_CODES:
        # Unsupported code (e.g., 'lug'): use 'en' as default
        print(f"[Tokenizer patch] Unsupported language: using 'en' for tokenizer")
        kwargs['language'] = 'en'
    return _original_tokenizer_init(self, *args, **kwargs)

tokenizer_mod.Tokenizer.__init__ = _patched_tokenizer_init
```

**Why this works:**

- The Tokenizer is patched **before any models are loaded** (inside `with cuda_image.imports()`)
- When FasterWhisper tries to create a Tokenizer with `language=None`, the patch intercepts it
- The patch **converts `None` → `'en'`** for the tokenizer (which just handles encoding/decoding)
- The **actual language detection** still uses the fine-tuned model, which auto-detects Luganda correctly
- Tokenizer language is cosmetic — it doesn't affect transcription accuracy

#### Part 3: Safety Guard in transcribe_with_fasterwhisper()

Added validation (lines 171-179) to catch any invalid codes that slip through:

```python
if language is not None:
    if str(language).strip().lower() == "none":
        language = None
    elif language not in VALID_WHISPER_LANGUAGE_CODES:
        language = None  # Force auto-detect
```

### Debug Process

1. Added debug logging: `print(f"DEBUG FINAL language value: {json.dumps(language)}")`
2. Confirmed `language=None` was being passed correctly (JSON: `null`, Type: `NoneType`)
3. Realized patch must be **global** (at import time), not **local** (at runtime)

### Files Modified

- `whisper_endpoint.py` (lines 275-306 for global patch, 171-179 for safety guard)

### Key Learning

FasterWhisper's Tokenizer validation happens **during initialization**, not during transcription. Runtime patches don't work; the patch must be applied **before the module loads**.

### Status

✅ Resolved - Luganda transcription now works

---

## Summary Table

| Issue                     | Symptom                              | Root Cause                         | Solution                                     | File(s)                                 |
| ------------------------- | ------------------------------------ | ---------------------------------- | -------------------------------------------- | --------------------------------------- |
| **Base64 Import**         | `Cannot read property 'Base64'`      | Wrong import syntax                | Changed to ES6 import                        | `asr.service.ts`                        |
| **File Deletion**         | File not found after recording       | Temporary cache files              | Copy to persistent directory immediately     | `useAudioRecorder.ts`                   |
| **Keep-Awake**            | `Unable to activate keep awake`      | Missing permission + wrong version | Added `WAKE_LOCK` permission, version 13.0.2 | `app.json`, `package.json`              |
| **Plugin Config**         | `Unable to resolve config plugin`    | Wrong module classification        | Removed from plugins array                   | `app.json`                              |
| **Deprecated API**        | Deprecation warnings                 | Using old FileSystem methods       | Import from `/legacy`                        | `asr.service.ts`, `useAudioRecorder.ts` |
| **File Protocol**         | `FileNotFoundException`              | Android requires `file://` prefix  | Prepend protocol to URIs                     | `useAudioRecorder.ts`                   |
| **Luganda Language Code** | `'lug' is not a valid language code` | Tokenizer validates codes          | Global Tokenizer patch + language mapping    | `whisper_endpoint.py`                   |

---

## Architecture Decisions

### 1. Base64 vs FormData

- **Decision**: Use Base64 JSON instead of FormData for audio upload
- **Reason**: React Native's FormData multipart is device/OS-specific and often fails
- **Trade-off**: ~33% larger payload due to base64 encoding, but more reliable

### 2. Expo Legacy FileSystem API

- **Decision**: Use `/legacy` imports instead of new `File`/`Directory` API
- **Reason**: New API is less proven in React Native; legacy is stable and well-supported
- **Future**: Consider migrating to new API when ecosystem matures

### 3. Luganda Language Auto-Detection

- **Decision**: Map 'lug' → None (auto-detect) instead of trying to fix Whisper validation
- **Reason**: Fine-tuned Luganda model auto-detects perfectly; Whisper validation is superficial
- **Benefit**: Works with any fine-tuned model for unsupported languages

---

## Testing Checklist

- [x] English audio records and transcribes correctly
- [x] Luganda audio records and transcribes correctly
- [x] Audio files persist after recording stops
- [x] Device stays awake during long recordings
- [x] No deprecation warnings in logs
- [x] Base64 encoding/decoding works on Android
- [x] Multi-language model loading works on Modal endpoint
- [x] Modal endpoint auto-detects Luganda speech correctly

---

## Prevention Tips for Future Multi-Language Support

1. **Test language code handling early** - FasterWhisper validation can be a blocker
2. **Consider auto-detect for all unsupported codes** - It's more robust than trying to force validation
3. **Patch system libraries at import time, not runtime** - Critical for language/validation code
4. **Test on actual Android device** - File URIs and permissions behave differently than in emulator
5. **Add comprehensive debug logging** - Helps identify where in the pipeline a bug occurs
6. **Version lock critical dependencies** - `expo-keep-awake ~13.0.2` must match Expo version exactly

---

## Related Files

- **Frontend**: `services/asr.service.ts`, `hooks/useAudioRecorder.ts`, `app.json`
- **Backend**: `whisper_endpoint.py`
- **Config**: `package.json`, `constants/config.ts`

---

## Revision History

| Date       | Changes                                       |
| ---------- | --------------------------------------------- |
| 2026-03-28 | Initial troubleshooting documentation created |
