import { getBackendAccessToken } from "./backend-auth";
import * as FileSystem from "expo-file-system/legacy";
import { ENDPOINTS } from "../constants/config";
import { captureAccount } from './account-storage';

export type RealtimeLanguage = "en" | "lug" | "sw";

export type RealtimeClientMessage =
  | { type: "start"; language: RealtimeLanguage; access_token: string }
  | { type: "chunk"; audio_base64: string; sequence: number; mime_type: string }
  | { type: "stop" };

export type RealtimeServerMessage =
  | { type: "ready" }
  | { type: "ack"; language: RealtimeLanguage }
  | { type: "partial"; transcript: string; sequence?: number }
  | { type: "final"; transcript: string }
  | { type: "error"; detail: string };

export type RealtimeTranscriptionCallbacks = {
  onReady?: () => void;
  onPartial?: (transcript: string) => void;
  onFinal?: (transcript: string) => void;
  onError?: (error: Error) => void;
  onStatus?: (
    status:
      | "idle"
      | "connecting"
      | "streaming"
      | "finalizing"
      | "done"
      | "error",
  ) => void;
};

function getMimeType(uri: string): string {
  const ext = uri.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "m4a":
      return "audio/m4a";
    case "aac":
      return "audio/aac";
    case "mp4":
      return "audio/mp4";
    case "wav":
      return "audio/wav";
    case "webm":
      return "audio/webm";
    case "ogg":
      return "audio/ogg";
    default:
      return "audio/m4a";
  }
}

async function readAudioAsBase64(audioUri: string): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const fileInfo = await FileSystem.getInfoAsync(audioUri);
    if (!fileInfo.exists) {
      throw new Error(`Audio file does not exist at path: ${audioUri}`);
    }

    const base64 = await FileSystem.readAsStringAsync(audioUri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    if (base64 && base64.length > 0) {
      return base64;
    }

    if (attempt < 4) {
      await new Promise((resolve) => setTimeout(resolve, 120));
    }
  }

  throw new Error("Audio file is empty (0 bytes). Recording may have failed.");
}

export class RealtimeTranscriptionSession {
  private account = captureAccount();
  private socket: WebSocket | null = null;
  private sequence = 0;
  private pendingChunks: Promise<void> = Promise.resolve();
  private transcript = "";
  private hasConnected = false;
  private isFinishing = false;
  private isAborting = false;
  private receivedFinal = false;
  private readonly callbacks: RealtimeTranscriptionCallbacks;
  private readonly language: RealtimeLanguage;
  private static readonly CONNECT_TIMEOUT_MS = 20000;

  constructor(
    language: RealtimeLanguage,
    callbacks: RealtimeTranscriptionCallbacks = {},
  ) {
    this.language = language;
    this.callbacks = callbacks;
  }

  get currentTranscript() {
    return this.transcript;
  }

