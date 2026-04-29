# Deploys a FASTAPI endpoint for Whisper models (via FasterWhisper) on Modal GPUs.
# Uses CDLI's fine-tuned Ugandan English model with CTranslate2 for efficient inference.
# Also includes a TTS endpoint using Facebook MMS-TTS for Ugandan English and Luganda.
#
# To deploy:
#   modal deploy whisper_endpoint.py
#
# To test ASR:
#   curl -X POST "https://xxxxx--whisper-endpoint-transcriber-transcribe.modal.run" \
#     -F "wav=@jfk_asknot.wav" \
#     -F "language=en"
#
# To test TTS:
#   curl -X POST "https://xxxxx--whisper-endpoint-tts-synthesize.modal.run" \
#     -H "Content-Type: application/json" \
#     -d '{"text": "Hello, how are you?", "language": "en"}' \
#     --output speech.wav

import modal
from pathlib import Path
import numpy as np
from fastapi import File, Form, Body

MODAL_APP_NAME = "acam-kagimu-whisper-endpoint"

SAMPLE_RATE = 16000
BEAM_SIZE = 5
MODEL_MOUNT_DIR = Path("/models")
MODEL_DOWNLOAD_DIR = Path("downloads")

GPU = 'T4'
SCALEDOWN = 60 * 30  # 30 minutes scaledown 

# Map app language codes to HuggingFace model IDs for ASR
ASR_LANGUAGE_MODEL_MAP = {
    "en": "cdli/whisper-small_finetuned_ugandan_english_nonstandard_speech_v1.0",
    # "en": "cdli/whisper-large-v3_finetuned_ugandan_english_nonstandard_speech_v1.0",
    # "lug": "Acram-Kagimu/asr-luganda-whisper-small-v2",
    "lug": "Acram-Kagimu/luganda-whisper-large-s4",
}

# FasterWhisper's complete list of valid language codes.
# "lug" (Luganda) is NOT in this list — we must pass None for auto-detect instead.
VALID_WHISPER_LANGUAGE_CODES = {
    "af", "am", "ar", "as", "az", "ba", "be", "bg", "bn", "bo", "br", "bs",
    "ca", "cs", "cy", "da", "de", "el", "en", "es", "et", "eu", "fa", "fi",
    "fo", "fr", "gl", "gu", "ha", "haw", "he", "hi", "hr", "ht", "hu", "hy",
    "id", "is", "it", "ja", "jw", "ka", "kk", "km", "kn", "ko", "la", "lb",
    "ln", "lo", "lt", "lv", "mg", "mi", "mk", "ml", "mn", "mr", "ms", "mt",
    "my", "ne", "nl", "nn", "no", "oc", "pa", "pl", "ps", "pt", "ro", "ru",
    "sa", "sd", "si", "sk", "sl", "sn", "so", "sq", "sr", "su", "sv", "sw",
    "ta", "te", "tg", "th", "tk", "tl", "tr", "tt", "uk", "ur", "uz", "vi",
    "yi", "yo", "zh", "yue",
}

# Map app language codes → Whisper-compatible codes.
# Languages not in VALID_WHISPER_LANGUAGE_CODES must map to None (auto-detect).
APP_TO_WHISPER_LANGUAGE_MAP = {
    "en": "en",
    "lug": None,  # Luganda not in Whisper's list — auto-detect works well with the fine-tuned model
}

# Maps language codes to HuggingFace MMS-TTS model IDs for TTS
TTS_LANGUAGE_MODEL_MAP = {
    "en": "facebook/mms-tts-eng",
    "lug": "facebook/mms-tts-lug",
}


def get_whisper_language(app_language: str) -> str | None:
    """Convert an app language code to a Whisper-compatible language code.
    
    Returns None for languages not supported by Whisper (triggers auto-detect).
    This is the ONLY place language code conversion should happen.
    """
    whisper_lang = APP_TO_WHISPER_LANGUAGE_MAP.get(app_language, None)
    print(f"Language mapping: '{app_language}' → '{whisper_lang}' (None = auto-detect)")
    return whisper_lang


