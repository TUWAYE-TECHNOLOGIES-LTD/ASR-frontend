# Realtime Transcription Plan

## Problem Statement

Current speech flow is record-then-upload-then-score. That works, but it delays feedback and makes the app feel less alive. The goal is a low-latency realtime transcription experience that shows partial text while the user speaks, then finalizes the result for scoring and session history.

## Proposed Approach

Use a WebSocket streaming pipeline:

1. Capture short audio chunks on the device.
2. Stream chunks to Modal over a persistent WebSocket.
3. Run a streaming-compatible ASR path on the backend.
4. Return partial transcripts continuously and a final transcript at end-of-speech.
5. Feed the final transcript into the existing scoring/history flow.

## Todo List

- `realtime-architecture` — define the client/server message contract, chunk size, and lifecycle events.
- `streaming-model-choice` — evaluate the best streaming-compatible ASR model for English + Luganda.
- `modal-websocket-endpoint` — implement the backend WebSocket endpoint and streaming ASR loop.
- `mobile-audio-streaming` — add chunked microphone capture and WebSocket upload from the app.
- `partial-transcript-ui` — show live transcript state, final result, and recording status in the app.
- `realtime-scoring-integration` — reuse the current scoring logic for final transcripts and preserve session storage.
- `fallback-and-rollout` — add graceful fallback to current record-and-score flow if streaming fails.

## Notes / Considerations

- WebSocket is the right default because it supports low latency and bidirectional control.
- Start with streaming transcription first, not realtime scoring; scoring should remain a second step after final text arrives.
- Preserve the existing practice flow so the feature can be rolled out screen by screen instead of replacing everything at once.
- The first milestone should be a reliable live transcript on the Let's Talk flow before adding advanced UX polish.
