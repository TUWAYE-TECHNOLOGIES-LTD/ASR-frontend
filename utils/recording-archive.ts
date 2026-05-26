import * as FileSystem from "expo-file-system/legacy";
import { getMimeType } from "./audio-file";

const RECORDINGS_DIR = `${FileSystem.documentDirectory}speech-recordings/`;

function extensionForMime(mimeType: string): string {
  switch (mimeType) {
    case "audio/wav":
      return "wav";
    case "audio/webm":
      return "webm";
    case "audio/aac":
      return "aac";
    default:
      return "m4a";
  }
}

/**
 * Copy a transient cache recording into app documents so it survives restarts.
 */
export async function archiveRecordingFile(
  sourceUri: string,
  recordingId: string,
): Promise<{ localUri: string; mimeType: string; sizeBytes?: number }> {
  const normalizedSource = sourceUri.startsWith("file://")
    ? sourceUri
    : `file://${sourceUri}`;

  const mimeType = getMimeType(sourceUri);
  const ext = extensionForMime(mimeType);

  await FileSystem.makeDirectoryAsync(RECORDINGS_DIR, { intermediates: true });

  const destUri = `${RECORDINGS_DIR}${recordingId}.${ext}`;
  await FileSystem.copyAsync({ from: normalizedSource, to: destUri });

  const info = await FileSystem.getInfoAsync(destUri);
  const sizeBytes =
    info.exists && "size" in info && typeof info.size === "number"
      ? info.size
      : undefined;

  return { localUri: destUri, mimeType, sizeBytes };
}

export async function deleteArchivedRecording(localUri: string): Promise<void> {
  try {
    const info = await FileSystem.getInfoAsync(localUri);
    if (info.exists) {
      await FileSystem.deleteAsync(localUri, { idempotent: true });
    }
  } catch {
    // Best-effort cleanup
  }
}