  async connect(): Promise<void> {
    if (this.socket) return;

    this.callbacks.onStatus?.("connecting");
    this.hasConnected = false;
    this.isFinishing = false;
    this.isAborting = false;
    this.receivedFinal = false;

    const accessToken = await getBackendAccessToken();
    this.account.assertCurrent();
    if (this.isAborting) throw new Error('Realtime connection cancelled');
    await new Promise<void>((resolve, reject) => {
      const socket = new WebSocket(ENDPOINTS.realtimeTranscribe);
      this.socket = socket;
      let settled = false;
      let timeoutId: ReturnType<typeof setTimeout> | null = setTimeout(() => {
        if (settled) return;
        settled = true;
        const error = new Error(
          "Realtime transcription connection timed out",
        );
        this.callbacks.onError?.(error);
        this.callbacks.onStatus?.("error");
        socket.close();
        reject(error);
      }, RealtimeTranscriptionSession.CONNECT_TIMEOUT_MS);

      const settleSuccess = () => {
        if (settled) return;
        settled = true;
        if (timeoutId) {
          clearTimeout(timeoutId);
          timeoutId = null;
        }
        resolve();
      };

      const settleError = (error: Error) => {
        if (settled) return;
        settled = true;
        if (timeoutId) {
          clearTimeout(timeoutId);
          timeoutId = null;
        }
        reject(error);
      };

      socket.onopen = () => {
        try { this.account.assertCurrent(); } catch { this.close(); settleError(new Error('Account changed')); return; }
        this.hasConnected = true;
        socket.send(
          JSON.stringify({
            type: "start",
            language: this.language,
            access_token: accessToken,
          } satisfies RealtimeClientMessage),
        );
      };

      socket.onmessage = (event) => {
        try {
          this.account.assertCurrent();
          const message = JSON.parse(
            event.data as string,
          ) as RealtimeServerMessage;
          if (message.type === "ready") {
            this.callbacks.onReady?.();
          } else if (message.type === "ack") {
            this.callbacks.onStatus?.("streaming");
            settleSuccess();
          } else if (message.type === "partial") {
            this.transcript = message.transcript;
            this.callbacks.onPartial?.(message.transcript);
          } else if (message.type === "final") {
            this.receivedFinal = true;
            this.transcript = message.transcript;
            this.isFinishing = false;
            this.callbacks.onFinal?.(message.transcript);
            this.callbacks.onStatus?.("done");
            socket.close();
          } else if (message.type === "error") {
            const error = new Error(message.detail);
            this.callbacks.onError?.(error);
            this.callbacks.onStatus?.("error");
            settleError(error);
            socket.close();
          }
        } catch (error: any) {
          const err = new Error(
            error?.message ?? "Realtime transcription message parse failed",
          );
          this.callbacks.onError?.(err);
          this.callbacks.onStatus?.("error");
          settleError(err);
        }
      };

      socket.onerror = () => {
        if (this.isFinishing || this.isAborting) {
          return;
        }

        const error = new Error(
          "Realtime transcription websocket failed to connect",
        );
        if (!this.hasConnected) {
          this.callbacks.onError?.(error);
          this.callbacks.onStatus?.("error");
          settleError(error);
          return;
        }

        this.callbacks.onError?.(error);
        this.callbacks.onStatus?.("error");
      };

      socket.onclose = () => {
        if (timeoutId) {
          clearTimeout(timeoutId);
          timeoutId = null;
        }
        const error = new Error('Realtime connection closed before completion. Please retry.');
        settleError(error);
        if (!this.receivedFinal && !this.isAborting) {
          this.callbacks.onError?.(error);
          this.callbacks.onStatus?.('error');
        }
        this.socket = null;
        this.hasConnected = false;
        this.isFinishing = false;
        this.isAborting = false;
      };
    });
  }

  private async sendChunk(audioUri: string): Promise<void> {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
      throw new Error("Realtime session is not connected");
    }

    const audioBase64 = await readAudioAsBase64(audioUri);
    this.account.assertCurrent();
    if (!this.socket || this.isAborting) throw new Error('Realtime session was cancelled');
    if (audioBase64.length < 800) {
      // Skip near-empty chunks from very short rotations
      return;
    }

    const mimeType = getMimeType(audioUri);
    this.sequence += 1;
    this.socket.send(
      JSON.stringify({
        type: "chunk",
        audio_base64: audioBase64,
        sequence: this.sequence,
        mime_type: mimeType,
      } satisfies RealtimeClientMessage),
    );
  }

  async finish(): Promise<void> {
    if (!this.socket) throw new Error('Realtime session is disconnected');

    this.isFinishing = true;
    await this.pendingChunks;
    this.account.assertCurrent();
    if (!this.socket || this.isAborting) throw new Error('Realtime session was cancelled');
    this.callbacks.onStatus?.("finalizing");
    this.socket.send(
      JSON.stringify({ type: "stop" } satisfies RealtimeClientMessage),
    );
  }

  sendAudioChunk(audioUri: string): Promise<void> {
    if (this.isFinishing || this.isAborting) return Promise.reject(new Error('Realtime session is finishing'));
    const queued=this.pendingChunks.then(() => this.sendChunk(audioUri));
    this.pendingChunks=queued;
    // Failures still propagate to callers/finish, with a terminal background consumer.
    void queued.catch(() => undefined);
    return queued;
  }

  close(): void {
    this.isAborting = true;
    this.isFinishing = false;
    this.socket?.close();
    this.socket = null;
    this.callbacks.onStatus?.("idle");
  }
}
