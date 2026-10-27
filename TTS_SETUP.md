# TTS setup — Spark-TTS-SALT

Tuwaye uses **Sunbird Spark-TTS-SALT** for natural Ugandan English and Luganda voices.

## Voices

| Language code | Speaker ID | Description |
|---|---|---|
| `en` | 244 | Ugandan English |
| `lug` | 248 | Luganda (female) |

The app sends `language=en` or `language=lug` to the Modal endpoint; the backend prefixes text as `{speaker_id}: {text}` for the model.

## Deploy backend

```bash
cd d:\Programming\ASR\frontend
modal deploy whisper_endpoint.py
```

After deploy, confirm `TTS_BASE_URL` in `constants/config.ts` matches the printed `TTS.synthesize` URL.

## Hugging Face (required — fixes `GatedRepoError` 403)

`Sunbird/spark-tts-salt` is a **gated** model. Modal logs like this mean the token account has not been approved yet:

```
GatedRepoError: Cannot access gated repo ... Sunbird/spark-tts-salt
Access to model Sunbird/spark-tts-salt is restricted and you are not in the authorized list.
```

### Fix (same Hugging Face account for both steps)

1. **Grant access in the browser**  
   Open [huggingface.co/Sunbird/spark-tts-salt](https://huggingface.co/Sunbird/spark-tts-salt) while logged in.  
   Click **Agree and access repository** (or **Request access** and wait for approval).

2. **Create a read token**  
   [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens) → **New token** → type **Read**.

3. **Update the Modal secret** (must use key name `HF_TOKEN`):

   ```bash
   modal secret create huggingface-secret HF_TOKEN=hf_your_token_here --force
   ```

4. **Redeploy** so the TTS worker picks up the secret:

   ```bash
   modal deploy whisper_endpoint.py
   ```

5. **Retry TTS** — first successful run still downloads weights (several minutes).

> The HF account that accepts the license must be the **same** account that owns `HF_TOKEN` in `huggingface-secret`.

## Test

```bash
curl -L -o test.wav "https://noelaita03--acam-kagimu-whisper-endpoint-tts-synthesize.us-east.modal.run?text=Hello&language=en"
```

The **first** request after a fresh deploy may take 5–15 minutes (model download to the Modal volume). Use a long client timeout; the app allows 10 minutes in `tts.service.ts`.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `GatedRepoError` / 403 on `spark-tts-salt` | Accept license on HF (step 1 above); update `HF_TOKEN` in `huggingface-secret`; redeploy |
| Missing `HF_TOKEN` | `modal secret create huggingface-secret HF_TOKEN=hf_... --force` |
| Timeout on first play | Wait for cold start; retry after volume has cached weights |
| Wrong English accent | Set Modal env `SALT_TTS_SPEAKER_EN` (default `244`) |