def maybe_download_and_convert_model(model_storage_dir, model_id):
    """Download and convert model to CTranslate2 format if not available locally."""
    import ctranslate2

    print(f"Checking for cached model in storage directory: {model_storage_dir}, model ID: {model_id}")
    subdir = model_id.replace("/", "_") + "_ct2"
    model_path = model_storage_dir / subdir
    print(f"Looking for model at: {model_path}")

    if not model_path.exists():
        print(f"Model not found in cache -- downloading from HuggingFace: {model_id}")
        model_path.mkdir(parents=True)
        converter = ctranslate2.converters.TransformersConverter(
            model_name_or_path=model_id,
        )
        print(f"Converting to CTranslate2 format (float16)...")
        converter.convert(str(model_path), quantization="float16", force=True)
        print(f"Model successfully converted and saved to {model_path}")
    else:
        print(f"Found cached model at {model_path}")

    return str(model_path)


def load_audio_from_bytes(wav_bytes: bytes) -> np.ndarray:
    """Load audio from raw bytes into a float32 numpy array at 16kHz.
    
    Handles WAV, M4A, AAC, MP3 and other formats from React Native recordings.
    Uses pydub for robust format detection and conversion.
    Applies normalization to handle quiet recordings.
    """
    import io
    from pydub import AudioSegment
    import librosa
    
    try:
        # Use pydub to auto-detect format and convert to WAV
        print(f"Detecting audio format from {len(wav_bytes)} bytes...")
        audio = AudioSegment.from_file(io.BytesIO(wav_bytes))
        print(f"✓ Detected audio: channels={audio.channels}, frame_rate={audio.frame_rate}Hz, duration={len(audio)}ms")
        
        # Export to WAV at 16kHz mono
        wav_io = io.BytesIO()
        audio.set_frame_rate(SAMPLE_RATE).set_channels(1).export(wav_io, format="wav")
        wav_io.seek(0)
        
        # Load into numpy array
        audio_array, _ = librosa.load(wav_io, sr=SAMPLE_RATE)
        print(f"✓ Loaded audio via pydub: shape={audio_array.shape}, dtype={audio_array.dtype}")
        
        # Check audio levels and normalize if too quiet
        rms = np.sqrt(np.mean(audio_array ** 2))
        peak = np.max(np.abs(audio_array))
        print(f"  Audio RMS: {rms:.4f}, Peak: {peak:.4f}")
        
        # Normalize if audio is too quiet (RMS < 0.01)
        if rms < 0.01:
            print(f"  ⚠️ Audio is very quiet (RMS {rms:.4f}) — normalizing...")
            # Normalize to -20dB
            target_rms = 0.05  # -26dB
            if rms > 0:
                audio_array = audio_array * (target_rms / rms)
            print(f"  ✓ Normalized: new RMS={np.sqrt(np.mean(audio_array ** 2)):.4f}")
        
        return audio_array
    except Exception as e:
        print(f"✗ Audio loading failed: {e}")
        raise ValueError(f"Could not load audio: {e}")


# (debug removed - transcribe_with_fasterwhisper now has safety guards)
    language=language,
    ...


def transcribe_with_fasterwhisper(
    fasterwhisper_model,
    audio_array: np.ndarray,
    language,
    get_transcript_only=False,
    use_word_timestamps=False,
):
    """Run FasterWhisper transcription.
    
    IMPORTANT: `language` must be a valid Whisper language code or None.
    Never pass app-level codes like 'lug' directly — use get_whisper_language() first.
    This function also has a final safety guard to prevent invalid codes crashing the server.
    """
    import numpy as np
    import time

    # ============================================================
    # SAFETY GUARD — last line of defence against invalid language
    # codes. Catches any case where callers forget to map first,
    # or where None was accidentally stringified to "None".
    # ============================================================
    if language is not None:
        # Catch accidental stringification of None
        if str(language).strip().lower() == "none":
            print(f"⚠️ language was the string '{language}' — converting to Python None")
            language = None
        # Catch any other invalid code (e.g. "lug" slipping through)
        elif language not in VALID_WHISPER_LANGUAGE_CODES:
            print(f"⚠️ '{language}' is not a valid Whisper language code — forcing None (auto-detect)")
            language = None

    t1 = time.time()
    print(f"Running Whisper transcription...")
    print(f"Language: {language if language is not None else 'auto-detect'}")
    print(f"Audio length: {len(audio_array)} samples ({len(audio_array) / SAMPLE_RATE:.2f}s)")
    
    # For very short audio (<2s), disable VAD to capture short sounds/syllables
    audio_duration_s = len(audio_array) / SAMPLE_RATE
    use_vad = audio_duration_s >= 2.0
    print(f"Audio duration: {audio_duration_s:.2f}s → VAD: {use_vad}")

    # DEBUG: Log the exact value being passed to transcribe
    import json
    print(f"DEBUG FINAL language value: {json.dumps(language)} type: {type(language).__name__}")

    segments, _ = fasterwhisper_model.transcribe(
        audio_array,
        beam_size=BEAM_SIZE,
        language=language,          # None = auto-detect, always safe here
        task="transcribe",
        condition_on_previous_text=False,
        vad_filter=use_vad,
        word_timestamps=use_word_timestamps,
    )

    transcription = ""
    segment_texts = []
    words = []
    confidences = []
    compression_ratios = []

    print("[SEGMENTS] Processing transcribed segments...")
    segment_count = 0
    for segment in segments:
        segment_count += 1
        transcription += segment.text + " "
        if get_transcript_only:
            continue
        segment_texts.append(segment.text)
        confidence = np.exp(segment.avg_logprob)
        confidences.append(confidence)
        compression_ratios.append(segment.compression_ratio)
        print(
            f"[SEGMENT {segment_count}] [{segment.start:.2f}s - {segment.end:.2f}s] "
            f"confidence: {confidence:.3f}, compression: {segment.compression_ratio:.3f}"
        )
        print(f"[SEGMENT {segment_count}] Text: {segment.text}")
        if segment.words:
            for word in segment.words:
                words.append(word)

    transcription = transcription.strip()
    if get_transcript_only:
        return transcription

    elapsed_time = time.time() - t1
    avg_confidence = np.mean(confidences) if confidences else 0
    avg_compression_ratio = np.mean(compression_ratios) if compression_ratios else 0

    print(f"Transcription completed in {elapsed_time:.2f}s | segments: {segment_count} | "
          f"avg confidence: {avg_confidence:.3f} | avg compression: {avg_compression_ratio:.3f}")
    print(f"Final transcription: {transcription}")

    return {
        "result": "success",
        "transcription": transcription,
        "segments": segment_texts,
        "confidences": confidences,
        "compression_ratios": compression_ratios,
        "words": words,
    }


# ─────────────────────────────────────────────
# Modal image & app setup
# ─────────────────────────────────────────────

cuda_image = (
    modal.Image.from_registry("nvidia/cuda:12.1.0-cudnn8-runtime-ubuntu22.04", add_python="3.11")
    .apt_install("git", "ffmpeg")
    .pip_install(
        "fastapi[standard]",
        "numpy",
        "librosa",
        "pydub",  # For robust audio format handling (M4A, AAC, MP3, etc.)
        "huggingface_hub[hf_transfer]==0.26.2",
        "torch",
        "transformers==4.44.2",
        "ctranslate2==4.4.0",
        "faster_whisper==1.0.3",
        "scipy",
        "sentencepiece",
        "requests",  # forces fresh image build
    )
)

app = modal.App(MODAL_APP_NAME)
volume = modal.Volume.from_name(MODAL_APP_NAME, create_if_missing=True)

with cuda_image.imports():
    from fastapi import File, Form
    from fastapi.middleware.cors import CORSMiddleware
    import librosa
    import io
    from pathlib import Path
    import numpy as np
    from faster_whisper import WhisperModel
    
    # CRITICAL FIX: Patch FasterWhisper's Tokenizer to accept None and unsupported languages
    # This prevents "X is not a valid language code" errors for fine-tuned models
    from faster_whisper import tokenizer as tokenizer_mod
    
    _original_tokenizer_init = tokenizer_mod.Tokenizer.__init__
    
    def _patched_tokenizer_init(self, *args, **kwargs):
        """Intercept Tokenizer init to allow None and unsupported language codes."""
        language = kwargs.get('language')
        if language is None:
            # Auto-detect: use 'en' as the default tokenizer language
            # (tokenizer language doesn't affect actual detection)
            kwargs['language'] = 'en'
            print(f"[Tokenizer patch] Auto-detect mode: using 'en' for tokenizer")
        elif isinstance(language, str) and language.lower() not in {
            "af", "am", "ar", "as", "az", "ba", "be", "bg", "bn", "bo", "br", "bs",
            "ca", "cs", "cy", "da", "de", "el", "en", "es", "et", "eu", "fa", "fi",
            "fo", "fr", "gl", "gu", "ha", "haw", "he", "hi", "hr", "ht", "hu", "hy",
            "id", "is", "it", "ja", "jw", "ka", "kk", "km", "kn", "ko", "la", "lb",
            "ln", "lo", "lt", "lv", "mg", "mi", "mk", "ml", "mn", "mr", "ms", "mt",
            "my", "ne", "nl", "nn", "no", "oc", "pa", "pl", "ps", "pt", "ro", "ru",
            "sa", "sd", "si", "sk", "sl", "sn", "so", "sq", "sr", "su", "sv", "sw",
            "ta", "te", "tg", "th", "tk", "tl", "tr", "tt", "uk", "ur", "uz", "vi",
            "yi", "yo", "zh", "yue",
        }:
            # Unsupported language code (e.g., 'lug'): use 'en' as default
            print(f"[Tokenizer patch] Unsupported language '{language}': using 'en' for tokenizer")
            kwargs['language'] = 'en'
        return _original_tokenizer_init(self, *args, **kwargs)
    
    tokenizer_mod.Tokenizer.__init__ = _patched_tokenizer_init
    print("✓ FasterWhisper Tokenizer patched globally for language handling")


# ─────────────────────────────────────────────
# ASR endpoint
# ─────────────────────────────────────────────

@app.cls(
    image=cuda_image,
    secrets=[modal.Secret.from_name("huggingface-secret")],
    gpu=GPU,
    scaledown_window=SCALEDOWN,
    enable_memory_snapshot=False,   # ← keep False until language bug is fully confirmed fixed,
                                    #   then re-enable for faster cold starts
    volumes={MODEL_MOUNT_DIR: volume},
)
@modal.concurrent(max_inputs=10)
class Transcriber:
    """Whisper ASR with support for Ugandan English and Luganda."""

    @modal.enter()
    def enter(self):
        print("=== Transcriber initializing — loading all language models ===")
        self.models = {}
        model_dir = MODEL_MOUNT_DIR / MODEL_DOWNLOAD_DIR

        for lang_code, model_id in ASR_LANGUAGE_MODEL_MAP.items():
            print(f"Loading [{lang_code}] model: {model_id}")
            model_path = maybe_download_and_convert_model(model_dir, model_id)
            self.models[lang_code] = WhisperModel(model_path, device="cuda", compute_type="float16")
            print(f"✓ [{lang_code}] model loaded")

        print("=== All models loaded and ready ===")

    @modal.fastapi_endpoint(docs=True, method="POST")
    def transcribe(
        self,
        wav: bytes = File(),
        language: str = Form(default="lug"),
        use_word_timestamps: bool = Form(default=False),
    ):
        """Multipart form endpoint — accepts raw audio bytes."""
        if language not in self.models:
            print(f"Language '{language}' not supported, defaulting to 'lug'")
            language = "lug"

        print(f"Received audio: {len(wav)} bytes | language: {language}")
        audio_array = load_audio_from_bytes(wav)

        # Convert app language code → Whisper-compatible code
        whisper_language = get_whisper_language(language)

        return transcribe_with_fasterwhisper(
            self.models[language],
            audio_array,
            whisper_language,
            get_transcript_only=False,
            use_word_timestamps=use_word_timestamps,
        )

    @modal.fastapi_endpoint(docs=True, method="POST")
    def transcribe_base64(self, request_data: dict = Body(...)):
        """JSON endpoint — accepts base64-encoded audio. Used by React Native."""
        import base64

        try:
            audio_base64 = request_data.get("audio_base64")
            language = request_data.get("language", "lug")
            mime_type = request_data.get("mime_type", "audio/m4a")

            if not audio_base64:
                raise ValueError("Missing 'audio_base64' in request body")

            print(f"Received base64 audio: {len(audio_base64)} chars | language: {language} | mime: {mime_type}")

            # Decode base64 → bytes
            try:
                wav_bytes = base64.b64decode(audio_base64)
                print(f"Decoded to {len(wav_bytes)} bytes")
            except Exception as e:
                raise ValueError(f"Failed to decode base64: {e}")

            # Normalize unsupported language codes
            if language not in self.models:
                print(f"Language '{language}' not in supported models, defaulting to 'lug'")
                language = "lug"

            # Load audio
            audio_array = load_audio_from_bytes(wav_bytes)

            # Convert app language code → Whisper-compatible code
            # This MUST happen before calling transcribe_with_fasterwhisper
            whisper_language = get_whisper_language(language)

            print(f"Calling transcription | model: '{language}' | whisper_language: {whisper_language!r}")

            return transcribe_with_fasterwhisper(
                self.models[language],
                audio_array,
                whisper_language,   # Python None or valid Whisper code — never "lug"
                get_transcript_only=False,
                use_word_timestamps=False,
            )

        except Exception as e:
            import traceback
            print(f"Error in transcribe_base64: {e}")
            print(traceback.format_exc())
            raise


# ─────────────────────────────────────────────
# TTS endpoint
# ─────────────────────────────────────────────

@app.cls(
    image=cuda_image,
    secrets=[modal.Secret.from_name("huggingface-secret")],
    gpu=GPU,
    scaledown_window=SCALEDOWN,
    enable_memory_snapshot=False,
    volumes={MODEL_MOUNT_DIR: volume},
)
@modal.concurrent(max_inputs=10)
class TTS:
    """Text-to-speech using Facebook MMS-TTS.
    Supports Ugandan English ('en') and Luganda ('lug').
    """

    @modal.enter()
    def enter(self):
        import os
        from transformers import VitsModel, AutoTokenizer
        import torch

        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        hf_token = os.environ.get("HF_TOKEN")
        self.tts_models = {}
        self.tts_tokenizers = {}

        for lang, model_id in TTS_LANGUAGE_MODEL_MAP.items():
            print(f"Loading TTS model for '{lang}': {model_id}")
            self.tts_tokenizers[lang] = AutoTokenizer.from_pretrained(model_id, token=hf_token)
            self.tts_models[lang] = VitsModel.from_pretrained(model_id, token=hf_token).to(self.device)
            print(f"✓ TTS model for '{lang}' loaded")

    @modal.fastapi_endpoint(docs=True, method="GET")
    def synthesize(self, text: str, language: str = "en"):
        """Returns a WAV audio file of the given text in the requested language.
        Usage: GET ?text=Hello&language=en
        """
        import io
        import numpy as np
        import scipy.io.wavfile as wav_io
        import torch
        from fastapi import Response

        lang = language if language in self.tts_models else "en"
        model = self.tts_models[lang]
        tokenizer = self.tts_tokenizers[lang]

        print(f"Synthesizing [{lang}]: {text!r}")
        inputs = tokenizer(text, return_tensors="pt").to(self.device)
        with torch.no_grad():
            waveform = model(**inputs).waveform.squeeze().cpu().numpy()

        waveform_int16 = (waveform * 32767).astype(np.int16)
        sample_rate = model.config.sampling_rate

        buf = io.BytesIO()
        wav_io.write(buf, sample_rate, waveform_int16)
        buf.seek(0)

        return Response(content=buf.read(), media_type="audio/wav")


# ─────────────────────────────────────────────
# Translation endpoint (Luganda <-> English)
# ─────────────────────────────────────────────

NLLB_MODEL_ID = "facebook/nllb-200-distilled-600M"
NLLB_LANGUAGE_CODES = {
    "en": "eng_Latn",
    "lug": "lug_Latn",
}


@app.cls(
    image=cuda_image,
    secrets=[modal.Secret.from_name("huggingface-secret")],
    gpu=GPU,
    scaledown_window=SCALEDOWN,
    enable_memory_snapshot=False,
    volumes={MODEL_MOUNT_DIR: volume},
)
@modal.concurrent(max_inputs=10)
class Translator:
    """Text translation between English and Luganda."""

    @modal.enter()
    def enter(self):
        import torch
        from transformers import AutoModelForSeq2SeqLM, AutoTokenizer

        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        print(f"Loading translation model: {NLLB_MODEL_ID} on {self.device}")
        self.tokenizer = AutoTokenizer.from_pretrained(
            NLLB_MODEL_ID,
            cache_dir=str(MODEL_MOUNT_DIR / MODEL_DOWNLOAD_DIR),
        )
        self.model = AutoModelForSeq2SeqLM.from_pretrained(
            NLLB_MODEL_ID,
            cache_dir=str(MODEL_MOUNT_DIR / MODEL_DOWNLOAD_DIR),
            torch_dtype=torch.float16 if self.device == "cuda" else torch.float32,
        ).to(self.device)
        self.model.eval()
        print("✓ Translation model loaded")

    @modal.fastapi_endpoint(docs=True, method="POST")
    def translate(self, request_data: dict = Body(...)):
        import torch

        text = str(request_data.get("text", "")).strip()
        source_language = str(request_data.get("source_language", "en")).lower()
        target_language = str(request_data.get("target_language", "lug")).lower()

        if not text:
            raise ValueError("Missing 'text' in request body")
        if source_language not in NLLB_LANGUAGE_CODES:
            raise ValueError("source_language must be one of: en, lug")
        if target_language not in NLLB_LANGUAGE_CODES:
            raise ValueError("target_language must be one of: en, lug")

        if source_language == target_language:
            return {"translation": text}

        source_lang_code = NLLB_LANGUAGE_CODES[source_language]
        target_lang_code = NLLB_LANGUAGE_CODES[target_language]

        self.tokenizer.src_lang = source_lang_code
        encoded = self.tokenizer(
            text,
            return_tensors="pt",
            truncation=True,
            max_length=512,
        ).to(self.device)

        with torch.no_grad():
            generated_tokens = self.model.generate(
                **encoded,
                forced_bos_token_id=self.tokenizer.convert_tokens_to_ids(target_lang_code),
                max_new_tokens=256,
            )

        translated_text = self.tokenizer.batch_decode(
            generated_tokens,
            skip_special_tokens=True,
        )[0].strip()

        return {
            "translation": translated_text,
            "source_language": source_language,
            "target_language": target_language,
        }


# ─────────────────────────────────────────────
# Scoring endpoint (compares audio vs reference text)
# ─────────────────────────────────────────────

def calculate_word_accuracy(transcribed: str, reference: str) -> tuple[float, list[str]]:
    """Calculate pronunciation accuracy.
    
    For single sounds/syllables: uses character-level similarity (Levenshtein-like)
    For multi-word phrases: uses word-level matching
    
    Returns: (accuracy_percentage, weak_words)
    """
    import difflib
    
    trans_clean = transcribed.lower().strip()
    ref_clean = reference.lower().strip()
    
    print(f"DEBUG calculate_word_accuracy: trans='{trans_clean}' ref='{ref_clean}'")
    
    # Handle empty transcription
    if not trans_clean:
        print("  → Empty transcription, accuracy = 0")
        return 0.0, [reference]
    
    # For very short inputs (single sounds), use character/phoneme matching
    if len(ref_clean) <= 5 and len(ref_clean.split()) == 1:
        print(f"  → Single sound/syllable mode")
        # Use sequence matcher at character level
        matcher = difflib.SequenceMatcher(None, trans_clean, ref_clean)
        matching_chars = sum(block.size for block in matcher.get_matching_blocks())
        accuracy = (matching_chars / len(ref_clean) * 100) if len(ref_clean) > 0 else 0
        print(f"  → Character-level accuracy: {accuracy:.1f}% ({matching_chars}/{len(ref_clean)})")
        return accuracy, [] if accuracy > 50 else [reference]
    
    # For multi-word phrases: word-level matching
    trans_words = trans_clean.split()
    ref_words = ref_clean.split()
    
    matcher = difflib.SequenceMatcher(None, trans_words, ref_words)
    matching_blocks = matcher.get_matching_blocks()
    matched_words = sum(block.size for block in matching_blocks)
    total_words = len(ref_words)
    
    accuracy = (matched_words / total_words * 100) if total_words > 0 else 0
    print(f"  → Word-level accuracy: {accuracy:.1f}% ({matched_words}/{total_words})")
    
    # Find weak words (mismatches)
    weak_words = []
    for i, (trans, ref) in enumerate(zip(trans_words, ref_words)):
        if trans != ref:
            weak_words.append(ref)
    
    return accuracy, weak_words


@app.cls(
    image=cuda_image,
    secrets=[modal.Secret.from_name("huggingface-secret")],
    gpu=GPU,
    scaledown_window=SCALEDOWN,
    enable_memory_snapshot=False,
    volumes={MODEL_MOUNT_DIR: volume},
)
@modal.concurrent(max_inputs=10)
class Scorer:
    """Speech scoring using Whisper transcription + word-level comparison.
    
    Compares user's recorded audio against a reference text and provides:
    - pronunciation score (0-100)
    - fluency score (0-100)
    - overall score
    - weak sounds detected
    """

    @modal.enter()
    def enter(self):
        from faster_whisper import WhisperModel
        
        self.models = {}
        for lang, model_id in ASR_LANGUAGE_MODEL_MAP.items():
            print(f"Loading Whisper model for '{lang}': {model_id}")
            model_path = maybe_download_and_convert_model(MODEL_MOUNT_DIR, model_id)
            self.models[lang] = WhisperModel(
                model_path,
                device="cuda",
                compute_type="float16",
            )
            print(f"✓ Model for '{lang}' loaded")

    @modal.fastapi_endpoint(docs=True, method="POST")
    def score(
        self,
        audio: bytes = File(...),
        reference_text: str = Form(...),
        language: str = Form(default="en"),
    ):
        """Score pronunciation against reference text.
        
        Args:
            audio: WAV audio file
            reference_text: Expected text to compare against
            language: Language code ('en' or 'lug')
        
        Returns:
            {
                "transcription": "what the user said",
                "reference": "expected text",
                "pronunciation": 75,
                "fluency": 80,
                "overall": "Good",
                "weak_sounds": ["word1", "word2"]
            }
        """
        try:
            print(f"Scoring audio | language: {language} | reference: {reference_text}")
            
            # Normalize language
            if language not in self.models:
                print(f"Language '{language}' not supported, defaulting to 'lug'")
                language = "lug"
            
            # Load audio
            audio_array = load_audio_from_bytes(audio)
            
            # Transcribe
            whisper_language = get_whisper_language(language)
            result = transcribe_with_fasterwhisper(
                self.models[language],
                audio_array,
                whisper_language,
                get_transcript_only=False,
                use_word_timestamps=False,
            )
            
            transcription = result.get("text", "").strip()
            print(f"Transcribed: '{transcription}'")
            print(f"Reference: '{reference_text}'")
            
            # DEBUG: Check if transcription is empty after all processing
            if not transcription:
                print(f"⚠️ WARNING: Empty transcription detected!")
                print(f"  → This could mean:")
                print(f"     - Audio too quiet (check RMS/Peak above)")
                print(f"     - Recording too short")
                print(f"     - VAD filtered out the audio")
                print(f"     - Audio format issue")
                print(f"  → Reference text was: '{reference_text}'")
            
            # Calculate pronunciation score (character/word accuracy)
            pronunciation_score, weak_words = calculate_word_accuracy(
                transcription, reference_text
            )
            print(f"Pronunciation score: {pronunciation_score:.1f}%")
            
            # Fluency score based on:
            # 1. Word count ratio (coverage of reference)
            # 2. Confidence in transcription (presence of detected speech)
            trans_words = len(transcription.split())
            ref_words = len(reference_text.split())
            
            if ref_words > 0:
                length_ratio = trans_words / ref_words if trans_words > 0 else 0
                
                # Fluency rewards good coverage + pronunciation match
                if trans_words == 0:
                    # No transcription detected at all
                    fluency_score = 0
                elif 0.8 <= length_ratio <= 1.2:
                    # Perfect length — boost fluency
                    fluency_score = min(95, 85 + pronunciation_score * 0.1)
                elif 0.5 <= length_ratio < 0.8:
                    # Under-spoken (hesitant/quiet)
                    fluency_score = 60 + (length_ratio * 30)
                elif 1.2 < length_ratio <= 1.5:
                    # Over-spoken (rushed/extra words)
                    fluency_score = 70 + ((2 - length_ratio) * 30)
                else:
                    # Way off
                    fluency_score = max(30, 50 - abs(length_ratio - 1) * 20)
            else:
                fluency_score = 0
            
            print(f"Fluency score: {fluency_score:.1f}%")
            
            # Average scores
            overall_score = (pronunciation_score + fluency_score) / 2
            
            # Determine overall rating
            if overall_score >= 80:
                overall_text = "Excellent!"
            elif overall_score >= 70:
                overall_text = "Good"
            elif overall_score >= 50:
                overall_text = "Keep practicing"
            else:
                overall_text = "Try again"
            
            return {
                "transcription": transcription,
                "reference": reference_text,
                "pronunciation": int(pronunciation_score),
                "fluency": int(fluency_score),
                "overall": overall_text,
                "weak_sounds": weak_words,
            }
        
        except Exception as e:
            import traceback
            print(f"Error in score: {e}")
            print(traceback.format_exc())
            raise

    @modal.fastapi_endpoint(docs=True, method="POST")
    def score_base64(self, request_data: dict = Body(...)):
        """Score audio via base64 JSON — same method as transcribe_base64.
        
        Used by React Native practice pages for consistent audio handling.
        """
        import base64

        try:
            audio_base64 = request_data.get("audio_base64")
            reference_text = request_data.get("reference_text", "")
            language = request_data.get("language", "en")
            mime_type = request_data.get("mime_type", "audio/m4a")

            if not audio_base64:
                raise ValueError("Missing 'audio_base64' in request body")

            print(f"Scoring base64 audio | language: {language} | reference: {reference_text}")
            print(f"  Base64 size: {len(audio_base64)} chars | MIME: {mime_type}")

            # Decode base64 → bytes
            try:
                wav_bytes = base64.b64decode(audio_base64)
                print(f"  Decoded to {len(wav_bytes)} bytes")
            except Exception as e:
                raise ValueError(f"Failed to decode base64: {e}")

            # Normalize unsupported language codes
            if language not in self.models:
                print(f"Language '{language}' not in supported models, defaulting to 'en'")
                language = "en"

            # Load audio
            audio_array = load_audio_from_bytes(wav_bytes)

            # Transcribe
            whisper_language = get_whisper_language(language)
            result = transcribe_with_fasterwhisper(
                self.models[language],
                audio_array,
                whisper_language,
                get_transcript_only=False,
                use_word_timestamps=False,
            )

            transcription = result.get("text", "").strip()
            print(f"  Transcribed: '{transcription}'")
            print(f"  Reference: '{reference_text}'")

            if not transcription:
                print(f"⚠️ WARNING: Empty transcription detected!")
                print(f"  → Check audio levels and duration above")

            # Calculate pronunciation score (character/word accuracy)
            pronunciation_score, weak_words = calculate_word_accuracy(
                transcription, reference_text
            )
            print(f"  Pronunciation score: {pronunciation_score:.1f}%")

            # Fluency score based on:
            # 1. Word count ratio (coverage of reference)
            # 2. Confidence in transcription (presence of detected speech)
            trans_words = len(transcription.split())
            ref_words = len(reference_text.split())

            if ref_words > 0:
                length_ratio = trans_words / ref_words if trans_words > 0 else 0

                # Fluency rewards good coverage + pronunciation match
                if trans_words == 0:
                    # No transcription detected at all
                    fluency_score = 0
                elif 0.8 <= length_ratio <= 1.2:
                    # Perfect length — boost fluency
                    fluency_score = min(95, 85 + pronunciation_score * 0.1)
                elif 0.5 <= length_ratio < 0.8:
                    # Under-spoken (hesitant/quiet)
                    fluency_score = 60 + (length_ratio * 30)
                elif 1.2 < length_ratio <= 1.5:
                    # Over-spoken (rushed/extra words)
                    fluency_score = 70 + ((2 - length_ratio) * 30)
                else:
                    # Way off
                    fluency_score = max(30, 50 - abs(length_ratio - 1) * 20)
            else:
                fluency_score = 0

            print(f"  Fluency score: {fluency_score:.1f}%")

            # Average scores
            overall_score = (pronunciation_score + fluency_score) / 2

            # Determine overall rating
            if overall_score >= 80:
                overall_text = "Excellent!"
            elif overall_score >= 70:
                overall_text = "Good"
            elif overall_score >= 50:
                overall_text = "Keep practicing"
            else:
                overall_text = "Try again"

            return {
                "transcription": transcription,
                "reference": reference_text,
                "pronunciation": int(pronunciation_score),
                "fluency": int(fluency_score),
                "overall": overall_text,
                "weak_sounds": weak_words,
            }

        except Exception as e:
            import traceback
            print(f"Error in score_base64: {e}")
            print(traceback.format_exc())
            raise        